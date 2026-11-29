#!/usr/bin/env python3
"""
ScienceTIC — Local Development HTTP & REST API Server (Multi-threaded Python 3.12 + SQLite)
Sirve tanto la aplicación frontend como los endpoints REST (/api/auth/*, /api/experimentos*,
/api/elementos, /api/sustancias, /api/reacciones, /api/health) conectados a server/db/sciencetic.sqlite.
Uso: python scripts/dev_server.py [puerto]
"""

from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import http.server
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import subprocess
import sys
from urllib.parse import parse_qs, unquote, urlparse
import urllib.error
import urllib.request

ROOT_DIR = Path(__file__).resolve().parent.parent
DB_PATH = ROOT_DIR / 'server' / 'db' / 'sciencetic.sqlite'
SCHEMA_PATH = ROOT_DIR / 'server' / 'db' / 'migrations' / 'sqlite' / '001_sciencetic_schema.sql'
SEED_SCRIPT = ROOT_DIR / 'scripts' / 'seed-database.js'
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080

PBKDF2_ITERATIONS = 100000
VALID_ROLES = ('estudiante', 'profesor', 'investigador', 'admin')


def ensure_database_initialized():
    """Garantiza que server/db/sciencetic.sqlite exista y tenga el esquema y catálogo sembrados."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    need_seed = not DB_PATH.exists()
    if not need_seed:
        try:
            conn = sqlite3.connect(str(DB_PATH))
            cur = conn.cursor()
            cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='cuestionarios_docente'")
            if not cur.fetchone():
                need_seed = True
            else:
                cur.execute('SELECT COUNT(*) FROM elementos_quimicos')
                if (cur.fetchone() or [0])[0] == 0:
                    need_seed = True
                else:
                    cur.execute("SELECT COUNT(*) FROM usuarios WHERE LOWER(email) = 'estudiante_demo@sciencetic.local'")
                    if (cur.fetchone() or [0])[0] == 0:
                        need_seed = True
                    else:
                        cur.execute('SELECT COUNT(*) FROM cuestionarios_docente')
                        if (cur.fetchone() or [0])[0] == 0:
                            need_seed = True
            conn.close()
        except Exception:
            need_seed = True

    if need_seed:
        print('[ScienceTIC DB] Inicializando y sembrando base de datos SQLite...')
        if SCHEMA_PATH.exists():
            conn = sqlite3.connect(str(DB_PATH))
            conn.executescript(SCHEMA_PATH.read_text(encoding='utf-8'))
            conn.commit()
            conn.close()
        try:
            subprocess.run(['node', str(SEED_SCRIPT)], cwd=str(ROOT_DIR), check=True)
        except Exception as exc:
            print(f'[ScienceTIC DB] Advertencia al ejecutar seeder Node: {exc}')


def get_db_connection():
    conn = sqlite3.connect(str(DB_PATH), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON;')
    conn.execute('PRAGMA journal_mode = WAL;')
    return conn


GEMINI_MODELS_CASCADE = (
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
)


def _format_components_summary(items) -> str:
    if not isinstance(items, list) or not items:
        return 'recipiente vacío'
    parts = []
    for item in items[:8]:
        if isinstance(item, dict):
            sym = str(item.get('formula') or item.get('symbol') or item.get('id') or '').strip()
            name = str(item.get('name') or '').strip()
            mol = item.get('moles')
            vol = item.get('volumeMl') or item.get('volume_ml')
            st = str(item.get('state') or '').strip()
            label = f'{sym} ({name})' if sym and name and sym != name else (sym or name or 'especie')
            detail = []
            if st:
                detail.append(st)
            if isinstance(mol, (int, float)) and mol > 0:
                detail.append(f'{mol:.3f} mol')
            elif isinstance(vol, (int, float)) and vol > 0:
                detail.append(f'{vol:.1f} mL')
            parts.append(f"{label} [{' '.join(detail)}]" if detail else label)
        else:
            parts.append(str(item))
    return ', '.join(parts)


def build_ai_tutor_prompt(question: str, rxn: dict) -> str:
    rxn = rxn if isinstance(rxn, dict) else {}
    eq = str(rxn.get('equation') or '').strip()
    net_ionic = str(rxn.get('netIonic') or '').strip()
    name = str(rxn.get('name') or '').strip()
    rxn_type = str(rxn.get('type') or '').strip()
    desc = str(rxn.get('description') or rxn.get('observation') or '').strip()
    vessel_name = str(rxn.get('vesselName') or 'recipiente activo').strip()
    temp_c = rxn.get('temperatureC')
    ph_val = rxn.get('phValue')
    delta_h = rxn.get('deltaH')
    limiting = str(rxn.get('limitingReactant') or '').strip()
    formed = str(rxn.get('formedProducts') or '').strip()
    excess = str(rxn.get('excessReactants') or '').strip()
    comp_summary = _format_components_summary(rxn.get('vesselComponents'))

    lines = [
        'Eres Newt-ON, el Tutor Robot IA de un laboratorio virtual de química (nivel secundaria/universitario).',
        'REGLAS ESTRICTAS:',
        '1. Tu nombre es Newt-ON. Lee con atención la pregunta exacta del estudiante y respóndela directamente (no des respuestas genéricas ni plantillas fijas).',
        '2. Basa tu explicación en el estado real del experimento que se adjunta abajo (reactivos presentes, ecuación, reactivo limitante, exceso, temperatura, pH, entalpía o ausencia de reacción).',
        '3. Si aún no ocurre una reacción o el recipiente está vacío/incompleto, explica exactamente qué hay en el recipiente ahora y qué reactivo, proporción o cambio de temperatura falta según los datos.',
        '4. Responde en español claro, preciso y cercano, en máximo 120 palabras, sin adornos innecesarios ni listas largas en Markdown.',
        '',
        '=== CONTEXTO EN VIVO DEL RECIPIENTE Y REACCIÓN ===',
        f'Recipiente actual: {vessel_name}',
        f'Sustancias presentes: {comp_summary}',
        f"Temperatura actual: {temp_c if temp_c is not None else 25} °C | pH estimado: {ph_val if ph_val is not None else '7.0'}",
        f"Reacción activa: {name or 'Ninguna reacción completada aún'}",
        f"Tipo: {rxn_type or 'Por determinar según mezcla'}",
        f"Ecuación química: {eq or 'Sin ecuación activa'}",
    ]
    if net_ionic:
        lines.append(f'Ecuación iónica neta: {net_ionic}')
    if delta_h not in (None, ''):
        lines.append(f'Entalpía aproximada ΔH: {delta_h} kJ/mol')
    if limiting:
        lines.append(f'Reactivo limitante detectado: {limiting}')
    if formed:
        lines.append(f'Productos formados: {formed}')
    if excess:
        lines.append(f'Reactivos en exceso: {excess}')
    if desc:
        lines.append(f'Observación visual en mesa: {desc}')
    lines.extend([
        '',
        '=== PREGUNTA DEL ESTUDIANTE ===',
        question.strip(),
    ])
    return '\n'.join(lines)


def generate_dynamic_chemistry_explanation(question: str, rxn: dict) -> str:
    rxn = rxn if isinstance(rxn, dict) else {}
    q_raw = str(question or '').strip()
    q = q_raw.lower()
    eq = str(rxn.get('equation') or '').strip()
    net_ionic = str(rxn.get('netIonic') or '').strip()
    name = str(rxn.get('name') or '').strip()
    rxn_type = str(rxn.get('type') or '').strip()
    desc = str(rxn.get('description') or rxn.get('observation') or '').strip()
    vessel_name = str(rxn.get('vesselName') or 'recipiente activo').strip()
    temp_c = float(rxn.get('temperatureC')) if rxn.get('temperatureC') is not None else 25.0
    ph_val = float(rxn.get('phValue')) if rxn.get('phValue') is not None else 7.0
    delta_h = float(rxn.get('deltaH')) if rxn.get('deltaH') not in (None, '') else 0.0
    limiting = str(rxn.get('limitingReactant') or '').strip()
    formed = str(rxn.get('formedProducts') or '').strip()
    excess = str(rxn.get('excessReactants') or '').strip()
    comp_summary = _format_components_summary(rxn.get('vesselComponents'))

    sides = eq.split('->') if '->' in eq else (eq.split('→') if '→' in eq else [eq, ''])
    reactants_str = sides[0].strip() if sides else ''
    products_str = sides[1].strip() if len(sides) > 1 else ''
    has_rxn = bool(eq or formed or (name and 'sin reacción' not in name.lower()))

    if not has_rxn:
        if comp_summary == 'recipiente vacío':
            return (
                f'Sobre "{q_raw}": en {vessel_name} aún no has agregado reactivos ({temp_c:.0f} °C, pH {ph_val:.1f}). '
                'Para responder con cálculo real, añade sustancias desde el catálogo periódico y prueba mezclarlas o ajustar el mechero.'
            )
        base = f'Analizando tu pregunta ("{q_raw}") con lo que tienes ahora en {vessel_name}: {comp_summary} a {temp_c:.0f} °C y pH {ph_val:.1f}. '
        if any(k in q for k in ('temperatura', 'calor', 'calentar', 'mechero', 'frio', 'frío', 'energ')):
            return base + 'Todavía no hay una transformación disparada; subir la temperatura con el mechero puede superar la energía de activación si la pareja de reactivos es compatible.'
        if any(k in q for k in ('ph', 'ácid', 'acid', 'base', 'alcalin', 'neutral')):
            ph_hint = 'medio ácido' if ph_val < 6.5 else ('medio alcalino' if ph_val > 7.5 else 'medio neutro')
            return base + f'La mezcla se encuentra en {ph_hint} (pH {ph_val:.1f}); agrega un reactivo ácido/básico opuesto o un indicador para ver el viraje y la neutralización.'
        return base + 'Estas especies aún coexisten sin formar un producto nuevo registrado; revisa si necesitas un segundo reactivo compatible, agua como solvente o energía térmica.'

    # Caso con reacción activa o reciente: análisis específico a la pregunta + datos de la reacción
    subject = f'{name} ({eq})' if name and eq else (eq or name)
    parts = [f'Respecto a "{q_raw}" en {subject}:']

    matched_specific = False
    if any(k in q for k in ('limitante', 'exceso', 'sobra', 'estequi', 'mol', 'cantidad', 'cuánto', 'cuanto', 'balance')):
        matched_specific = True
        if limiting:
            parts.append(f'El reactivo limitante es {limiting}, porque su cantidad molar disponible se agota primero y fija el rendimiento máximo.')
        else:
            parts.append(f'La relación molar entre los reactivos ({reactants_str or comp_summary}) fija los moles de producto ({products_str or formed}).')
        if excess:
            parts.append(f'Queda exceso de {excess} sin consumir al final del ensayo.')

    if any(k in q for k in ('calor', 'exot', 'endot', 'entalp', 'delta', 'Δh', 'temperatura', 'frio', 'frío', 'calient', 'mechero')):
        matched_specific = True
        if delta_h < -5:
            parts.append(f'Es exotérmica (ΔH ≈ {delta_h:.1f} kJ/mol): al romperse los enlaces de {reactants_str or "los reactivos"} y formarse productos más estables ({products_str or formed}), libera energía térmica al entorno (el vaso está a {temp_c:.1f} °C).')
        elif delta_h > 5:
            parts.append(f'Es endotérmica (ΔH ≈ +{delta_h:.1f} kJ/mol): absorbe calor del sistema para sostener la transformación, manteniendo el medio a {temp_c:.1f} °C.')
        else:
            parts.append(f'Su intercambio neto de entalpía es moderado (ΔH ≈ {delta_h:.1f} kJ/mol) a {temp_c:.1f} °C; el balance térmico depende sobre todo de la energía de activación.')

    if any(k in q for k in ('color', 'precipit', 'sólido', 'solido', 'burbuja', 'gas', 'ves', 'visual', 'ocurr', 'pasa', 'pasó', 'paso', 'form', 'producto')):
        matched_specific = True
        if formed:
            parts.append(f'Se forma {formed} a partir de {reactants_str or comp_summary}.')
        if desc:
            parts.append(f'En la mesa observas: {desc}.')

    if any(k in q for k in ('ph', 'ácid', 'acid', 'base', 'hidr', 'ion', 'ión', 'electr', 'redox', 'oxid', 'reduc', 'mecanismo', 'por qué', 'porque')):
        matched_specific = True
        if net_ionic:
            parts.append(f'A escala iónica opera {net_ionic}, con pH actual {ph_val:.1f}.')
        elif 'redox' in rxn_type.lower() or any(k in rxn_type.lower() for k in ('desplazamiento', 'combust')):
            parts.append(f'Ocurre transferencia de electrones en esta reacción de {rxn_type} con redistribución de enlaces hasta alcanzar {products_str or formed}.')
        else:
            parts.append(f'Las especies interactúan en {vessel_name} (pH {ph_val:.1f}, T={temp_c:.1f} °C) reorganizando enlaces/iones hasta producir {products_str or formed or "el producto final"}.')

    if not matched_specific:
        if desc:
            parts.append(f'{desc}.')
        if formed:
            parts.append(f'A partir de {reactants_str or comp_summary} se obtiene {formed} en {vessel_name} (T={temp_c:.1f} °C, pH {ph_val:.1f}).')
        elif net_ionic:
            parts.append(f'La transformación sigue la ecuación iónica {net_ionic} a {temp_c:.1f} °C y pH {ph_val:.1f}.')
        if limiting:
            parts.append(f'Reactivo limitante actual: {limiting}.')

    return ' '.join(p.strip() for p in parts if p and p.strip())


def call_gemini_ai_tutor(question: str, rxn: dict) -> dict:
    api_key = (os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY') or '').strip()
    prompt_text = build_ai_tutor_prompt(question, rxn)
    if not api_key:
        return {
            'ok': True,
            'answer': generate_dynamic_chemistry_explanation(question, rxn),
            'source': 'local_dynamic_analyzer',
            'model': 'local',
        }

    payload = json.dumps({
        'contents': [{'parts': [{'text': prompt_text}]}],
        'generationConfig': {
            'temperature': 0.35,
            'maxOutputTokens': 420,
        },
    }).encode('utf-8')

    last_error = None
    for model_name in GEMINI_MODELS_CASCADE:
        endpoint = f'https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}'
        req = urllib.request.Request(
            endpoint,
            data=payload,
            headers={'Content-Type': 'application/json'},
            method='POST',
        )
        try:
            with urllib.request.urlopen(req, timeout=14) as resp:
                raw = json.loads(resp.read().decode('utf-8'))
                candidates = raw.get('candidates') or []
                parts = (((candidates[0].get('content') or {}).get('parts')) if candidates else None) or []
                answer = ''.join(str(p.get('text') or '') for p in parts).strip()
                if answer:
                    return {
                        'ok': True,
                        'answer': answer,
                        'source': model_name,
                        'model': model_name,
                    }
        except urllib.error.HTTPError as exc:
            last_error = f'{model_name}: HTTP {exc.code}'
            if exc.code in (400, 404):
                continue
        except Exception as exc:
            last_error = f'{model_name}: {exc}'

    return {
        'ok': True,
        'answer': generate_dynamic_chemistry_explanation(question, rxn),
        'source': 'local_dynamic_fallback',
        'warning': last_error,
    }


BUILTIN_QUIZ_DIAGRAM_URLS = {
    'ph_scale': ('./assets/images/textures/diagram_ph_universal_scale.svg', 'Escala universal de pH (0 a 14) e indicadores'),
    'flame_spectra': ('./assets/images/textures/diagram_flame_spectra_guide.svg', 'Guía espectral de colores a la llama para cationes'),
    'beaker_250': ('./assets/images/instruments/inst_beaker_250ml_empty.svg', 'Vaso de precipitados graduado de 250 mL'),
    'erlenmeyer_150': ('./assets/images/instruments/inst_erlenmeyer_flask_250ml.svg', 'Matraz Erlenmeyer para titulaciones ácido-base'),
}


def _norm_quiz_txt(text: str) -> str:
    import unicodedata
    s = unicodedata.normalize('NFD', str(text or ''))
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return s.lower().strip()


def _clean_latex_chem_text(val: str) -> str:
    txt = str(val or '')
    sub_map = str.maketrans('0123456789', '₀₁₂₃₄₅₆₇₈₉')
    txt = re.sub(r'\$([^$]+)\$', lambda m: re.sub(r'_\{?(\d+)\}?', lambda sm: sm.group(1).translate(sub_map), m.group(1)).replace('^', ''), txt)
    return txt.replace('$', '').strip()


def _sanitize_generated_quiz_questions(raw_items, include_image=True):
    if not isinstance(raw_items, list):
        return []
    opt_ids = ['a', 'b', 'c', 'd']
    cleaned = []
    for idx, item in enumerate(raw_items):
        if not isinstance(item, dict):
            continue
        prompt = _clean_latex_chem_text(item.get('enunciado') or item.get('question') or '')
        if len(prompt) < 6:
            continue
        raw_opts = item.get('opciones') if isinstance(item.get('opciones'), list) else (
            item.get('options') if isinstance(item.get('options'), list) else []
        )
        seen = set()
        opts = []
        for entry in raw_opts:
            if len(opts) >= 4:
                break
            raw_lbl = entry if isinstance(entry, str) else ((entry or {}).get('label') or (entry or {}).get('text') or '')
            lbl = _clean_latex_chem_text(raw_lbl)
            if not lbl or lbl.lower() in seen:
                continue
            seen.add(lbl.lower())
            opts.append({'id': opt_ids[len(opts)], 'label': lbl})
        if len(opts) < 2:
            continue
        fillers = [
            'Ninguna de las afirmaciones anteriores corresponde al ensayo.',
            'El sistema permanece completamente inerte bajo cualquier condición.',
            'La masa total se reduce al liberar gas en recipiente cerrado.',
        ]
        for fl in fillers:
            if len(opts) >= 4:
                break
            if fl.lower() not in seen:
                seen.add(fl.lower())
                opts.append({'id': opt_ids[len(opts)], 'label': fl})
        corr = str(item.get('opcion_correcta') or item.get('correctOption') or 'a').lower().strip()
        if corr not in [o['id'] for o in opts]:
            corr = opts[0]['id']
        img_url = ''
        img_alt = ''
        if include_image:
            hint = str(item.get('imagen_url') or item.get('imagen_sugerida') or '').strip()
            if hint.lower() in BUILTIN_QUIZ_DIAGRAM_URLS:
                img_url, img_alt = BUILTIN_QUIZ_DIAGRAM_URLS[hint.lower()]
            elif hint.startswith('./assets/') or hint.startswith('data:image/'):
                img_url = hint
                img_alt = _clean_latex_chem_text(item.get('imagen_alt') or 'Diagrama científico de apoyo')
        cleaned.append({
            'id': str(item.get('id') or f'newt_{int(datetime.now().timestamp() * 1000)}_{idx + 1}'),
            'enunciado': prompt,
            'imagen_url': img_url,
            'imagen_alt': _clean_latex_chem_text(item.get('imagen_alt') or img_alt) if include_image else '',
            'opciones': opts,
            'opcion_correcta': corr,
            'retro_correcta': _clean_latex_chem_text(item.get('retro_correcta') or '¡Correcto! Coincide con las leyes verificadas del laboratorio.'),
            'retro_incorrecta': _clean_latex_chem_text(item.get('retro_incorrecta') or 'Revisa las condiciones de temperatura, pH o estequiometría.'),
        })
    return cleaned


def _generate_quiz_questions_with_newt_on(conn, user, body):
    if not user:
        return 401, {'ok': False, 'error': 'AUTH_REQUIRED', 'message': 'Debes iniciar sesión como docente para usar Newt-ON.'}
    if str(user.get('rol') or '').lower() not in ('profesor', 'admin'):
        return 403, {'ok': False, 'error': 'FORBIDDEN_ROLE', 'message': 'Solo los docentes pueden usar Newt-ON para generar preguntas.'}

    topic = str((body or {}).get('topic') or '').strip()
    mod_code = str((body or {}).get('modulo_codigo') or 'mod_01_fundamentos').strip()
    difficulty = str((body or {}).get('difficulty') or 'intermedio').lower().strip()
    count = max(1, min(5, int((body or {}).get('count') or 1)))
    include_image = (body or {}).get('include_image') is not False
    existing_prompts = (body or {}).get('existing_prompts') or []
    used_keys = {_norm_quiz_txt(p)[:72] for p in existing_prompts if p}

    api_key = (os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY') or '').strip()
    if api_key:
        prompt_text = (
            f'Eres Newt-ON, asistente pedagógico de química para docentes en ScienceTIC.\n'
            f'Genera EXACTAMENTE {count} pregunta(s) de opción múltiple en español sobre: "{topic or mod_code}", nivel "{difficulty}", módulo "{mod_code}".\n'
            f'No uses sintaxis LaTeX ($...$ ni _); escribe fórmulas en texto Unicode claro como H₂O, CuSO₄ o NaOH.\n'
            f'No repitas estas preguntas ya existentes: {json.dumps(existing_prompts[:6], ensure_ascii=False)}.\n'
            f'Devuelve SOLO JSON válido con formato: '
            f'{{"questions":[{{"enunciado":"...","imagen_sugerida":"{"ph_scale|flame_spectra|beaker_250|erlenmeyer_150|" if include_image else ""}",'
            f'"opciones":[{{"id":"a","label":"..."}},{{"id":"b","label":"..."}},{{"id":"c","label":"..."}},{{"id":"d","label":"..."}}],'
            f'"opcion_correcta":"a","retro_correcta":"...","retro_incorrecta":"..."}}]}}'
        )
        req_payload = json.dumps({
            'contents': [{'parts': [{'text': prompt_text}]}],
            'generationConfig': {
                'temperature': 0.45,
                'maxOutputTokens': 1200,
                'responseMimeType': 'application/json',
            },
        }).encode('utf-8')
        for model_name in GEMINI_MODELS_CASCADE:
            endpoint = f'https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={urllib.parse.quote(api_key)}'
            req = urllib.request.Request(endpoint, data=req_payload, headers={'Content-Type': 'application/json'}, method='POST')
            try:
                with urllib.request.urlopen(req, timeout=16) as resp:
                    raw = json.loads(resp.read().decode('utf-8'))
                    parts = (((raw.get('candidates') or [{}])[0].get('content') or {}).get('parts')) or []
                    txt = ''.join(str(p.get('text') or '') for p in parts).strip()
                    txt = re.sub(r'^```json\s*', '', txt, flags=re.IGNORECASE)
                    txt = re.sub(r'```\s*$', '', txt).strip()
                    parsed = json.loads(txt)
                    q_list = parsed.get('questions') if isinstance(parsed, dict) else parsed
                    sanitized = _sanitize_generated_quiz_questions(q_list, include_image)
                    if sanitized:
                        return 200, {'ok': True, 'questions': sanitized[:count], 'source': f'gemini_api ({model_name})'}
            except Exception:
                continue

    norm_topic = _norm_quiz_txt(topic or mod_code)
    tokens = [t for t in re.findall(r'[a-z0-9]{2,}', norm_topic) if t not in {'de', 'la', 'el', 'en', 'con', 'para', 'del', 'las', 'los', 'una', 'uno', 'que', 'por', 'como', 'sobre', 'nivel'}]
    pool = []

    if 'cuso4' in norm_topic or 'sulfato de cobre' in norm_topic or 'solub' in norm_topic or 'agitador' in norm_topic or 'kno3' in norm_topic or 'nacl' in norm_topic:
        pool.append({
            'enunciado': 'Al mezclar exceso de cristales de CuSO₄ en 100 mL de agua a 20 °C (S = 20.7 g/100 mL) y encender el agitador magnético, luego calentar a 80 °C (S = 57.7 g/100 mL), ¿qué fenómeno físico-químico ocurre?',
            'imagen_sugerida': 'beaker_250' if include_image else '',
            'opciones': [
                {'id': 'a', 'label': 'Los cristales orbitan en el vórtice, tiñen gradualmente la disolución de azul y se disuelven por completo al subir S(T).'},
                {'id': 'b', 'label': 'El sulfato de cobre(II) es completamente insoluble sin importar agitación ni temperatura.'},
                {'id': 'c', 'label': 'Al calentar a 80 °C disminuye S(T) y se congela el disolvente.'},
                {'id': 'd', 'label': 'El agitador magnético destruye los iones Cu²⁺ convirtiéndolos en hierro sólido.'},
            ],
            'opcion_correcta': 'a',
            'retro_correcta': '¡Correcto! La solubilidad S(T) del CuSO₄ sube de 20.7 a 57.7 g/100 mL al calentar a 80 °C y el agitador dispersa los granos.',
            'retro_incorrecta': 'Recuerda que tanto la agitación (cinética) como el aumento de temperatura en sales endotérmicas favorecen la disolución.',
        })

    for tok in tokens[:4]:
        like_pat = f'%{tok}%'
        rxn_rows = conn.execute(
            'SELECT nombre, ecuacion_texto, tipo, descripcion, temperatura_min_c, delta_h_kj FROM reacciones WHERE LOWER(nombre) LIKE ? OR LOWER(ecuacion_texto) LIKE ? OR LOWER(descripcion) LIKE ? LIMIT 3',
            (like_pat, like_pat, like_pat),
        ).fetchall()
        for r in rxn_rows:
            exo = (r['delta_h_kj'] or 0) < 0
            pool.append({
                'enunciado': f'Analiza la reacción "{r["nombre"]}" representada por {r["ecuacion_texto"]}. ¿Cuál característica describe correctamente este proceso?',
                'imagen_sugerida': 'beaker_250' if include_image else '',
                'opciones': [
                    {'id': 'a', 'label': f'Corresponde a "{r["tipo"]}", es {"exotérmica (libera calor)" if exo else "endotérmica (absorbe calor)"} y conserva la masa total.'},
                    {'id': 'b', 'label': 'No conserva la masa ni genera productos nuevos bajo ninguna condición.'},
                    {'id': 'c', 'label': 'Convierte automáticamente los reactivos en gases nobles inertes a 0 K.'},
                    {'id': 'd', 'label': 'Solo puede suceder si el vaso está completamente vacío y seco.'},
                ],
                'opcion_correcta': 'a',
                'retro_correcta': f'¡Exacto! {r["descripcion"] or r["ecuacion_texto"]}',
                'retro_incorrecta': f'Revisa la ecuación {r["ecuacion_texto"]} (tipo {r["tipo"]}, ΔH = {r["delta_h_kj"]} kJ/mol).',
            })

        el_rows = conn.execute(
            'SELECT simbolo, nombre, numero_atomico, masa_atomica, categoria, estado_estandar, nombre_llama FROM elementos_quimicos WHERE LOWER(nombre) LIKE ? OR LOWER(simbolo) = ? LIMIT 3',
            (like_pat, tok),
        ).fetchall()
        for el in el_rows:
            if el['nombre_llama']:
                pool.append({
                    'enunciado': f'En el ensayo a la llama con {el["nombre"]} ({el["simbolo"]}, Z = {el["numero_atomico"]}), ¿qué emisión luminosa permite identificarlo?',
                    'imagen_sugerida': 'flame_spectra' if include_image else '',
                    'opciones': [
                        {'id': 'a', 'label': f'Coloración característica "{el["nombre_llama"]}" ({el["categoria"]}).'},
                        {'id': 'b', 'label': 'Ausencia total de emisión fotónica por masa atómica nula.'},
                        {'id': 'c', 'label': 'Llama negra opaca en medio ácido concentrado.'},
                        {'id': 'd', 'label': 'Viraje cromático únicamente sólido a −40 °C.'},
                    ],
                    'opcion_correcta': 'a',
                    'retro_correcta': f'¡Muy bien! {el["nombre"]} ({el["simbolo"]}) excita sus electrones emitiendo luz "{el["nombre_llama"]}".',
                    'retro_incorrecta': f'Consulta la guía de espectros a la llama: {el["nombre"]} emite tonalidad "{el["nombre_llama"]}".',
                })
            else:
                pool.append({
                    'enunciado': f'Según la Tabla Periódica IUPAC, ¿cuál descripción identifica al elemento {el["nombre"]} ({el["simbolo"]})?',
                    'imagen_sugerida': 'beaker_250' if include_image else '',
                    'opciones': [
                        {'id': 'a', 'label': f'Z = {el["numero_atomico"]}, masa ≈ {el["masa_atomica"]:.2f} u, categoría {el["categoria"]} y estado "{el["estado_estandar"]}".'},
                        {'id': 'b', 'label': f'Z = {el["numero_atomico"] + 15}, gas noble sintético a 25 °C.'},
                        {'id': 'c', 'label': 'Compuesto ternario sin protones en su núcleo.'},
                        {'id': 'd', 'label': 'Mezcla heterogénea variable de densidad cero.'},
                    ],
                    'opcion_correcta': 'a',
                    'retro_correcta': f'¡Correcto! El elemento {el["nombre"]} ({el["simbolo"]}) posee Z = {el["numero_atomico"]}.',
                    'retro_incorrecta': f'Verifica la ficha periódica: {el["nombre"]} ({el["simbolo"]}) tiene Z = {el["numero_atomico"]} ({el["categoria"]}).',
                })

    if 'ph' in norm_topic or 'acido' in norm_topic or 'base' in norm_topic or 'titul' in norm_topic or mod_code == 'mod_03_acido_base_analisis':
        pool.append({
            'enunciado': 'Observando la escala universal de pH e indicadores ácido-base, ¿qué ocurre al añadir fenolftaleína a una disolución acuosa de NaOH?',
            'imagen_sugerida': 'ph_scale' if include_image else '',
            'opciones': [
                {'id': 'a', 'label': 'Vira a fucsia/magenta intenso al superar pH ~8.2 por carácter alcalino.'},
                {'id': 'b', 'label': 'Se vuelve azul oscuro por pH menor a 2.0.'},
                {'id': 'c', 'label': 'Precipita metal sólido sin variar el indicador.'},
                {'id': 'd', 'label': 'Permanece incolora por ser una base neutra de pH 7.0.'},
            ],
            'opcion_correcta': 'a',
            'retro_correcta': '¡Correcto! NaOH eleva el pH por encima de 8.2 y activa la forma fucsia de la fenolftaleína.',
            'retro_incorrecta': 'En la escala de pH, las bases están en > 7; la fenolftaleína cambia a fucsia sobre 8.2.',
        })

    pool.extend([
        {
            'enunciado': f'Al analizar "{topic or mod_code}" en el simulador ScienceTIC (nivel {difficulty}), ¿cuál principio asegura la validez científica de la reacción?',
            'imagen_sugerida': 'erlenmeyer_150' if include_image else '',
            'opciones': [
                {'id': 'a', 'label': 'Conservación estricta de la masa, estequiometría balanceada y dependencia de temperatura, pH y medio.'},
                {'id': 'b', 'label': 'Transmutación aleatoria de elementos sin balance atómico.'},
                {'id': 'c', 'label': 'Asignación de cero silencioso a las propiedades físicas faltantes.'},
                {'id': 'd', 'label': 'Independencia absoluta respecto a disolvente acuoso o activación térmica.'},
            ],
            'opcion_correcta': 'a',
            'retro_correcta': '¡Exacto! El motor de 3 capas evalúa conservación de masa, estequiometría y condiciones físicas reales.',
            'retro_incorrecta': 'Recuerda que toda transformación química en el simulador respeta balance atómico y condiciones termodinámicas.',
        },
        {
            'enunciado': '¿Qué sucede en el vaso cuando dosificas exceso de KNO₃ sólido en agua a 20 °C, activas el agitador y luego enfrías desde 80 °C hacia 15 °C?',
            'imagen_sugerida': 'beaker_250' if include_image else '',
            'opciones': [
                {'id': 'a', 'label': 'Al bajar la temperatura cae S(T), la disolución se sobresatura y recristalizan cristales en el fondo.'},
                {'id': 'b', 'label': 'El enfriamiento duplica la solubilidad S(T) y evapora el potasio.'},
                {'id': 'c', 'label': 'El nitrato de potasio explota espontáneamente por enfriamiento a 15 °C.'},
                {'id': 'd', 'label': 'El agua se transforma en mercurio líquido al girar el agitador.'},
            ],
            'opcion_correcta': 'a',
            'retro_correcta': '¡Correcto! La curva S(T) de KNO₃ desciende abruptamente al enfriar, provocando recristalización.',
            'retro_incorrecta': 'Para sales como KNO₃, menor temperatura implica menor S(T) y reaparición de cristales sólidos.',
        },
    ])

    selected = []
    for q in pool:
        if len(selected) >= count:
            break
        key = _norm_quiz_txt(q.get('enunciado', ''))[:72]
        if key in used_keys:
            continue
        used_keys.add(key)
        selected.append(q)

    return 200, {
        'ok': True,
        'questions': _sanitize_generated_quiz_questions(selected, include_image),
        'source': 'newt_on_chemistry_engine',
    }


def hash_password(password: str) -> str:
    salt_hex = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        bytes.fromhex(salt_hex),
        PBKDF2_ITERATIONS,
        32,
    ).hex()
    return f'pbkdf2_sha256${PBKDF2_ITERATIONS}${salt_hex}${dk}'


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        parts = (stored_hash or '').split('$')
        if len(parts) != 4 or parts[0] != 'pbkdf2_sha256':
            return False
        iterations = int(parts[1])
        salt_hex = parts[2]
        expected_hex = parts[3]
        computed_hex = hashlib.pbkdf2_hmac(
            'sha256',
            password.encode('utf-8'),
            bytes.fromhex(salt_hex),
            iterations,
            32,
        ).hex()
        return hmac.compare_digest(computed_hex, expected_hex)
    except Exception:
        return False


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode('utf-8')).hexdigest()


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.%f')[:-3] + 'Z'


def create_session_for_user(conn: sqlite3.Connection, user_id: int, user_agent: str = '') -> str:
    raw_token = secrets.token_hex(32)
    token_h = hash_token(raw_token)
    expires_iso = (datetime.now(timezone.utc) + timedelta(days=30)).strftime('%Y-%m-%dT%H:%M:%S.%f')[:-3] + 'Z'
    conn.execute(
        'INSERT INTO sesiones (usuario_id, token_hash, user_agent, expira_en) VALUES (?, ?, ?, ?)',
        (user_id, token_h, user_agent[:250], expires_iso),
    )
    conn.execute(
        'UPDATE usuarios SET ultimo_acceso_en = ?, actualizado_en = ? WHERE id = ?',
        (now_iso(), now_iso(), user_id),
    )
    return raw_token


def get_authenticated_user(conn: sqlite3.Connection, headers) -> dict | None:
    auth_header = headers.get('Authorization') or headers.get('authorization') or ''
    raw_token = ''
    if auth_header.lower().startswith('bearer '):
        raw_token = auth_header[7:].strip()
    if not raw_token:
        raw_token = (headers.get('X-Auth-Token') or '').strip()
    if not raw_token:
        return None

    token_h = hash_token(raw_token)
    cur = conn.execute(
        """
        SELECT u.id, u.nombre, u.email, u.rol, u.creado_en, u.ultimo_acceso_en, s.expira_en
        FROM sesiones s
        JOIN usuarios u ON u.id = s.usuario_id
        WHERE s.token_hash = ? AND u.activo = 1
        LIMIT 1
        """,
        (token_h,),
    )
    row = cur.fetchone()
    if not row:
        return None
    if row['expira_en'] and row['expira_en'] < now_iso():
        conn.execute('DELETE FROM sesiones WHERE token_hash = ?', (token_h,))
        conn.commit()
        return None
    return {
        'id': row['id'],
        'nombre': row['nombre'],
        'email': row['email'],
        'rol': row['rol'],
        'creado_en': row['creado_en'],
        'ultimo_acceso_en': row['ultimo_acceso_en'],
        'token_hash': token_h,
    }


def enrich_experiment_from_db(conn: sqlite3.Connection, exp_row: sqlite3.Row) -> dict:
    exp_id = exp_row['id']
    try:
        snapshot = json.loads(exp_row['snapshot_json'] or '{}')
    except Exception:
        snapshot = {}

    # Recuperar fichas de bitácora de la tabla relacional bitacora_fichas
    fichas_rows = conn.execute(
        """
        SELECT ficha_uid, titulo, texto, reacciones_ids_json, ecuaciones_json, orden, creado_en
        FROM bitacora_fichas
        WHERE experimento_id = ?
        ORDER BY orden ASC, id ASC
        """,
        (exp_id,),
    ).fetchall()

    typewriter_cards = []
    for f in fichas_rows:
        try:
            r_ids = json.loads(f['reacciones_ids_json'] or '[]')
        except Exception:
            r_ids = []
        try:
            eqs = json.loads(f['ecuaciones_json'] or '[]')
        except Exception:
            eqs = []
        typewriter_cards.append({
            'id': f['ficha_uid'] or f'twc_{exp_id}_{f["orden"]}',
            'title': f['titulo'] or f'Ficha #{f["orden"]}',
            'text': f['texto'] or '',
            'reactionIds': r_ids,
            'reactionEquations': eqs,
            'verified': True,
            'createdAt': f['creado_en'],
        })

    # Recuperar reacciones del experimento de la tabla relacional experimento_reacciones
    rxn_rows = conn.execute(
        """
        SELECT reaccion_uid, nombre, ecuacion, ecuacion_ionica, tipo_resultado, delta_h, es_exotermica, descripcion, ocurrido_en
        FROM experimento_reacciones
        WHERE experimento_id = ?
        ORDER BY id ASC
        """,
        (exp_id,),
    ).fetchall()

    reaction_log = []
    for r in rxn_rows:
        reaction_log.append({
            'id': r['reaccion_uid'] or f'rxn_{exp_id}',
            'name': r['nombre'] or 'Reacción',
            'equation': r['ecuacion'] or '',
            'netIonic': r['ecuacion_ionica'] or '',
            'outcomeType': r['tipo_resultado'] or 'reaction',
            'deltaH': r['delta_h'] or '-55.8 kJ/mol',
            'isExothermic': bool(r['es_exotermica']),
            'description': r['descripcion'] or '',
        })

    # Recuperar sustancias del experimento de la tabla relacional experimento_sustancias
    sust_rows = conn.execute(
        """
        SELECT recipiente_id, sustancia_codigo, nombre, formula, cantidad, unidad, moles, masa_g, volumen_ml, fase_fisica
        FROM experimento_sustancias
        WHERE experimento_id = ?
        ORDER BY id ASC
        """,
        (exp_id,),
    ).fetchall()
    sustancias_rel = [dict(s) for s in sust_rows]

    # Recuperar observaciones de eventos_simulacion
    obs_rows = conn.execute(
        """
        SELECT descripcion FROM eventos_simulacion
        WHERE experimento_id = ?
        ORDER BY orden ASC, id ASC
        """,
        (exp_id,),
    ).fetchall()
    observations_rel = [o['descripcion'] for o in obs_rows if o['descripcion']]

    # Asegurar que el snapshot tenga todos los campos actualizados desde las tablas relacionales
    if not isinstance(snapshot, dict):
        snapshot = {}
    snapshot['id'] = exp_row['uuid']
    snapshot['uuid'] = exp_row['uuid']
    snapshot['dbId'] = exp_id
    snapshot['userId'] = exp_row['usuario_id']
    snapshot['title'] = exp_row['titulo']
    snapshot['createdAt'] = snapshot.get('createdAt') or exp_row['creado_en']
    snapshot['updatedAt'] = exp_row['actualizado_en'] or snapshot.get('updatedAt') or exp_row['creado_en']
    snapshot['schemaVersion'] = int(exp_row['version_esquema'] or snapshot.get('schemaVersion') or 1)
    snapshot['engineVersion'] = exp_row['version_motor'] or snapshot.get('engineVersion') or '0.13.0-phase13'
    snapshot['catalogVersion'] = exp_row['version_catalogo'] or snapshot.get('catalogVersion') or '1.1.0'
    snapshot['rulesetVersion'] = exp_row['version_reglas'] or snapshot.get('rulesetVersion') or '1.1.0'

    if typewriter_cards:
        snapshot['typewriterCards'] = typewriter_cards
    elif 'typewriterCards' not in snapshot:
        snapshot['typewriterCards'] = []

    if reaction_log:
        snapshot['reactionLog'] = reaction_log
    elif 'reactionLog' not in snapshot:
        snapshot['reactionLog'] = []

    if observations_rel and not snapshot.get('observations'):
        snapshot['observations'] = observations_rel

    snapshot['relationalSummary'] = {
        'dbId': exp_id,
        'usuarioId': exp_row['usuario_id'],
        'sustanciasCount': len(sustancias_rel),
        'reaccionesCount': len(reaction_log),
        'bitacoraFichasCount': len(typewriter_cards),
        'sustancias': sustancias_rel,
    }
    return snapshot


def _fetch_pedagogy_modules(conn: sqlite3.Connection, user: dict | None = None) -> list[dict]:
    mods = conn.execute(
        'SELECT * FROM modulos_pedagogicos WHERE activo = 1 ORDER BY orden ASC, id ASC'
    ).fetchall()
    acts = conn.execute('SELECT * FROM actividades_evaluativas ORDER BY id ASC').fetchall()
    attempts_by_act = {}
    if user:
        att_rows = conn.execute(
            """
            SELECT actividad_codigo, MAX(calificacion_escala_5) AS mejor_nota,
                   MAX(aprobado) AS alguna_aprobada, COUNT(*) AS intentos
            FROM intentos_actividad
            WHERE usuario_id = ?
            GROUP BY actividad_codigo
            """,
            (user['id'],),
        ).fetchall()
        attempts_by_act = {r['actividad_codigo']: dict(r) for r in att_rows}

    result = []
    for m in mods:
        m_dict = dict(m)
        try:
            m_dict['objetivos'] = json.loads(m['objetivos_json'] or '[]')
        except Exception:
            m_dict['objetivos'] = []
        try:
            m_dict['contenidos'] = json.loads(m['contenidos_json'] or '[]')
        except Exception:
            m_dict['contenidos'] = []
        m_acts = []
        for a in acts:
            if a['modulo_id'] != m['id']:
                continue
            a_dict = dict(a)
            prog = attempts_by_act.get(a['codigo'])
            a_dict['progresoUsuario'] = prog
            m_acts.append(a_dict)
        m_dict['actividades'] = m_acts
        result.append(m_dict)
    return result


def _summarize_attempts(rows: list[dict]) -> dict:
    total = len(rows)
    if total == 0:
        return {'totalAttempts': 0, 'passedCount': 0, 'avgPercentage': 0.0, 'avgGrade5': 0.0}
    passed = sum(1 for r in rows if int(r.get('aprobado') or 0) == 1)
    avg_pct = round(sum(float(r.get('porcentaje') or 0) for r in rows) / total, 2)
    avg_g5 = round(sum(float(r.get('calificacion_escala_5') or 0) for r in rows) / total, 2)
    return {'totalAttempts': total, 'passedCount': passed, 'avgPercentage': avg_pct, 'avgGrade5': avg_g5}


def _fetch_pedagogy_attempts_payload(conn: sqlite3.Connection, user: dict, scope: str = 'mine') -> dict:
    my_rows = [
        dict(r)
        for r in conn.execute(
            """
            SELECT i.*, a.titulo AS actividad_titulo, u.nombre AS usuario_nombre, u.rol AS usuario_rol
            FROM intentos_actividad i
            JOIN usuarios u ON u.id = i.usuario_id
            LEFT JOIN actividades_evaluativas a ON a.id = i.actividad_id
            WHERE i.usuario_id = ?
            ORDER BY i.creado_en DESC, i.id DESC
            """,
            (user['id'],),
        ).fetchall()
    ]
    payload = {
        'ok': True,
        'userRole': user['rol'],
        'data': my_rows,
        'summary': _summarize_attempts(my_rows),
    }
    if user['rol'] in ('profesor', 'admin') and scope == 'all':
        course_rows = [
            dict(r)
            for r in conn.execute(
                """
                SELECT i.*, a.titulo AS actividad_titulo, u.nombre AS usuario_nombre, u.rol AS usuario_rol
                FROM intentos_actividad i
                JOIN usuarios u ON u.id = i.usuario_id
                LEFT JOIN actividades_evaluativas a ON a.id = i.actividad_id
                ORDER BY i.creado_en DESC, i.id DESC
                LIMIT 200
                """
            ).fetchall()
        ]
        payload['courseAttempts'] = course_rows
        payload['courseSummary'] = _summarize_attempts(course_rows)
    return payload


def _insert_pedagogy_attempt(conn: sqlite3.Connection, user: dict, body: dict) -> dict:
    act_code = str(body.get('actividad_codigo') or body.get('activityCode') or '').strip()
    mod_code = str(body.get('modulo_codigo') or body.get('moduloCodigo') or 'mod_01_fundamentos').strip()
    if not act_code:
        raise ValueError('MISSING_ACTIVITY_CODE')

    act_row = conn.execute(
        'SELECT id, modulo_id, puntaje_maximo, nota_aprobacion, titulo FROM actividades_evaluativas WHERE codigo = ? LIMIT 1',
        (act_code,),
    ).fetchone()
    act_id = act_row['id'] if act_row else None
    max_score = float(body.get('puntaje_maximo') or body.get('maxScore') or (act_row['puntaje_maximo'] if act_row else 100.0))
    if max_score <= 0:
        max_score = 100.0
    raw_score = float(body.get('puntaje_obtenido') if body.get('puntaje_obtenido') is not None else (body.get('score') or 0.0))
    score = max(0.0, min(raw_score, max_score))
    raw_pct = body.get('porcentaje') if body.get('porcentaje') is not None else body.get('percentage')
    pct = max(0.0, min(100.0, float(raw_pct) if raw_pct is not None else round((score / max_score) * 100.0, 2)))
    grade5 = max(0.0, min(5.0, round(pct / 20.0, 2)))
    pass_threshold = float(act_row['nota_aprobacion']) if act_row else 60.0
    passed = 1 if (body.get('aprobado') if body.get('aprobado') is not None else (pct >= pass_threshold)) else 0
    feedback = str(body.get('retroalimentacion') or body.get('overallFeedback') or '').strip()[:1500]
    answers_json = json.dumps(body.get('respuestas') or body.get('respuestas_json') or {}, ensure_ascii=False)
    duration_sec = max(0, int(body.get('duracion_seg') or body.get('durationSec') or 0))
    ts = now_iso()

    cur = conn.execute(
        """
        INSERT INTO intentos_actividad (
            usuario_id, actividad_id, actividad_codigo, modulo_codigo,
            puntaje_obtenido, puntaje_maximo, porcentaje, calificacion_escala_5,
            aprobado, retroalimentacion, respuestas_json, duracion_seg, creado_en
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user['id'], act_id, act_code, mod_code,
            score, max_score, pct, grade5,
            passed, feedback, answers_json, duration_sec, ts,
        ),
    )
    conn.commit()
    created = conn.execute(
        """
        SELECT i.*, a.titulo AS actividad_titulo, u.nombre AS usuario_nombre, u.rol AS usuario_rol
        FROM intentos_actividad i
        JOIN usuarios u ON u.id = i.usuario_id
        LEFT JOIN actividades_evaluativas a ON a.id = i.actividad_id
        WHERE i.id = ?
        """,
        (cur.lastrowid,),
    ).fetchone()
    return dict(created)


def _fetch_teacher_quizzes(conn: sqlite3.Connection) -> list[dict]:
    rows = conn.execute(
        """
        SELECT q.*, u.nombre AS autor_nombre, u.rol AS autor_rol
        FROM cuestionarios_docente q
        JOIN usuarios u ON u.id = q.creado_por_usuario_id
        ORDER BY q.actualizado_en DESC, q.id DESC
        """
    ).fetchall()
    result = []
    for r in rows:
        q_dict = dict(r)
        p_rows = conn.execute(
            'SELECT * FROM cuestionario_preguntas WHERE cuestionario_id = ? ORDER BY orden ASC, id ASC',
            (r['id'],),
        ).fetchall()
        preguntas = []
        for p in p_rows:
            p_dict = dict(p)
            try:
                p_dict['opciones'] = json.loads(p['opciones_json'] or '[]')
            except Exception:
                p_dict['opciones'] = []
            preguntas.append(p_dict)
        q_dict['preguntas'] = preguntas
        result.append(q_dict)
    return result


def _validate_and_save_teacher_quiz(conn: sqlite3.Connection, user: dict, body: dict, target_key: str | None = None) -> tuple[int, dict]:
    if not user:
        return 401, {'ok': False, 'error': 'AUTH_REQUIRED', 'message': 'Debes iniciar sesión para gestionar cuestionarios.'}
    if user.get('rol') not in ('profesor', 'admin'):
        return 403, {
            'ok': False,
            'error': 'FORBIDDEN_ROLE',
            'message': 'Solo los docentes pueden crear o modificar cuestionarios.',
        }

    titulo = str(body.get('titulo') or '').strip()[:200]
    if len(titulo) < 3:
        return 400, {'ok': False, 'error': 'INVALID_TITLE', 'message': 'El título del cuestionario debe tener al menos 3 caracteres.'}

    descripcion = str(body.get('descripcion') or '').strip()[:800]
    mod_code = str(body.get('modulo_codigo') or 'mod_01_fundamentos').strip()
    mod_row = conn.execute('SELECT id, codigo, nivel_dificultad FROM modulos_pedagogicos WHERE codigo = ? LIMIT 1', (mod_code,)).fetchone()
    if not mod_row:
        mod_row = conn.execute('SELECT id, codigo, nivel_dificultad FROM modulos_pedagogicos ORDER BY orden ASC LIMIT 1').fetchone()
        if not mod_row:
            return 400, {'ok': False, 'error': 'INVALID_MODULE', 'message': 'Módulo pedagógico no encontrado.'}
        mod_code = mod_row['codigo']

    raw_preguntas = body.get('preguntas')
    if not isinstance(raw_preguntas, list) or len(raw_preguntas) == 0:
        return 400, {'ok': False, 'error': 'NO_QUESTIONS', 'message': 'Debes incluir al menos una pregunta.'}

    clean_preguntas = []
    for idx, p in enumerate(raw_preguntas):
        if not isinstance(p, dict):
            continue
        enunciado = str(p.get('enunciado') or '').strip()[:1200]
        if len(enunciado) < 2:
            return 400, {'ok': False, 'error': 'INVALID_QUESTION', 'message': f'La pregunta {idx + 1} requiere un enunciado válido.'}
        img_url = str(p.get('imagen_url') or '').strip()
        if len(img_url) > 650000:
            return 400, {'ok': False, 'error': 'IMAGE_TOO_LARGE', 'message': f'La imagen de la pregunta {idx + 1} supera el tamaño máximo permitido (650 KB).'}
        img_alt = str(p.get('imagen_alt') or '').strip()[:240]
        raw_opts = p.get('opciones') if isinstance(p.get('opciones'), list) else []
        clean_opts = []
        for o_idx, opt in enumerate(raw_opts):
            if not isinstance(opt, dict):
                continue
            oid = str(opt.get('id') or chr(97 + o_idx)).strip()[:16]
            olabel = str(opt.get('label') or '').strip()[:300]
            if oid and olabel:
                clean_opts.append({'id': oid, 'label': olabel})
        if len(clean_opts) < 2:
            return 400, {'ok': False, 'error': 'INVALID_OPTIONS', 'message': f'La pregunta {idx + 1} requiere al menos 2 opciones válidas.'}
        correct_id = str(p.get('opcion_correcta') or clean_opts[0]['id']).strip()
        if not any(o['id'] == correct_id for o in clean_opts):
            correct_id = clean_opts[0]['id']
        clean_preguntas.append({
            'orden': idx + 1,
            'enunciado': enunciado,
            'imagen_url': img_url,
            'imagen_alt': img_alt,
            'opciones': clean_opts,
            'opcion_correcta': correct_id,
            'retro_correcta': str(p.get('retro_correcta') or '').strip()[:600],
            'retro_incorrecta': str(p.get('retro_incorrecta') or '').strip()[:600],
        })

    if not clean_preguntas:
        return 400, {'ok': False, 'error': 'NO_QUESTIONS', 'message': 'No se encontraron preguntas válidas.'}

    ts = now_iso()
    existing_row = None
    lookup = str(target_key or body.get('codigo') or body.get('id') or '').strip()
    if lookup:
        existing_row = conn.execute(
            'SELECT * FROM cuestionarios_docente WHERE codigo = ? OR CAST(id AS TEXT) = ? LIMIT 1',
            (lookup, lookup),
        ).fetchone()

    if existing_row:
        quiz_db_id = existing_row['id']
        quiz_code = existing_row['codigo']
        act_code = existing_row['actividad_codigo']
        conn.execute(
            """
            UPDATE cuestionarios_docente
            SET titulo = ?, descripcion = ?, modulo_codigo = ?, actualizado_en = ?
            WHERE id = ?
            """,
            (titulo, descripcion, mod_code, ts, quiz_db_id),
        )
        conn.execute('DELETE FROM cuestionario_preguntas WHERE cuestionario_id = ?', (quiz_db_id,))
        status_code = 200
    else:
        quiz_code = re.sub(r'[^a-zA-Z0-9_-]', '_', str(body.get('codigo') or f'cuest_{int(datetime.now().timestamp() * 1000)}_{secrets.token_hex(2)}'))[:70]
        act_code = f'act_{quiz_code}'[:78]
        cur = conn.execute(
            """
            INSERT INTO cuestionarios_docente
            (codigo, titulo, descripcion, modulo_codigo, actividad_codigo, creado_por_usuario_id, publicado, creado_en, actualizado_en)
            VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
            """,
            (quiz_code, titulo, descripcion, mod_code, act_code, user['id'], ts, ts),
        )
        quiz_db_id = cur.lastrowid
        status_code = 201

    for pr in clean_preguntas:
        conn.execute(
            """
            INSERT INTO cuestionario_preguntas
            (cuestionario_id, orden, enunciado, imagen_url, imagen_alt, opciones_json, opcion_correcta, retro_correcta, retro_incorrecta)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                quiz_db_id, pr['orden'], pr['enunciado'], pr['imagen_url'], pr['imagen_alt'],
                json.dumps(pr['opciones'], ensure_ascii=False), pr['opcion_correcta'],
                pr['retro_correcta'], pr['retro_incorrecta'],
            ),
        )

    conn.execute(
        """
        INSERT INTO actividades_evaluativas (modulo_id, codigo, tipo, titulo, puntaje_maximo, nota_aprobacion, dificultad, config_json)
        VALUES (?, ?, 'cuestionario', ?, 100, 60, ?, ?)
        ON CONFLICT(codigo) DO UPDATE SET
            modulo_id = excluded.modulo_id,
            titulo = excluded.titulo,
            dificultad = excluded.dificultad,
            config_json = excluded.config_json
        """,
        (mod_row['id'], act_code, titulo, mod_row['nivel_dificultad'], json.dumps({'cuestionarioCodigo': quiz_code}, ensure_ascii=False)),
    )
    conn.commit()
    created_list = [q for q in _fetch_teacher_quizzes(conn) if q['id'] == quiz_db_id]
    return status_code, {'ok': True, 'data': created_list[0] if created_list else None}


class ThreadingDevServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


class LabQuestRequestHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript; charset=utf-8',
        '.mjs': 'text/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.html': 'text/html; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.webmanifest': 'application/manifest+json; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.woff2': 'font/woff2',
        '.mp3': 'audio/mpeg',
        '.png': 'image/png',
        '.ico': 'image/x-icon',
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def send_json(self, status_code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Auth-Token')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self) -> dict:
        length = int(self.headers.get('Content-Length') or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode('utf-8', errors='replace')
        try:
            data = json.loads(raw)
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Auth-Token')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        route = parsed.path
        if route.startswith('/api/'):
            return self.handle_api_get(route, parse_qs(parsed.query))

        if route == '/service-worker.js':
            self.path = '/sw.js'
        try:
            super().do_GET()
        except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError):
            pass

    def do_POST(self):
        parsed = urlparse(self.path)
        route = parsed.path
        if route.startswith('/api/'):
            return self.handle_api_post(route)
        self.send_json(404, {'ok': False, 'error': 'NOT_FOUND'})

    def do_PUT(self):
        parsed = urlparse(self.path)
        route = parsed.path
        if route.startswith('/api/'):
            return self.handle_api_put(route)
        self.send_json(404, {'ok': False, 'error': 'NOT_FOUND'})

    def do_DELETE(self):
        parsed = urlparse(self.path)
        route = parsed.path
        if route.startswith('/api/'):
            return self.handle_api_delete(route)
        self.send_json(404, {'ok': False, 'error': 'NOT_FOUND'})

    # ------------------------------------------------------------------
    # Handlers REST API
    # ------------------------------------------------------------------
    def handle_api_get(self, route: str, query: dict):
        conn = get_db_connection()
        try:
            if route == '/api/health':
                counts = {
                    'usuarios': conn.execute('SELECT COUNT(*) FROM usuarios').fetchone()[0],
                    'experimentos': conn.execute('SELECT COUNT(*) FROM experimentos').fetchone()[0],
                    'bitacora_fichas': conn.execute('SELECT COUNT(*) FROM bitacora_fichas').fetchone()[0],
                    'elementos': conn.execute('SELECT COUNT(*) FROM elementos_quimicos').fetchone()[0],
                    'sustancias': conn.execute('SELECT COUNT(*) FROM sustancias').fetchone()[0],
                    'reacciones': conn.execute('SELECT COUNT(*) FROM reacciones').fetchone()[0],
                    'modulos_pedagogicos': conn.execute('SELECT COUNT(*) FROM modulos_pedagogicos').fetchone()[0],
                    'actividades_evaluativas': conn.execute('SELECT COUNT(*) FROM actividades_evaluativas').fetchone()[0],
                    'intentos_actividad': conn.execute('SELECT COUNT(*) FROM intentos_actividad').fetchone()[0],
                    'cuestionarios_docente': conn.execute('SELECT COUNT(*) FROM cuestionarios_docente').fetchone()[0],
                }
                return self.send_json(200, {
                    'ok': True,
                    'status': 'ok',
                    'service': 'ScienceTIC API',
                    'database': 'sqlite_relational_active',
                    'dbPath': 'server/db/sciencetic.sqlite',
                    'counts': counts,
                    'timestamp': now_iso(),
                })

            if route == '/api/pedagogia/modulos':
                user = get_authenticated_user(conn, self.headers)
                mods = _fetch_pedagogy_modules(conn, user)
                return self.send_json(200, {'ok': True, 'total': len(mods), 'data': mods})

            if route == '/api/pedagogia/cuestionarios':
                quizzes = _fetch_teacher_quizzes(conn)
                return self.send_json(200, {'ok': True, 'total': len(quizzes), 'data': quizzes})

            if route == '/api/pedagogia/intentos':
                user = get_authenticated_user(conn, self.headers)
                if not user:
                    return self.send_json(401, {
                        'ok': False,
                        'error': 'AUTH_REQUIRED',
                        'message': 'Debes iniciar sesión para consultar calificaciones e intentos.',
                    })
                scope = (query.get('scope') or ['mine'])[0]
                return self.send_json(200, _fetch_pedagogy_attempts_payload(conn, user, scope))

            if route == '/api/auth/me':
                user = get_authenticated_user(conn, self.headers)
                if not user:
                    return self.send_json(401, {
                        'ok': False,
                        'error': 'AUTH_REQUIRED',
                        'message': 'Sesión no iniciada o expirada.',
                    })
                exp_count = conn.execute(
                    'SELECT COUNT(*) FROM experimentos WHERE usuario_id = ?',
                    (user['id'],),
                ).fetchone()[0]
                return self.send_json(200, {
                    'ok': True,
                    'user': {
                        'id': user['id'],
                        'nombre': user['nombre'],
                        'email': user['email'],
                        'rol': user['rol'],
                        'creado_en': user['creado_en'],
                        'experimentos_guardados': exp_count,
                    },
                })

            if route == '/api/experimentos':
                user = get_authenticated_user(conn, self.headers)
                if not user:
                    return self.send_json(401, {
                        'ok': False,
                        'error': 'AUTH_REQUIRED',
                        'message': 'Debes iniciar sesión para consultar tus experimentos guardados.',
                    })
                rows = conn.execute(
                    'SELECT * FROM experimentos WHERE usuario_id = ? ORDER BY actualizado_en DESC, id DESC',
                    (user['id'],),
                ).fetchall()
                experiments = [enrich_experiment_from_db(conn, r) for r in rows]
                return self.send_json(200, {
                    'ok': True,
                    'total': len(experiments),
                    'data': experiments,
                })

            if route.startswith('/api/experimentos/'):
                user = get_authenticated_user(conn, self.headers)
                if not user:
                    return self.send_json(401, {'ok': False, 'error': 'AUTH_REQUIRED'})
                exp_uuid = unquote(route.split('/api/experimentos/', 1)[1]).strip()
                row = conn.execute(
                    'SELECT * FROM experimentos WHERE usuario_id = ? AND uuid = ? LIMIT 1',
                    (user['id'], exp_uuid),
                ).fetchone()
                if not row:
                    return self.send_json(404, {'ok': False, 'error': 'EXPERIMENT_NOT_FOUND'})
                return self.send_json(200, {'ok': True, 'data': enrich_experiment_from_db(conn, row)})

            if route == '/api/elementos':
                rows = conn.execute('SELECT * FROM elementos_quimicos ORDER BY numero_atomico ASC').fetchall()
                return self.send_json(200, {'ok': True, 'total': len(rows), 'data': [dict(r) for r in rows]})

            if route == '/api/sustancias':
                rows = conn.execute('SELECT * FROM sustancias ORDER BY nombre ASC').fetchall()
                return self.send_json(200, {'ok': True, 'total': len(rows), 'data': [dict(r) for r in rows]})

            if route == '/api/reacciones':
                rows = conn.execute('SELECT * FROM reacciones ORDER BY prioridad DESC, id ASC').fetchall()
                return self.send_json(200, {'ok': True, 'total': len(rows), 'data': [dict(r) for r in rows]})

            return self.send_json(404, {'ok': False, 'error': 'ENDPOINT_NOT_FOUND'})
        except Exception as exc:
            return self.send_json(500, {'ok': False, 'error': 'SERVER_ERROR', 'message': str(exc)})
        finally:
            conn.close()

    def handle_api_post(self, route: str):
        body = self.read_json_body()
        conn = get_db_connection()
        try:
            # 1. Registro de nuevo usuario (por nombre de usuario)
            if route == '/api/auth/register':
                username = str(body.get('username') or body.get('nombre') or body.get('email') or '').strip()
                password = str(body.get('password') or '')
                rol = str(body.get('rol') or 'estudiante').strip().lower()
                if rol not in VALID_ROLES:
                    rol = 'estudiante'

                if len(username) < 2 or len(username) > 80:
                    return self.send_json(400, {
                        'ok': False,
                        'error': 'INVALID_USERNAME',
                        'message': 'El nombre de usuario debe tener entre 2 y 80 caracteres.',
                    })
                if len(password) < 6:
                    return self.send_json(400, {
                        'ok': False,
                        'error': 'WEAK_PASSWORD',
                        'message': 'La contraseña debe tener al menos 6 caracteres.',
                    })

                slug = re.sub(r'[^a-z0-9._-]', '_', username.lower()) or 'user'
                email = username.lower() if ('@' in username and len(username) >= 5) else f'{slug}@sciencetic.local'

                existing = conn.execute(
                    'SELECT id FROM usuarios WHERE LOWER(nombre) = LOWER(?) OR LOWER(email) = LOWER(?)',
                    (username, email),
                ).fetchone()
                if existing:
                    return self.send_json(409, {
                        'ok': False,
                        'error': 'USERNAME_ALREADY_REGISTERED',
                        'message': 'Este nombre de usuario ya está registrado. Inicia sesión o elige otro.',
                    })

                pw_hash = hash_password(password)
                ts = now_iso()
                cur = conn.execute(
                    """
                    INSERT INTO usuarios (nombre, email, password_hash, rol, activo, ultimo_acceso_en, creado_en, actualizado_en)
                    VALUES (?, ?, ?, ?, 1, ?, ?, ?)
                    """,
                    (username, email, pw_hash, rol, ts, ts, ts),
                )
                user_id = cur.lastrowid
                ua = self.headers.get('User-Agent') or ''
                token = create_session_for_user(conn, user_id, ua)
                conn.commit()

                return self.send_json(201, {
                    'ok': True,
                    'token': token,
                    'user': {
                        'id': user_id,
                        'username': username,
                        'nombre': username,
                        'email': email,
                        'rol': rol,
                        'creado_en': ts,
                    },
                })

            # 2. Inicio de sesión (por nombre de usuario o identificador heredado)
            if route == '/api/auth/login':
                ident = str(body.get('username') or body.get('email') or '').strip()
                password = str(body.get('password') or '')
                if not ident or not password:
                    return self.send_json(400, {
                        'ok': False,
                        'error': 'MISSING_CREDENTIALS',
                        'message': 'Ingresa tu nombre de usuario y contraseña.',
                    })

                slug = re.sub(r'[^a-z0-9._-]', '_', ident.lower()) or 'user'
                synth_email = f'{slug}@sciencetic.local'
                row = conn.execute(
                    'SELECT id, nombre, email, password_hash, rol, activo, creado_en FROM usuarios WHERE LOWER(nombre) = LOWER(?) OR LOWER(email) = LOWER(?) OR LOWER(email) = LOWER(?) LIMIT 1',
                    (ident, ident.lower(), synth_email),
                ).fetchone()
                if not row or not verify_password(password, row['password_hash']):
                    return self.send_json(401, {
                        'ok': False,
                        'error': 'INVALID_CREDENTIALS',
                        'message': 'Usuario o contraseña incorrectos.',
                    })
                if not row['activo']:
                    return self.send_json(403, {
                        'ok': False,
                        'error': 'ACCOUNT_DISABLED',
                        'message': 'Esta cuenta está deshabilitada.',
                    })

                ua = self.headers.get('User-Agent') or ''
                token = create_session_for_user(conn, row['id'], ua)
                conn.commit()

                return self.send_json(200, {
                    'ok': True,
                    'token': token,
                    'user': {
                        'id': row['id'],
                        'username': row['nombre'],
                        'nombre': row['nombre'],
                        'email': row['email'],
                        'rol': row['rol'],
                        'creado_en': row['creado_en'],
                    },
                })

            # 3. Cierre de sesión
            if route == '/api/auth/logout':
                user = get_authenticated_user(conn, self.headers)
                if user and user.get('token_hash'):
                    conn.execute('DELETE FROM sesiones WHERE token_hash = ?', (user['token_hash'],))
                    conn.commit()
                return self.send_json(200, {'ok': True})

            # 3b. Tutor IA de química con contexto completo del recipiente y reacción activa
            if route == '/api/ai-chat':
                question = str(body.get('question') or '').strip()
                if not question:
                    return self.send_json(400, {
                        'ok': False,
                        'error': 'EMPTY_QUESTION',
                        'message': 'La pregunta no puede estar vacía.',
                    })
                rxn_context = body.get('reactionContext') or {}
                result = call_gemini_ai_tutor(question, rxn_context)
                return self.send_json(200, result)

            # 3c. Trazabilidad pedagógica: registrar intento y calificación por usuario
            if route == '/api/pedagogia/intentos':
                user = get_authenticated_user(conn, self.headers)
                if not user:
                    return self.send_json(401, {
                        'ok': False,
                        'error': 'AUTH_REQUIRED',
                        'message': 'Debes iniciar sesión para registrar tu calificación en la base de datos.',
                    })
                try:
                    record = _insert_pedagogy_attempt(conn, user, body)
                    return self.send_json(201, {'ok': True, 'data': record})
                except ValueError as err:
                    return self.send_json(400, {'ok': False, 'error': str(err), 'message': 'Falta el código de actividad evaluativa.'})

            # 3d. Generar preguntas con IA Newt-ON (estricto rol profesor/admin -> 403 para estudiante)
            if route == '/api/pedagogia/cuestionarios/generar-ia':
                user = get_authenticated_user(conn, self.headers)
                status, payload = _generate_quiz_questions_with_newt_on(conn, user, body)
                return self.send_json(status, payload)

            # 3e. Crear cuestionario docente con imágenes (estricto rol profesor/admin -> 403 para estudiante)
            if route == '/api/pedagogia/cuestionarios':
                user = get_authenticated_user(conn, self.headers)
                status, payload = _validate_and_save_teacher_quiz(conn, user, body, None)
                return self.send_json(status, payload)

            # 4. Guardar experimento + sustancias + reacciones + bitácora (requiere sesión iniciada)
            if route == '/api/experimentos':
                user = get_authenticated_user(conn, self.headers)
                if not user:
                    return self.send_json(401, {
                        'ok': False,
                        'error': 'AUTH_REQUIRED',
                        'message': 'Debes iniciar sesión o registrarte para guardar experimentos y la bitácora en la base de datos.',
                    })

                envelope = body.get('envelope') if isinstance(body.get('envelope'), dict) else body
                exp_uuid = str(envelope.get('id') or envelope.get('uuid') or body.get('uuid') or f'exp_{int(datetime.now().timestamp() * 1000)}').strip()
                titulo = str(envelope.get('title') or body.get('titulo') or 'Experimento sin título').strip()[:180]
                tipo = str(body.get('tipo') or 'quimica_mesa').strip()

                vessel_state = envelope.get('vesselState') if isinstance(envelope.get('vesselState'), dict) else {}
                active_vessel_id = str(vessel_state.get('activeVesselId') or 'beaker_250')
                vessels_dict = vessel_state.get('vessels') if isinstance(vessel_state.get('vessels'), dict) else {}
                active_vessel = vessels_dict.get(active_vessel_id) if isinstance(vessels_dict.get(active_vessel_id), dict) else {}

                conditions = envelope.get('conditions') if isinstance(envelope.get('conditions'), dict) else {}
                temp_c = float(conditions.get('temperatureC') if conditions.get('temperatureC') is not None else (body.get('temperatura_c') or 20.0))
                vol_ml = float(active_vessel.get('currentVolumeMl') if active_vessel.get('currentVolumeMl') is not None else (body.get('volumen_total_ml') or 0.0))
                ph_val = conditions.get('currentPh') if conditions.get('currentPh') is not None else body.get('ph_actual')
                ph_num = float(ph_val) if ph_val is not None else None

                v_schema = str(envelope.get('schemaVersion') or '1')
                v_engine = str(envelope.get('engineVersion') or '0.13.0-phase13')
                v_catalog = str(envelope.get('catalogVersion') or '1.1.0')
                v_rules = str(envelope.get('rulesetVersion') or '1.1.0')

                ts = now_iso()
                snapshot_str = json.dumps(envelope, ensure_ascii=False)

                conn.execute(
                    """
                    INSERT INTO experimentos (
                        uuid, usuario_id, titulo, tipo, estado, recipiente_activo,
                        temperatura_c, volumen_total_ml, ph_actual,
                        version_esquema, version_motor, version_catalogo, version_reglas,
                        snapshot_json, creado_en, actualizado_en
                    )
                    VALUES (?, ?, ?, ?, 'guardado', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(usuario_id, uuid) DO UPDATE SET
                        titulo = excluded.titulo,
                        recipiente_activo = excluded.recipiente_activo,
                        temperatura_c = excluded.temperatura_c,
                        volumen_total_ml = excluded.volumen_total_ml,
                        ph_actual = excluded.ph_actual,
                        version_esquema = excluded.version_esquema,
                        version_motor = excluded.version_motor,
                        version_catalogo = excluded.version_catalogo,
                        version_reglas = excluded.version_reglas,
                        snapshot_json = excluded.snapshot_json,
                        actualizado_en = excluded.actualizado_en
                    """,
                    (
                        exp_uuid, user['id'], titulo, tipo, active_vessel_id,
                        temp_c, vol_ml, ph_num,
                        v_schema, v_engine, v_catalog, v_rules,
                        snapshot_str, ts, ts,
                    ),
                )

                exp_row = conn.execute(
                    'SELECT * FROM experimentos WHERE usuario_id = ? AND uuid = ? LIMIT 1',
                    (user['id'], exp_uuid),
                ).fetchone()
                exp_db_id = exp_row['id']

                # Actualizar tablas relacionales hijas dentro de la misma transacción
                conn.execute('DELETE FROM experimento_sustancias WHERE experimento_id = ?', (exp_db_id,))
                conn.execute('DELETE FROM experimento_reacciones WHERE experimento_id = ?', (exp_db_id,))
                conn.execute('DELETE FROM bitacora_fichas WHERE experimento_id = ?', (exp_db_id,))
                conn.execute('DELETE FROM eventos_simulacion WHERE experimento_id = ?', (exp_db_id,))

                # 4a. Sustancias por recipiente
                for vid, vdata in vessels_dict.items():
                    if not isinstance(vdata, dict):
                        continue
                    comps = vdata.get('components') if isinstance(vdata.get('components'), list) else []
                    for c in comps:
                        if not isinstance(c, dict):
                            continue
                        sub_code = str(c.get('substanceId') or 'unknown')
                        sub_row = conn.execute(
                            'SELECT id FROM sustancias WHERE LOWER(codigo) = LOWER(?) LIMIT 1',
                            (sub_code,),
                        ).fetchone()
                        sub_db_id = sub_row['id'] if sub_row else None
                        conn.execute(
                            """
                            INSERT INTO experimento_sustancias (
                                experimento_id, recipiente_id, sustancia_codigo, sustancia_id,
                                nombre, formula, cantidad, unidad, moles, masa_g, volumen_ml, fase_fisica
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                            """,
                            (
                                exp_db_id,
                                str(vid),
                                sub_code,
                                sub_db_id,
                                str(c.get('nameEs') or sub_code),
                                str(c.get('formula') or sub_code),
                                float(c.get('amount') or 0),
                                str(c.get('unit') or 'mL'),
                                float(c.get('moles')) if c.get('moles') is not None else None,
                                float(c.get('addedMassG') or 0),
                                float(c.get('occupiedVolumeMl') or 0),
                                str(c.get('physicalPhase') or 'liquid'),
                            ),
                        )

                # 4b. Reacciones del experimento (reactionLog)
                rxn_log = envelope.get('reactionLog') if isinstance(envelope.get('reactionLog'), list) else []
                for rx in rxn_log:
                    if not isinstance(rx, dict):
                        continue
                    conn.execute(
                        """
                        INSERT INTO experimento_reacciones (
                            experimento_id, reaccion_uid, nombre, ecuacion, ecuacion_ionica,
                            tipo_resultado, delta_h, es_exotermica, descripcion, ocurrido_en
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            exp_db_id,
                            str(rx.get('id') or ''),
                            str(rx.get('name') or 'Reacción'),
                            str(rx.get('equation') or ''),
                            str(rx.get('netIonic') or ''),
                            str(rx.get('outcomeType') or 'reaction'),
                            str(rx.get('deltaH') or ''),
                            1 if rx.get('isExothermic', True) else 0,
                            str(rx.get('description') or ''),
                            ts,
                        ),
                    )

                # 4c. Fichas de la Bitácora (typewriterCards)
                tw_cards = envelope.get('typewriterCards') if isinstance(envelope.get('typewriterCards'), list) else []
                for idx, card in enumerate(tw_cards):
                    if not isinstance(card, dict):
                        continue
                    conn.execute(
                        """
                        INSERT INTO bitacora_fichas (
                            experimento_id, ficha_uid, titulo, texto,
                            reacciones_ids_json, ecuaciones_json, orden, creado_en
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            exp_db_id,
                            str(card.get('id') or f'twc_{idx + 1}'),
                            str(card.get('title') or f'Ficha #{idx + 1}'),
                            str(card.get('text') or ''),
                            json.dumps(card.get('reactionIds') or [], ensure_ascii=False),
                            json.dumps(card.get('reactionEquations') or [], ensure_ascii=False),
                            idx + 1,
                            ts,
                        ),
                    )

                # 4d. Observaciones / eventos de simulación
                obs_list = envelope.get('observations') if isinstance(envelope.get('observations'), list) else []
                for idx, obs in enumerate(obs_list):
                    obs_text = obs if isinstance(obs, str) else json.dumps(obs, ensure_ascii=False)
                    conn.execute(
                        """
                        INSERT INTO eventos_simulacion (experimento_id, tipo_evento, descripcion, orden)
                        VALUES (?, 'observacion', ?, ?)
                        """,
                        (exp_db_id, str(obs_text)[:500], idx + 1),
                    )

                conn.commit()
                refreshed = conn.execute('SELECT * FROM experimentos WHERE id = ?', (exp_db_id,)).fetchone()
                return self.send_json(201, {
                    'ok': True,
                    'data': enrich_experiment_from_db(conn, refreshed),
                })

            return self.send_json(404, {'ok': False, 'error': 'ENDPOINT_NOT_FOUND'})
        except Exception as exc:
            conn.rollback()
            return self.send_json(500, {'ok': False, 'error': 'SERVER_ERROR', 'message': str(exc)})
        finally:
            conn.close()

    def handle_api_put(self, route: str):
        body = self.read_json_body()
        conn = get_db_connection()
        try:
            if route.startswith('/api/pedagogia/cuestionarios/'):
                user = get_authenticated_user(conn, self.headers)
                target_key = unquote(route.split('/api/pedagogia/cuestionarios/', 1)[1]).strip()
                status, payload = _validate_and_save_teacher_quiz(conn, user, body, target_key)
                return self.send_json(status, payload)
            return self.send_json(404, {'ok': False, 'error': 'ENDPOINT_NOT_FOUND'})
        except Exception as exc:
            conn.rollback()
            return self.send_json(500, {'ok': False, 'error': 'SERVER_ERROR', 'message': str(exc)})
        finally:
            conn.close()

    def handle_api_delete(self, route: str):
        conn = get_db_connection()
        try:
            if route.startswith('/api/pedagogia/cuestionarios/'):
                user = get_authenticated_user(conn, self.headers)
                if not user:
                    return self.send_json(401, {'ok': False, 'error': 'AUTH_REQUIRED', 'message': 'Debes iniciar sesión.'})
                if user.get('rol') not in ('profesor', 'admin'):
                    return self.send_json(403, {
                        'ok': False,
                        'error': 'FORBIDDEN_ROLE',
                        'message': 'Solo los docentes pueden eliminar cuestionarios.',
                    })
                target_key = unquote(route.split('/api/pedagogia/cuestionarios/', 1)[1]).strip()
                cur = conn.execute(
                    'DELETE FROM cuestionarios_docente WHERE codigo = ? OR CAST(id AS TEXT) = ?',
                    (target_key, target_key),
                )
                conn.commit()
                return self.send_json(200, {'ok': True, 'deletedId': target_key, 'deletedCount': cur.rowcount})
            if route.startswith('/api/experimentos/'):
                user = get_authenticated_user(conn, self.headers)
                if not user:
                    return self.send_json(401, {
                        'ok': False,
                        'error': 'AUTH_REQUIRED',
                        'message': 'Debes iniciar sesión para eliminar experimentos de la base de datos.',
                    })
                exp_uuid = unquote(route.split('/api/experimentos/', 1)[1]).strip()
                cur = conn.execute(
                    'DELETE FROM experimentos WHERE usuario_id = ? AND uuid = ?',
                    (user['id'], exp_uuid),
                )
                conn.commit()
                return self.send_json(200, {
                    'ok': True,
                    'deletedUuid': exp_uuid,
                    'deletedCount': cur.rowcount,
                })
            return self.send_json(404, {'ok': False, 'error': 'ENDPOINT_NOT_FOUND'})
        except Exception as exc:
            conn.rollback()
            return self.send_json(500, {'ok': False, 'error': 'SERVER_ERROR', 'message': str(exc)})
        finally:
            conn.close()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        super().end_headers()


if __name__ == '__main__':
    ensure_database_initialized()
    with ThreadingDevServer(('127.0.0.1', PORT), LabQuestRequestHandler) as httpd:
        print(f'ScienceTIC servidor activo en: http://127.0.0.1:{PORT}/index.html')
        print(f'API REST SQLite activa en:     http://127.0.0.1:{PORT}/api/health')
        print(f'Runner de pruebas disponible:  http://127.0.0.1:{PORT}/tests.html')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('\nServidor detenido.')

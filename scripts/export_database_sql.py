#!/usr/bin/env python3
"""
ScienceTIC 2.5D — Generador y Exportador de Respaldo Relacional SQL
Aplica las migraciones SQLite locales, ejecuta scripts/seed-database.js y genera
database/schema_y_datos.sql (PostgreSQL 14+ DDL + registros reales iniciales sin datos personales).
Uso: python scripts/export_database_sql.py
"""

from datetime import datetime, timezone
import json
import sqlite3
import subprocess
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent
SQLITE_DB = ROOT / 'server' / 'db' / 'sciencetic.sqlite'
SQLITE_SCHEMA = ROOT / 'server' / 'db' / 'migrations' / 'sqlite' / '001_sciencetic_schema.sql'
PG_MIGRATIONS = [
    ROOT / 'server' / 'db' / 'migrations' / '001_init_sciencetic_schema.sql',
    ROOT / 'server' / 'db' / 'migrations' / '003_modulo_pedagogico.sql',
    ROOT / 'server' / 'db' / 'migrations' / '004_cuestionarios_docente.sql',
]
SEED_SCRIPT = ROOT / 'scripts' / 'seed-database.js'
OUT_SQL = ROOT / 'database' / 'schema_y_datos.sql'


def sql_lit(val) -> str:
    if val is None:
        return 'NULL'
    if isinstance(val, bool):
        return 'TRUE' if val else 'FALSE'
    if isinstance(val, (int, float)):
        return str(val)
    text = str(val).replace("'", "''")
    return f"'{text}'"


def jsonb_lit(raw_json, default_str='{}') -> str:
    if raw_json is None or raw_json == '':
        raw_str = default_str
    elif isinstance(raw_json, str):
        try:
            json.loads(raw_json)
            raw_str = raw_json
        except Exception:
            raw_str = default_str
    else:
        raw_str = json.dumps(raw_json, ensure_ascii=False)
    return f"{sql_lit(raw_str)}::jsonb"


def _clean_pg_body(text: str) -> str:
    """Extrae solo sentencias de 003_modulo_pedagogico.sql evitando bloque schema_migrations redundante."""
    out = []
    skip_sm = False
    for line in text.splitlines():
        st = line.strip()
        if st in ('BEGIN;', 'COMMIT;'):
            continue
        if st.startswith('CREATE TABLE IF NOT EXISTS schema_migrations'):
            skip_sm = True
            continue
        if skip_sm:
            if st == ');':
                skip_sm = False
            continue
        out.append(line)
    return '\n'.join(out)


def build_ddl_clean() -> str:
    lines = [
        '-- =============================================================================',
        '-- ScienceTIC 2.5D — Respaldo Integral de Esquema y Datos Iniciales',
        '-- Dialecto: PostgreSQL 14+ (esquema vivo equivalente en SQLite 3: server/db/sciencetic.sqlite)',
        f'-- Generado automáticamente el: {datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}',
        '-- Incluye: Catálogo IUPAC/Químico, Auth con Roles, Experimentos, Bitácora y Módulo Pedagógico.',
        '-- Nota de privacidad: Exporta únicamente cuentas demo institucionales (sin datos personales).',
        '-- =============================================================================',
        '',
        'BEGIN;',
        '',
        'CREATE EXTENSION IF NOT EXISTS "uuid-ossp";',
        '',
        'CREATE TABLE IF NOT EXISTS schema_migrations (',
        '    version     VARCHAR(60) PRIMARY KEY,',
        "    description TEXT NOT NULL DEFAULT '',",
        '    applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()',
        ');',
        '',
    ]

    ddl_001 = PG_MIGRATIONS[0].read_text(encoding='utf-8')
    for raw_line in ddl_001.splitlines():
        st = raw_line.strip()
        if st in ('BEGIN;', 'COMMIT;', 'CREATE EXTENSION IF NOT EXISTS "uuid-ossp";'):
            continue
        lines.append(raw_line)

    lines.extend([
        '',
        '-- ------------------------------------------------------------------------------',
        '-- 18. TABLA: sesiones (Tokens SHA-256 de acceso por usuario)',
        '-- ------------------------------------------------------------------------------',
        'CREATE TABLE IF NOT EXISTS sesiones (',
        '    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
        '    usuario_id  BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,',
        '    token_hash  VARCHAR(128) NOT NULL UNIQUE,',
        '    ip_origen   VARCHAR(64),',
        '    user_agent  TEXT,',
        '    expira_en   TIMESTAMPTZ NOT NULL,',
        '    creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW()',
        ');',
        'CREATE INDEX IF NOT EXISTS idx_sesiones_token ON sesiones (token_hash);',
        'CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones (usuario_id);',
        '',
        'ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS ultimo_acceso_en TIMESTAMPTZ;',
        "ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb;",
        "ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS recipiente_activo VARCHAR(60) NOT NULL DEFAULT 'beaker_250';",
        'ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS version_esquema VARCHAR(30);',
        'ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS version_motor VARCHAR(40);',
        'ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS version_catalogo VARCHAR(30);',
        'ALTER TABLE experimentos ADD COLUMN IF NOT EXISTS version_reglas VARCHAR(30);',
        'ALTER TABLE experimentos ALTER COLUMN ph_actual DROP NOT NULL;',
        '',
        'CREATE TABLE IF NOT EXISTS experimento_reacciones (',
        '    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
        '    experimento_id  BIGINT NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,',
        '    reaccion_uid    VARCHAR(80),',
        '    nombre          VARCHAR(180) NOT NULL,',
        '    ecuacion        VARCHAR(250) NOT NULL,',
        '    ecuacion_ionica VARCHAR(250),',
        "    tipo_resultado  VARCHAR(60) DEFAULT 'reaction',",
        '    delta_h         VARCHAR(50),',
        '    es_exotermica   BOOLEAN NOT NULL DEFAULT TRUE,',
        '    descripcion     TEXT,',
        '    ocurrido_en     TIMESTAMPTZ NOT NULL DEFAULT NOW()',
        ');',
        'CREATE INDEX IF NOT EXISTS idx_exp_rxn_exp ON experimento_reacciones (experimento_id);',
        '',
        'CREATE TABLE IF NOT EXISTS bitacora_fichas (',
        '    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
        '    experimento_id      BIGINT NOT NULL REFERENCES experimentos(id) ON DELETE CASCADE,',
        '    usuario_id          BIGINT REFERENCES usuarios(id) ON DELETE CASCADE,',
        '    ficha_uid           VARCHAR(80) NOT NULL,',
        '    orden               INT NOT NULL DEFAULT 1,',
        '    titulo              VARCHAR(200) NOT NULL,',
        "    texto               TEXT NOT NULL DEFAULT '',",
        "    reacciones_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,",
        "    ecuaciones_json     JSONB NOT NULL DEFAULT '[]'::jsonb,",
        '    verificada          BOOLEAN NOT NULL DEFAULT TRUE,',
        '    creado_en           TIMESTAMPTZ NOT NULL DEFAULT NOW()',
        ');',
        'CREATE INDEX IF NOT EXISTS idx_bitacora_exp ON bitacora_fichas (experimento_id, orden);',
        '',
        "INSERT INTO schema_migrations (version, description) VALUES ('001', 'Esquema inicial ScienceTIC 17 tablas') ON CONFLICT (version) DO NOTHING;",
        "INSERT INTO schema_migrations (version, description) VALUES ('002', 'Autenticación, sesiones, reacciones de experimento y bitácora') ON CONFLICT (version) DO NOTHING;",
        '',
        _clean_pg_body(PG_MIGRATIONS[1].read_text(encoding='utf-8')),
        '',
        _clean_pg_body(PG_MIGRATIONS[2].read_text(encoding='utf-8')),
    ])
    return '\n'.join(lines) + '\n'


def build_seed_inserts(conn: sqlite3.Connection) -> str:
    conn.row_factory = sqlite3.Row
    out = [
        '',
        '-- =============================================================================',
        '-- DATOS INICIALES Y REGISTROS DE PRUEBA (Exportados desde server/db/sciencetic.sqlite)',
        '-- =============================================================================',
        '',
        '-- 1. Cuentas de prueba para sustentación (estudiante_demo / docente_demo)',
    ]

    demo_emails = ('estudiante_demo@sciencetic.local', 'docente_demo@sciencetic.local')
    users = conn.execute(
        "SELECT id, nombre, email, password_hash, rol, activo, creado_en, actualizado_en "
        "FROM usuarios WHERE LOWER(email) IN (?, ?) ORDER BY id ASC",
        demo_emails,
    ).fetchall()

    for u in users:
        out.append(
            "INSERT INTO usuarios (nombre, email, password_hash, rol, activo, creado_en, actualizado_en) "
            f"VALUES ({sql_lit(u['nombre'])}, {sql_lit(u['email'])}, {sql_lit(u['password_hash'])}, "
            f"{sql_lit(u['rol'])}, {sql_lit(bool(u['activo']))}, {sql_lit(u['creado_en'])}::timestamptz, "
            f"{sql_lit(u['actualizado_en'])}::timestamptz) ON CONFLICT (email) DO NOTHING;"
        )

    out.append('')
    out.append('-- 2. Elementos químicos IUPAC (118)')
    for e in conn.execute('SELECT * FROM elementos_quimicos ORDER BY numero_atomico ASC').fetchall():
        estado = e['estado_estandar'] if e['estado_estandar'] in ('solido', 'liquido', 'gas', 'desconocido') else 'desconocido'
        out.append(
            "INSERT INTO elementos_quimicos (simbolo, nombre, numero_atomico, masa_atomica, grupo, periodo, categoria, "
            "estado_estandar, color_hex, reactividad, color_llama_hex, nombre_llama, columna_tabla, fila_tabla, fuente_datos) "
            f"VALUES ({sql_lit(e['simbolo'])}, {sql_lit(e['nombre'])}, {e['numero_atomico']}, {e['masa_atomica']}, "
            f"{sql_lit(e['grupo'])}, {e['periodo'] or 1}, {sql_lit(e['categoria'] or 'otros')}, {sql_lit(estado)}, "
            f"{sql_lit(e['color_hex'])}, {max(0, min(5, int(e['reactividad'] or 0)))}, {sql_lit(e['color_llama_hex'])}, "
            f"{sql_lit(e['nombre_llama'])}, {sql_lit(e['columna_tabla'])}, {sql_lit(e['fila_tabla'])}, "
            f"{sql_lit(e['fuente_datos'] or 'IUPAC / CIAAW 2021')}) ON CONFLICT (simbolo) DO NOTHING;"
        )

    out.append('')
    out.append('-- 3. Catálogo maestro de sustancias (203)')
    for s in conn.execute('SELECT * FROM sustancias ORDER BY id ASC').fetchall():
        estado = s['estado'] if s['estado'] in ('solido', 'liquido', 'gas', 'disolucion', 'plasma') else 'liquido'
        grupo = s['grupo'] if s['grupo'] in ('acidos', 'bases', 'sales', 'metales', 'oxidos', 'organicos', 'indicadores', 'otros') else 'otros'
        ph_val = s['ph_estandar']
        if ph_val is not None and (ph_val < -2 or ph_val > 16):
            ph_val = None
        masa = s['masa_molar'] if (s['masa_molar'] is not None and s['masa_molar'] > 0) else 18.015
        out.append(
            "INSERT INTO sustancias (codigo, nombre, formula, masa_molar, estado, color, color_acuoso, ph_estandar, grupo, "
            "color_llama_hex, nombre_llama, descripcion, receta_sintesis, etiquetas) "
            f"VALUES ({sql_lit(s['codigo'])}, {sql_lit(s['nombre'])}, {sql_lit(s['formula'])}, {masa}, "
            f"{sql_lit(estado)}, {sql_lit(s['color'])}, {sql_lit(s['color_acuoso'])}, {sql_lit(ph_val)}, {sql_lit(grupo)}, "
            f"{sql_lit(s['color_llama_hex'])}, {sql_lit(s['nombre_llama'])}, {sql_lit(s['descripcion'])}, "
            f"{jsonb_lit(s['receta_sintesis'], '{}')}, {jsonb_lit(s['etiquetas'], '[]')}) ON CONFLICT (codigo) DO NOTHING;"
        )

    out.append('')
    out.append('-- 4. Composición atómica (M:N sustancias <-> elementos)')
    comp_rows = conn.execute(
        """
        SELECT s.codigo AS scod, e.simbolo AS esim, cs.cantidad_atomica AS qty
        FROM composicion_sustancias cs
        JOIN sustancias s ON s.id = cs.sustancia_id
        JOIN elementos_quimicos e ON e.id = cs.elemento_id
        ORDER BY cs.sustancia_id ASC, cs.elemento_id ASC
        """
    ).fetchall()
    for c in comp_rows:
        out.append(
            "INSERT INTO composicion_sustancias (sustancia_id, elemento_id, cantidad_atomica) "
            f"SELECT s.id, e.id, {int(c['qty'])} FROM sustancias s, elementos_quimicos e "
            f"WHERE s.codigo = {sql_lit(c['scod'])} AND e.simbolo = {sql_lit(c['esim'])} "
            "ON CONFLICT (sustancia_id, elemento_id) DO NOTHING;"
        )

    out.append('')
    out.append('-- 5. Reacciones químicas deterministas')
    valid_rxn_types = ('neutralizacion', 'precipitacion', 'redox', 'combustion', 'descomposicion', 'sintesis', 'complejo', 'gas', 'acido_carbonato', 'otra')
    for r in conn.execute('SELECT * FROM reacciones ORDER BY id ASC').fetchall():
        rtype = r['tipo'] if r['tipo'] in valid_rxn_types else 'otra'
        out.append(
            "INSERT INTO reacciones (codigo, nombre, ecuacion_texto, tipo, descripcion, temperatura_min_c, delta_h_kj, es_explosiva, prioridad) "
            f"VALUES ({sql_lit(r['codigo'])}, {sql_lit(r['nombre'])}, {sql_lit(r['ecuacion_texto'])}, {sql_lit(rtype)}, "
            f"{sql_lit(r['descripcion'])}, {r['temperatura_min_c'] if r['temperatura_min_c'] is not None else -273.15}, "
            f"{sql_lit(r['delta_h_kj'])}, {sql_lit(bool(r['es_explosiva']))}, {int(r['prioridad'] or 50)}) ON CONFLICT (codigo) DO NOTHING;"
        )

    out.append('')
    out.append('-- 6. Bioquímica y Assets 2.5D')
    for mb in conn.execute('SELECT * FROM moleculas_biologicas ORDER BY id ASC').fetchall():
        out.append(
            "INSERT INTO moleculas_biologicas (codigo, nombre, clase, formula_quimica, funcion_biologica, descripcion) "
            f"VALUES ({sql_lit(mb['codigo'])}, {sql_lit(mb['nombre'])}, {sql_lit(mb['clase'])}, {sql_lit(mb['formula_quimica'])}, "
            f"{sql_lit(mb['funcion_biologica'])}, {sql_lit(mb['descripcion'])}) ON CONFLICT (codigo) DO NOTHING;"
        )
    for eb in conn.execute('SELECT * FROM estructuras_biologicas ORDER BY id ASC').fetchall():
        tc = eb['tipo_celula'] if eb['tipo_celula'] in ('animal', 'vegetal', 'procariota', 'ambas', 'universal') else 'ambas'
        out.append(
            "INSERT INTO estructuras_biologicas (codigo, nombre, tipo, tipo_celula, funcion, descripcion) "
            f"VALUES ({sql_lit(eb['codigo'])}, {sql_lit(eb['nombre'])}, {sql_lit(eb['tipo'])}, {sql_lit(tc)}, "
            f"{sql_lit(eb['funcion'])}, {sql_lit(eb['descripcion'])}) ON CONFLICT (codigo) DO NOTHING;"
        )
    for pb in conn.execute('SELECT * FROM procesos_biologicos ORDER BY id ASC').fetchall():
        out.append(
            "INSERT INTO procesos_biologicos (codigo, nombre, descripcion, ubicacion_celular, balance_energetico_atp) "
            f"VALUES ({sql_lit(pb['codigo'])}, {sql_lit(pb['nombre'])}, {sql_lit(pb['descripcion'])}, "
            f"{sql_lit(pb['ubicacion_celular'])}, {sql_lit(pb['balance_energetico_atp'])}) ON CONFLICT (codigo) DO NOTHING;"
        )
    valid_asset_types = ('sprite', 'spritesheet', 'modelo_3d', 'textura', 'audio', 'animacion', 'miniatura', 'icono', 'svg')
    for a in conn.execute('SELECT * FROM assets ORDER BY id ASC').fetchall():
        atipo = a['tipo'] if a['tipo'] in valid_asset_types else 'svg'
        out.append(
            "INSERT INTO assets (codigo, nombre, tipo, ruta, formato, licencia, autor, version, notas) "
            f"VALUES ({sql_lit(a['codigo'])}, {sql_lit(a['nombre'])}, {sql_lit(atipo)}, {sql_lit(a['ruta'])}, "
            f"{sql_lit(a['formato'])}, {sql_lit(a['licencia'])}, {sql_lit(a['autor'])}, {sql_lit(a['version'])}, {sql_lit(a['notas'])}) "
            "ON CONFLICT (codigo) DO NOTHING;"
        )

    out.append('')
    out.append('-- 7. Módulos pedagógicos y actividades evaluativas')
    for mp in conn.execute('SELECT * FROM modulos_pedagogicos ORDER BY orden ASC').fetchall():
        out.append(
            "INSERT INTO modulos_pedagogicos (codigo, orden, nivel_dificultad, titulo, enfoque_pedagogico, objetivos_json, contenidos_json, ruta_practica, activo) "
            f"VALUES ({sql_lit(mp['codigo'])}, {int(mp['orden'])}, {sql_lit(mp['nivel_dificultad'])}, {sql_lit(mp['titulo'])}, "
            f"{sql_lit(mp['enfoque_pedagogico'])}, {jsonb_lit(mp['objetivos_json'], '[]')}, {jsonb_lit(mp['contenidos_json'], '[]')}, "
            f"{sql_lit(mp['ruta_practica'])}, {sql_lit(bool(mp['activo']))}) ON CONFLICT (codigo) DO NOTHING;"
        )

    act_rows = conn.execute(
        """
        SELECT a.*, m.codigo AS mod_codigo
        FROM actividades_evaluativas a
        JOIN modulos_pedagogicos m ON m.id = a.modulo_id
        ORDER BY a.id ASC
        """
    ).fetchall()
    for a in act_rows:
        out.append(
            "INSERT INTO actividades_evaluativas (modulo_id, codigo, tipo, titulo, puntaje_maximo, nota_aprobacion, dificultad, config_json) "
            f"SELECT m.id, {sql_lit(a['codigo'])}, {sql_lit(a['tipo'])}, {sql_lit(a['titulo'])}, {a['puntaje_maximo']}, "
            f"{a['nota_aprobacion']}, {sql_lit(a['dificultad'])}, {jsonb_lit(a['config_json'], '{}')} "
            f"FROM modulos_pedagogicos m WHERE m.codigo = {sql_lit(a['mod_codigo'])} ON CONFLICT (codigo) DO NOTHING;"
        )

    out.append('')
    out.append('-- 8. Experimento de prueba e intentos iniciales para estudiante_demo')
    exp_rows = conn.execute(
        """
        SELECT e.*, u.email AS uemail
        FROM experimentos e
        JOIN usuarios u ON u.id = e.usuario_id
        WHERE LOWER(u.email) IN (?, ?)
        ORDER BY e.id ASC
        """,
        demo_emails,
    ).fetchall()
    for ex in exp_rows:
        estado = ex['estado'] if ex['estado'] in ('activo', 'guardado', 'archivado', 'corrupted') else 'guardado'
        out.append(
            "INSERT INTO experimentos (uuid, usuario_id, titulo, tipo, estado, recipiente_activo, temperatura_c, volumen_total_ml, ph_actual, "
            "version_esquema, version_motor, version_catalogo, version_reglas, snapshot_json, creado_en, actualizado_en) "
            f"SELECT {sql_lit(ex['uuid'])}, u.id, {sql_lit(ex['titulo'])}, {sql_lit(ex['tipo'])}, {sql_lit(estado)}, "
            f"{sql_lit(ex['recipiente_activo'] or 'beaker_250')}, {ex['temperatura_c'] or 20.0}, {ex['volumen_total_ml'] or 0.0}, "
            f"{sql_lit(ex['ph_actual'])}, {sql_lit(ex['version_esquema'])}, {sql_lit(ex['version_motor'])}, "
            f"{sql_lit(ex['version_catalogo'])}, {sql_lit(ex['version_reglas'])}, {jsonb_lit(ex['snapshot_json'], '{}')}, "
            f"{sql_lit(ex['creado_en'])}::timestamptz, {sql_lit(ex['actualizado_en'])}::timestamptz "
            f"FROM usuarios u WHERE LOWER(u.email) = LOWER({sql_lit(ex['uemail'])}) ON CONFLICT (uuid) DO NOTHING;"
        )

    att_rows = conn.execute(
        """
        SELECT i.*, u.email AS uemail
        FROM intentos_actividad i
        JOIN usuarios u ON u.id = i.usuario_id
        WHERE LOWER(u.email) IN (?, ?)
        ORDER BY i.id ASC
        """,
        demo_emails,
    ).fetchall()
    for it in att_rows:
        out.append(
            "INSERT INTO intentos_actividad (usuario_id, actividad_id, actividad_codigo, modulo_codigo, puntaje_obtenido, puntaje_maximo, "
            "porcentaje, calificacion_escala_5, aprobado, retroalimentacion, respuestas_json, duracion_seg, creado_en) "
            f"SELECT u.id, (SELECT a.id FROM actividades_evaluativas a WHERE a.codigo = {sql_lit(it['actividad_codigo'])} LIMIT 1), "
            f"{sql_lit(it['actividad_codigo'])}, {sql_lit(it['modulo_codigo'])}, {it['puntaje_obtenido']}, {it['puntaje_maximo']}, "
            f"{it['porcentaje']}, {it['calificacion_escala_5']}, {sql_lit(bool(it['aprobado']))}, {sql_lit(it['retroalimentacion'])}, "
            f"{jsonb_lit(it['respuestas_json'], '{}')}, {int(it['duracion_seg'] or 0)}, {sql_lit(it['creado_en'])}::timestamptz "
            f"FROM usuarios u WHERE LOWER(u.email) = LOWER({sql_lit(it['uemail'])});"
        )

    out.append('')
    out.append('-- 9. Cuestionarios creados por docentes con preguntas e imágenes')
    quiz_rows = conn.execute(
        """
        SELECT q.*, u.email AS uemail
        FROM cuestionarios_docente q
        JOIN usuarios u ON u.id = q.creado_por_usuario_id
        WHERE LOWER(u.email) IN (?, ?)
        ORDER BY q.id ASC
        """,
        demo_emails,
    ).fetchall()
    for qz in quiz_rows:
        out.append(
            "INSERT INTO cuestionarios_docente (codigo, titulo, descripcion, modulo_codigo, actividad_codigo, creado_por_usuario_id, publicado, creado_en, actualizado_en) "
            f"SELECT {sql_lit(qz['codigo'])}, {sql_lit(qz['titulo'])}, {sql_lit(qz['descripcion'])}, {sql_lit(qz['modulo_codigo'])}, "
            f"{sql_lit(qz['actividad_codigo'])}, u.id, {sql_lit(bool(qz['publicado']))}, {sql_lit(qz['creado_en'])}::timestamptz, {sql_lit(qz['actualizado_en'])}::timestamptz "
            f"FROM usuarios u WHERE LOWER(u.email) = LOWER({sql_lit(qz['uemail'])}) ON CONFLICT (codigo) DO NOTHING;"
        )
        pq_rows = conn.execute(
            'SELECT * FROM cuestionario_preguntas WHERE cuestionario_id = ? ORDER BY orden ASC, id ASC',
            (qz['id'],),
        ).fetchall()
        for pq in pq_rows:
            out.append(
                "INSERT INTO cuestionario_preguntas (cuestionario_id, orden, enunciado, imagen_url, imagen_alt, opciones_json, opcion_correcta, retro_correcta, retro_incorrecta) "
                f"SELECT q.id, {int(pq['orden'] or 1)}, {sql_lit(pq['enunciado'])}, {sql_lit(pq['imagen_url'] or '')}, {sql_lit(pq['imagen_alt'] or '')}, "
                f"{jsonb_lit(pq['opciones_json'], '[]')}, {sql_lit(pq['opcion_correcta'])}, {sql_lit(pq['retro_correcta'] or '')}, {sql_lit(pq['retro_incorrecta'] or '')} "
                f"FROM cuestionarios_docente q WHERE q.codigo = {sql_lit(qz['codigo'])};"
            )

    out.extend([
        '',
        'COMMIT;',
    ])
    return '\n'.join(out) + '\n'


def main() -> int:
    # 1. Garantizar que el esquema SQLite local incluya tablas nuevas antes del seeding
    SQLITE_DB.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(SQLITE_DB))
    conn.executescript(SQLITE_SCHEMA.read_text(encoding='utf-8'))
    conn.commit()
    conn.close()

    # 2. Ejecutar seed idempotente (118 elementos, 203 sustancias, reacciones, usuarios demo y pedagogía)
    subprocess.run(['node', str(SEED_SCRIPT)], cwd=str(ROOT), check=True)

    # 3. Exportar PostgreSQL 14+ DDL + registros reales hacia database/schema_y_datos.sql
    conn = sqlite3.connect(str(SQLITE_DB))
    try:
        sql_content = build_ddl_clean() + build_seed_inserts(conn)
    finally:
        conn.close()

    OUT_SQL.parent.mkdir(parents=True, exist_ok=True)
    OUT_SQL.write_text(sql_content, encoding='utf-8')
    print(f'[ScienceTIC Export] Archivo generado: {OUT_SQL} ({OUT_SQL.stat().st_size} bytes)')
    return 0


if __name__ == '__main__':
    sys.exit(main())

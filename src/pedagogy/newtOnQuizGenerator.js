/**
 * ScienceTIC 2.5D — Motor Pedagógico de Generación de Preguntas con IA (Newt-ON)
 * Módulo ES puro (sin dependencias DOM) reutilizable desde el cliente API y pruebas unitarias.
 * Genera preguntas de opción múltiple (4 opciones) científicamente verificadas usando el catálogo
 * maestro (203 sustancias, 118 elementos IUPAC, curvas S(T) y reglas estequiométricas).
 */

import {
  MASTER_SUBSTANCES_200,
  ELEMENTS_LIST,
  REACTION_DATABASE,
  getSolubilityLimitGPer100Ml,
  getSoluteSolubilityProfile
} from '../chemistry/index.js';
import { PEDAGOGY_MODULES } from './pedagogyData.js';

export const BUILTIN_LAB_DIAGRAMS = Object.freeze({
  ph_scale: Object.freeze({
    url: './assets/images/textures/diagram_ph_universal_scale.svg',
    alt: 'Escala universal de pH (0 a 14) y viraje cromático de indicadores'
  }),
  flame_spectra: Object.freeze({
    url: './assets/images/textures/diagram_flame_spectra_guide.svg',
    alt: 'Guía espectral de colores a la llama para cationes metálicos'
  }),
  beaker_250: Object.freeze({
    url: './assets/images/instruments/inst_beaker_250ml_empty.svg',
    alt: 'Vaso de precipitados graduado de 250 mL para ensayos y agitación'
  }),
  erlenmeyer_150: Object.freeze({
    url: './assets/images/instruments/inst_erlenmeyer_flask_250ml.svg',
    alt: 'Matraz Erlenmeyer cónico utilizado en titulaciones ácido-base'
  })
});

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (ch) => String('0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(ch)]))
    .toLowerCase()
    .trim();
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveImageMeta(hintOrUrl, includeImage) {
  if (!includeImage) return { imagen_url: '', imagen_alt: '' };
  const raw = String(hintOrUrl || '').trim();
  if (!raw) return { imagen_url: '', imagen_alt: '' };
  const key = raw.toLowerCase();
  if (BUILTIN_LAB_DIAGRAMS[key]) {
    return {
      imagen_url: BUILTIN_LAB_DIAGRAMS[key].url,
      imagen_alt: BUILTIN_LAB_DIAGRAMS[key].alt
    };
  }
  if (
    raw.startsWith('./assets/') ||
    raw.startsWith('data:image/') ||
    /^https?:\/\//i.test(raw)
  ) {
    return { imagen_url: raw, imagen_alt: 'Diagrama científico de apoyo Newt-ON' };
  }
  return { imagen_url: '', imagen_alt: '' };
}

/**
 * Valida y normaliza una lista de preguntas devueltas por Gemini IA o por el motor químico local.
 */
function cleanPlainChemTex(str) {
  const subMap = '₀₁₂₃₄₅₆₇₈₉';
  return String(str || '')
    .replace(/\$([^$]+)\$/g, (_, inner) =>
      inner.replace(/_\{?(\d+)\}?/g, (_m, d) => d.replace(/\d/g, (ch) => subMap[Number(ch)])).replace(/\^/g, '')
    )
    .replace(/\$/g, '')
    .trim();
}

export function sanitizeGeneratedQuestions(rawList, includeImage = true) {
  if (!Array.isArray(rawList)) return [];
  const optionIds = ['a', 'b', 'c', 'd'];

  return rawList
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const enunciado = cleanPlainChemTex(item.enunciado || item.question || '');
      if (enunciado.length < 6) return null;

      const rawOpts = Array.isArray(item.opciones || item.options)
        ? (item.opciones || item.options)
        : [];
      const seenLabels = new Set();
      const opts = [];

      for (let i = 0; i < rawOpts.length && opts.length < 4; i++) {
        const entry = rawOpts[i];
        const rawLbl = typeof entry === 'string'
          ? entry
          : String(entry?.label || entry?.text || '');
        const label = cleanPlainChemTex(rawLbl);
        if (!label) continue;
        const normLbl = label.toLowerCase();
        if (seenLabels.has(normLbl)) continue;
        seenLabels.add(normLbl);
        const rawId = typeof entry === 'object' ? String(entry?.id || '').toLowerCase() : '';
        opts.push({
          id: optionIds.includes(rawId) ? rawId : optionIds[opts.length],
          label
        });
      }

      // Re-indexar ids secuenciales a..d para consistencia en radio buttons
      const normalizedOpts = opts.map((o, oIdx) => ({
        id: optionIds[oIdx],
        label: o.label
      }));
      if (normalizedOpts.length < 2) return null;

      // Rellenar hasta 4 opciones solo si vinieron 2 o 3 desde IA externa
      const fillerPool = [
        'Ninguna de las afirmaciones anteriores describe el fenómeno.',
        'La mezcla permanece completamente inerte en cualquier condición.',
        'La masa total disminuye al liberarse calor del recipiente cerrado.'
      ];
      let fIdx = 0;
      while (normalizedOpts.length < 4 && fIdx < fillerPool.length) {
        const candidate = fillerPool[fIdx++];
        if (!seenLabels.has(candidate.toLowerCase())) {
          normalizedOpts.push({ id: optionIds[normalizedOpts.length], label: candidate });
        }
      }

      const rawCorrect = String(item.opcion_correcta || item.correctOption || 'a').toLowerCase().trim();
      const validCorrect = normalizedOpts.some((o) => o.id === rawCorrect) ? rawCorrect : 'a';

      const imgResolved = resolveImageMeta(
        item.imagen_url || item.imagen_sugerida || item.suggestedImage || '',
        includeImage
      );
      const imgAlt = includeImage
        ? String(item.imagen_alt || imgResolved.imagen_alt || '').trim()
        : '';

      return {
        id: String(item.id || `newt_${Date.now()}_${idx + 1}_${Math.random().toString(36).slice(2, 5)}`),
        enunciado,
        imagen_url: imgResolved.imagen_url,
        imagen_alt: imgAlt,
        opciones: normalizedOpts,
        opcion_correcta: validCorrect,
        retro_correcta: String(
          item.retro_correcta || item.feedbackCorrect || '¡Excelente razonamiento! Coincide con la evidencia del laboratorio.'
        ).trim(),
        retro_incorrecta: String(
          item.retro_incorrecta || item.feedbackIncorrect || 'Repasa las variables del experimento (temperatura, pH o estequiometría) e inténtalo de nuevo.'
        ).trim()
      };
    })
    .filter(Boolean);
}

function findMentionedSubstances(normTopic) {
  const spanishStop = new Set(['a', 'e', 'o', 'u', 'y', 'c', 'h', 'n', 's', 'p', 'k', 'i', 'f', 'b', 'la', 'el', 'en', 'de', 'un', 'al', 'se', 'no', 'si']);
  const matches = [];
  for (const sub of MASTER_SUBSTANCES_200) {
    const nName = normalizeText(sub.nameEs || sub.name);
    const nFormula = normalizeText(sub.id);
    let hit = false;
    if (nName.length >= 3 && normTopic.includes(nName)) hit = true;
    if (!hit && nFormula.length >= 2 && !spanishStop.has(nFormula)) {
      const re = new RegExp(`(^|[^a-z0-9])${escapeRegex(nFormula)}([^a-z0-9]|$)`, 'i');
      if (re.test(normTopic)) hit = true;
    }
    if (hit) matches.push(sub);
  }
  return matches.slice(0, 6);
}

function findMentionedElements(normTopic) {
  const hits = [];
  for (const el of ELEMENTS_LIST) {
    const nName = normalizeText(el.name);
    const sym = String(el.symbol || '').toLowerCase();
    if (nName.length >= 3 && normTopic.includes(nName)) {
      hits.push(el);
    } else if (sym.length >= 2) {
      const re = new RegExp(`(^|[^a-z0-9])${escapeRegex(sym)}([^a-z0-9]|$)`, 'i');
      if (re.test(normTopic)) hits.push(el);
    }
  }
  return hits.slice(0, 6);
}

function findMentionedReactions(normTopic, matchedSubs, matchedEls) {
  const ids = new Set([
    ...matchedSubs.map((s) => normalizeText(s.id)),
    ...matchedEls.map((e) => normalizeText(e.symbol))
  ]);
  const ranked = [];
  for (const rxn of REACTION_DATABASE) {
    const rList = (rxn.reactants || []).map((r) => normalizeText(typeof r === 'string' ? r : (r.id || r.substanceId)));
    const textBlob = normalizeText(`${rxn.name || ''} ${rxn.type || ''} ${rxn.equation || ''} ${rxn.desc || ''}`);
    let score = 0;
    for (const r of rList) {
      if (ids.has(r)) score += 3;
    }
    if (normTopic.length >= 4 && textBlob.includes(normTopic)) score += 4;
    if (normTopic.includes('elefante') && rxn.specialEffect === 'elephant_toothpaste') score += 5;
    if (normTopic.includes('termocrom') && rxn.specialEffect === 'cobalt_thermochromism') score += 5;
    if (normTopic.includes('nitroglicerina') && rxn.id.includes('nitro')) score += 5;
    if (normTopic.includes('lluvia de oro') && rxn.id.includes('pb')) score += 5;
    if (normTopic.includes('azul de prusia') && rxn.specialEffect === 'prussian_blue') score += 5;
    if (normTopic.includes('sangre artificial') && rxn.specialEffect === 'artificial_blood') score += 5;
    if (normTopic.includes('sublimacion') && rxn.specialEffect === 'sublimation_violet') score += 5;
    if (normTopic.includes('botella azul') && rxn.specialEffect === 'blue_bottle') score += 5;
    if (normTopic.includes('termita') && rxn.specialEffect === 'thermite') score += 5;
    if (score > 0) ranked.push({ score, rxn });
  }
  ranked.sort((a, b) => b.score - a.score);
  return ranked.map((x) => x.rxn).slice(0, 5);
}

function makeSolubilityQuestion(subId, label, difficulty, includeImage) {
  const s20 = getSolubilityLimitGPer100Ml(subId, 20);
  const s80 = getSolubilityLimitGPer100Ml(subId, 80);
  const prof = getSoluteSolubilityProfile(subId, 20);
  if (s20 == null || s80 == null || prof?.curveType === 'insoluble_ksp') return null;

  const rises = s80 > s20 + 2;
  const colorHint = prof?.solutionTintHex
    ? `Además, al hidratarse tiñe el agua gradualmente hacia su tono característico.`
    : '';
  const quantTag = difficulty === 'avanzado'
    ? ` (S(20 °C) = ${s20.toFixed(1)} g/100 mL → S(80 °C) = ${s80.toFixed(1)} g/100 mL)`
    : '';

  if (rises) {
    return {
      enunciado: `En 100 mL de agua tienes una disolución de ${label} con cristales sin disolver en el fondo a 20 °C${quantTag}. Si enciendes el agitador magnético y calientas gradualmente a 80 °C, ¿qué ocurre?`,
      imagen_sugerida: includeImage ? 'beaker_250' : '',
      opciones: [
        {
          id: 'a',
          label: 'Los granos orbitan en el vórtice del agitador y se disuelven al aumentar S(T) con la temperatura.'
        },
        {
          id: 'b',
          label: 'La solubilidad S(T) cae a cero y todo el líquido se congela instantáneamente.'
        },
        {
          id: 'c',
          label: 'El sólido reacciona con el vidrio formando mercurio elemental.'
        },
        {
          id: 'd',
          label: 'El agitador repele las moléculas de agua e impide cualquier disolución física.'
        }
      ],
      opcion_correcta: 'a',
      retro_correcta: `¡Exacto! Para ${label}, S(T) aumenta de ${s20.toFixed(1)} g/100 mL a ${s80.toFixed(1)} g/100 mL al subir a 80 °C, y la agitación dispersa los cristales en el vórtice. ${colorHint}`.trim(),
      retro_incorrecta: `Recuerda que S(T) de ${label} pasa de ${s20.toFixed(1)} a ${s80.toFixed(1)} g/100 mL al calentar a 80 °C; el agitador acelera la disolución.`
    };
  }
  return null;
}

function makeReactionQuestion(rxn, difficulty, includeImage) {
  const prodsText = (rxn.products || []).map((p) => p.id || p).join(' + ') || 'productos estables';
  const exo = Number(rxn.deltaH || 0) < 0;
  const promptIntro = difficulty === 'basico'
    ? `En el laboratorio 2.5D se lleva a cabo la transformación representada por la ecuación ${rxn.equation}.`
    : `Analiza la ecuación química "${rxn.equation}" (tipo: ${rxn.type}, ΔH° ≈ ${rxn.deltaH ?? 0} kJ/mol).`;

  return {
    enunciado: `${promptIntro} ¿Qué afirmación describe correctamente sus productos y comportamiento?`,
    imagen_sugerida: includeImage ? 'beaker_250' : '',
    opciones: [
      {
        id: 'a',
        label: `Produce ${prodsText} con ${exo ? 'liberación de energía (exotérmica)' : 'absorción térmica (endotérmica)'}${rxn.minTemp != null && rxn.minTemp > 25 ? ` requiriendo ≥ ${rxn.minTemp} °C o activación` : ''}.`
      },
      {
        id: 'b',
        label: 'No forma ningún producto nuevo ni conserva la masa total del sistema.'
      },
      {
        id: 'c',
        label: 'Transforma los reactivos en gases nobles inertes como argón y neón.'
      },
      {
        id: 'd',
        label: `Invierte su masa atómica generando agua pura sin ${prodsText}.`
      }
    ],
    opcion_correcta: 'a',
    retro_correcta: `¡Correcto! ${rxn.desc || `${rxn.equation} genera ${prodsText}.`}`,
    retro_incorrecta: `Revisa la ecuación balanceada: ${rxn.equation}. Forma ${prodsText} y su entalpía es ${rxn.deltaH ?? 0} kJ/mol.`
  };
}

function makeElementQuestion(el, difficulty, includeImage) {
  const hasFlame = Boolean(el.flameName && el.flameColor);
  const diffHint = difficulty === 'avanzado'
    ? ` (masa atómica ≈ ${el.mass} u)`
    : '';
  if (hasFlame) {
    return {
      enunciado: `Al realizar el ensayo a la llama con una muestra de ${el.name} (${el.symbol}, Z = ${el.z})${diffHint}, ¿qué coloración espectral y clasificación química presenta?`,
      imagen_sugerida: includeImage ? 'flame_spectra' : '',
      opciones: [
        {
          id: 'a',
          label: `Emisión característica "${el.flameName}" y categoría ${el.category}.`
        },
        {
          id: 'b',
          label: 'Llama invisible a 0 K y categoría Gas Noble inactivo.'
        },
        {
          id: 'c',
          label: 'Color negro opaco por absorción total de electrones.'
        },
        {
          id: 'd',
          label: `Sublimación sólida verde neón sin excitación electrónica.`
        }
      ],
      opcion_correcta: 'a',
      retro_correcta: `¡Muy bien! El catión/elemento ${el.name} (${el.symbol}, Z=${el.z}) emite tonalidad "${el.flameName}" al excitar sus electrones.`,
      retro_incorrecta: `Consulta la guía espectral a la llama: ${el.name} (${el.symbol}) pertenece a ${el.category} y emite tonalidad "${el.flameName}".`
    };
  }

  return {
    enunciado: `En la Tabla Periódica IUPAC de 118 elementos, ¿cuál descripción identifica correctamente al ${el.name} (${el.symbol})?`,
    imagen_sugerida: includeImage ? 'beaker_250' : '',
    opciones: [
      {
        id: 'a',
        label: `Número atómico Z = ${el.z}, masa ≈ ${el.mass} u, categoría "${el.category}" y estado estándar "${el.state}".`
      },
      {
        id: 'b',
        label: `Número atómico Z = ${Math.max(1, el.z + 17)}, gas noble artificial a temperatura ambiente.`
      },
      {
        id: 'c',
        label: 'Compuesto iónico terciario carente de protones en el núcleo.'
      },
      {
        id: 'd',
        label: 'Elemento líquido radiactivo universal de masa 0.000 u.'
      }
    ],
    opcion_correcta: 'a',
    retro_correcta: `¡Correcto! ${el.name} (${el.symbol}) tiene Z = ${el.z}, categoría ${el.category} y estado físico "${el.state}" a 25 °C.`,
    retro_incorrecta: `Revisa la ficha periódica del ${el.name} (${el.symbol}): su Z es ${el.z} y pertenece al grupo ${el.category}.`
  };
}

function buildModuleAndThemeTemplates(normTopic, moduloCodigo, difficulty, includeImage) {
  const candidates = [];

  if (normTopic.includes('ph') || normTopic.includes('acido') || normTopic.includes('base') || normTopic.includes('alcal') || normTopic.includes('titul') || normTopic.includes('indicador') || moduloCodigo === 'mod_03_acido_base_analisis') {
    candidates.push(
      {
        enunciado: 'Al titular 50 mL de HCl(ac) con NaOH(ac) usando fenolftaleína en el matraz, ¿qué indica el viraje persistente a color fucsia?',
        imagen_sugerida: includeImage ? 'ph_scale' : '',
        opciones: [
          { id: 'a', label: 'Que el pH superó el intervalo básico (~8.2–10.0) tras alcanzar y rebasar el punto de equivalencia.' },
          { id: 'b', label: 'Que el sistema se mantuvo muy ácido con pH menor a 1.5.' },
          { id: 'c', label: 'Que el agua del vaso se evaporó generando cloro gaseoso.' },
          { id: 'd', label: 'Que la reacción ácido-base es endotérmica y absorbe protón sólido.' }
        ],
        opcion_correcta: 'a',
        retro_correcta: '¡Exacto! En medio alcalino (pH > 8.2), la fenolftaleína cambia de incolora a fucsia intenso.',
        retro_incorrecta: 'Observa la escala de pH: la fenolftaleína vira a fucsia solo en zona alcalina (pH > 8.2).'
      },
      {
        enunciado: 'Si combinas cantidades equimolares de un ácido fuerte (H₂SO₄ o HCl) y una base fuerte (NaOH) en medio acuoso, ¿qué caracteriza la mezcla resultante?',
        imagen_sugerida: includeImage ? 'erlenmeyer_150' : '',
        opciones: [
          { id: 'a', label: 'Neutralización exotérmica formando la sal disuelta correspondiente más H₂O y pH cercano a 7.' },
          { id: 'b', label: 'Detonación instantánea que destruye todos los átomos de sodio.' },
          { id: 'c', label: 'Descenso del pH a 0.0 con precipitación de oxígeno sólido.' },
          { id: 'd', label: 'Ausencia total de transferencia protónica H⁺/OH⁻.' }
        ],
        opcion_correcta: 'a',
        retro_correcta: '¡Correcto! H⁺ + OH⁻ → H₂O libera calor (ΔH° < 0) y deja en solución la sal formada.',
        retro_incorrecta: 'En la neutralización ácido-base fuerte se produce agua, sal y aumento leve de temperatura.'
      }
    );
  }

  if (normTopic.includes('llama') || normTopic.includes('espectro') || normTopic.includes('color') || normTopic.includes('cation') || moduloCodigo === 'mod_01_fundamentos') {
    candidates.push({
      enunciado: 'En el ensayo a la llama del laboratorio, ¿por qué cationes como Na⁺ (amarillo), K⁺ (lila) y Cu²⁺ (verde esmeralda) producen colores específicos?',
      imagen_sugerida: includeImage ? 'flame_spectra' : '',
      opciones: [
        { id: 'a', label: 'Sus electrones absorben energía del mechero y emiten fotones de longitudes de onda discretas al regresar a su estado basal.' },
        { id: 'b', label: 'El gas propano del Bunsen cambia de masa molar según el vidrio del tubo.' },
        { id: 'c', label: 'Todos los metales producen exactamente el mismo espectro continuo blanco.' },
        { id: 'd', label: 'Los iones congelan la llama absorbiendo radiación infrarroja únicamente.' }
      ],
      opcion_correcta: 'a',
      retro_correcta: '¡Excelente! La emisión atómica cuantizada permite identificar cada catión por su color característico.',
      retro_incorrecta: 'Cada átomo tiene niveles energéticos únicos; al excitarse en la llama emite fotones característicos.'
    });
  }

  if (normTopic.includes('solub') || normTopic.includes('agitador') || normTopic.includes('disolu') || normTopic.includes('sal') || normTopic.includes('cristal') || moduloCodigo === 'mod_02_estequiometria') {
    candidates.push(
      {
        enunciado: 'Al añadir una cantidad de soluto sólido superior a su límite de solubilidad S(T) en agua a 20 °C y encender el agitador magnético, ¿qué observarás en el vaso?',
        imagen_sugerida: includeImage ? 'beaker_250' : '',
        opciones: [
          { id: 'a', label: 'Se disuelve hasta alcanzar la saturación S(T) y los granos sobrantes continúan orbitando como exceso en el vórtice hasta calentar.' },
          { id: 'b', label: 'El agitador multiplica los gramos totales de soluto por 10x violando la conservación de la masa.' },
          { id: 'c', label: 'La pastilla magnética convierte cualquier sal soluble en oro coloidal.' },
          { id: 'd', label: 'Todo sólido agregado desaparece incluso si supera 500 g en 10 mL de agua.' }
        ],
        opcion_correcta: 'a',
        retro_correcta: '¡Exacto! El agitador homogeniza y acelera la cinética de disolución, pero el límite termodinámico S(T) determina cuánto queda sin disolver.',
        retro_incorrecta: 'La agitación acelera el proceso, pero no excede la saturación S(T) a temperatura constante.'
      },
      {
        enunciado: 'En la estequiometría de reactivo limitante (ej. 2Al + 6HCl → 2AlCl₃ + 3H₂↑), ¿qué determina la cantidad máxima de H₂ gaseoso producido?',
        imagen_sugerida: includeImage ? 'beaker_250' : '',
        opciones: [
          { id: 'a', label: 'Los moles disponibles del reactivo que se consume por completo primero (reactivo limitante).' },
          { id: 'b', label: 'El tamaño físico del recipiente sin importar cuántos moles haya.' },
          { id: 'c', label: 'Únicamente la cantidad del reactivo que sobra al final de la reacción.' },
          { id: 'd', label: 'El volumen inicial de agua destilada sin considerar coeficientes estequiométricos.' }
        ],
        opcion_correcta: 'a',
        retro_correcta: '¡Correcto! Según las proporciones estequiométricas, el reactivo limitante controla el rendimiento máximo y la masa total se conserva.',
        retro_incorrecta: 'Calcula primero los moles divididos por su coeficiente estequiométrico: el menor define el reactivo limitante.'
      }
    );
  }

  // Fallback general válido para cualquier tema libre escrito por el profesor
  candidates.push(
    {
      enunciado: `Respecto a "${normTopic || 'los experimentos del laboratorio 2.5D'}" (nivel ${difficulty}), ¿qué principio científico gobierna las transformaciones registradas en el simulador?`,
      imagen_sugerida: includeImage ? 'beaker_250' : '',
      opciones: [
        { id: 'a', label: 'Conservación estricta de la masa y estequiometría determinista condicionada por temperatura, pH y medio reactivo.' },
        { id: 'b', label: 'Creación aleatoria de elementos pesados sin relación con los reactivos dosificados.' },
        { id: 'c', label: 'Conversión automática de propiedades desconocidas a valor cero silencioso.' },
        { id: 'd', label: 'Anulación de la temperatura y la solubilidad S(T) al encender el agitador.' }
      ],
      opcion_correcta: 'a',
      retro_correcta: '¡Correcto! Todas las simulaciones respetan balance atómico, masa conservada y variables termodinámicas reales.',
      retro_incorrecta: 'Recuerda que el laboratorio valida condiciones reales de temperatura, medio y conservación de masa.'
    }
  );

  return candidates;
}

/**
 * Genera de 1 a 5 preguntas de opción múltiple en español sobre el tema indicado usando los datos reales del laboratorio.
 */
export function generateLocalNewtOnQuestions({
  topic = '',
  modulo_codigo = 'mod_01_fundamentos',
  difficulty = 'intermedio',
  count = 1,
  include_image = true,
  existing_prompts = []
} = {}) {
  const safeCount = Math.max(1, Math.min(5, Math.trunc(Number(count) || 1)));
  const modMeta = PEDAGOGY_MODULES.find((m) => m.codigo === modulo_codigo) || PEDAGOGY_MODULES[0];
  const rawTopic = String(topic || '').trim() || modMeta.titulo;
  const normTopic = normalizeText(rawTopic);
  const usedSet = new Set(
    (Array.isArray(existing_prompts) ? existing_prompts : [])
      .map((p) => normalizeText(p).slice(0, 72))
      .filter(Boolean)
  );

  const matchedSubs = findMentionedSubstances(normTopic);
  const matchedEls = findMentionedElements(normTopic);
  const matchedRxns = findMentionedReactions(normTopic, matchedSubs, matchedEls);

  const rawPool = [];

  for (const sub of matchedSubs) {
    const solQ = makeSolubilityQuestion(sub.id, `${sub.nameEs || sub.name} (${sub.formula || sub.id})`, difficulty, include_image);
    if (solQ) rawPool.push(solQ);
  }

  for (const rxn of matchedRxns) {
    rawPool.push(makeReactionQuestion(rxn, difficulty, include_image));
  }

  for (const el of matchedEls) {
    rawPool.push(makeElementQuestion(el, difficulty, include_image));
  }

  for (const sub of matchedSubs) {
    const stLabel = sub.state === 'liquido' ? 'líquido' : (sub.state === 'gas' ? 'gas' : 'sólido');
    rawPool.push({
      enunciado: `En el catálogo verificado de ScienceTIC, ¿cuál es el estado físico de referencia y propiedad clave de ${sub.nameEs || sub.name} (${sub.formula || sub.id}) a temperatura ambiente?`,
      imagen_sugerida: include_image ? (sub.pH != null && sub.pH !== 7 ? 'ph_scale' : 'beaker_250') : '',
      opciones: [
        {
          id: 'a',
          label: `Estado "${stLabel}", masa molar ≈ ${Number(sub.mass || 0).toFixed(2)} g/mol${sub.pH != null ? ` y pH referencial ${sub.pH}` : ''}.`
        },
        {
          id: 'b',
          label: 'Gas noble completamente monoatómico de pH 14.0.'
        },
        {
          id: 'c',
          label: 'Metal ferromagnético insoluble que estalla siempre con luz ultravioleta.'
        },
        {
          id: 'd',
          label: 'Mezcla hipotética de masa molar cero sin composición definida.'
        }
      ],
      opcion_correcta: 'a',
      retro_correcta: `¡Correcto! ${sub.nameEs || sub.name} (${sub.formula || sub.id}) es ${stLabel} a 25 °C (${sub.desc || 'dato catalogado'}).`,
      retro_incorrecta: `Revisa la ficha técnica de ${sub.nameEs || sub.name}: es ${stLabel} con masa molar aproximada ${Number(sub.mass || 0).toFixed(2)} g/mol.`
    });
  }

  rawPool.push(...buildModuleAndThemeTemplates(normTopic, modMeta.codigo, difficulty, include_image));

  const picked = [];
  for (const q of rawPool) {
    if (picked.length >= safeCount) break;
    const key = normalizeText(q.enunciado).slice(0, 72);
    if (usedSet.has(key)) continue;
    usedSet.add(key);
    picked.push(q);
  }

  // Si aún faltan preguntas únicas porque se agotó la lista exacta, sintetizar con curvas S(T) o elementos de apoyo
  if (picked.length < safeCount) {
    const fallbackSalts = [
      ['CuSO4', 'Sulfato de cobre(II) (CuSO₄)'],
      ['KNO3', 'Nitrato de potasio (KNO₃)'],
      ['NaCl', 'Cloruro de sodio (NaCl)'],
      ['KMnO4', 'Permanganato de potasio (KMnO₄)']
    ];
    for (const [sid, slabel] of fallbackSalts) {
      if (picked.length >= safeCount) break;
      const q = makeSolubilityQuestion(sid, slabel, difficulty, include_image);
      if (q) {
        const key = normalizeText(q.enunciado).slice(0, 72);
        if (!usedSet.has(key)) {
          usedSet.add(key);
          picked.push(q);
        }
      }
    }
  }

  return sanitizeGeneratedQuestions(picked.slice(0, safeCount), include_image);
}

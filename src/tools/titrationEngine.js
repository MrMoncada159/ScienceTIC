/**
 * LAB QUEST 2.5D — Acid-Base Titration Model & Simulation Engine (Fase 11)
 * Capa: Herramientas Educativas / Dominio Químico (100% Desacoplada del DOM)
 *
 * Características:
 * - Modelado analítico de valoración ácido-base:
 *   1. Ácido fuerte (HCl) con Base fuerte (NaOH).
 *   2. Ácido débil (CH3COOH, Ka = 1.8e-5) con Base fuerte (NaOH).
 * - Cálculo analítico determinista del volumen de equivalencia: Veq = (Ca * Va * nu_a) / (Cb * nu_b).
 * - Curva teórica continua de pH en función del volumen de valorante añadido Vb.
 * - Simulación de lectura de pH en tiempo real con indicador de viraje cromático (fenolftaleína y universal).
 * - Declaración explícita de supuestos teóricos y limitaciones del modelo físico-químico.
 */

import {
  getIndicatorColorForPh
} from '../chemistry/indicatorData.js';

export const TITRATION_SYSTEMS = Object.freeze({
  hcl_naoh: {
    id: 'hcl_naoh',
    nameEs: 'Ácido Clorhídrico (HCl) + Hidróxido de Sodio (NaOH)',
    nameEn: 'Hydrochloric Acid (HCl) + Sodium Hydroxide (NaOH)',
    type: 'strong_strong',
    analyte: {
      formula: 'HCl',
      nameEs: 'Ácido Clorhídrico',
      nameEn: 'Hydrochloric Acid',
      defaultConcentrationM: 0.100,
      defaultVolumeMl: 25.0,
      equivalencePh: 7.00
    },
    titrant: {
      formula: 'NaOH',
      nameEs: 'Hidróxido de Sodio',
      nameEn: 'Sodium Hydroxide',
      defaultConcentrationM: 0.100
    },
    equationAscii: 'HCl + NaOH -> NaCl + H2O',
    equationDisplay: 'HCl + NaOH → NaCl + H₂O',
    assumptions: Object.freeze([
      'Disolución acuosa ideal diluida: coeficientes de actividad unitarios (gamma_i ≈ 1), despreciando fuerza iónica.',
      'Temperatura constante estandarizada a 25.0 °C con Kw = 1.0 × 10⁻¹⁴.',
      'Aditividad volumétrica perfecta (V_total = V_a + V_b) y equilibrio dinámico instantáneo.'
    ])
  },
  ch3cooh_naoh: {
    id: 'ch3cooh_naoh',
    nameEs: 'Ácido Acético (CH₃COOH) + Hidróxido de Sodio (NaOH)',
    nameEn: 'Acetic Acid (CH₃COOH) + Sodium Hydroxide (NaOH)',
    type: 'weak_strong',
    ka: 1.8e-5,
    pka: 4.74,
    analyte: {
      formula: 'CH3COOH',
      nameEs: 'Ácido Acético (Vinagre)',
      nameEn: 'Acetic Acid',
      defaultConcentrationM: 0.100,
      defaultVolumeMl: 25.0,
      equivalencePh: 8.72
    },
    titrant: {
      formula: 'NaOH',
      nameEs: 'Hidróxido de Sodio',
      nameEn: 'Sodium Hydroxide',
      defaultConcentrationM: 0.100
    },
    equationAscii: 'CH3COOH + NaOH -> CH3COONa + H2O',
    equationDisplay: 'CH₃COOH + NaOH → CH₃COONa + H₂O',
    assumptions: Object.freeze([
      'Disolución acuosa ideal diluida: coeficientes de actividad unitarios (gamma_i ≈ 1), despreciando fuerza iónica.',
      'Temperatura constante estandarizada a 25.0 °C con Kw = 1.0 × 10⁻¹⁴.',
      'Equilibrio químico de hidrólisis de sal y efecto amortiguador gobernado por ecuación de Henderson-Hasselbalch.'
    ])
  }
});

export const TITRATION_ASSUMPTIONS_AND_LIMITATIONS = Object.freeze([
  'Disolución acuosa ideal diluida: se asume actividad iónica unitaria (a_i ≈ c_i), despreciando correcciones de fuerza iónica (Debye-Hückel).',
  'Temperatura constante estandarizada a 25.0 °C con Kw = 1.0 × 10⁻¹⁴.',
  'Aditividad volumétrica perfecta: el volumen total es la suma exacta de analito y valorante (V_total = V_a + V_b).',
  'Ausencia de interferencias por absorción de CO₂ atmosférico en la disolución de NaOH (sin efecto carbonato).',
  'Cinética de neutralización instantánea en equilibrio dinámico para cada incremento de valorante.'
]);

/**
 * Calcula el volumen de equivalencia analítico exacto en mL.
 * @param {number} analyteConcM Concentración molar del analito (Ca)
 * @param {number} analyteVolMl Volumen inicial del analito en mL (Va)
 * @param {number} titrantConcM Concentración molar del valorante (Cb)
 * @returns {number} Veq en mL
 */
export function computeEquivalenceVolume(analyteConcM, analyteVolMl, titrantConcM) {
  if (typeof analyteConcM === 'object' && analyteConcM !== null) {
    const p = analyteConcM;
    const Ca = p.analyteConcM ?? p.analyteConcentrationM ?? 0.1;
    const Va = p.analyteVolumeMl ?? p.analyteVolMl ?? 25.0;
    const Cb = p.titrantConcM ?? p.titrantConcentrationM ?? 0.1;
    const aFactor = p.analyteProticFactor ?? 1;
    const bFactor = p.titrantProticFactor ?? 1;
    return (Ca * Va * aFactor) / (Cb * bFactor);
  }
  if (analyteConcM <= 0 || analyteVolMl <= 0 || titrantConcM <= 0) {
    return 0;
  }
  return (analyteConcM * analyteVolMl) / titrantConcM;
}

/**
 * Evalúa el pH analítico en un punto específico de la titulación.
 * @param {object|string} arg1 params u objeto de configuración o systemId
 * @param {number} [arg2] addedTitrantVolMl si arg1 es systemId
 * @returns {number} pH entre 0 y 14
 */
export function computeTitrationPh(arg1, arg2) {
  let params = {};
  if (typeof arg1 === 'string') {
    params = { systemId: arg1, addedTitrantVolMl: Number(arg2) || 0 };
  } else if (typeof arg1 === 'object' && arg1 !== null) {
    params = arg1;
  }
  const systemId = params.systemId || 'hcl_naoh';
  const analyteConcM = params.analyteConcM ?? 0.100;
  const analyteVolMl = params.analyteVolMl ?? params.analyteVolumeMl ?? 25.0;
  const titrantConcM = params.titrantConcM ?? 0.100;
  const addedTitrantVolMl = params.addedTitrantVolMl ?? 0.0;

  const system = TITRATION_SYSTEMS[systemId] || TITRATION_SYSTEMS.hcl_naoh;
  const Va = Math.max(0.1, analyteVolMl);
  const Ca = Math.max(0.0001, analyteConcM);
  const Cb = Math.max(0.0001, titrantConcM);
  const Vb = Math.max(0, addedTitrantVolMl);

  const Veq = computeEquivalenceVolume(Ca, Va, Cb);
  const totalVolL = (Va + Vb) * 1e-3;
  const Kw = 1.0e-14;

  // 1. ÁCIDO FUERTE (HCl) CON BASE FUERTE (NaOH)
  if (system.type === 'strong_strong') {
    if (Vb === 0) {
      const hConc = Ca;
      return Math.max(0, Math.min(14, -Math.log10(hConc)));
    }

    if (Math.abs(Vb - Veq) < 1e-5) {
      return 7.00; // Punto de equivalencia neutro
    }

    if (Vb < Veq) {
      // Exceso de ácido sin reaccionar
      const unreactedMolesH = (Ca * Va - Cb * Vb) * 1e-3;
      const hConc = unreactedMolesH / totalVolL;
      const ph = -Math.log10(Math.max(hConc, 1e-7));
      return Math.max(0, Math.min(7.0, ph));
    }

    // Exceso de base fuerte
    const excessMolesOH = (Cb * Vb - Ca * Va) * 1e-3;
    const ohConc = excessMolesOH / totalVolL;
    const poh = -Math.log10(Math.max(ohConc, 1e-7));
    const ph = 14.00 - poh;
    return Math.max(7.0, Math.min(14.0, ph));
  }

  // 2. ÁCIDO DÉBIL (CH3COOH) CON BASE FUERTE (NaOH)
  if (system.type === 'weak_strong') {
    const Ka = system.ka || 1.8e-5;
    const pKa = system.pka || 4.74;

    if (Vb === 0) {
      // Disociación débil: [H+] ≈ sqrt(Ka * Ca)
      const hConc = Math.sqrt(Ka * Ca);
      return Math.max(0, Math.min(14, -Math.log10(hConc)));
    }

    if (Math.abs(Vb - Veq) < 1e-5) {
      // En la equivalencia: hidrólisis del anión acetato (sal de ácido débil + base fuerte)
      // CH3COO- + H2O <-> CH3COOH + OH-
      const saltConc = (Ca * Va * 1e-3) / totalVolL;
      const Kh = Kw / Ka;
      const ohConc = Math.sqrt(Kh * saltConc);
      const poh = -Math.log10(ohConc);
      return Math.max(7.0, Math.min(14.0, 14.00 - poh));
    }

    if (Vb < Veq) {
      // Región reguladora / buffer (Henderson-Hasselbalch)
      // pH = pKa + log([A-] / [HA])
      const molesA = Cb * Vb * 1e-3;
      const molesHA = (Ca * Va - Cb * Vb) * 1e-3;
      const ratio = molesA / Math.max(molesHA, 1e-12);
      const ph = pKa + Math.log10(ratio);
      return Math.max(0.0, Math.min(7.0, ph));
    }

    // Tras el punto de equivalencia: exceso de base fuerte
    const excessMolesOH = (Cb * Vb - Ca * Va) * 1e-3;
    const ohConc = excessMolesOH / totalVolL;
    const poh = -Math.log10(Math.max(ohConc, 1e-7));
    const ph = 14.00 - poh;
    return Math.max(7.0, Math.min(14.0, ph));
  }

  return 7.00;
}

/**
 * Genera la curva teórica de titulación completa en un rango de volumen (0 a maxVolMl).
 * @param {object|string} arg1 params u objeto de configuración o systemId
 * @param {number|object} [arg2] maxVolMl o configuración { maxTitrantVolMl, pointsCount }
 * @param {number} [stepMl]
 * @returns {Array<{ volumeMl: number, ph: number }> & { points: Array, pathD: string, equivalenceVolumeMl: number }}
 */
export function generateTitrationCurve(arg1, arg2 = null, stepMl = 0.5) {
  let params = {};
  let targetMax = null;
  let pointsCount = null;

  if (typeof arg1 === 'string') {
    params = { systemId: arg1 };
    if (typeof arg2 === 'object' && arg2 !== null) {
      if (arg2.maxTitrantVolMl) targetMax = arg2.maxTitrantVolMl;
      if (arg2.pointsCount) pointsCount = arg2.pointsCount;
    } else if (typeof arg2 === 'number') {
      targetMax = arg2;
    }
  } else if (typeof arg1 === 'object' && arg1 !== null) {
    params = arg1;
    if (typeof arg2 === 'number') targetMax = arg2;
    else if (params.maxTitrantVolMl) targetMax = params.maxTitrantVolMl;
    if (params.pointsCount) pointsCount = params.pointsCount;
  }

  const Ca = params.analyteConcM || 0.100;
  const Va = params.analyteVolMl || params.analyteVolumeMl || 25.0;
  const Cb = params.titrantConcM || 0.100;
  const Veq = computeEquivalenceVolume(Ca, Va, Cb);
  if (targetMax === null) targetMax = Math.max(50.0, Veq * 2.0);

  const step = pointsCount ? targetMax / pointsCount : stepMl;
  const points = [];
  const count = Math.ceil(targetMax / step);

  for (let i = 0; i <= count; i += 1) {
    const v = Math.round(i * step * 100) / 100;
    if (v > targetMax) break;
    const ph = computeTitrationPh({ ...params, addedTitrantVolMl: v });
    points.push({
      volumeMl: v,
      ph: Math.round(ph * 100) / 100
    });
  }

  // Asegurar inclusión explícita del punto de equivalencia exacto
  if (!points.some((p) => Math.abs(p.volumeMl - Veq) < 1e-4)) {
    const eqPh = computeTitrationPh({ ...params, addedTitrantVolMl: Veq });
    points.push({ volumeMl: Veq, ph: Math.round(eqPh * 100) / 100 });
    points.sort((a, b) => a.volumeMl - b.volumeMl);
  }

  // Generar pathD para SVG
  const scaleX = (vol) => 40 + (vol / targetMax) * 260;
  const scaleY = (ph) => 200 - (ph / 14) * 180;
  const pathD = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${scaleX(p.volumeMl).toFixed(1)} ${scaleY(p.ph).toFixed(1)}`).join(' ');

  const result = Object.assign([...points], {
    points: Object.freeze(points),
    pathD,
    equivalenceVolumeMl: Veq
  });

  return Object.freeze(result);
}

/**
 * Deriva la apariencia visual de la disolución del matraz según el pH y el indicador seleccionado.
 * @param {number} ph
 * @param {'phenolphthalein'|'universal_indicator'} indicatorId
 */
export function resolveTitrationAppearance(ph, indicatorId = 'phenolphthalein') {
  const safePh = Number(ph) || 7.0;
  const hex = getIndicatorColorForPh(indicatorId, safePh);

  let colorNameEs = 'Incoloro';
  let descriptionEs = '';

  if (indicatorId === 'phenolphthalein') {
    if (safePh < 8.2) {
      colorNameEs = 'Incoloro / Transparente';
      descriptionEs = 'Forma ácida no disociada de la fenolftaleína (incolora).';
    } else if (safePh > 10.0) {
      colorNameEs = 'Fucsia / Magenta Intenso';
      descriptionEs = 'Dianión desprotonado con sistema π completamente conjugado.';
    } else {
      colorNameEs = 'Rosa Pálido';
      descriptionEs = 'Zona de viraje intermedio (pH 8.2 – 10.0).';
    }
  } else {
    // Indicador Universal
    if (safePh < 3.0) {
      colorNameEs = 'Rojo Intenso';
      descriptionEs = 'Medio fuertemente ácido (pH 0–3).';
    } else if (safePh < 6.0) {
      colorNameEs = 'Naranja / Amarillo';
      descriptionEs = 'Medio débilmente ácido (pH 3–6).';
    } else if (safePh <= 8.0) {
      colorNameEs = 'Verde Neutro';
      descriptionEs = 'Medio neutro equilibrado (pH 6–8).';
    } else if (safePh < 11.0) {
      colorNameEs = 'Azul';
      descriptionEs = 'Medio débilmente alcalino (pH 8–11).';
    } else {
      colorNameEs = 'Violeta / Púrpura';
      descriptionEs = 'Medio fuertemente alcalino (pH 11–14).';
    }
  }

  return Object.freeze({
    indicatorId,
    ph: safePh,
    colorHex: hex,
    colorNameEs,
    colorNameEn: colorNameEs,
    descriptionEs
  });
}

/**
 * Alias con orden flexible de argumentos para herramientas educativas.
 * @param {string|number} arg1 indicatorId o ph
 * @param {number|string} arg2 ph o indicatorId
 */
export function deriveTitrationIndicatorAppearance(arg1, arg2) {
  let indId = 'phenolphthalein';
  let ph = 7.0;
  if (typeof arg1 === 'string') {
    indId = arg1;
    ph = typeof arg2 === 'number' ? arg2 : 7.0;
  } else if (typeof arg1 === 'number') {
    ph = arg1;
    indId = typeof arg2 === 'string' ? arg2 : 'phenolphthalein';
  }
  return resolveTitrationAppearance(ph, indId);
}

/**
 * Evalúa el estado integral de la titulación en el volumen actual de bureta.
 * @param {object} options
 */
export function evaluateTitrationState({
  systemId = 'hcl_naoh',
  analyteConcM = 0.100,
  analyteVolMl = 25.0,
  titrantConcM = 0.100,
  addedTitrantVolMl = 0.0,
  indicatorId = 'phenolphthalein'
} = {}) {
  const system = TITRATION_SYSTEMS[systemId] || TITRATION_SYSTEMS.hcl_naoh;
  const Veq = computeEquivalenceVolume(analyteConcM, analyteVolMl, titrantConcM);
  const currentPh = computeTitrationPh({
    systemId,
    analyteConcM,
    analyteVolMl,
    titrantConcM,
    addedTitrantVolMl
  });

  const isAtEquivalence = Math.abs(addedTitrantVolMl - Veq) <= 0.15;
  const isPastEquivalence = addedTitrantVolMl > Veq + 0.15;
  const indicatorAppearance = resolveTitrationAppearance(currentPh, indicatorId);

  let stageEs = 'Antes del Punto de Equivalencia (Ácido remanente)';
  if (isAtEquivalence) {
    stageEs = '¡PUNTO DE EQUIVALENCIA ALCANZADO! (Neutralización estequiométrica)';
  } else if (isPastEquivalence) {
    stageEs = 'Después del Punto de Equivalencia (Exceso de base)';
  }

  return Object.freeze({
    system,
    analyteConcM,
    analyteVolMl,
    titrantConcM,
    addedTitrantVolMl,
    equivalenceVolumeMl: Math.round(Veq * 100) / 100,
    currentPh: Math.round(currentPh * 100) / 100,
    isAtEquivalence,
    isPastEquivalence,
    stageEs,
    indicatorAppearance,
    assumptions: TITRATION_ASSUMPTIONS_AND_LIMITATIONS
  });
}

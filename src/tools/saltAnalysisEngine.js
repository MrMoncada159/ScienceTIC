/**
 * LAB QUEST 2.5D — Qualitative Salt Analysis & Systematic March Engine (Fase 11)
 * Capa: Herramientas Educativas / Dominio Químico (100% Desacoplada del DOM)
 *
 * Características:
 * - Marcha analítica sistemática para la identificación de sales inorgánicas.
 * - Basado estrictamente en los motores verificados de:
 *   1. Espectroscopía cuántica de ensayo a la llama (flameEmissionData.js).
 *   2. Solubilidad y productos de precipitación (solubilityEngine.js, reactionData.js).
 *   3. Ensayos con ácido y desprendimiento gaseoso (gasTestingData.js).
 *   4. Precipitación de hidróxidos metálicos.
 * - Modo guiado (exploración de sales de referencia) y modo reto incógnita.
 * - Declaración explícita de supuestos y limitaciones del modelo analítico.
 */

export const VERIFIED_SALTS_CATALOG = Object.freeze([
  {
    id: 'nacl',
    nameEs: 'Cloruro de Sodio (Sal común)',
    nameEn: 'Sodium Chloride',
    formula: 'NaCl',
    cation: 'Na+',
    cationNameEs: 'Sodio',
    anion: 'Cl-',
    anionNameEs: 'Cloruro',
    solidAppearanceEs: 'Cristales cúbicos blancos o incoloros'
  },
  {
    id: 'cuso4',
    nameEs: 'Sulfato de Cobre(II)',
    nameEn: 'Copper(II) Sulfate',
    formula: 'CuSO4',
    cation: 'Cu2+',
    cationNameEs: 'Cobre(II)',
    anion: 'SO4(2-)',
    anionNameEs: 'Sulfato',
    solidAppearanceEs: 'Polvo o cristales azul brillante (pentahidratado)'
  },
  {
    id: 'nahco3',
    nameEs: 'Bicarbonato de Sodio',
    nameEn: 'Sodium Bicarbonate',
    formula: 'NaHCO3',
    cation: 'Na+',
    cationNameEs: 'Sodio',
    anion: 'HCO3-',
    anionNameEs: 'Bicarbonato / Hidrogenocarbonato',
    solidAppearanceEs: 'Polvo cristalino blanco fino'
  },
  {
    id: 'kcl',
    nameEs: 'Cloruro de Potasio',
    nameEn: 'Potassium Chloride',
    formula: 'KCl',
    cation: 'K+',
    cationNameEs: 'Potasio',
    anion: 'Cl-',
    anionNameEs: 'Cloruro',
    solidAppearanceEs: 'Cristales blancos'
  },
  {
    id: 'cacl2',
    nameEs: 'Cloruro de Calcio',
    nameEn: 'Calcium Chloride',
    formula: 'CaCl2',
    cation: 'Ca2+',
    cationNameEs: 'Calcio',
    anion: 'Cl-',
    anionNameEs: 'Cloruro',
    solidAppearanceEs: 'Granos o polvo blanco higroscópico'
  },
  {
    id: 'zncl2',
    nameEs: 'Cloruro de Zinc',
    nameEn: 'Zinc Chloride',
    formula: 'ZnCl2',
    cation: 'Zn2+',
    cationNameEs: 'Zinc',
    anion: 'Cl-',
    anionNameEs: 'Cloruro',
    solidAppearanceEs: 'Cristales delicuescentes blancos'
  }
]);

export const SALT_ANALYSIS_ASSUMPTIONS_AND_LIMITATIONS = Object.freeze([
  'Análisis aplicable exclusivamente a sales inorgánicas binarias o ternarias puras (sin interferencias de mezclas complejas o agentes quelantes).',
  'Las coloraciones a la llama corresponden a transiciones radiativas atómicas discretas (ΔE = hν = hc/λ), no a reacciones de combustión de la muestra.',
  'La prueba de precipitación con AgNO₃ se realiza en medio acuoso neutro o ligeramente ácido para evitar la precipitación de hidróxido/óxido de plata.',
  'La prueba ácida con HCl confirma aniones carbonato/bicarbonato mediante desprendimiento de CO₂ gaseoso, el cual no sostiene la combustión (apaga una astilla encendida).',
  'Ensayos cualitativos estandarizados a 20.0 °C y 1 atm.'
]);

export const DIAGNOSTIC_TESTS = Object.freeze({
  flame_test: {
    id: 'flame_test',
    nameEs: 'Ensayo a la Llama (Espectroscopía Atómica)',
    nameEn: 'Flame Test (Atomic Emission)',
    icon: '🔥',
    target: 'cation',
    descriptionEs: 'Impregnación de muestra en asa de platino e introducción en la zona no luminosa del mechero Bunsen.'
  },
  agno3_test: {
    id: 'agno3_test',
    nameEs: 'Ensayo con Nitrato de Plata (AgNO₃)',
    nameEn: 'Silver Nitrate Test (AgNO₃)',
    icon: '🧪',
    target: 'anion',
    descriptionEs: 'Adición de solución acuosa de AgNO₃ (0.10 M) para precipitación diagnóstica de haluros.'
  },
  acid_test: {
    id: 'acid_test',
    nameEs: 'Ensayo con Ácido Clorhídrico (HCl)',
    nameEn: 'Hydrochloric Acid Test (HCl)',
    icon: '🫧',
    target: 'anion',
    descriptionEs: 'Adición de ácido clorhídrico diluido para detección de efervescencia por desprendimiento de CO₂.'
  },
  naoh_test: {
    id: 'naoh_test',
    nameEs: 'Ensayo con Hidróxido de Sodio (NaOH)',
    nameEn: 'Sodium Hydroxide Test (NaOH)',
    icon: '⚗️',
    target: 'cation',
    descriptionEs: 'Adición de solución de NaOH (0.50 M) para precipitación de hidróxidos metálicos insolubles.'
  }
});

/**
 * Ejecuta determinísticamente una prueba analítica sobre una sal conocida o incógnita.
 * @param {string} saltId ID de la sal (ej. 'nacl', 'cuso4')
 * @param {'flame_test'|'agno3_test'|'acid_test'|'naoh_test'} testId
 */
/**
 * Ejecuta determinísticamente una prueba analítica sobre una sal conocida o incógnita.
 * @param {string} saltId ID de la sal (ej. 'nacl', 'cuso4')
 * @param {'flame_test'|'agno3_test'|'acid_test'|'naoh_test'} testId
 */
export function executeDiagnosticTest(saltId, testId) {
  const salt = VERIFIED_SALTS_CATALOG.find((s) => s.id === saltId) || VERIFIED_SALTS_CATALOG[0];

  // 1. ENSAYO A LA LLAMA (Cationes)
  if (testId === 'flame_test') {
    if (salt.cation === 'Na+') {
      return Object.freeze({
        testId,
        diagnostic: true,
        observationEs: 'Llama de coloración AMARILLO INTENSO y persistente.',
        colorHex: '#FFEE00',
        characteristicHex: '#F5D033',
        precipitate: false,
        gasReleased: false,
        deductionEs: 'Indica presencia del catión Sodio (Na⁺, doblete D a 589.0 nm).',
        deductionTarget: 'Na+'
      });
    }
    if (salt.cation === 'Cu2+') {
      return Object.freeze({
        testId,
        diagnostic: true,
        observationEs: 'Llama de coloración VERDE ESMERALDA / AZULADA brillante.',
        colorHex: '#00E676',
        characteristicHex: '#00F0FF',
        precipitate: false,
        gasReleased: false,
        deductionEs: 'Indica presencia del catión Cobre(II) (Cu²⁺, bandas a ~510.5 nm).',
        deductionTarget: 'Cu2+'
      });
    }
    if (salt.cation === 'K+') {
      return Object.freeze({
        testId,
        diagnostic: true,
        observationEs: 'Llama de coloración VIOLETA LILA tenue (observable a través de vidrio de cobalto).',
        colorHex: '#B388FF',
        characteristicHex: '#B48EAD',
        precipitate: false,
        gasReleased: false,
        deductionEs: 'Indica presencia del catión Potasio (K⁺, doblete a 766.5 nm).',
        deductionTarget: 'K+'
      });
    }
    if (salt.cation === 'Ca2+') {
      return Object.freeze({
        testId,
        diagnostic: true,
        observationEs: 'Llama de coloración ROJO LADRILLO transitoria.',
        colorHex: '#FF5722',
        characteristicHex: '#FF5722',
        precipitate: false,
        gasReleased: false,
        deductionEs: 'Indica presencia del catión Calcio (Ca²⁺, bandas a ~622 nm).',
        deductionTarget: 'Ca2+'
      });
    }
    // Zn2+ u otros sin emisión visible diagnóstica
    return Object.freeze({
      testId,
      diagnostic: false,
      observationEs: 'Sin coloración diagnóstica en el espectro visible (llama azul del mechero inalterada).',
      colorHex: null,
      characteristicHex: null,
      precipitate: false,
      gasReleased: false,
      deductionEs: 'Descarta cationes alcalinos emisores (Na⁺, K⁺) y metales coloreados (Cu²⁺, Ca²⁺). Compatible con Zn²⁺.',
      deductionTarget: 'non_emitting'
    });
  }

  // 2. ENSAYO CON AgNO3 (Aniones haluros vs otros)
  if (testId === 'agno3_test') {
    if (salt.anion === 'Cl-') {
      return Object.freeze({
        testId,
        diagnostic: true,
        observationEs: 'Formación inmediata de un PRECIPITADO BLANCO CUAJOSO (AgCl↓).',
        colorHex: '#F4EFE6',
        characteristicHex: '#F4EFE6',
        precipitate: true,
        gasReleased: false,
        equationEs: 'Ag⁺(aq) + Cl⁻(aq) → AgCl(s)↓',
        deductionEs: 'Confirma la presencia inequívoca del anión Cloruro (Cl⁻).',
        deductionTarget: 'Cl-'
      });
    }
    if (salt.anion.includes('CO3')) {
      return Object.freeze({
        testId,
        diagnostic: true,
        observationEs: 'Precipitado blanco-amarillento que se descompone lentamente (Ag₂CO₃↓).',
        colorHex: '#FFF59D',
        characteristicHex: '#FFF59D',
        precipitate: true,
        gasReleased: false,
        equationEs: '2 Ag⁺(aq) + CO₃²⁻(aq) → Ag₂CO₃(s)↓',
        deductionEs: 'Compatible con la presencia de aniones carbonato o bicarbonato.',
        deductionTarget: 'CO3(2-)'
      });
    }
    // SO4(2-)
    return Object.freeze({
      testId,
      diagnostic: false,
      observationEs: 'Disolución transparente sin formación de precipitado observable (Ag₂SO₄ es moderadamente soluble).',
      colorHex: null,
      characteristicHex: null,
      precipitate: false,
      gasReleased: false,
      equationEs: 'Sin reacción de precipitación detectable a esta concentración.',
      deductionEs: 'Descarta concentraciones detectables de cloruros (Cl⁻). Compatible con sulfato (SO₄²⁻).',
      deductionTarget: 'not_Cl'
    });
  }

  // 3. ENSAYO CON ÁCIDO HCl (Aniones carbonatos / efervescencia)
  if (testId === 'acid_test') {
    if (salt.anion.includes('CO3')) {
      return Object.freeze({
        testId,
        diagnostic: true,
        observationEs: 'Efervescencia vigorosa con desprendimiento copioso de gas incoloro e inodoro (CO₂↑). La astilla incandescente se apaga inmediatamente.',
        colorHex: '#00F0FF',
        characteristicHex: '#00F0FF',
        precipitate: false,
        gasReleased: true,
        equationEs: 'HCO₃⁻(aq) + H⁺(aq) → H₂O(l) + CO₂(g)↑',
        deductionEs: 'Confirma la presencia inequívoca del anión Bicarbonato / Carbonato (HCO₃⁻ / CO₃²⁻).',
        deductionTarget: 'HCO3-'
      });
    }
    return Object.freeze({
      testId,
      diagnostic: false,
      observationEs: 'Sin efervescencia ni desprendimiento gaseoso observable.',
      colorHex: null,
      characteristicHex: null,
      precipitate: false,
      gasReleased: false,
      equationEs: 'Sin reacción ácido-base generadora de gases.',
      deductionEs: 'Descarta la presencia de carbonatos y bicarbonatos.',
      deductionTarget: 'not_CO3'
    });
  }

  // 4. ENSAYO CON NaOH (Precipitación de hidróxidos metálicos)
  if (testId === 'naoh_test') {
    if (salt.cation === 'Cu2+') {
      return Object.freeze({
        testId,
        diagnostic: true,
        observationEs: 'Formación inmediata de un PRECIPITADO AZUL GELATINOSO de Hidróxido de Cobre(II) (Cu(OH)₂↓).',
        colorHex: '#00B0FF',
        characteristicHex: '#00B0FF',
        precipitate: true,
        gasReleased: false,
        equationEs: 'Cu²⁺(aq) + 2 OH⁻(aq) → Cu(OH)₂(s)↓',
        deductionEs: 'Confirma la presencia del catión Cobre(II) (Cu²⁺).',
        deductionTarget: 'Cu2+'
      });
    }
    if (salt.cation === 'Zn2+') {
      return Object.freeze({
        testId,
        diagnostic: true,
        observationEs: 'Formación de precipitado blanco gelatinoso de Zn(OH)₂↓ que se redisuelve al agregar exceso de NaOH.',
        colorHex: '#E0E0E0',
        characteristicHex: '#E0E0E0',
        precipitate: true,
        gasReleased: false,
        equationEs: 'Zn²⁺ + 2 OH⁻ → Zn(OH)₂↓; con exceso: Zn(OH)₂ + 2 OH⁻ → [Zn(OH)₄]²⁻(aq)',
        deductionEs: 'Comportamiento anfótero característico que confirma el catión Zinc (Zn²⁺).',
        deductionTarget: 'Zn2+'
      });
    }
    return Object.freeze({
      testId,
      diagnostic: false,
      observationEs: 'Disolución incolora y transparente. No se observa precipitación de hidróxido.',
      colorHex: null,
      characteristicHex: null,
      precipitate: false,
      gasReleased: false,
      equationEs: 'Los hidróxidos alcalinos y de algunos metales son completamente solubles.',
      deductionEs: 'Compatible con sales de metales alcalinos (Na⁺, K⁺) cuyos hidróxidos son altamente solubles.',
      deductionTarget: 'alkali_cation'
    });
  }

  return Object.freeze({
    testId,
    diagnostic: false,
    observationEs: 'Prueba no reconocida.',
    deductionEs: 'Sin datos diagnósticos.'
  });
}

/**
 * Genera una muestra problema incógnita determinista para el reto del estudiante.
 * @param {number|string} [seed] Semilla o ID opcional
 */
export function generateMysterySample(seed = 0) {
  let index = 0;
  if (typeof seed === 'string') {
    const foundIdx = VERIFIED_SALTS_CATALOG.findIndex((s) => s.id === seed.toLowerCase());
    if (foundIdx >= 0) index = foundIdx;
  } else {
    index = Math.abs(Number(seed) || 0) % VERIFIED_SALTS_CATALOG.length;
  }
  const trueSalt = VERIFIED_SALTS_CATALOG[index];

  return Object.freeze({
    sampleId: `mystery_sample_${index + 1}`,
    sampleLabelEs: `Muestra Incógnita #${index + 1}`,
    solidAppearanceEs: trueSalt.solidAppearanceEs,
    secretSaltId: trueSalt.id,
    secretFormula: trueSalt.formula,
    secretCation: trueSalt.cation,
    secretAnion: trueSalt.anion,
    testResults: Object.freeze({
      flame_test: executeDiagnosticTest(trueSalt.id, 'flame_test'),
      agno3_test: executeDiagnosticTest(trueSalt.id, 'agno3_test'),
      acid_test: executeDiagnosticTest(trueSalt.id, 'acid_test'),
      naoh_test: executeDiagnosticTest(trueSalt.id, 'naoh_test')
    })
  });
}

/**
 * Valida la hipótesis o deducción del estudiante sobre una muestra incógnita.
 * @param {string} sampleSecretSaltId ID real de la sal
 * @param {string} guessedCation Catión deducido (ej. 'Na+')
 * @param {string} guessedAnion Anión deducido (ej. 'Cl-')
 */
export function evaluateStudentDeduction(sampleSecretSaltId, guessedCation, guessedAnion) {
  const trueSalt = VERIFIED_SALTS_CATALOG.find((s) => s.id === sampleSecretSaltId);
  if (!trueSalt) {
    return Object.freeze({ ok: false, error: 'Muestra no encontrada' });
  }

  // Normalizar catión y anión (insensible a mayúsculas o notaciones 'na' vs 'Na+')
  const normCation = (c) => {
    const s = String(c || '').trim().toLowerCase();
    if (s.includes('na')) return 'Na+';
    if (s.includes('cu')) return 'Cu2+';
    if (s.includes('k')) return 'K+';
    if (s.includes('ca')) return 'Ca2+';
    if (s.includes('zn')) return 'Zn2+';
    return c;
  };
  const normAnion = (a) => {
    const s = String(a || '').trim().toLowerCase();
    if (s.includes('cl')) return 'Cl-';
    if (s.includes('so4') || s.includes('sulfat')) return 'SO4(2-)';
    if (s.includes('hco3') || s.includes('co3') || s.includes('bicarbonat')) return 'HCO3-';
    return a;
  };

  const cationCorrect = trueSalt.cation === normCation(guessedCation);
  const anionCorrect = trueSalt.anion === normAnion(guessedAnion);
  const fullyCorrect = cationCorrect && anionCorrect;

  return Object.freeze({
    ok: true,
    fullyCorrect,
    cationCorrect,
    anionCorrect,
    trueSalt,
    feedbackEs: fullyCorrect
      ? `¡Excelente deducción analítica! Has identificado correctamente ${trueSalt.nameEs} (${trueSalt.formula}).`
      : `Deducción parcial: ${cationCorrect ? 'Catión correcto' : 'Catión incorrecto'} · ${anionCorrect ? 'Anión correcto' : 'Anión incorrecto'}. Revisa las evidencias experimentales.`
  });
}

export const evaluateSaltTest = executeDiagnosticTest;
export const evaluateSaltDeduction = evaluateStudentDeduction;
export const SALT_ANALYSIS_DISCLAIMER = SALT_ANALYSIS_ASSUMPTIONS_AND_LIMITATIONS;
export const QUALITATIVE_SALTS_CATALOG = Object.freeze(
  VERIFIED_SALTS_CATALOG.reduce((acc, salt) => {
    acc[salt.id] = Object.freeze({
      ...salt,
      testResults: Object.freeze({
        flame_test: executeDiagnosticTest(salt.id, 'flame_test'),
        agno3_test: executeDiagnosticTest(salt.id, 'agno3_test'),
        acid_test: executeDiagnosticTest(salt.id, 'acid_test'),
        naoh_test: executeDiagnosticTest(salt.id, 'naoh_test')
      })
    });
    return acc;
  }, {})
);

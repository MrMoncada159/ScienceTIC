/**
 * LAB QUEST 2.5D — Submódulo de Cálculo Científico de pH (Fase 8)
 * Capa: Lógica Química Pura (Desacoplada de UI y DOM)
 *
 * Responsabilidades:
 * - Cálculo riguroso de pH a partir de concentración molar efectiva de [H⁺] / [OH⁻].
 * - Prohibición estricta de medias aritméticas de pH (pH = (pH1 + pH2)/2 queda taxativamente prohibido).
 * - Distinción de medio acuoso vs. ausencia de fase acuosa (not_applicable).
 * - Neutralización estequiométrica de ácidos y bases fuertes y débiles.
 * - Registro de historial antes/después tras adiciones o reacciones.
 * - Trazabilidad de procedencia: 'calculated' | 'calculated_neutral' | 'estimated_hydrolysis' | 'not_applicable'.
 */

export const PH_CONSTANTS = Object.freeze({
  KW_25C: 1.0e-14,
  NEUTRAL_PH: 7.00,
  MIN_SCALE_PH: 0.0,
  MAX_SCALE_PH: 14.0,
  MIN_DETECTABLE_CONCENTRATION: 1.0e-14
});

/**
 * Tabla de caracterización ácido-base para las especies del catálogo.
 */
const ACID_BASE_SPECIES_DATA = Object.freeze({
  hcl: { type: 'strong_acid', protons: 1 },
  h2so4: { type: 'strong_acid', protons: 2 },
  ch3cooh: { type: 'weak_acid', ka: 1.75e-5, protons: 1 },
  naoh: { type: 'strong_base', hydroxides: 1 },
  nahco3: { type: 'amphiprotic_salt', typicalPh: 8.35 },
  cuso4: { type: 'acidic_salt', typicalPh: 4.20 },
  nacl: { type: 'neutral_salt' },
  agno3: { type: 'neutral_salt' },
  agcl: { type: 'insoluble_salt' },
  h2o: { type: 'neutral_solvent' }
});

/**
 * Redondea un valor numérico a N cifras decimales sin alterar cálculos internos.
 * @param {number} num
 * @param {number} decimals
 * @returns {number}
 */
function roundDecimals(num, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round((Number(num) + Number.EPSILON) * factor) / factor;
}

/**
 * Evalúa el pH científico de un recipiente a partir de su composición molar y volumen acuoso.
 * @param {object} vessel
 * @returns {object}
 */
export function computeVesselPh(vessel) {
  if (!vessel || !Array.isArray(vessel.components) || vessel.components.length === 0) {
    return Object.freeze({
      value: null,
      roundedValue: null,
      status: 'not_applicable',
      hIonMolarity: null,
      ohIonMolarity: null,
      classification: 'empty',
      reasonEs: 'Recipiente vacío sin disolución acuosa.',
      reasonEn: 'Empty vessel without aqueous solution.'
    });
  }

  // 1. Verificar si existe disolvente acuoso (agua o disoluciones con volumen líquido > 0)
  const aqueousComponents = vessel.components.filter(
    (c) => c.physicalPhase === 'aqueous' || c.physicalPhase === 'liquid' || c.substanceId === 'h2o'
  );
  const totalVolumeMl = vessel.currentVolumeMl || 0;

  if (aqueousComponents.length === 0 || totalVolumeMl <= 1e-4) {
    return Object.freeze({
      value: null,
      roundedValue: null,
      status: 'not_applicable',
      hIonMolarity: null,
      ohIonMolarity: null,
      classification: 'non_aqueous',
      reasonEs: 'No aplica: Ausencia de disolvente acuoso (el pH requiere fase líquida acuosa).',
      reasonEn: 'Not applicable: Absence of aqueous solvent (pH requires an aqueous liquid phase).'
    });
  }

  const volumeLiters = totalVolumeMl / 1000;

  // 2. Contabilizar moles de H⁺ y OH⁻ provenientes de ácidos y bases fuertes
  let totalHPlusMoles = 0;
  let totalOHMinusMoles = 0;
  let aceticMoles = 0;
  let bicarbonateMoles = 0;
  let copperSulfateMoles = 0;

  for (const comp of vessel.components) {
    const moles = Number(comp.moles) || 0;
    const species = ACID_BASE_SPECIES_DATA[comp.substanceId];
    if (!species || moles <= 0) continue;

    if (species.type === 'strong_acid') {
      totalHPlusMoles += moles * species.protons;
    } else if (species.type === 'strong_base') {
      totalOHMinusMoles += moles * species.hydroxides;
    } else if (comp.substanceId === 'ch3cooh') {
      aceticMoles += moles;
    } else if (comp.substanceId === 'nahco3') {
      bicarbonateMoles += moles;
    } else if (comp.substanceId === 'cuso4') {
      copperSulfateMoles += moles;
    }
  }

  // 3. Neutralización estequiométrica rigurosa
  const netHPlusMoles = totalHPlusMoles - totalOHMinusMoles;
  const netOHMinusMoles = totalOHMinusMoles - totalHPlusMoles;

  let calculatedPh = PH_CONSTANTS.NEUTRAL_PH;
  let hIonMolarity = 1.0e-7;
  let ohIonMolarity = 1.0e-7;
  let status = 'calculated';
  let classification = 'neutral';
  let explanationEs = 'Medio neutro equilibrado a 25 °C.';
  let explanationEn = 'Equilibrated neutral medium at 25 °C.';

  if (netHPlusMoles > 1.0e-11) {
    // Exceso de ácido fuerte
    hIonMolarity = netHPlusMoles / volumeLiters;
    calculatedPh = -Math.log10(hIonMolarity);
    ohIonMolarity = PH_CONSTANTS.KW_25C / Math.max(hIonMolarity, 1e-15);
    status = 'calculated';
    classification = 'acidic';
    explanationEs = `Ácido fuerte en exceso ([H⁺] = ${hIonMolarity.toExponential(3)} M).`;
    explanationEn = `Strong acid in excess ([H⁺] = ${hIonMolarity.toExponential(3)} M).`;
  } else if (netOHMinusMoles > 1.0e-11) {
    // Exceso de base fuerte
    ohIonMolarity = netOHMinusMoles / volumeLiters;
    const pOH = -Math.log10(ohIonMolarity);
    calculatedPh = 14.00 - pOH;
    hIonMolarity = PH_CONSTANTS.KW_25C / Math.max(ohIonMolarity, 1e-15);
    status = 'calculated';
    classification = 'basic';
    explanationEs = `Base fuerte en exceso ([OH⁻] = ${ohIonMolarity.toExponential(3)} M).`;
    explanationEn = `Strong base in excess ([OH⁻] = ${ohIonMolarity.toExponential(3)} M).`;
  } else {
    // Neutralización completa o sales/disolvente puro
    if (aceticMoles > 1.0e-8) {
      // Ácido débil monoprótico (Ka = 1.75e-5)
      const ca = aceticMoles / volumeLiters;
      hIonMolarity = Math.sqrt(1.75e-5 * ca);
      calculatedPh = -Math.log10(hIonMolarity);
      ohIonMolarity = PH_CONSTANTS.KW_25C / hIonMolarity;
      status = 'calculated';
      classification = 'weak_acidic';
      explanationEs = `Disociación de ácido acético débil (Ka = 1.75×10⁻⁵, Ca = ${ca.toFixed(3)} M).`;
      explanationEn = `Weak acetic acid dissociation (Ka = 1.75×10⁻⁵, Ca = ${ca.toFixed(3)} M).`;
    } else if (bicarbonateMoles > 1.0e-8) {
      // Sal anfótera de hidrólisis levemente básica
      calculatedPh = 8.35;
      hIonMolarity = 10 ** -8.35;
      ohIonMolarity = PH_CONSTANTS.KW_25C / hIonMolarity;
      status = 'estimated_hydrolysis';
      classification = 'mild_basic';
      explanationEs = 'Hidrólisis anfótera de hidrogenocarbonato de sodio (pH ≈ 8.35).';
      explanationEn = 'Amphiprotic hydrolysis of sodium hydrogen carbonate (pH ≈ 8.35).';
    } else if (copperSulfateMoles > 1.0e-8) {
      // Sal de catión de transición con hidrólisis ácida débil
      calculatedPh = 4.20;
      hIonMolarity = 10 ** -4.20;
      ohIonMolarity = PH_CONSTANTS.KW_25C / hIonMolarity;
      status = 'estimated_hydrolysis';
      classification = 'mild_acidic';
      explanationEs = 'Hidrólisis ácida de catión cobre(II) hidratado (pH ≈ 4.20).';
      explanationEn = 'Acidic hydrolysis of hydrated copper(II) cation (pH ≈ 4.20).';
    } else {
      // Disolvente puro o sal neutra (NaCl)
      calculatedPh = 7.00;
      hIonMolarity = 1.0e-7;
      ohIonMolarity = 1.0e-7;
      status = 'calculated_neutral';
      classification = 'neutral';
      explanationEs = 'Disolución neutra (H₂O pura o sales neutras como NaCl; Kw = 1.0×10⁻¹⁴).';
      explanationEn = 'Neutral solution (pure H₂O or neutral salts such as NaCl; Kw = 1.0×10⁻¹⁴).';
    }
  }

  // Acotar visualmente para el rango de la escala estándar 0 a 14
  const clampedPh = Math.min(14.0, Math.max(0.0, calculatedPh));
  const roundedPh = roundDecimals(clampedPh, 2);

  return Object.freeze({
    value: clampedPh,
    roundedValue: roundedPh,
    status,
    hIonMolarity,
    ohIonMolarity,
    classification,
    volumeAqueousMl: totalVolumeMl,
    explanationEs,
    explanationEn,
    isAcidic: roundedPh < 7.0,
    isBasic: roundedPh > 7.0,
    isNeutral: roundedPh === 7.0
  });
}

/**
 * Registra una transición inmutable en el historial de pH del experimento (antes/después).
 * @param {object|null} prevPh
 * @param {object} currentPh
 * @param {string} [causeEs]
 * @param {string} [causeEn]
 * @returns {object}
 */
export function recordPhTransition(prevPh, currentPh, causeEs = 'Adición de reactivo', causeEn = 'Reagent addition') {
  let beforeVal = null;
  let beforeStatus = 'none';
  if (typeof prevPh === 'number') {
    beforeVal = roundDecimals(prevPh, 2);
    beforeStatus = 'numeric_input';
  } else if (typeof prevPh === 'object' && prevPh !== null) {
    beforeVal = prevPh.roundedValue ?? prevPh.value ?? null;
    beforeStatus = prevPh.status ?? 'none';
  }

  let afterVal = null;
  let afterStatus = 'active';
  if (typeof currentPh === 'number') {
    afterVal = roundDecimals(currentPh, 2);
    afterStatus = 'numeric_input';
  } else if (typeof currentPh === 'object' && currentPh !== null) {
    afterVal = currentPh.roundedValue ?? currentPh.value ?? null;
    afterStatus = currentPh.status ?? 'active';
  }

  const delta = (beforeVal !== null && afterVal !== null)
    ? roundDecimals(afterVal - beforeVal, 2)
    : null;

  return Object.freeze({
    timestamp: Date.now(),
    beforePh: beforeVal,
    afterPh: afterVal,
    deltaPh: delta,
    beforeStatus,
    afterStatus,
    causeEs: String(causeEs).slice(0, 100),
    causeEn: String(causeEn).slice(0, 100)
  });
}

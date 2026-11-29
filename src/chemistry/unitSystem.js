/**
 * LAB QUEST 2.5D — Quantitative Units & Concentrations Subsystem (Fase 7)
 * Capa: Lógica Química Pura y Metrología Dimensional
 *
 * REGLAS ARQUITECTÓNICAS CRÍTICAS (Fase 7):
 * 1. Precisión interna vs. Redondeo de presentación: Prohibido redondear prematuramente
 *    valores numéricos en el estado o cálculos estequiométricos (conservación estricta Δm < 10⁻⁶ g).
 *    El redondeo se reserva exclusivamente para las funciones de visualización en UI.
 * 2. Separación conceptual: No confundir cantidad de sustancia (mol, mmol) con concentración molar (M = mol/L).
 * 3. Prohibición de propiedades inventadas: Si falta masa molar (M) o densidad (ρ) o está en
 *    `pending_review` / `unknown`, se bloquea el cálculo y se informa; PROHIBIDO asumir ρ = 1.0 g/mL
 *    para sustancias que no sean agua líquida verificada.
 * 4. Trazabilidad del origen: Se diferencia explícitamente entre valores introducidos por usuario
 *    (`input`), valores calculados exactamente (`calculated`) y valores aproximados didácticamente (`approximated`).
 */

import { computeMolarMass } from './formulaUtils.js';

/**
 * Magnitudes soportadas, unidades asociadas y factores respecto a la unidad base de laboratorio.
 */
export const SUPPORTED_QUANTITIES = Object.freeze({
  mass: Object.freeze({
    id: 'mass',
    nameEs: 'Masa',
    nameEn: 'Mass',
    baseUnit: 'g',
    units: Object.freeze(['mg', 'g', 'kg']),
    ratiosToBase: Object.freeze({
      mg: 0.001,
      g: 1.0,
      kg: 1000.0
    }),
    labelsEs: Object.freeze({
      mg: 'Miligramos (mg)',
      g: 'Gramos (g)',
      kg: 'Kilogramos (kg)'
    }),
    labelsEn: Object.freeze({
      mg: 'Milligrams (mg)',
      g: 'Grams (g)',
      kg: 'Kilograms (kg)'
    })
  }),

  volume: Object.freeze({
    id: 'volume',
    nameEs: 'Volumen',
    nameEn: 'Volume',
    baseUnit: 'mL',
    units: Object.freeze(['drops', 'mL', 'L']),
    ratiosToBase: Object.freeze({
      drops: 0.05, // 1 gota ≈ 0.05 mL (didáctica aproximada: 20 gotas = 1.0 mL)
      mL: 1.0,
      L: 1000.0
    }),
    labelsEs: Object.freeze({
      drops: 'Gotas didácticas (~0.05 mL)',
      mL: 'Mililitros (mL)',
      L: 'Litros (L)'
    }),
    labelsEn: Object.freeze({
      drops: 'Didactic drops (~0.05 mL)',
      mL: 'Milliliters (mL)',
      L: 'Liters (L)'
    })
  }),

  amount_of_substance: Object.freeze({
    id: 'amount_of_substance',
    nameEs: 'Cantidad de sustancia',
    nameEn: 'Amount of substance',
    baseUnit: 'mol',
    units: Object.freeze(['mmol', 'mol']),
    ratiosToBase: Object.freeze({
      mmol: 0.001,
      mol: 1.0
    }),
    labelsEs: Object.freeze({
      mmol: 'Milimoles (mmol)',
      mol: 'Moles (mol)'
    }),
    labelsEn: Object.freeze({
      mmol: 'Millimoles (mmol)',
      mol: 'Moles (mol)'
    })
  }),

  concentration: Object.freeze({
    id: 'concentration',
    nameEs: 'Concentración molar',
    nameEn: 'Molar concentration',
    baseUnit: 'M',
    units: Object.freeze(['M', 'mol/L', 'mmol/mL']),
    ratiosToBase: Object.freeze({
      M: 1.0,
      'mol/L': 1.0,
      'mmol/mL': 1.0
    }),
    labelsEs: Object.freeze({
      M: 'Molaridad (M)',
      'mol/L': 'Moles por litro (mol/L)',
      'mmol/mL': 'Milimoles por mililitro (mmol/mL)'
    }),
    labelsEn: Object.freeze({
      M: 'Molarity (M)',
      'mol/L': 'Moles per liter (mol/L)',
      'mmol/mL': 'Millimoles per milliliter (mmol/mL)'
    })
  })
});

/**
 * Catálogo plano de todas las unidades válidas en el sistema.
 */
export const ALL_SUPPORTED_UNITS = Object.freeze([
  'mg', 'g', 'kg',
  'drops', 'mL', 'L',
  'mmol', 'mol',
  'M', 'mol/L', 'mmol/mL'
]);

/**
 * Devuelve el tipo de magnitud al que pertenece una unidad.
 * @param {string} unit
 * @returns {'mass'|'volume'|'amount_of_substance'|'concentration'|null}
 */
export function getQuantityType(unit) {
  const clean = String(unit ?? '').trim();
  for (const q of Object.values(SUPPORTED_QUANTITIES)) {
    if (q.units.includes(clean)) {
      return q.id;
    }
  }
  return null;
}

/**
 * Comprueba si dos unidades son dimensionalmente compatibles (misma magnitud).
 * @param {string} unitA
 * @param {string} unitB
 * @returns {boolean}
 */
export function areUnitsDimensionallyCompatible(unitA, unitB) {
  const typeA = getQuantityType(unitA);
  const typeB = getQuantityType(unitB);
  return Boolean(typeA && typeB && typeA === typeB);
}

/**
 * Convierte un valor entre dos unidades de la misma magnitud física sin redondear prematuramente.
 * @param {number|string} rawValue
 * @param {string} fromUnit
 * @param {string} toUnit
 * @returns {{
 *   ok: boolean,
 *   value?: number,
 *   fromUnit?: string,
 *   toUnit?: string,
 *   quantityType?: string,
 *   provenance?: 'calculated'|'approximated',
 *   formula?: string,
 *   errorCode?: string,
 *   meta?: object
 * }}
 */
export function convertUnit(rawValue, fromUnit, toUnit) {
  const num = Number(rawValue);
  if (!Number.isFinite(num)) {
    return { ok: false, errorCode: 'INVALID_NUMERIC_VALUE', meta: { rawValue } };
  }
  if (num < 0) {
    return { ok: false, errorCode: 'NEGATIVE_QUANTITY_NOT_ALLOWED', meta: { rawValue } };
  }

  const cleanFrom = String(fromUnit ?? '').trim();
  const cleanTo = String(toUnit ?? '').trim();

  const typeFrom = getQuantityType(cleanFrom);
  const typeTo = getQuantityType(cleanTo);

  if (!typeFrom || !typeTo) {
    return {
      ok: false,
      errorCode: 'UNRECOGNIZED_UNIT',
      meta: { fromUnit: cleanFrom, toUnit: cleanTo }
    };
  }

  if (typeFrom !== typeTo) {
    return {
      ok: false,
      errorCode: 'INCOMPATIBLE_DIMENSIONS',
      meta: {
        fromUnit: cleanFrom,
        toUnit: cleanTo,
        dimensionFrom: typeFrom,
        dimensionTo: typeTo
      }
    };
  }

  if (cleanFrom === cleanTo) {
    return {
      ok: true,
      value: num,
      fromUnit: cleanFrom,
      toUnit: cleanTo,
      quantityType: typeFrom,
      provenance: 'calculated',
      formula: `${cleanFrom} = ${cleanTo}`
    };
  }

  const quantityDef = SUPPORTED_QUANTITIES[typeFrom];
  const ratioFrom = quantityDef.ratiosToBase[cleanFrom];
  const ratioTo = quantityDef.ratiosToBase[cleanTo];

  // Conversión exacta en coma flotante hacia la unidad base y luego a la unidad destino
  const valueInBase = num * ratioFrom;
  const targetValue = valueInBase / ratioTo;

  const isApprox = cleanFrom === 'drops' || cleanTo === 'drops';
  const provenance = isApprox ? 'approximated' : 'calculated';
  const formula = `${num} ${cleanFrom} × (${ratioFrom} / ${ratioTo}) = ${targetValue} ${cleanTo}`;

  return {
    ok: true,
    value: targetValue,
    fromUnit: cleanFrom,
    toUnit: cleanTo,
    quantityType: typeFrom,
    provenance,
    formula
  };
}

/**
 * Resuelve la masa molar verificada de una sustancia.
 * Rechaza terminantemente inventar masas para mezclas o datos en `pending_review`.
 * @param {object} substance
 * @returns {{ ok: boolean, molarMass?: number, source?: string, errorCode?: string, reason?: string }}
 */
export function resolveVerifiedMolarMass(substance) {
  if (!substance) {
    return { ok: false, errorCode: 'MISSING_SUBSTANCE_RECORD' };
  }

  // Si es mezcla o indicador complejo (ej. indicador universal), no posee masa molar pura
  if (substance.entityKind === 'mixture' || substance.entityKind === 'indicator') {
    return {
      ok: false,
      errorCode: 'MOLAR_MASS_NOT_APPLICABLE_FOR_MIXTURE',
      reason: 'Las mezclas e indicadores no tienen masa molar definida ni aplicable para cálculos moleculares.'
    };
  }

  const prop = substance.properties?.molarMass;
  if (prop && (prop.status === 'verified' || prop.status === 'calculated') && typeof prop.value === 'number' && prop.value > 0) {
    return {
      ok: true,
      molarMass: prop.value,
      source: 'catalog_verified'
    };
  }

  // Si tiene fórmula química válida y verificada, la calculamos por pesos atómicos estándar IUPAC 2021
  if (substance.formula) {
    try {
      const derived = computeMolarMass(substance.formula);
      if (typeof derived === 'number' && derived > 0) {
        return {
          ok: true,
          molarMass: derived,
          source: 'iupac_2021_atomic_weights'
        };
      }
    } catch {
      // Ignorar fallo y reportar propiedad no verificada
    }
  }

  return {
    ok: false,
    errorCode: 'MISSING_OR_UNVERIFIED_MOLAR_MASS',
    reason: `La masa molar de "${substance.id}" no está verificada en el catálogo (estado: ${prop?.status || 'unknown'}). Prohibido inventar datos.`
  };
}

/**
 * Resuelve la densidad verificada de una sustancia.
 * REGLA 3: Prohibido inventar ρ = 1.0 g/mL para sustancias que no sean agua líquida verificada.
 * @param {object} substance
 * @returns {{ ok: boolean, densityGPerMl?: number, errorCode?: string, reason?: string }}
 */
export function resolveVerifiedDensity(substance) {
  if (!substance) {
    return { ok: false, errorCode: 'MISSING_SUBSTANCE_RECORD' };
  }

  const prop = substance.properties?.density;
  if (prop && (prop.status === 'verified' || prop.status === 'calculated') && typeof prop.value === 'number' && prop.value > 0) {
    let factor = 1.0;
    const unit = String(prop.unit || 'g/cm³').trim();
    if (unit === 'g/cm³' || unit === 'g/mL') {
      factor = 1.0;
    } else if (unit === 'g/L') {
      factor = 0.001;
    } else if (unit === 'kg/m³') {
      factor = 0.001;
    }

    return {
      ok: true,
      densityGPerMl: prop.value * factor,
      rawUnit: unit
    };
  }

  return {
    ok: false,
    errorCode: 'UNVERIFIED_DENSITY',
    reason: `La densidad de "${substance.id}" no está verificada o no aplica (estado: ${prop?.status || 'unknown'}). No se asume densidad por defecto.`
  };
}

/**
 * Calcula la cantidad de sustancia en moles a partir de una masa dada (n = m / M).
 * @param {number|string} massValue
 * @param {string} massUnit ('mg'|'g'|'kg')
 * @param {object} substance
 * @returns {{
 *   ok: boolean,
 *   moles?: number,
 *   massG?: number,
 *   molarMass?: number,
 *   provenance?: 'calculated',
 *   formula?: string,
 *   steps?: string[],
 *   errorCode?: string,
 *   reason?: string
 * }}
 */
export function computeMolesFromMass(massValue, massUnit, substance) {
  const conv = convertUnit(massValue, massUnit, 'g');
  if (!conv.ok) {
    return conv;
  }
  const massG = conv.value;

  const mmRes = resolveVerifiedMolarMass(substance);
  if (!mmRes.ok) {
    return mmRes;
  }
  const M = mmRes.molarMass;

  // n = m / M sin redondeo prematuro
  const moles = massG / M;

  return {
    ok: true,
    moles,
    massG,
    molarMass: M,
    provenance: 'calculated',
    formula: 'n = m / M',
    steps: [
      `1. Conversión de masa a unidad base: ${massValue} ${massUnit} = ${massG} g`,
      `2. Masa molar verificada: ${M} g/mol`,
      `3. n = ${massG} g / ${M} g/mol = ${moles} mol`
    ]
  };
}

/**
 * Calcula los moles de soluto a partir del volumen y la concentración molar (n = C × V_L).
 * REGLA 2: No confundir cantidad de sustancia con concentración.
 * @param {number|string} volumeValue
 * @param {string} volumeUnit ('mL'|'L'|'drops')
 * @param {number|string} concentrationValue
 * @param {string} concentrationUnit ('M'|'mol/L')
 * @returns {{
 *   ok: boolean,
 *   moles?: number,
 *   volumeMl?: number,
 *   volumeL?: number,
 *   molarity?: number,
 *   provenance?: 'calculated'|'approximated',
 *   formula?: string,
 *   steps?: string[],
 *   errorCode?: string
 * }}
 */
export function computeMolesFromVolumeAndConcentration(
  volumeValue,
  volumeUnit,
  concentrationValue,
  concentrationUnit = 'M'
) {
  const volConv = convertUnit(volumeValue, volumeUnit, 'L');
  if (!volConv.ok) {
    return volConv;
  }
  const volumeL = volConv.value;
  const volumeMl = volumeL * 1000.0;

  const concNum = Number(concentrationValue);
  if (!Number.isFinite(concNum) || concNum <= 0) {
    return {
      ok: false,
      errorCode: 'INVALID_CONCENTRATION_VALUE',
      meta: { concentrationValue }
    };
  }

  const concType = getQuantityType(concentrationUnit);
  if (concType !== 'concentration') {
    return {
      ok: false,
      errorCode: 'INCOMPATIBLE_CONCENTRATION_UNIT',
      meta: { concentrationUnit }
    };
  }

  // n = C × V_L en coma flotante completa
  const moles = concNum * volumeL;
  const isApprox = volumeUnit === 'drops';
  const provenance = isApprox ? 'approximated' : 'calculated';

  return {
    ok: true,
    moles,
    volumeMl,
    volumeL,
    molarity: concNum,
    provenance,
    formula: 'n = C × V_L',
    steps: [
      `1. Volumen en litros: ${volumeValue} ${volumeUnit} = ${volumeL} L (${volumeMl} mL)`,
      `2. Concentración molar: ${concNum} M (mol/L)`,
      `3. n = ${concNum} mol/L × ${volumeL} L = ${moles} mol`
    ]
  };
}

/**
 * Calcula la masa en gramos a partir de moles y masa molar (m = n × M).
 * @param {number|string} molesValue
 * @param {string} molesUnit ('mmol'|'mol')
 * @param {object} substance
 */
export function computeMassFromMoles(molesValue, molesUnit, substance) {
  const molConv = convertUnit(molesValue, molesUnit, 'mol');
  if (!molConv.ok) {
    return molConv;
  }
  const moles = molConv.value;

  const mmRes = resolveVerifiedMolarMass(substance);
  if (!mmRes.ok) {
    return mmRes;
  }
  const M = mmRes.molarMass;

  const massG = moles * M;

  return {
    ok: true,
    massG,
    moles,
    molarMass: M,
    provenance: 'calculated',
    formula: 'm = n × M',
    steps: [
      `1. Moles en unidad base: ${molesValue} ${molesUnit} = ${moles} mol`,
      `2. Masa molar verificada: ${M} g/mol`,
      `3. m = ${moles} mol × ${M} g/mol = ${massG} g`
    ]
  };
}

/**
 * Calcula el volumen desplazado o real a partir de masa y densidad verificada (V = m / ρ).
 * Bloquea cualquier sustancia sin densidad verificada.
 * @param {number|string} massValue
 * @param {string} massUnit ('mg'|'g'|'kg')
 * @param {object} substance
 */
export function computeVolumeFromMassAndDensity(massValue, massUnit, substance) {
  const massConv = convertUnit(massValue, massUnit, 'g');
  if (!massConv.ok) {
    return massConv;
  }
  const massG = massConv.value;

  const densRes = resolveVerifiedDensity(substance);
  if (!densRes.ok) {
    return densRes;
  }
  const rho = densRes.densityGPerMl;

  const volumeMl = massG / rho;

  return {
    ok: true,
    volumeMl,
    massG,
    densityGPerMl: rho,
    provenance: 'calculated',
    formula: 'V = m / ρ',
    steps: [
      `1. Masa en gramos: ${massValue} ${massUnit} = ${massG} g`,
      `2. Densidad verificada: ${rho} g/mL`,
      `3. V = ${massG} g / ${rho} g/mL = ${volumeMl} mL`
    ]
  };
}

/**
 * Calcula la concentración molar resultante dados moles de soluto y volumen de disolución en mL.
 * @param {number} moles
 * @param {number} solutionVolumeMl
 * @returns {number|null}
 */
export function computeMolarity(moles, solutionVolumeMl) {
  if (typeof moles !== 'number' || typeof solutionVolumeMl !== 'number') return null;
  if (solutionVolumeMl <= 0 || moles < 0) return null;
  const volumeL = solutionVolumeMl / 1000.0;
  return moles / volumeL;
}

/**
 * Formatea una cantidad física para su presentación visual en la UI.
 * REGLA 1: NUNCA muta ni redondea el valor numérico interno del estado.
 *
 * @param {number|string} value
 * @param {string} unit
 * @param {object} [options]
 * @returns {string}
 */
export function formatQuantityForDisplay(value, unit, options = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return 'N/A';
  }

  const cleanUnit = String(unit ?? '').trim();
  const qType = getQuantityType(cleanUnit);

  if (qType === 'mass') {
    if (cleanUnit === 'mg') {
      return `${num >= 10 ? num.toFixed(1) : num.toFixed(2)} mg`;
    }
    if (cleanUnit === 'kg') {
      return `${num.toFixed(4)} kg`;
    }
    // g por defecto
    if (num >= 100) return `${num.toFixed(2)} g`;
    if (num >= 1) return `${num.toFixed(3)} g`;
    return `${num.toFixed(4)} g`;
  }

  if (qType === 'volume') {
    if (cleanUnit === 'drops') {
      return `${Math.round(num)} gotas`;
    }
    if (cleanUnit === 'L') {
      return `${num.toFixed(4)} L`;
    }
    // mL por defecto
    if (num >= 100) return `${num.toFixed(1)} mL`;
    return `${num.toFixed(2)} mL`;
  }

  if (qType === 'amount_of_substance') {
    if (cleanUnit === 'mmol') {
      return `${num.toFixed(3)} mmol`;
    }
    // mol por defecto
    if (num >= 0.01) return `${num.toFixed(4)} mol`;
    if (num >= 0.0001) return `${num.toFixed(5)} mol`;
    return `${num.toExponential(3)} mol`;
  }

  if (qType === 'concentration') {
    return `${num.toFixed(2)} M`;
  }

  return `${num.toFixed(2)} ${cleanUnit}`;
}

/**
 * Construye el desglose pedagógico cuantitativo paso a paso para el panel educativo del laboratorio.
 * @param {object} vessel
 * @param {object} reactionResult
 * @param {object} [catalogRepo]
 * @returns {{
 *   hasData: boolean,
 *   additionsBreakdown: Array<{
 *     step: number,
 *     substanceId: string,
 *     name: string,
 *     inputQuantity: string,
 *     baseQuantity: string,
 *     molesInfo: string,
 *     provenance: 'input'|'calculated'|'approximated',
 *     steps: string[]
 *   }>,
 *   stoichiometryBreakdown: {
 *     molecularEquation: string,
 *     limitingReactant: string,
 *     advanceMoles: number,
 *     excessReactants: string[],
 *     massAudit: string,
 *     deductionSteps: string[]
 *   }|null
 * }}
 */
export function buildQuantitativeBreakdown(vessel, reactionResult, catalogRepo = null) {
  if (!vessel || !Array.isArray(vessel.components) || vessel.components.length === 0) {
    return {
      hasData: false,
      additionsBreakdown: [],
      stoichiometryBreakdown: null
    };
  }

  const additionsBreakdown = vessel.components.map((comp, idx) => {
    const substance = catalogRepo?.getSubstanceById(comp.substanceId) || null;
    const name = comp.nameEs || comp.substanceId;
    const inputQuantity = `${comp.amountInOriginalUnit} ${comp.unitUsed}`;
    const baseQuantity = `${comp.occupiedVolumeMl} mL · ${comp.addedMassG} g`;

    let molesInfo = 'Moles no evaluables';
    let provenance = comp.provenance || 'calculated';
    const steps = [];

    steps.push(`Entrada dosificada: ${inputQuantity} [ORIGEN: ${provenance.toUpperCase()}]`);

    if (comp.unitUsed === 'drops') {
      provenance = 'approximated';
      steps.push(`Conversión aproximada de gotas: ${comp.amountInOriginalUnit} gotas × 0.05 mL/gota = ${comp.occupiedVolumeMl} mL`);
    }

    if (comp.concentration?.value && comp.concentration?.unit === 'M') {
      const volL = comp.occupiedVolumeMl / 1000.0;
      const moles = comp.concentration.value * volL;
      molesInfo = `${formatQuantityForDisplay(moles, 'mol')} (${formatQuantityForDisplay(moles * 1000, 'mmol')})`;
      steps.push(`Disolución acuosa ${comp.concentration.value} M: n = C × V_L = ${comp.concentration.value} M × ${volL.toFixed(4)} L = ${moles.toFixed(6)} mol [CALCULADO]`);
    } else if (substance) {
      const mmRes = resolveVerifiedMolarMass(substance);
      if (mmRes.ok) {
        const moles = comp.addedMassG / mmRes.molarMass;
        molesInfo = `${formatQuantityForDisplay(moles, 'mol')} (${formatQuantityForDisplay(moles * 1000, 'mmol')})`;
        steps.push(`n = m / M = ${comp.addedMassG} g / ${mmRes.molarMass.toFixed(3)} g/mol = ${moles.toFixed(6)} mol [CALCULADO]`);
      } else {
        molesInfo = 'Masa molar no disponible';
        steps.push(`Masa molar: ${mmRes.reason} [NO SE PUEDE CALCULAR]`);
      }
    }

    return {
      step: idx + 1,
      substanceId: comp.substanceId,
      name,
      inputQuantity,
      baseQuantity,
      molesInfo,
      provenance,
      steps
    };
  });

  let stoichiometryBreakdown = null;
  if (reactionResult?.executed && (reactionResult?.execution || reactionResult?.limitingReactant)) {
    const exec = reactionResult.execution || reactionResult;
    const deductionSteps = [];

    deductionSteps.push(`Ecuación ajustada: ${exec.equations?.molecular || 'N/A'}`);

    if (exec.limitingReactant) {
      const lr = exec.limitingReactant;
      const initial = typeof lr.initialMoles === 'number' ? lr.initialMoles : 0;
      const coeff = typeof lr.coefficient === 'number' ? lr.coefficient : 1;
      deductionSteps.push(
        `Reactivo limitante: ${lr.formula} (${lr.nameEs || lr.substanceId}) con n/ν = ${(initial / coeff).toFixed(6)} mol [CALCULADO]`
      );
    }

    const advance = exec.reactionAdvanceMoles ?? exec.extentMol ?? 0;
    deductionSteps.push(`Avance estequiométrico: ξ = ${advance} mol [CALCULADO]`);

    if (Array.isArray(exec.excessReactants) && exec.excessReactants.length > 0) {
      const excessStr = exec.excessReactants
        .map((er) => `${er.formula}: remanente ${formatQuantityForDisplay(er.remainingMoles ?? er.excessMoles, 'mol')} (${formatQuantityForDisplay(er.remainingMassG ?? er.excessMassG, 'g')})`)
        .join('; ');
      deductionSteps.push(`Reactivos en exceso: ${excessStr} [CALCULADO]`);
    }

    const audit = reactionResult.massConservationAudit || exec.massConservationAudit;
    const massAuditStr = audit?.massConserved
      ? `Conservación estricta de masa: Balance OK (Δm = ${audit.massDeltaG.toFixed(8)} g < 10⁻⁶ g)`
      : 'Balance de masa no verificado';
    deductionSteps.push(massAuditStr);

    stoichiometryBreakdown = {
      molecularEquation: exec.equations?.molecular || '',
      limitingReactant: exec.limitingReactant?.formula || 'N/A',
      advanceMoles: advance,
      excessReactants: exec.excessReactants?.map((e) => e.formula) || [],
      massAudit: massAuditStr,
      deductionSteps
    };
  }

  return {
    hasData: true,
    additionsBreakdown,
    stoichiometryBreakdown
  };
}

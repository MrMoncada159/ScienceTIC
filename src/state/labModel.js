/**
 * LAB QUEST 2.5D — Laboratory Experiment & Vessel State Model (Fase 5)
 * Capa: Lógica de Negocio y Estado del Laboratorio (100% Desacoplada del DOM)
 *
 * Responsabilidades:
 * - Modelar el experimento activo (ID, nombre opcional, condiciones ambientales iniciales,
 *   lista ordenada de adiciones, historial de acciones y resultados estequiométricos de reacción).
 * - Modelar los recipientes de la mesa (capacidad máxima definida, volumen actual, masa total,
 *   nivel visual %, componentes con sus proporciones, estado físico y firma de estado evaluado).
 * - Validar rigurosamente cantidades, unidades y capacidad máxima.
 * - Conectar el motor determinista de reacciones (Fase 5) para evaluar transformaciones químicas,
 *   disoluciones físicas y mezclas inertes sin aleatoriedad ni bucles.
 * - Garantizar inmutabilidad profunda (Object.freeze).
 */

import { createReactionEngine } from '../chemistry/reactionEngine.js';
import {
  convertUnit,
  getQuantityType,
  resolveVerifiedMolarMass,
  resolveVerifiedDensity
} from '../chemistry/unitSystem.js';
import {
  TEMPERATURE_LIMITS,
  clampTemperature,
  clampHeaterTemperature,
  validateTemperatureInput,
  evaluateThermalState,
  simulateTemperatureMeasurement,
  createThermalHistoryEntry
} from '../chemistry/temperatureModel.js';
import {
  createInitialClockState,
  setTimeSpeed,
  advanceVirtualTime,
  formatVirtualTime
} from './virtualClock.js';
import {
  computeVesselPh,
  recordPhTransition
} from '../chemistry/phEngine.js';
import {
  resolveVesselIndicatorAppearance
} from '../chemistry/indicatorData.js';
import {
  evaluateVesselSolubility
} from '../chemistry/solubilityEngine.js';
import {
  createInitialInstrumentsState,
  getInstrumentDefinition
} from '../lab/instrumentRegistry.js';

let defaultEngineInstance = null;
function getDefaultReactionEngine() {
  if (!defaultEngineInstance) {
    defaultEngineInstance = createReactionEngine();
  }
  return defaultEngineInstance;
}

export const DEFAULT_VESSEL_SPECS = Object.freeze([
  Object.freeze({
    id: 'beaker_250',
    type: 'beaker',
    labelEs: 'Vaso de precipitados 250 mL',
    labelEn: '250 mL Beaker',
    shortEs: 'Vaso 250 mL',
    shortEn: '250 mL Beaker',
    maxCapacityMl: 250
  }),
  Object.freeze({
    id: 'erlenmeyer_150',
    type: 'erlenmeyer',
    labelEs: 'Matraz Erlenmeyer 150 mL',
    labelEn: '150 mL Erlenmeyer Flask',
    shortEs: 'Matraz 150 mL',
    shortEn: '150 mL Flask',
    maxCapacityMl: 150
  }),
  Object.freeze({
    id: 'test_tube_1',
    type: 'test_tube',
    labelEs: 'Tubo de ensayo A (50 mL)',
    labelEn: 'Test Tube A (50 mL)',
    shortEs: 'Tubo 50 mL',
    shortEn: '50 mL Tube',
    maxCapacityMl: 50
  })
]);

export const VALID_DOSING_UNITS = Object.freeze([
  'mg', 'g', 'kg',
  'drops', 'mL', 'L',
  'mmol', 'mol'
]);

const SOLID_FORM_TYPES = Object.freeze([
  'solid_crystals',
  'solid_powder',
  'solid_granules',
  'solid_ribbon'
]);

const STRICT_NUMERIC_PATTERN = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;

function round4(num) {
  return Math.round((Number(num) + Number.EPSILON) * 10000) / 10000;
}

function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

/**
 * Congela recursivamente un árbol de datos para garantizar que el DOM/UI
 * jamás pueda mutar el estado interno de forma inconsistente.
 * @template T
 * @param {T} obj
 * @returns {T}
 */
export function deepFreeze(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i += 1) {
      deepFreeze(obj[i]);
    }
    return Object.freeze(obj);
  }
  const keys = Object.keys(obj);
  for (const key of keys) {
    deepFreeze(obj[key]);
  }
  return Object.freeze(obj);
}

/**
 * Clona profundamente un estado serializable y lo congela.
 * @template T
 * @param {T} obj
 * @returns {T}
 */
export function cloneAndFreeze(obj) {
  return deepFreeze(JSON.parse(JSON.stringify(obj)));
}

/**
 * Determina la fase física efectiva de una presentación del catálogo.
 * @param {object} presentation
 * @param {object} substance
 * @returns {'solid'|'liquid'|'aqueous'|'gas'}
 */
export function resolvePresentationPhase(presentation, substance) {
  const form = presentation?.formType || '';
  if (SOLID_FORM_TYPES.includes(form)) return 'solid';
  if (form === 'pure_liquid') return 'liquid';
  if (form === 'aqueous_solution' || form === 'indicator_solution') return 'aqueous';
  if (form === 'gas') return 'gas';

  const ref = substance?.referenceState || 'solid';
  if (ref === 'liquid' || ref === 'aqueous' || ref === 'gas') return ref;
  return 'solid';
}

/**
 * Devuelve las unidades de dosificación físicamente compatibles con una presentación.
 * Fase 7: Respeta compatibilidad dimensional estricta por fase y presentación.
 * @param {object} presentation
 * @param {object} substance
 * @returns {readonly string[]}
 */
export function getCompatibleUnitsForPresentation(presentation, substance) {
  const form = presentation?.formType || '';
  if (SOLID_FORM_TYPES.includes(form)) {
    return Object.freeze(['g', 'mg', 'kg', 'mol', 'mmol']);
  }
  if (form === 'pure_liquid' || form === 'aqueous_solution') {
    return Object.freeze(['mL', 'L']);
  }
  if (form === 'indicator_solution') {
    return Object.freeze(['drops', 'mL', 'L']);
  }
  if (form === 'gas') {
    return Object.freeze(['mol', 'mmol', 'mL', 'L']);
  }

  const phase = resolvePresentationPhase(presentation, substance);
  if (phase === 'solid') return Object.freeze(['g', 'mg', 'kg', 'mol', 'mmol']);
  if (phase === 'gas') return Object.freeze(['mol', 'mmol', 'mL', 'L']);
  return Object.freeze(['mL', 'L']);
}

/**
 * Crea el estado limpio inicial de un recipiente según su especificación.
 * @param {object} spec
 */
export function createEmptyVesselState(spec, initialTemp = null, extraMeta = {}) {
  const defaultTemp = typeof initialTemp === 'number'
    ? clampHeaterTemperature(initialTemp)
    : (typeof spec.temperatureC === 'number' ? clampHeaterTemperature(spec.temperatureC) : TEMPERATURE_LIMITS.ROOM_TEMPERATURE_C);
  const measurement = simulateTemperatureMeasurement(defaultTemp);
  const instanceNumber = Math.max(1, Math.round(Number(extraMeta.instanceNumber ?? spec.instanceNumber) || 1));
  return deepFreeze({
    id: spec.id,
    type: spec.type,
    instanceNumber,
    labelEs: spec.labelEs,
    labelEn: spec.labelEn,
    shortEs: spec.shortEs,
    shortEn: spec.shortEn,
    maxCapacityMl: spec.maxCapacityMl,
    temperatureC: defaultTemp,
    measuredTempC: measurement.measuredTempC,
    thermalState: evaluateThermalState(defaultTemp, { hasAqueousPhase: false }),
    currentVolumeMl: 0,
    totalMassG: 0,
    fillLevelPercent: 0,
    physicalStateSummary: 'empty',
    dominantColorHex: '#8AB8CE',
    lastEvaluatedSignature: null,
    components: [],
    ph: Object.freeze({
      value: null,
      roundedValue: null,
      status: 'not_applicable',
      hIonMolarity: null,
      ohIonMolarity: null,
      classification: 'empty',
      reasonEs: 'Recipiente vacío sin disolución acuosa.',
      reasonEn: 'Empty vessel without aqueous solution.'
    }),
    indicatorAppearance: null,
    solubilityState: Object.freeze({
      hasSolvent: false,
      waterVolumeMl: 0,
      totalDissolvedG: 0,
      totalSedimentG: 0,
      isSaturated: false,
      state: 'empty',
      solutes: [],
      precipitates: [],
      summaryEs: 'Recipiente vacío.',
      summaryEn: 'Empty vessel.'
    })
  });
}

/**
 * Recalcula las métricas derivadas de un recipiente a partir de su lista de componentes.
 * Fase 8: Integra cálculo científico de pH, viraje cromático de indicadores,
 * evaluación térmica y curvas de solubilidad S(T).
 * @param {object} vessel
 * @param {Array<object>} rawComponents
 * @param {object} [options]
 * @param {number} [options.temperatureC]
 */
function recomputeVesselFromComponents(vessel, rawComponents, options = {}) {
  const temperatureC = typeof options.temperatureC === 'number'
    ? clampHeaterTemperature(options.temperatureC)
    : (typeof vessel.temperatureC === 'number' ? clampHeaterTemperature(vessel.temperatureC) : TEMPERATURE_LIMITS.ROOM_TEMPERATURE_C);

  const activeComponents = rawComponents
    .filter((c) => c.occupiedVolumeMl > 1e-6 || c.addedMassG > 1e-6)
    .map((c) => ({ ...c }));

  if (activeComponents.length === 0) {
    return createEmptyVesselState(vessel, temperatureC);
  }

  const totalVolumeMl = activeComponents.reduce(
    (acc, c) => acc + Number(c.occupiedVolumeMl || 0),
    0
  );
  const totalMassG = activeComponents.reduce(
    (acc, c) => acc + Number(c.addedMassG || 0),
    0
  );

  // Proporciones porcentuales de cada componente en el recipiente
  const normalizedComponents = activeComponents.map((comp) => {
    const proportionPercent = totalVolumeMl > 0
      ? round2((comp.occupiedVolumeMl / totalVolumeMl) * 100)
      : round2(100 / activeComponents.length);
    return {
      ...comp,
      proportionPercent
    };
  });

  // Estado físico global del recipiente
  const distinctPhases = new Set(normalizedComponents.map((c) => c.physicalPhase));
  let physicalStateSummary = 'empty';
  if (distinctPhases.size === 1) {
    physicalStateSummary = [...distinctPhases][0];
  } else if (distinctPhases.size > 1) {
    // Si hay fase acuosa/líquida junto con sólido o gas, es multifase
    physicalStateSummary = 'multiphase';
  }

  // Color dominante base para el nivel visual en el escenario 2.5D
  const coloredComponent = [...normalizedComponents]
    .reverse()
    .find((c) => c.appearanceHex && c.appearanceHex.toUpperCase() !== '#F4EFE6');
  let dominantColorHex = coloredComponent
    ? coloredComponent.appearanceHex
    : (normalizedComponents[normalizedComponents.length - 1]?.appearanceHex || '#8AB8CE');

  const fillLevelPercent = round2(
    Math.min(100, Math.max(0, (totalVolumeMl / vessel.maxCapacityMl) * 100))
  );

  // Fase 8: Parámetros térmicos del recipiente
  const thermalMeasurement = simulateTemperatureMeasurement(temperatureC);
  const thermalState = evaluateThermalState(temperatureC, {
    hasAqueousPhase: totalVolumeMl > 0
  });

  // Fase 8: Cálculo científico de pH
  const ph = computeVesselPh({
    ...vessel,
    components: normalizedComponents,
    currentVolumeMl: totalVolumeMl
  });

  // Fase 8: Derivación cromática dinámica si hay indicador en disolución
  const indicatorAppearance = resolveVesselIndicatorAppearance(normalizedComponents, ph.value);
  if (indicatorAppearance && indicatorAppearance.colorHex) {
    dominantColorHex = indicatorAppearance.colorHex;
  }

  // Fase 8: Evaluación cuantitativa de solubilidad y saturación S(T)
  const solubilityState = evaluateVesselSolubility({
    ...vessel,
    components: normalizedComponents,
    currentVolumeMl: totalVolumeMl
  }, temperatureC);

  return deepFreeze({
    ...vessel,
    temperatureC,
    measuredTempC: thermalMeasurement.measuredTempC,
    thermalState,
    ph,
    indicatorAppearance,
    solubilityState,
    currentVolumeMl: totalVolumeMl,
    totalMassG,
    fillLevelPercent,
    physicalStateSummary,
    dominantColorHex,
    lastEvaluatedSignature: vessel.lastEvaluatedSignature ?? null,
    components: normalizedComponents
  });
}

/**
 * Crea el estado inicial completo del laboratorio y experimento activo (Fase 4).
 * @param {object} [options]
 */
export function createInitialLabState(options = {}) {
  const experimentNumber = Number(options.experimentSequence) > 0
    ? Number(options.experimentSequence)
    : 1;
  const experimentId = `exp_f4_${String(experimentNumber).padStart(3, '0')}`;

  const vessels = {};
  for (const spec of DEFAULT_VESSEL_SPECS) {
    vessels[spec.id] = createEmptyVesselState(spec);
  }

  return deepFreeze({
    experimentSequence: experimentNumber,
    experimentId,
    experimentName: String(options.experimentName ?? 'Ensayo de Mesa #1').slice(0, 60),
    activeVesselId: 'beaker_250',
    ambientConditions: {
      temperatureC: 20.0,
      pressureAtm: 1.0,
      timeMultiplier: 1.0,
      thermalEngineStatus: 'active_phase8',
      phEngineStatus: 'active_phase8',
      solubilityEngineStatus: 'active_phase8'
    },
    virtualClock: createInitialClockState(),
    temperatureHistory: [],
    phHistory: [],
    dosingDraft: {
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amountInput: '50',
      unit: 'mL'
    },
    vessels,
    additions: [],
    actionHistory: [
      {
        actionId: `act_${experimentNumber}_init`,
        stepNumber: 0,
        actionType: 'experiment_initialized',
        vesselId: 'beaker_250',
        summaryEs: 'Experimento inicializado con cristalería limpia y vacía (20.0 °C, 1.0 atm).',
        summaryEn: 'Experiment initialized with clean, empty glassware (20.0 °C, 1.0 atm).'
      }
    ],
    result: {
      status: 'ready_for_evaluation',
      reactionEngineStatus: 'active_phase5',
      totalAdditions: 0,
      activeVesselVolumeMl: 0,
      summaryEs: 'Recipientes listos. Añade sustancias y pulsa "Evaluar Reacción" para ejecutar la estequiometría determinista.',
      summaryEn: 'Vessels ready. Add substances and click "Evaluate Reaction" to run deterministic stoichiometry.'
    },
    reactionPlayback: {
      state: 'idle',
      progress: 0.0,
      vesselId: null,
      outcomeType: null,
      visualEvents: null,
      elapsedMs: 0,
      durationMs: 2400
    },
    activeInstrumentId: null,
    instrumentsState: createInitialInstrumentsState(),
    currentDose: 10,
    currentDoseMode: 'std',
    currentCategory: 'acidos',
    chemSearchQuery: '',
    heaterTarget: 25.0,
    burnerActive: false,
    stirrerActive: false,
    flameTestActive: false,
    quickIndicator: 'none',
    reactionLog: [],
    activeModal: null,
    selectedPeriodicElement: 'H',
    ptModalStateFilter: 'all',
    ptModalCategoryFilter: 'all',
    experimentsBookPage: 1,
    inspectedExperimentId: null,
    synthChamberSlots: [],
    synthSearchQuery: '',
    waterFlowSpeed: 10,
    typewriterCards: [],
    activeReactionDetail: null,
    tutorSpriteId: null,
    vesselCarouselIndex: 1
  });
}

/**
 * Valida rigurosamente una solicitud de adición de sustancia a un recipiente.
 * Comprueba: recipiente válido, sustancia/presentación existente, campo no vacío,
 * número finito > 0, unidad compatible con la presentación y capacidad máxima del recipiente.
 *
 * @param {{
 *   vessel: object,
 *   substance: object,
 *   presentation: object,
 *   rawAmount: string|number,
 *   unit: string
 * }} params
 */
export function validateAdditionRequest({ vessel, substance, presentation, rawAmount, unit }) {
  if (!vessel || typeof vessel.maxCapacityMl !== 'number') {
    return { ok: false, errorCode: 'INVALID_VESSEL' };
  }

  if (!substance || !substance.id) {
    return { ok: false, errorCode: 'UNKNOWN_SUBSTANCE' };
  }

  if (!presentation || !presentation.id) {
    return { ok: false, errorCode: 'UNKNOWN_PRESENTATION' };
  }

  const rawString = rawAmount === null || rawAmount === undefined
    ? ''
    : String(rawAmount).trim();

  if (rawString.length === 0) {
    return { ok: false, errorCode: 'EMPTY_AMOUNT' };
  }

  if (!STRICT_NUMERIC_PATTERN.test(rawString)) {
    return { ok: false, errorCode: 'INVALID_AMOUNT_VALUE' };
  }

  const numericAmount = Number(rawString);
  if (!Number.isFinite(numericAmount)) {
    return { ok: false, errorCode: 'INVALID_AMOUNT_VALUE' };
  }

  if (numericAmount <= 0) {
    return { ok: false, errorCode: 'NON_POSITIVE_AMOUNT' };
  }

  const normalizedUnit = String(unit ?? '').trim();
  const compatibleUnits = getCompatibleUnitsForPresentation(presentation, substance);
  if (!VALID_DOSING_UNITS.includes(normalizedUnit) || !compatibleUnits.includes(normalizedUnit)) {
    return {
      ok: false,
      errorCode: 'INCOMPATIBLE_UNIT_FOR_SUBSTANCE',
      meta: {
        attemptedUnit: normalizedUnit,
        compatibleUnits
      }
    };
  }

  // Cálculo determinista de volumen ocupado (mL), masa estimada (g) y moles con trazabilidad
  const quantityType = getQuantityType(normalizedUnit);
  let occupiedVolumeMl = 0;
  let addedVolumeMl = 0;
  let addedMassG = 0;
  let moles = null;
  let provenance = 'calculated';

  if (quantityType === 'mass') {
    const conv = convertUnit(numericAmount, normalizedUnit, 'g');
    if (!conv.ok) return conv;
    addedMassG = conv.value;

    const densRes = resolveVerifiedDensity(substance);
    if (!densRes.ok) {
      return {
        ok: false,
        errorCode: densRes.errorCode,
        meta: { reason: densRes.reason }
      };
    }
    occupiedVolumeMl = addedMassG / densRes.densityGPerMl;
    addedVolumeMl = occupiedVolumeMl;

    const mmRes = resolveVerifiedMolarMass(substance);
    if (mmRes.ok) {
      moles = addedMassG / mmRes.molarMass;
    }
    provenance = 'calculated';
  } else if (quantityType === 'volume') {
    const conv = convertUnit(numericAmount, normalizedUnit, 'mL');
    if (!conv.ok) return conv;
    occupiedVolumeMl = conv.value;
    addedVolumeMl = occupiedVolumeMl;

    const densRes = resolveVerifiedDensity(substance);
    addedMassG = densRes.ok ? (occupiedVolumeMl * densRes.densityGPerMl) : 0;

    if (presentation.concentration?.value && presentation.concentration?.unit === 'M') {
      const volL = occupiedVolumeMl / 1000.0;
      moles = presentation.concentration.value * volL;
    } else {
      const mmRes = resolveVerifiedMolarMass(substance);
      if (mmRes.ok && addedMassG > 0) {
        moles = addedMassG / mmRes.molarMass;
      }
    }
    provenance = normalizedUnit === 'drops' ? 'approximated' : 'calculated';
  } else if (quantityType === 'amount_of_substance') {
    const conv = convertUnit(numericAmount, normalizedUnit, 'mol');
    if (!conv.ok) return conv;
    moles = conv.value;

    const mmRes = resolveVerifiedMolarMass(substance);
    if (!mmRes.ok) {
      return {
        ok: false,
        errorCode: mmRes.errorCode,
        meta: { reason: mmRes.reason }
      };
    }
    addedMassG = moles * mmRes.molarMass;

    const densRes = resolveVerifiedDensity(substance);
    if (densRes.ok) {
      occupiedVolumeMl = addedMassG / densRes.densityGPerMl;
    } else {
      // Para gases sin densidad a 20 °C, 1 mol ≈ 24.04 L = 24040 mL
      occupiedVolumeMl = moles * 24040.0;
    }
    addedVolumeMl = occupiedVolumeMl;
    provenance = 'input';
  }

  const projectedVolumeMl = vessel.currentVolumeMl + occupiedVolumeMl;
  if (projectedVolumeMl > vessel.maxCapacityMl + 1e-6) {
    return {
      ok: false,
      errorCode: 'VESSEL_CAPACITY_EXCEEDED',
      meta: {
        vesselId: vessel.id,
        currentVolumeMl: vessel.currentVolumeMl,
        attemptedVolumeMl: occupiedVolumeMl,
        projectedVolumeMl,
        maxCapacityMl: vessel.maxCapacityMl
      }
    };
  }

  return {
    ok: true,
    computed: Object.freeze({
      amount: numericAmount,
      unit: normalizedUnit,
      occupiedVolumeMl,
      addedVolumeMl,
      addedMassG,
      moles,
      provenance,
      physicalPhase: resolvePresentationPhase(presentation, substance),
      concentration: presentation.concentration
        ? { ...presentation.concentration }
        : { value: null, unit: null, status: 'not_applicable' },
      appearanceHex: presentation.appearanceHex || '#8AB8CE'
    })
  };
}

/**
 * Construye el resumen del resultado estático del experimento (Fase 4).
 */
function buildStaticResultSummary(vessels, additions, activeVesselId) {
  const activeVessel = vessels[activeVesselId] || Object.values(vessels)[0];
  const compCount = activeVessel ? activeVessel.components.length : 0;
  const vol = activeVessel ? activeVessel.currentVolumeMl : 0;
  const cap = activeVessel ? activeVessel.maxCapacityMl : 250;

  if (compCount === 0) {
    return {
      status: 'vessel_empty',
      reactionEngineStatus: 'ready_phase5',
      totalAdditions: additions.length,
      activeVesselVolumeMl: 0,
      summaryEs: `Recipiente activo (${activeVessel.shortEs}) vacío (0 / ${cap} mL). Añade reactivos y pulsa 'Evaluar Reacción'.`,
      summaryEn: `Active vessel (${activeVessel.shortEn}) is empty (0 / ${cap} mL). Add reagents and click 'Evaluate Reaction'.`
    };
  }

  const formulasList = activeVessel.components
    .map((c) => c.formula || c.nameEs)
    .join(' + ');

  return {
    status: 'mixture_ready',
    reactionEngineStatus: 'ready_phase5',
    totalAdditions: additions.length,
    activeVesselVolumeMl: vol,
    summaryEs: `Mezcla en ${activeVessel.shortEs}: ${formulasList} (${vol} / ${cap} mL · ${activeVessel.totalMassG} g). Lista para evaluar reacción estequiométrica.`,
    summaryEn: `Mixture in ${activeVessel.shortEn}: ${formulasList} (${vol} / ${cap} mL · ${activeVessel.totalMassG} g). Ready to evaluate stoichiometric reaction.`
  };
}

/**
 * Aplica una adición validada al estado del laboratorio y devuelve un nuevo estado inmutable.
 * @param {object} currentLabState
 * @param {{
 *   vesselId?: string,
 *   substanceId: string,
 *   presentationId?: string,
 *   amount: string|number,
 *   unit?: string
 * }} payload
 * @param {object} catalogRepo
 */
export function applySubstanceAddition(currentLabState, payload, catalogRepo) {
  const targetVesselId = payload?.vesselId || currentLabState.activeVesselId;
  const vessel = currentLabState.vessels[targetVesselId];
  if (!vessel) {
    return { ok: false, errorCode: 'INVALID_VESSEL' };
  }

  const substance = catalogRepo ? catalogRepo.getSubstanceById(payload?.substanceId) : null;
  if (!substance) {
    return { ok: false, errorCode: 'UNKNOWN_SUBSTANCE' };
  }

  let presentation = payload?.presentationId
    ? substance.presentations.find((p) => p.id === payload.presentationId)
    : null;
  if (!presentation && payload?.unit !== undefined) {
    const normU = String(payload.unit).trim();
    presentation = substance.presentations.find((p) =>
      getCompatibleUnitsForPresentation(p, substance).includes(normU)
    ) || null;
  }
  if (!presentation) {
    presentation = substance.presentations[0];
  }

  if (!presentation) {
    return { ok: false, errorCode: 'UNKNOWN_PRESENTATION' };
  }

  const requestedUnit = payload?.unit !== undefined ? payload.unit : presentation.defaultUnit;

  const check = validateAdditionRequest({
    vessel,
    substance,
    presentation,
    rawAmount: payload?.amount,
    unit: requestedUnit
  });

  if (!check.ok) {
    return check;
  }

  const { computed } = check;
  const nextComponents = vessel.components.map((c) => ({ ...c }));
  const existingIdx = nextComponents.findIndex(
    (c) => c.substanceId === substance.id && c.presentationId === presentation.id
  );

  if (existingIdx >= 0) {
    const prev = nextComponents[existingIdx];
    const combinedMoles = (prev.moles !== null && computed.moles !== null)
      ? (prev.moles + computed.moles)
      : (prev.moles ?? computed.moles ?? null);
    const combinedProvenance = (prev.provenance === 'approximated' || computed.provenance === 'approximated')
      ? 'approximated'
      : (prev.provenance === 'input' && computed.provenance === 'input' ? 'input' : 'calculated');

    nextComponents[existingIdx] = {
      ...prev,
      addedVolumeMl: prev.addedVolumeMl + computed.addedVolumeMl,
      addedMassG: prev.addedMassG + computed.addedMassG,
      occupiedVolumeMl: prev.occupiedVolumeMl + computed.occupiedVolumeMl,
      moles: combinedMoles,
      provenance: combinedProvenance,
      amountInOriginalUnit: prev.unitUsed === computed.unit
        ? (prev.amountInOriginalUnit + computed.amount)
        : computed.amount,
      unitUsed: computed.unit
    };
  } else {
    nextComponents.push({
      substanceId: substance.id,
      presentationId: presentation.id,
      nameEs: substance.names.es,
      nameEn: substance.names.en,
      presentationLabelEs: presentation.labelEs,
      presentationLabelEn: presentation.labelEn,
      formula: substance.formula || substance.symbol || substance.names.es,
      physicalPhase: computed.physicalPhase,
      addedVolumeMl: computed.addedVolumeMl,
      addedMassG: computed.addedMassG,
      occupiedVolumeMl: computed.occupiedVolumeMl,
      amountInOriginalUnit: computed.amount,
      unitUsed: computed.unit,
      moles: computed.moles,
      provenance: computed.provenance,
      concentration: computed.concentration,
      proportionPercent: 100,
      appearanceHex: computed.appearanceHex
    });
  }

  const prevPh = vessel.ph;
  const updatedVessel = deepFreeze({
    ...recomputeVesselFromComponents(vessel, nextComponents, {
      temperatureC: vessel.temperatureC ?? currentLabState.ambientConditions?.temperatureC ?? 20.0
    }),
    lastEvaluatedSignature: null
  });
  const nextVessels = {
    ...currentLabState.vessels,
    [targetVesselId]: updatedVessel
  };

  let nextPhHistory = currentLabState.phHistory || [];
  if (
    prevPh?.roundedValue !== updatedVessel.ph?.roundedValue ||
    prevPh?.status !== updatedVessel.ph?.status
  ) {
    const phTrans = recordPhTransition(
      prevPh,
      updatedVessel.ph,
      `Adición de ${substance.names.es} (+${computed.amount} ${computed.unit})`,
      `Addition of ${substance.names.en} (+${computed.amount} ${computed.unit})`
    );
    nextPhHistory = [...nextPhHistory, phTrans];
  }

  const stepNumber = currentLabState.additions.length + 1;
  const additionRecord = deepFreeze({
    additionId: `add_${currentLabState.experimentSequence}_${stepNumber}`,
    stepNumber,
    vesselId: targetVesselId,
    vesselLabelEs: vessel.shortEs,
    vesselLabelEn: vessel.shortEn,
    substanceId: substance.id,
    presentationId: presentation.id,
    nameEs: substance.names.es,
    nameEn: substance.names.en,
    formula: substance.formula || substance.symbol || substance.names.es,
    amount: computed.amount,
    unit: computed.unit,
    occupiedVolumeMl: computed.occupiedVolumeMl,
    addedMassG: computed.addedMassG,
    moles: computed.moles,
    provenance: computed.provenance,
    physicalPhase: computed.physicalPhase,
    concentration: computed.concentration,
    resultingVesselVolumeMl: updatedVessel.currentVolumeMl
  });

  const nextAdditions = [...currentLabState.additions, additionRecord];

  const actionStep = currentLabState.actionHistory.length;
  const formulaTag = substance.formula || substance.names.es;
  const actionRecord = deepFreeze({
    actionId: `act_${currentLabState.experimentSequence}_${actionStep}`,
    stepNumber: actionStep,
    actionType: 'substance_added',
    vesselId: targetVesselId,
    summaryEs: `+ ${computed.amount} ${computed.unit} de ${substance.names.es} (${formulaTag}) en ${vessel.shortEs} → ${updatedVessel.currentVolumeMl}/${vessel.maxCapacityMl} mL`,
    summaryEn: `+ ${computed.amount} ${computed.unit} of ${substance.names.en} (${formulaTag}) into ${vessel.shortEn} → ${updatedVessel.currentVolumeMl}/${vessel.maxCapacityMl} mL`
  });

  const nextHistory = [...currentLabState.actionHistory, actionRecord];
  const nextResult = buildStaticResultSummary(nextVessels, nextAdditions, targetVesselId);

  const nextLabState = deepFreeze({
    ...currentLabState,
    activeVesselId: targetVesselId,
    vessels: nextVessels,
    additions: nextAdditions,
    actionHistory: nextHistory,
    phHistory: nextPhHistory,
    result: nextResult
  });

  return {
    ok: true,
    labState: nextLabState,
    additionRecord,
    vessel: updatedVessel
  };
}

/**
 * Vacía parcialmente un recipiente según una fracción (0 < fraction < 1) o lo vacía si queda < 0.05 mL.
 * @param {object} currentLabState
 * @param {string} [vesselId]
 * @param {number} [drainFraction=0.5]
 */
export function applyPartialDrainVessel(currentLabState, vesselId, drainFraction = 0.5) {
  let resolvedVesselId = vesselId;
  let resolvedFraction = drainFraction;
  if (typeof vesselId === 'number') {
    resolvedFraction = vesselId > 1 ? vesselId / 100 : vesselId;
    resolvedVesselId = null;
  }
  const targetId = resolvedVesselId || currentLabState.activeVesselId;
  const vessel = currentLabState.vessels[targetId];
  if (!vessel) {
    return { ok: false, errorCode: 'INVALID_VESSEL' };
  }

  const clampedFraction = Math.min(0.95, Math.max(0.05, Number(resolvedFraction) || 0.5));
  const remainingFactor = 1 - clampedFraction;

  if (vessel.components.length === 0 || vessel.currentVolumeMl <= 0) {
    return { ok: true, labState: currentLabState, vessel };
  }

  const scaledComponents = vessel.components
    .map((c) => ({
      ...c,
      occupiedVolumeMl: round4(c.occupiedVolumeMl * remainingFactor),
      addedVolumeMl: round4(c.addedVolumeMl * remainingFactor),
      addedMassG: round4(c.addedMassG * remainingFactor),
      amountInOriginalUnit: round4(c.amountInOriginalUnit * remainingFactor)
    }))
    .filter((c) => c.occupiedVolumeMl >= 0.05);

  const updatedVessel = deepFreeze({
    ...recomputeVesselFromComponents(vessel, scaledComponents, {
      temperatureC: vessel.temperatureC ?? currentLabState.ambientConditions?.temperatureC ?? 20.0
    }),
    lastEvaluatedSignature: null
  });
  const nextVessels = {
    ...currentLabState.vessels,
    [targetId]: updatedVessel
  };

  const actionStep = currentLabState.actionHistory.length;
  const pct = Math.round(clampedFraction * 100);
  const actionRecord = deepFreeze({
    actionId: `act_${currentLabState.experimentSequence}_${actionStep}`,
    stepNumber: actionStep,
    actionType: 'vessel_partial_drain',
    vesselId: targetId,
    summaryEs: `Drenaje parcial (${pct}%) en ${vessel.shortEs} → Volumen restante: ${updatedVessel.currentVolumeMl}/${vessel.maxCapacityMl} mL`,
    summaryEn: `Partial drain (${pct}%) in ${vessel.shortEn} → Remaining volume: ${updatedVessel.currentVolumeMl}/${vessel.maxCapacityMl} mL`
  });

  const nextHistory = [...currentLabState.actionHistory, actionRecord];
  const nextResult = buildStaticResultSummary(nextVessels, currentLabState.additions, targetId);

  return {
    ok: true,
    labState: deepFreeze({
      ...currentLabState,
      vessels: nextVessels,
      actionHistory: nextHistory,
      result: nextResult
    }),
    vessel: updatedVessel
  };
}

/**
 * Limpia y vacía por completo el recipiente indicado devolviéndolo a 0 mL y 0 componentes.
 * @param {object} currentLabState
 * @param {string} [vesselId]
 */
export function applyClearVessel(currentLabState, vesselId) {
  const targetId = vesselId || currentLabState.activeVesselId;
  const vessel = currentLabState.vessels[targetId];
  if (!vessel) {
    return { ok: false, errorCode: 'INVALID_VESSEL' };
  }

  const emptyVessel = createEmptyVesselState(vessel);
  const nextVessels = {
    ...currentLabState.vessels,
    [targetId]: emptyVessel
  };

  const actionStep = currentLabState.actionHistory.length;
  const actionRecord = deepFreeze({
    actionId: `act_${currentLabState.experimentSequence}_${actionStep}`,
    stepNumber: actionStep,
    actionType: 'vessel_cleared',
    vesselId: targetId,
    summaryEs: `Recipiente limpiado y vaciado: ${vessel.shortEs} (0 / ${vessel.maxCapacityMl} mL).`,
    summaryEn: `Vessel cleaned and emptied: ${vessel.shortEn} (0 / ${vessel.maxCapacityMl} mL).`
  });

  const nextHistory = [...currentLabState.actionHistory, actionRecord];
  const nextResult = buildStaticResultSummary(nextVessels, currentLabState.additions, targetId);

    return {
    ok: true,
    labState: deepFreeze({
      ...currentLabState,
      vessels: nextVessels,
      actionHistory: nextHistory,
      result: nextResult
    }),
    vessel: emptyVessel
  };
}

/**
 * Sustituye literalmente un recipiente destruido por explosión con una nueva unidad limpia y vacía
 * (0 mL, 0 g, 20.0 °C, herramientas apagadas e `instanceNumber` incrementado), conservando historial.
 * @param {object} currentLabState
 * @param {string} [vesselId]
 */
export function applyReplaceExplodedVessel(currentLabState, vesselId = null) {
  const targetId = vesselId || currentLabState.activeVesselId;
  const vessel = currentLabState.vessels[targetId];
  if (!vessel) {
    return { ok: false, errorCode: 'INVALID_VESSEL' };
  }

  const canonicalSpec = DEFAULT_VESSEL_SPECS.find((s) => s.id === targetId) || vessel;
  const nextInstance = Math.max(2, (Number(vessel.instanceNumber) || 1) + 1);
  const freshVessel = createEmptyVesselState(
    canonicalSpec,
    TEMPERATURE_LIMITS.ROOM_TEMPERATURE_C,
    { instanceNumber: nextInstance }
  );

  const nextVessels = {
    ...currentLabState.vessels,
    [targetId]: freshVessel
  };

  const actionStep = currentLabState.actionHistory.length;
  const actionRecord = deepFreeze({
    actionId: `act_${currentLabState.experimentSequence}_${actionStep}`,
    stepNumber: actionStep,
    actionType: 'vessel_replaced_after_explosion',
    vesselId: targetId,
    summaryEs: `Nuevo recipiente #${nextInstance} colocado en mesa (${freshVessel.shortEs}, 0 mL, 20.0 °C) tras destrucción por explosión.`,
    summaryEn: `New vessel #${nextInstance} placed on bench (${freshVessel.shortEn}, 0 mL, 20.0 °C) after explosion.`
  });

  const nextHistory = [...currentLabState.actionHistory, actionRecord];
  const nextResult = deepFreeze({
    status: 'vessel_replaced_empty',
    reactionEngineStatus: 'ready_phase5',
    outcomeType: null,
    executed: false,
    executedAt: 0,
    bannerVisibleUntil: 0,
    activeVesselId: targetId,
    activeVesselVolumeMl: 0,
    totalAdditions: currentLabState.additions.length,
    execution: null,
    equations: null,
    limitingReactant: null,
    formedProducts: [],
    excessReactants: [],
    observables: [],
    massConservationAudit: null,
    failedConditions: [],
    summaryEs: `Se colocó un ${freshVessel.shortEs} nuevo (#${nextInstance}) completamente vacío y limpio (0 / ${freshVessel.maxCapacityMl} mL · 20.0 °C).`,
    summaryEn: `Placed a brand-new empty ${freshVessel.shortEn} (#${nextInstance}) ready for use (0 / ${freshVessel.maxCapacityMl} mL · 20.0 °C).`
  });

  return {
    ok: true,
    labState: deepFreeze({
      ...currentLabState,
      vessels: nextVessels,
      heaterTarget: TEMPERATURE_LIMITS.ROOM_TEMPERATURE_C,
      burnerActive: false,
      stirrerActive: false,
      flameTestActive: false,
      quickIndicator: 'none',
      ambientConditions: {
        ...currentLabState.ambientConditions,
        temperatureC: TEMPERATURE_LIMITS.ROOM_TEMPERATURE_C
      },
      actionHistory: nextHistory,
      result: nextResult
    }),
    vessel: freshVessel
  };
}

/**
 * Modifica las condiciones ambientales del laboratorio (temperatura, presión).
 * @param {object} currentLabState
 * @param {object} ambientPatch
 */
export function applySetAmbientConditions(currentLabState, ambientPatch = {}) {
  const currentAmbient = currentLabState.ambientConditions || {
    temperatureC: 20.0,
    pressureAtm: 1.0,
    timeMultiplier: 1.0,
    thermalEngineStatus: 'locked_until_phase8'
  };

  const nextAmbient = {
    ...currentAmbient,
    temperatureC: typeof ambientPatch.temperatureC === 'number'
      ? round2(ambientPatch.temperatureC)
      : currentAmbient.temperatureC,
    pressureAtm: typeof ambientPatch.pressureAtm === 'number'
      ? round4(ambientPatch.pressureAtm)
      : currentAmbient.pressureAtm
  };

  return deepFreeze({
    ...currentLabState,
    ambientConditions: deepFreeze(nextAmbient)
  });
}

/**
 * Evalúa y ejecuta la reacción estequiométrica sobre el recipiente activo o especificado.
 * @param {object} currentLabState
 * @param {object} [options]
 * @param {string} [options.vesselId]
 * @param {object} [options.ambientConditions]
 * @param {object} [catalogRepo]
 * @param {object} [customEngine]
 */
export function applyReactionEvaluation(currentLabState, options = {}, catalogRepo = null, customEngine = null) {
  const targetId = options.vesselId || currentLabState.activeVesselId;
  const vessel = currentLabState.vessels[targetId];
  if (!vessel) {
    return { ok: false, errorCode: 'INVALID_VESSEL' };
  }

  const prevPh = vessel.ph;
  const prevTemp = vessel.temperatureC ?? currentLabState.ambientConditions?.temperatureC ?? TEMPERATURE_LIMITS.ROOM_TEMPERATURE_C;

  const engine = customEngine || getDefaultReactionEngine();
  const hasSpark = Boolean(options.hasSpark || options.spark || options.trigger === 'chispa_ignicion');
  const stirrerActive = Boolean(options.stirrerActive ?? currentLabState.stirrerActive);
  const evalResult = engine.evaluateVesselReaction(vessel, {
    ambientConditions: options.ambientConditions || currentLabState.ambientConditions,
    lastEvaluatedSignature: vessel.lastEvaluatedSignature,
    hasSpark,
    stirrerActive,
    trigger: options.trigger || null,
    catalogRepo
  });

  if (!evalResult.ok) {
    return { ok: false, errorCode: 'EVALUATION_FAILED', meta: evalResult };
  }

  const nextVessels = { ...currentLabState.vessels };
  let updatedVessel = vessel;
  let finalReactionTemp = prevTemp;

  if (evalResult.executed && evalResult.nextComponents) {
    // Fase 8: Calcular ΔT real según signo de ΔH° (exotérmica ΔH < 0 calienta; endotérmica ΔH > 0 enfría)
    const reactionAdvance = Number(evalResult.execution?.reactionAdvanceMoles) || Number(evalResult.execution?.extentMol) || 0;
    let deltaT = 0;
    if (reactionAdvance > 0) {
      const heatObservable = evalResult.execution?.observables?.find(
        (o) => o.type === 'heat_release' && typeof o.enthalpyKJPerMolWater === 'number'
      );
      if (heatObservable) {
        const signedEnthalpy = heatObservable.enthalpyKJPerMolWater;
        const qJoules = -signedEnthalpy * 1000 * reactionAdvance;
        const solutionMassG = Math.max(10.0, vessel.totalMassG || 50.0);
        // Cp específico aproximado ~ 4.184 J/(g·K)
        deltaT = qJoules / (solutionMassG * 4.184);
      }
    }

    const boundedDeltaT = Math.min(45.0, Math.max(-15.0, Math.round(deltaT * 10) / 10));
    finalReactionTemp = clampTemperature(prevTemp + boundedDeltaT);

    updatedVessel = deepFreeze({
      ...recomputeVesselFromComponents(vessel, evalResult.nextComponents, {
        temperatureC: finalReactionTemp
      }),
      lastEvaluatedSignature: evalResult.stateSignature
    });
    nextVessels[targetId] = updatedVessel;
  } else if (evalResult.stateSignature) {
    updatedVessel = deepFreeze({
      ...vessel,
      lastEvaluatedSignature: evalResult.stateSignature
    });
    nextVessels[targetId] = updatedVessel;
  }

  const actionStep = currentLabState.actionHistory.length;
  const actionRecord = deepFreeze({
    actionId: `act_${currentLabState.experimentSequence}_${actionStep}`,
    stepNumber: actionStep,
    actionType: evalResult.executed ? 'reaction_executed' : 'reaction_evaluated',
    vesselId: targetId,
    summaryEs: evalResult.summaryEs,
    summaryEn: evalResult.summaryEn,
    outcomeType: evalResult.outcomeType
  });

  const nextHistory = [...currentLabState.actionHistory, actionRecord];

  // Fase 8: Registrar historial de pH (antes / después) si hubo cambio químico
  let nextPhHistory = currentLabState.phHistory || [];
  if (
    prevPh?.roundedValue !== updatedVessel.ph?.roundedValue ||
    prevPh?.status !== updatedVessel.ph?.status
  ) {
    const phTrans = recordPhTransition(
      prevPh,
      updatedVessel.ph,
      `Reacción química: ${evalResult.execution?.equations?.molecular || 'Transformación química'}`,
      `Chemical reaction: ${evalResult.execution?.equations?.molecular || 'Chemical transformation'}`
    );
    nextPhHistory = [...nextPhHistory, phTrans];
  }

  // Fase 8: Registrar cambio térmico por calor de reacción si hubo variación sensible
  let nextTempHistory = currentLabState.temperatureHistory || [];
  if (Math.abs(finalReactionTemp - prevTemp) >= 0.1) {
    const thermEntry = createThermalHistoryEntry({
      fromC: prevTemp,
      toC: finalReactionTemp,
      reason: `calor_reaccion_${evalResult.execution?.ruleId || 'exotermica'}`,
      virtualTimeSeconds: currentLabState.virtualClock?.virtualTimeSeconds || 0
    });
    nextTempHistory = [...nextTempHistory, thermEntry];
  }

  const nowTs = Date.now();
  const nextResult = deepFreeze({
    status: evalResult.executed ? 'reaction_completed' : 'evaluation_completed',
    outcomeType: evalResult.outcomeType,
    executed: Boolean(evalResult.executed),
    executedAt: evalResult.executed ? nowTs : 0,
    bannerVisibleUntil: evalResult.executed ? nowTs + 10000 : 0,
    activeVesselId: targetId,
    activeVesselVolumeMl: updatedVessel.currentVolumeMl,
    totalAdditions: currentLabState.additions.length,
    execution: evalResult.execution || null,
    equations: evalResult.execution?.equations || null,
    limitingReactant: evalResult.execution?.limitingReactant || null,
    formedProducts: evalResult.execution?.formedProducts || [],
    excessReactants: evalResult.execution?.excessReactants || [],
    observables: evalResult.execution?.observables || [],
    massConservationAudit: evalResult.execution?.massConservationAudit || null,
    failedConditions: evalResult.failedConditions || [],
    summaryEs: evalResult.summaryEs,
    summaryEn: evalResult.summaryEn
  });

  const nextLabState = deepFreeze({
    ...currentLabState,
    vessels: nextVessels,
    actionHistory: nextHistory,
    temperatureHistory: nextTempHistory,
    phHistory: nextPhHistory,
    result: nextResult
  });

  return {
    ok: true,
    labState: nextLabState,
    evaluationResult: evalResult,
    vessel: updatedVessel
  };
}

/**
 * Modifica la temperatura del experimento y del recipiente activo.
 * Re-evalúa la solubilidad S(T) de las sales presentes (redisolución o precipitación térmica).
 * @param {object} currentLabState
 * @param {string|number} newTempInput
 * @param {string} [reason='termostato_mesa']
 */
export function applySetTemperature(currentLabState, newTempInput, reason = 'termostato_mesa') {
  const check = validateTemperatureInput(newTempInput);
  if (!check.valid) {
    return {
      ok: false,
      errorCode: check.error,
      messageEs: check.messageEs,
      messageEn: check.messageEn
    };
  }

  const targetTemp = check.value;
  const targetId = currentLabState.activeVesselId;
  const vessel = currentLabState.vessels[targetId];
  if (!vessel) {
    return { ok: false, errorCode: 'INVALID_VESSEL' };
  }

  const prevTemp = vessel.temperatureC ?? currentLabState.ambientConditions?.temperatureC ?? TEMPERATURE_LIMITS.ROOM_TEMPERATURE_C;

  // Recomputar el recipiente con la nueva temperatura (afecta solubilidad, sedimento y estado térmico)
  const updatedVessel = deepFreeze({
    ...recomputeVesselFromComponents(vessel, vessel.components, {
      temperatureC: targetTemp
    }),
    lastEvaluatedSignature: null
  });

  const nextVessels = {
    ...currentLabState.vessels,
    [targetId]: updatedVessel
  };

  const actionStep = currentLabState.actionHistory.length;
  const actionRecord = deepFreeze({
    actionId: `act_${currentLabState.experimentSequence}_${actionStep}`,
    stepNumber: actionStep,
    actionType: 'temperature_changed',
    vesselId: targetId,
    summaryEs: `Temperatura ajustada a ${targetTemp.toFixed(1)} °C (anterior: ${prevTemp.toFixed(1)} °C) en ${vessel.shortEs}.`,
    summaryEn: `Temperature adjusted to ${targetTemp.toFixed(1)} °C (previous: ${prevTemp.toFixed(1)} °C) in ${vessel.shortEn}.`
  });

  const thermalEntry = createThermalHistoryEntry({
    fromC: prevTemp,
    toC: targetTemp,
    reason,
    virtualTimeSeconds: currentLabState.virtualClock?.virtualTimeSeconds || 0
  });

  const nextTempHistory = [...(currentLabState.temperatureHistory || []), thermalEntry];
  const nextAmbient = {
    ...currentLabState.ambientConditions,
    temperatureC: targetTemp
  };

  const nextLabState = deepFreeze({
    ...currentLabState,
    heaterTarget: targetTemp,
    ambientConditions: nextAmbient,
    vessels: nextVessels,
    actionHistory: [...currentLabState.actionHistory, actionRecord],
    temperatureHistory: nextTempHistory
  });

  return {
    ok: true,
    labState: nextLabState,
    vessel: updatedVessel,
    thermalEntry
  };
}

/**
 * Modifica la velocidad del reloj virtual del experimento sin alterar la interfaz de usuario.
 * @param {object} currentLabState
 * @param {number} newSpeed
 */
export function applySetTimeSpeed(currentLabState, newSpeed) {
  const currentClock = currentLabState.virtualClock || createInitialClockState();
  const nextClock = setTimeSpeed(currentClock, newSpeed);

  const nextAmbient = {
    ...currentLabState.ambientConditions,
    timeMultiplier: nextClock.speedMultiplier
  };

  const nextLabState = deepFreeze({
    ...currentLabState,
    ambientConditions: nextAmbient,
    virtualClock: nextClock
  });

  return {
    ok: true,
    labState: nextLabState,
    virtualClock: nextClock
  };
}

/**
 * Avanza el tiempo virtual del experimento en función del delta real transcurrido.
 * @param {object} currentLabState
 * @param {number} deltaRealMs
 */
export function applyAdvanceVirtualTime(currentLabState, deltaRealMs) {
  const currentClock = currentLabState.virtualClock || createInitialClockState();
  const nextClock = advanceVirtualTime(currentClock, deltaRealMs);

  return {
    ok: true,
    labState: deepFreeze({
      ...currentLabState,
      virtualClock: nextClock
    }),
    virtualClock: nextClock
  };
}

/**
 * Inicia la línea de tiempo de reproducción visual para la reacción evaluada.
 * CRÍTICO: No muta ni corrompe las cantidades ni componentes de los recipientes.
 * @param {object} currentLabState
 * @param {object} visualEvents
 * @param {string} vesselId
 * @param {object} [options]
 */
export function applyStartReactionPlayback(currentLabState, visualEvents, vesselId, options = {}) {
  const isImmediate = Boolean(options.immediateCompleted);
  const durationMs = typeof options.durationMs === 'number' && options.durationMs >= 0
    ? options.durationMs
    : 2400;

  const nextPlayback = {
    state: isImmediate ? 'completed' : 'running',
    progress: isImmediate ? 1.0 : 0.0,
    vesselId: vesselId || currentLabState.activeVesselId,
    outcomeType: currentLabState.result?.outcomeType || 'inert_mixture',
    visualEvents: visualEvents || null,
    elapsedMs: isImmediate ? durationMs : 0,
    durationMs
  };

  return deepFreeze({
    ...currentLabState,
    reactionPlayback: deepFreeze(nextPlayback)
  });
}

/**
 * Actualiza el progreso de la animación visual.
 * @param {object} currentLabState
 * @param {number} progress (0.0 a 1.0)
 * @param {number} elapsedMs
 */
export function applyUpdateReactionProgress(currentLabState, progress, elapsedMs) {
  const current = currentLabState.reactionPlayback || {
    state: 'idle',
    progress: 0.0,
    vesselId: currentLabState.activeVesselId,
    outcomeType: null,
    visualEvents: null,
    elapsedMs: 0,
    durationMs: 2400
  };

  if (current.state !== 'running') {
    return currentLabState;
  }

  const clampedProgress = Math.max(0, Math.min(1.0, Number(progress) || 0));
  const isDone = clampedProgress >= 1.0;

  const nextPlayback = {
    ...current,
    state: isDone ? 'completed' : 'running',
    progress: clampedProgress,
    elapsedMs: typeof elapsedMs === 'number' ? elapsedMs : current.elapsedMs
  };

  return deepFreeze({
    ...currentLabState,
    reactionPlayback: deepFreeze(nextPlayback)
  });
}

/**
 * Pausa la animación visual conservando el progreso actual sin tocar la composición química.
 * @param {object} currentLabState
 */
export function applyPauseReactionPlayback(currentLabState) {
  const current = currentLabState.reactionPlayback;
  if (!current || current.state !== 'running') {
    return currentLabState;
  }

  return deepFreeze({
    ...currentLabState,
    reactionPlayback: deepFreeze({
      ...current,
      state: 'paused'
    })
  });
}

/**
 * Reanuda la animación visual desde el punto donde se pausó sin tocar la composición química.
 * @param {object} currentLabState
 */
export function applyResumeReactionPlayback(currentLabState) {
  const current = currentLabState.reactionPlayback;
  if (!current || current.state !== 'paused') {
    return currentLabState;
  }

  return deepFreeze({
    ...currentLabState,
    reactionPlayback: deepFreeze({
      ...current,
      state: 'running'
    })
  });
}

/**
 * Salta la animación visual hasta el 100% completado sin alterar los resultados químicos.
 * @param {object} currentLabState
 */
export function applySkipReactionPlayback(currentLabState) {
  const current = currentLabState.reactionPlayback;
  if (!current) {
    return currentLabState;
  }

  return deepFreeze({
    ...currentLabState,
    reactionPlayback: deepFreeze({
      ...current,
      state: 'completed',
      progress: 1.0,
      elapsedMs: current.durationMs
    })
  });
}

/**
 * Cancela la animación visual limpiando los efectos transitorios pero conservando la química y el panel educativo.
 * @param {object} currentLabState
 */
export function applyCancelReactionPlayback(currentLabState) {
  const current = currentLabState.reactionPlayback;
  if (!current) {
    return currentLabState;
  }

  return deepFreeze({
    ...currentLabState,
    reactionPlayback: deepFreeze({
      ...current,
      state: 'cancelled'
    })
  });
}

/**
 * Selecciona o cierra un instrumento activo en el laboratorio (Fase 9).
 * @param {object} currentLabState
 * @param {string|null} instrumentId
 * @returns {object}
 */
export function applySelectInstrument(currentLabState, instrumentId) {
  const normalizedId = instrumentId ? String(instrumentId).trim() : null;
  if (normalizedId && !getInstrumentDefinition(normalizedId)) {
    return {
      ok: false,
      errorCode: 'UNKNOWN_INSTRUMENT',
      messageEs: `El instrumento '${normalizedId}' no está registrado en el laboratorio.`,
      messageEn: `Instrument '${normalizedId}' is not registered in the laboratory.`,
      labState: currentLabState
    };
  }

  const nextState = deepFreeze({
    ...currentLabState,
    activeInstrumentId: normalizedId
  });

  return {
    ok: true,
    labState: nextState,
    activeInstrumentId: normalizedId
  };
}

/**
 * Ejecuta una acción sobre un instrumento de laboratorio registrado (Fase 9).
 * Gestiona validación contextual, actualización de estado del instrumento y aplicación de efectos colaterales.
 * @param {object} currentLabState
 * @param {string} instrumentId
 * @param {string} action
 * @param {object} [params]
 * @param {object} [catalogRepo]
 * @returns {object}
 */
export function applyExecuteInstrumentAction(currentLabState, instrumentId, action, params = {}, catalogRepo = null) {
  const def = getInstrumentDefinition(instrumentId);
  if (!def) {
    return { ok: false, errorCode: 'UNKNOWN_INSTRUMENT', messageEs: 'Instrumento no reconocido.', messageEn: 'Unknown instrument.' };
  }

  const activeVesselId = currentLabState.activeVesselId;
  const vessel = currentLabState.vessels[activeVesselId];
  const instrumentsState = currentLabState.instrumentsState || createInitialInstrumentsState();
  const currentInstState = instrumentsState[instrumentId] || def.initialState;

  const context = {
    vessel,
    labState: currentLabState,
    instrumentsState,
    instrumentState: currentInstState,
    catalogRepo
  };

  const execRes = def.execute(action, params, context);
  if (!execRes.ok) {
    return {
      ok: false,
      errorCode: execRes.errorCode,
      messageEs: execRes.messageEs,
      messageEn: execRes.messageEn
    };
  }

  let nextLabState = currentLabState;

  // Si la acción declaró efectos sobre el estado del laboratorio (calor, adición):
  if (Array.isArray(execRes.effects)) {
    for (const eff of execRes.effects) {
      if (eff.type === 'set_temperature') {
        const heatRes = applySetTemperature(nextLabState, eff.targetTemp, eff.reason);
        if (heatRes.ok) {
          nextLabState = heatRes.labState;
        }
      } else if (eff.type === 'add_substance') {
        const addRes = applySubstanceAddition(nextLabState, eff.payload, catalogRepo);
        if (addRes.ok) {
          nextLabState = addRes.labState;
        }
      }
    }
  }

  const nextInstState = execRes.nextState || currentInstState;
  const nextInstrumentsMap = {
    ...(nextLabState.instrumentsState || {}),
    [instrumentId]: nextInstState
  };

  const actionStep = nextLabState.actionHistory.length;
  const actionRecord = deepFreeze({
    actionId: `act_${nextLabState.experimentSequence}_${actionStep}`,
    stepNumber: actionStep,
    actionType: `instrument_${instrumentId}_${action}`,
    vesselId: activeVesselId,
    summaryEs: execRes.messageEs || `Acción ${action} ejecutada en ${def.nameEs}.`,
    summaryEn: execRes.messageEn || `Action ${action} executed on ${def.nameEn}.`
  });

  const finalLabState = deepFreeze({
    ...nextLabState,
    instrumentsState: nextInstrumentsMap,
    actionHistory: [...nextLabState.actionHistory, actionRecord]
  });

  return {
    ok: true,
    labState: finalLabState,
    vessel: finalLabState.vessels[activeVesselId],
    instrumentResult: execRes,
    nextInstrumentState: nextInstState
  };
}

/**
 * Cancela la operación de un instrumento devolviéndolo a su estado inicial.
 * @param {object} currentLabState
 * @param {string} [instrumentId]
 * @returns {object}
 */
export function applyCancelInstrument(currentLabState, instrumentId = null) {
  const targetId = instrumentId || currentLabState.activeInstrumentId;
  const def = getInstrumentDefinition(targetId);
  if (!def) return currentLabState;

  const instrumentsState = currentLabState.instrumentsState || createInitialInstrumentsState();
  const resetState = def.cancel({
    vessel: currentLabState.vessels[currentLabState.activeVesselId],
    labState: currentLabState
  });

  return deepFreeze({
    ...currentLabState,
    instrumentsState: {
      ...instrumentsState,
      [targetId]: resetState
    }
  });
}

/**
 * Cierra cualquier instrumento activo en la interfaz sin mutar el experimento.
 * @param {object} currentLabState
 * @returns {object}
 */
export function applyCloseInstrument(currentLabState) {
  if (currentLabState.activeInstrumentId === null) return currentLabState;
  return deepFreeze({
    ...currentLabState,
    activeInstrumentId: null
  });
}

/**
 * Restaura el estado de laboratorio a partir de un experimento guardado válido.
 * Garantiza inmutabilidad y cálculo riguroso de masa, volumen y condiciones físicas.
 * @param {object} currentLabState
 * @param {object} savedExperiment
 * @returns {object}
 */
export function applyRestoreExperimentState(currentLabState, savedExperiment) {
  if (!savedExperiment || typeof savedExperiment !== 'object') {
    return currentLabState;
  }

  const vState = savedExperiment.vesselState || {};
  const savedVessels = vState.vessels || {};
  const activeVesselId = vState.activeVesselId || currentLabState.activeVesselId || 'flask_150';

  // Clonar y mapear recipientes
  const restoredVessels = {};
  const defaultVessels = currentLabState.vessels || {};

  const conditions = savedExperiment.conditions || {};
  const restoredTempC = Number(conditions.temperatureC ?? 20);

  for (const [vid, defaultV] of Object.entries(defaultVessels)) {
    const savedV = savedVessels[vid];
    if (savedV) {
      const restoredMass = Number(savedV.totalMassG ?? savedV.currentMassG) || 0;
      const restoredVol = Number(savedV.currentVolumeMl) || 0;
      const rawComps = Array.isArray(savedV.components) ? savedV.components : [];
      const enrichedComps = rawComps.map((c) => {
        const amt = Number(c.amountInOriginalUnit ?? c.amount) || 0;
        const unit = c.unitUsed || c.unit || 'mL';
        const occVol = Number(c.occupiedVolumeMl ?? c.addedVolumeMl ?? (unit === 'mL' ? amt : (restoredVol / Math.max(1, rawComps.length)))) || 0;
        const addMass = Number(c.addedMassG ?? (unit === 'g' ? amt : (restoredMass / Math.max(1, rawComps.length)))) || 0;
        const propPct = Number(c.proportionPercent ?? (restoredVol > 0 ? round2((occVol / restoredVol) * 100) : round2(100 / Math.max(1, rawComps.length))));
        return {
          ...c,
          substanceId: c.substanceId,
          presentationId: c.presentationId || 'standard',
          nameEs: c.nameEs || c.substanceId,
          nameEn: c.nameEn || c.nameEs || c.substanceId,
          presentationLabelEs: c.presentationLabelEs || 'Estándar',
          presentationLabelEn: c.presentationLabelEn || 'Standard',
          formula: c.formula || c.substanceId,
          physicalPhase: c.physicalPhase || c.physicalState || 'liquid',
          physicalState: c.physicalState || c.physicalPhase || 'liquid',
          amount: amt,
          amountInOriginalUnit: amt,
          unit,
          unitUsed: unit,
          occupiedVolumeMl: occVol,
          addedVolumeMl: Number(c.addedVolumeMl ?? occVol),
          addedMassG: addMass,
          moles: c.moles !== undefined ? c.moles : null,
          provenance: c.provenance || 'calculated',
          proportionPercent: propPct,
          appearanceHex: c.appearanceHex || '#8AB8CE'
        };
      });

      const maxCap = Number(defaultV.maxCapacityMl || savedV.maxCapacityMl || savedV.capacityMl || 250);
      restoredVessels[vid] = {
        ...defaultV,
        temperatureC: restoredTempC,
        measuredTempC: restoredTempC,
        currentVolumeMl: restoredVol,
        currentMassG: restoredMass,
        totalMassG: restoredMass,
        fillLevelPercent: round2(Math.min(100, Math.max(0, (restoredVol / maxCap) * 100))),
        components: enrichedComps
      };
    } else {
      restoredVessels[vid] = {
        ...defaultV,
        temperatureC: restoredTempC,
        measuredTempC: restoredTempC,
        currentVolumeMl: 0,
        currentMassG: 0,
        totalMassG: 0,
        fillLevelPercent: 0,
        components: []
      };
    }
  }

  // Si el experimento guardado tiene recipientes adicionales no presentes en defaultVessels
  for (const [vid, savedV] of Object.entries(savedVessels)) {
    if (!restoredVessels[vid]) {
      const extraMass = Number(savedV.totalMassG ?? savedV.currentMassG) || 0;
      const extraVol = Number(savedV.currentVolumeMl) || 0;
      restoredVessels[vid] = {
        id: savedV.id || vid,
        nameEs: savedV.nameEs || vid,
        labelEs: savedV.labelEs || savedV.nameEs || vid,
        shortEs: savedV.shortEs || savedV.nameEs || vid,
        shortEn: savedV.shortEn || savedV.nameEs || vid,
        capacityMl: savedV.capacityMl || 250,
        maxCapacityMl: savedV.capacityMl || 250,
        temperatureC: restoredTempC,
        measuredTempC: restoredTempC,
        currentVolumeMl: extraVol,
        currentMassG: extraMass,
        totalMassG: extraMass,
        fillLevelPercent: round2(Math.min(100, Math.max(0, (extraVol / (savedV.capacityMl || 250)) * 100))),
        components: Array.isArray(savedV.components)
          ? savedV.components.map((c) => ({ ...c }))
          : []
      };
    }
  }

  const restoredThermalState = {
    temperatureC: restoredTempC,
    isHeating: false,
    isCooling: false,
    history: []
  };

  const virtualTimeSec = Number(conditions.virtualTimeSec ?? 0);
  const timeSpeed = Number(conditions.timeSpeed ?? 1);
  const restoredClock = {
    accumulatedSec: virtualTimeSec,
    virtualTimeSeconds: virtualTimeSec,
    timeSpeed,
    speedMultiplier: timeSpeed,
    isPaused: timeSpeed === 0,
    isRunning: false,
    formattedTime: formatVirtualTime(virtualTimeSec),
    lastTickTimestamp: null
  };

  const restoredPhState = {
    currentPh: typeof conditions.currentPh === 'number' ? conditions.currentPh : null,
    activeIndicators: Array.isArray(conditions.activeIndicators) ? [...conditions.activeIndicators] : [],
    history: []
  };

  const restoredObservations = Array.isArray(savedExperiment.observations)
    ? savedExperiment.observations.map((obs, idx) => {
        const text = typeof obs === 'string' ? obs : (obs?.summaryEs || obs?.descriptionEs || JSON.stringify(obs));
        return {
          step: idx + 1,
          stepNumber: idx + 1,
          actionId: `restored_act_${idx + 1}`,
          actionType: obs?.actionType || 'restored_observation',
          timestamp: savedExperiment.createdAt || new Date().toISOString(),
          descriptionEs: text,
          summaryEs: text,
          summaryEn: typeof obs === 'object' && obs?.summaryEn ? obs.summaryEn : text
        };
      })
    : [];

  const restoredLab = {
    ...currentLabState,
    experimentName: savedExperiment.title || currentLabState.experimentName,
    activeVesselId: restoredVessels[activeVesselId] ? activeVesselId : Object.keys(restoredVessels)[0],
    vessels: restoredVessels,
    heaterTarget: restoredTempC,
    ambientConditions: {
      ...(currentLabState.ambientConditions || {}),
      temperatureC: restoredTempC,
      timeMultiplier: timeSpeed
    },
    thermalState: restoredThermalState,
    virtualClock: restoredClock,
    phState: restoredPhState,
    actionHistory: restoredObservations,
    reactionLog: Array.isArray(savedExperiment.reactionLog) ? [...savedExperiment.reactionLog] : (currentLabState.reactionLog || []),
    typewriterCards: Array.isArray(savedExperiment.typewriterCards) ? [...savedExperiment.typewriterCards] : (currentLabState.typewriterCards || []),
    lastReactionResult: savedExperiment.result ? { ...savedExperiment.result } : null,
    activeInstrumentId: null,
    restoredFromExperimentId: savedExperiment.id
  };

  return cloneAndFreeze(restoredLab);
}



/**
 * LAB QUEST 2.5D — Experiment Schema, Validation & Version Migration
 * Capa: Almacenamiento y Persistencia (Fase 12 — Guardado, Recuperación y Versionado)
 * 
 * Reglas arquitectónicas:
 * 1. Prohibido el borrado silencioso de registros corruptos o incompletos.
 * 2. Migración determinista de esquemas antiguos (v0/legacy) conservando trazabilidad.
 * 3. Trazabilidad rigurosa de versiones de motor, catálogo y reglas que generaron el resultado.
 * 4. Desacoplado al 100% de la UI y del DOM.
 */

import { APP_META } from '../config/defaults.js';

export const CURRENT_EXPERIMENT_SCHEMA_VERSION = 1;
export const CURRENT_ENGINE_VERSION = '0.13.0-phase13';
export const CURRENT_CATALOG_VERSION = '1.1.0';
export const CURRENT_RULESET_VERSION = '1.1.0';

/**
 * Valida la estructura y tipos de un registro de experimento.
 * @param {unknown} record
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateExperimentRecord(record) {
  const errors = [];

  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { valid: false, errors: ['El registro de experimento debe ser un objeto no nulo.'] };
  }

  // 1. Identificador estable
  if (typeof record.id !== 'string' || !record.id.trim()) {
    errors.push('Identificador de experimento ("id") ausente o inválido.');
  }

  // 2. Nombre / Título
  if (typeof record.title !== 'string' || !record.title.trim()) {
    errors.push('Título o nombre de experimento ("title") ausente o vacío.');
  }

  // 3. Marcas temporales ISO
  if (typeof record.createdAt !== 'string' || !isValidIsoDate(record.createdAt)) {
    errors.push('Fecha de creación ("createdAt") ausente o no es una fecha ISO válida.');
  }
  if (record.updatedAt && !isValidIsoDate(record.updatedAt)) {
    errors.push('Fecha de actualización ("updatedAt") no es una fecha ISO válida.');
  }

  // 4. Versiones
  if (typeof record.schemaVersion !== 'number' && typeof record.schemaVersion !== 'string') {
    errors.push('Versión de esquema ("schemaVersion") ausente o inválida.');
  }
  if (typeof record.engineVersion !== 'string' || !record.engineVersion.trim()) {
    errors.push('Versión de motor ("engineVersion") ausente o inválida.');
  }
  if (typeof record.catalogVersion !== 'string' || !record.catalogVersion.trim()) {
    errors.push('Versión de catálogo de sustancias ("catalogVersion") ausente o inválida.');
  }
  if (typeof record.rulesetVersion !== 'string' || !record.rulesetVersion.trim()) {
    errors.push('Versión de reglas de reacción ("rulesetVersion") ausente o inválida.');
  }

  // 5. Estado de recipientes
  if (!record.vesselState || typeof record.vesselState !== 'object') {
    errors.push('Estado de recipientes ("vesselState") ausente o no es un objeto.');
  } else {
    const vessels = record.vesselState.vessels;
    if (!vessels || typeof vessels !== 'object') {
      errors.push('"vesselState.vessels" debe ser un objeto con los recipientes modelados.');
    } else {
      const vesselKeys = Object.keys(vessels);
      if (vesselKeys.length === 0) {
        errors.push('"vesselState.vessels" no contiene ningún recipiente.');
      }
    }
  }

  // 6. Condiciones ambientales y físicas
  if (!record.conditions || typeof record.conditions !== 'object') {
    errors.push('Condiciones físicas ("conditions") ausentes o no son un objeto.');
  } else {
    if (typeof record.conditions.temperatureC !== 'number' || Number.isNaN(record.conditions.temperatureC)) {
      errors.push('"conditions.temperatureC" debe ser un valor numérico.');
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Comprueba si una cadena es una fecha ISO válida.
 * @param {string} str
 * @returns {boolean}
 */
function isValidIsoDate(str) {
  if (typeof str !== 'string' || !str) return false;
  const timestamp = Date.parse(str);
  return !Number.isNaN(timestamp);
}

/**
 * Determina si un registro corresponde a una versión anterior (v0 / legacy).
 * @param {unknown} record
 * @returns {boolean}
 */
export function isLegacyRecord(record) {
  if (!record || typeof record !== 'object') return false;
  
  // Casos típicos de versión legacy:
  // a) schemaVersion no definido o menor a 1
  if (!('schemaVersion' in record) || Number(record.schemaVersion) < 1) {
    return true;
  }
  // b) Estructura antigua plana con "components" o "substances" en la raíz
  if (('components' in record || 'substances' in record) && !('vesselState' in record)) {
    return true;
  }
  // c) Versión de aplicación antigua tipo "0.9.0" o "0.8.0"
  if (typeof record.engineVersion === 'string' && record.engineVersion.startsWith('0.')) {
    const minor = parseInt(record.engineVersion.split('.')[1], 10);
    if (!Number.isNaN(minor) && minor < 11) {
      return true;
    }
  }

  return false;
}

/**
 * Migra un registro antiguo (legacy / v0) al esquema actual v1 conservando trazabilidad.
 * @param {object} rawRecord
 * @returns {{ success: boolean, record?: object, errors?: string[] }}
 */
export function migrateExperimentRecord(rawRecord) {
  if (!rawRecord || typeof rawRecord !== 'object') {
    return {
      success: false,
      errors: ['No se puede migrar un registro que no es un objeto.']
    };
  }

  try {
    const nowIso = new Date().toISOString();
    const migratedId = typeof rawRecord.id === 'string' && rawRecord.id.trim()
      ? rawRecord.id.trim()
      : `exp_migrated_${Date.now()}`;

    const title = typeof rawRecord.title === 'string' && rawRecord.title.trim()
      ? rawRecord.title.trim()
      : (typeof rawRecord.name === 'string' && rawRecord.name.trim() ? rawRecord.name.trim() : 'Ensayo Heredado');

    const originalSchema = rawRecord.schemaVersion ?? 0;
    const originalEngine = rawRecord.engineVersion ?? 'legacy-v0';

    // Reconstrucción de vesselState si el registro legacy usaba formato plano
    let vesselState = rawRecord.vesselState;
    if (!vesselState || typeof vesselState !== 'object') {
      const rawComponents = Array.isArray(rawRecord.components)
        ? rawRecord.components
        : (Array.isArray(rawRecord.substances) ? rawRecord.substances : []);

      const mappedComponents = rawComponents.map((c) => ({
        substanceId: c.substanceId || c.id || 'unknown',
        amount: Number(c.amount) || 0,
        unit: c.unit || 'mL',
        physicalPhase: c.physicalPhase || c.physicalState || 'liquid'
      }));
      const totVol = Number(rawRecord.totalVolumeMl) || 0;
      const totMass = Number(rawRecord.totalMassG ?? rawRecord.currentMassG) || 0;

      const defaultErlenmeyer = {
        id: 'erlenmeyer_150',
        nameEs: 'Matraz Erlenmeyer 150 mL',
        labelEs: 'Matraz Erlenmeyer 150 mL',
        capacityMl: 150,
        maxCapacityMl: 150,
        components: mappedComponents,
        currentVolumeMl: totVol,
        currentMassG: totMass,
        totalMassG: totMass
      };

      const defaultBeaker = {
        id: 'beaker_250',
        nameEs: 'Vaso de precipitados 250 mL',
        labelEs: 'Vaso de precipitados 250 mL',
        capacityMl: 250,
        maxCapacityMl: 250,
        components: [],
        currentVolumeMl: 0,
        currentMassG: 0,
        totalMassG: 0
      };

      const defaultTube = {
        id: 'test_tube_1',
        nameEs: 'Tubo de ensayo 50 mL',
        labelEs: 'Tubo de ensayo 50 mL',
        capacityMl: 50,
        maxCapacityMl: 50,
        components: [],
        currentVolumeMl: 0,
        currentMassG: 0,
        totalMassG: 0
      };

      vesselState = {
        activeVesselId: rawRecord.activeVesselId || 'erlenmeyer_150',
        vessels: {
          erlenmeyer_150: defaultErlenmeyer,
          flask_150: { ...defaultErlenmeyer, id: 'flask_150' },
          beaker_250: defaultBeaker,
          test_tube_1: defaultTube,
          tube_50: { ...defaultTube, id: 'tube_50' }
        }
      };
    }

    // Reconstrucción de condiciones
    let conditions = rawRecord.conditions;
    if (!conditions || typeof conditions !== 'object') {
      conditions = {
        temperatureC: Number(rawRecord.temperatureC ?? rawRecord.temperature ?? 20),
        virtualTimeSec: Number(rawRecord.virtualTimeSec ?? 0),
        timeSpeed: Number(rawRecord.timeSpeed ?? 1),
        currentPh: typeof rawRecord.currentPh === 'number' ? rawRecord.currentPh : null
      };
    }

    const migrated = {
      ...rawRecord,
      id: migratedId,
      title,
      createdAt: isValidIsoDate(rawRecord.createdAt) ? rawRecord.createdAt : (isValidIsoDate(rawRecord.date) ? rawRecord.date : nowIso),
      updatedAt: nowIso,
      schemaVersion: CURRENT_EXPERIMENT_SCHEMA_VERSION,
      engineVersion: CURRENT_ENGINE_VERSION,
      catalogVersion: rawRecord.catalogVersion || CURRENT_CATALOG_VERSION,
      rulesetVersion: rawRecord.rulesetVersion || CURRENT_RULESET_VERSION,
      vesselState,
      conditions,
      observations: Array.isArray(rawRecord.observations)
        ? rawRecord.observations
        : (typeof rawRecord.observations === 'string' ? [rawRecord.observations] : []),
      result: rawRecord.result ?? rawRecord.lastReactionResult ?? null,
      traceability: {
        isMigrated: true,
        migratedAt: nowIso,
        originalSchemaVersion: originalSchema,
        originalEngineVersion: originalEngine
      }
    };

    const validation = validateExperimentRecord(migrated);
    if (!validation.valid) {
      return {
        success: false,
        errors: [`Fallo de validación tras migración: ${validation.errors.join('; ')}`],
        rawRecord
      };
    }

    return {
      success: true,
      record: Object.freeze(migrated)
    };
  } catch (err) {
    return {
      success: false,
      errors: [`Excepción durante migración: ${err.message}`],
      rawRecord
    };
  }
}

/**
 * Crea un sobre canónico y congelado para un experimento a partir del estado de laboratorio.
 * @param {object} labState
 * @param {string} [title]
 * @param {object} [meta]
 * @returns {object}
 */
export function createExperimentEnvelope(labState, title = '', meta = {}) {
  const nowIso = new Date().toISOString();
  const stableId = meta.id || `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const finalTitle = (title && title.trim())
    ? title.trim()
    : (labState.experimentName || `Ensayo de Mesa #${labState.experimentSequence || 1}`);

  // Extracción profunda del estado de recipientes
  const vesselsSnapshot = {};
  if (labState.vessels && typeof labState.vessels === 'object') {
    for (const [vid, v] of Object.entries(labState.vessels)) {
      const totMass = Number(v.totalMassG ?? v.currentMassG ?? 0);
      vesselsSnapshot[vid] = {
        id: v.id,
        nameEs: v.labelEs || v.nameEs || vid,
        labelEs: v.labelEs || v.nameEs || vid,
        capacityMl: v.maxCapacityMl || v.capacityMl || 250,
        maxCapacityMl: v.maxCapacityMl || v.capacityMl || 250,
        components: (v.components || []).map((c) => ({
          ...c,
          substanceId: c.substanceId,
          presentationId: c.presentationId,
          nameEs: c.nameEs || c.substanceId,
          nameEn: c.nameEn || c.nameEs || c.substanceId,
          formula: c.formula || c.substanceId,
          amount: Number(c.amount ?? c.amountInOriginalUnit ?? 0),
          amountInOriginalUnit: Number(c.amountInOriginalUnit ?? c.amount ?? 0),
          unit: c.unit ?? c.unitUsed ?? 'mL',
          unitUsed: c.unitUsed ?? c.unit ?? 'mL',
          occupiedVolumeMl: Number(c.occupiedVolumeMl ?? c.addedVolumeMl ?? 0),
          addedVolumeMl: Number(c.addedVolumeMl ?? c.occupiedVolumeMl ?? 0),
          addedMassG: Number(c.addedMassG ?? 0),
          moles: c.moles ?? null,
          provenance: c.provenance || 'calculated',
          proportionPercent: Number(c.proportionPercent ?? 100),
          appearanceHex: c.appearanceHex || '#8AB8CE',
          physicalPhase: c.physicalPhase || c.physicalState || 'liquid',
          physicalState: c.physicalState || c.physicalPhase || 'liquid'
        })),
        currentVolumeMl: Number(v.currentVolumeMl ?? 0),
        totalMassG: totMass,
        currentMassG: totMass
      };
    }
  }

  const activeVessel = (labState.vessels && labState.activeVesselId)
    ? labState.vessels[labState.activeVesselId]
    : Object.values(labState.vessels || {})[0];

  const effectiveTemp = typeof activeVessel?.temperatureC === 'number'
    ? activeVessel.temperatureC
    : (typeof labState.ambientConditions?.temperatureC === 'number'
      ? labState.ambientConditions.temperatureC
      : (typeof labState.thermalState?.temperatureC === 'number'
        ? labState.thermalState.temperatureC
        : 20));

  const effectiveTimeSec = typeof labState.virtualClock?.virtualTimeSeconds === 'number'
    ? labState.virtualClock.virtualTimeSeconds
    : (typeof labState.virtualClock?.accumulatedSec === 'number'
      ? labState.virtualClock.accumulatedSec
      : 0);

  const effectiveTimeSpeed = typeof labState.virtualClock?.speedMultiplier === 'number'
    ? labState.virtualClock.speedMultiplier
    : (typeof labState.virtualClock?.timeSpeed === 'number'
      ? labState.virtualClock.timeSpeed
      : 1);

  const effectivePh = activeVessel?.ph?.value ?? labState.phState?.currentPh ?? null;

  const effectiveIndicators = Array.isArray(labState.phState?.activeIndicators)
    ? [...labState.phState.activeIndicators]
    : (activeVessel?.indicatorAppearance ? [activeVessel.indicatorAppearance.nameEs || activeVessel.indicatorAppearance.id] : []);

  const envelope = {
    id: stableId,
    title: finalTitle,
    createdAt: meta.createdAt || nowIso,
    updatedAt: nowIso,
    schemaVersion: CURRENT_EXPERIMENT_SCHEMA_VERSION,
    engineVersion: meta.engineVersion || CURRENT_ENGINE_VERSION,
    catalogVersion: meta.catalogVersion || CURRENT_CATALOG_VERSION,
    rulesetVersion: meta.rulesetVersion || CURRENT_RULESET_VERSION,
    vesselState: {
      activeVesselId: labState.activeVesselId || 'erlenmeyer_150',
      vessels: vesselsSnapshot
    },
    conditions: {
      temperatureC: effectiveTemp,
      virtualTimeSec: effectiveTimeSec,
      timeSpeed: effectiveTimeSpeed,
      currentPh: effectivePh,
      activeIndicators: effectiveIndicators
    },
    observations: Array.isArray(meta.observations)
      ? [...meta.observations]
      : (labState.actionHistory || []).map((act) => act.summaryEs || act.descriptionEs || act.actionId),
    reactionLog: Array.isArray(labState.reactionLog) ? [...labState.reactionLog] : [],
    typewriterCards: Array.isArray(labState.typewriterCards) ? [...labState.typewriterCards] : [],
    result: (() => {
      const raw = labState.result || labState.lastReactionResult;
      if (!raw || typeof raw !== 'object') return null;
      if (raw.executed || raw.outcomeType || raw.type || raw.success) {
        return {
          success: Boolean(raw.executed ?? raw.success ?? true),
          type: raw.outcomeType || raw.type || 'reaction',
          equationFormatted: raw.equations?.molecular
            || raw.equationFormatted
            || raw.summaryEs
            || null,
          netIonicEquation: raw.equations?.netIonic || raw.netIonicEquation || null,
          limitingReagent: raw.limitingReactant?.formula || raw.limitingReagent || null,
          audit: raw.massConservationAudit || raw.audit || null
        };
      }
      return Object.keys(raw).length > 0 ? raw : null;
    })(),
    traceability: {
      isMigrated: false,
      appId: APP_META.appId,
      originalEngineVersion: CURRENT_ENGINE_VERSION
    }
  };

  const validation = validateExperimentRecord(envelope);
  if (!validation.valid) {
    throw new Error(`Error al generar sobre de experimento: ${validation.errors.join('; ')}`);
  }

  return Object.freeze(envelope);
}

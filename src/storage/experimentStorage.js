/**
 * LAB QUEST 2.5D — Structured Experiment Repository & Storage
 * Capa: Almacenamiento y Persistencia (Fase 12 — Guardado, Recuperación y Versionado)
 * 
 * Reglas fundamentales:
 * 1. Prohibido el borrado silencioso de experimentos corruptos o inválidos.
 * 2. Cuarentena explícita y visible de registros corruptos con opciones de inspección y reparación.
 * 3. Migración transparente de registros legacy conservando trazabilidad.
 * 4. Separación absoluta frente al almacén de preferencias de usuario.
 * 5. Trazabilidad de versiones de motor, catálogo y reglas de reacción.
 */

import { APP_META } from '../config/defaults.js';
import { isLocalStorageAvailable } from '../persistence/storage.js';
import {
  validateExperimentRecord,
  isLegacyRecord,
  migrateExperimentRecord,
  createExperimentEnvelope,
  CURRENT_ENGINE_VERSION
} from './experimentSchema.js';

export const EXPERIMENTS_STORAGE_KEY = APP_META.storageKeys?.experiments || 'labquest_25d_v1_experiments';
export const RECOMMENDED_MAX_STORAGE_BYTES = 5 * 1024 * 1024; // 5 MB (límite típico seguro de localStorage)

/**
 * Fábrica de repositorio estructurado de experimentos.
 * @param {object} [options]
 * @returns {object}
 */
export function createExperimentRepository(options = {}) {
  const storageKey = options.storageKey || EXPERIMENTS_STORAGE_KEY;
  const memoryCache = new Map();

  /**
   * Lee la colección sin procesar del almacenamiento persistente o memoria.
   * @returns {any[]}
   */
  function readRawCollection() {
    let raw = null;
    if (isLocalStorageAvailable()) {
      try {
        raw = window.localStorage.getItem(storageKey);
      } catch {
        raw = memoryCache.get(storageKey) || null;
      }
    } else {
      raw = memoryCache.get(storageKey) || null;
    }

    if (!raw) return [];

    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.experiments)) {
        return parsed.experiments;
      }
      return [];
    } catch {
      // Si la colección completa está corrupta a nivel JSON sintáctico, la colocamos en cuarentena general
      return [{
        id: `corrupted_raw_${Date.now()}`,
        status: 'corrupted',
        rawText: raw,
        errors: ['El archivo o clave de almacenamiento no contiene JSON válido.']
      }];
    }
  }

  /**
   * Escribe la colección a almacenamiento persistente y memoria.
   * @param {any[]} rawItems
   */
  function writeRawCollection(rawItems) {
    const serialized = JSON.stringify(rawItems);
    memoryCache.set(storageKey, serialized);
    if (isLocalStorageAvailable()) {
      try {
        window.localStorage.setItem(storageKey, serialized);
      } catch (err) {
        // Cuota excedida o almacenamiento bloqueado
        console.warn('Advertencia de persistencia: no se pudo escribir en localStorage.', err);
      }
    }
  }

  /**
   * Carga y procesa todos los experimentos, clasificando en válidos y en cuarentena.
   * ¡JAMÁS BORRA SILENCIOSAMENTE REGISTROS CORRUPTOS!
   * @returns {{ experiments: object[], quarantined: object[], totalCount: number, validCount: number, quarantinedCount: number }}
   */
  function list() {
    const rawList = readRawCollection();
    const experiments = [];
    const quarantined = [];
    let needsPersistenceRewrite = false;
    const sanitizedRaw = [];

    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i];

      // 1. Caso de registro ya marcado como corrupto o con error previo
      if (item && typeof item === 'object' && item.status === 'corrupted') {
        quarantined.push(item);
        sanitizedRaw.push(item);
        continue;
      }

      // 2. Registro no es un objeto
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        const quarantinedEntry = {
          id: `corrupt_non_obj_${i}_${Date.now()}`,
          status: 'corrupted',
          rawRecord: item,
          errors: ['El registro almacenado no es un objeto válido.'],
          quarantinedAt: new Date().toISOString()
        };
        quarantined.push(quarantinedEntry);
        sanitizedRaw.push(quarantinedEntry);
        needsPersistenceRewrite = true;
        continue;
      }

      // 3. Comprobar si es un registro legacy (v0) para migrar
      if (isLegacyRecord(item)) {
        const migrationResult = migrateExperimentRecord(item);
        if (migrationResult.success) {
          experiments.push(migrationResult.record);
          sanitizedRaw.push(migrationResult.record);
          needsPersistenceRewrite = true;
          continue;
        } else {
          // Si falló la migración, se aísla en cuarentena SIN BORRAR
          const quarantinedEntry = {
            id: item.id || `corrupt_legacy_${i}_${Date.now()}`,
            title: item.title || item.name || 'Ensayo Heredado Inválido',
            status: 'corrupted',
            rawRecord: item,
            errors: migrationResult.errors,
            quarantinedAt: new Date().toISOString()
          };
          quarantined.push(quarantinedEntry);
          sanitizedRaw.push(quarantinedEntry);
          needsPersistenceRewrite = true;
          continue;
        }
      }

      // 4. Validar registro estándar v1
      const validation = validateExperimentRecord(item);
      if (validation.valid) {
        experiments.push(Object.freeze({ ...item }));
        sanitizedRaw.push(item);
      } else {
        // ¡Registro corrupto o incompleto! A cuarentena explícita sin borrado silencioso
        const quarantinedEntry = {
          id: item.id || `corrupt_invalid_${i}_${Date.now()}`,
          title: item.title || item.name || 'Ensayo Dañado o Incompleto',
          status: 'corrupted',
          rawRecord: item,
          errors: validation.errors,
          quarantinedAt: new Date().toISOString()
        };
        quarantined.push(quarantinedEntry);
        sanitizedRaw.push(quarantinedEntry);
        needsPersistenceRewrite = true;
      }
    }

    if (needsPersistenceRewrite) {
      writeRawCollection(sanitizedRaw);
    }

    return {
      experiments: Object.freeze(experiments),
      quarantined: Object.freeze(quarantined),
      totalCount: experiments.length + quarantined.length,
      validCount: experiments.length,
      quarantinedCount: quarantined.length
    };
  }

  /**
   * Obtiene un experimento por ID (busca tanto en válidos como en cuarentena).
   * @param {string} id
   * @returns {object|null}
   */
  function getById(id) {
    if (!id || typeof id !== 'string') return null;
    const { experiments, quarantined } = list();
    const found = experiments.find((e) => e.id === id);
    if (found) return found;
    const foundQuarantined = quarantined.find((q) => q.id === id);
    return foundQuarantined || null;
  }

  /**
   * Guarda o actualiza un experimento validado en la colección.
   * @param {object} experimentRecord
   * @returns {{ ok: boolean, record?: object, errors?: string[] }}
   */
  function save(experimentRecord) {
    const validation = validateExperimentRecord(experimentRecord);
    if (!validation.valid) {
      return {
        ok: false,
        errors: validation.errors
      };
    }

    const rawList = readRawCollection();
    const existingIndex = rawList.findIndex((item) => item && item.id === experimentRecord.id);
    const updatedRecord = {
      ...experimentRecord,
      updatedAt: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      rawList[existingIndex] = updatedRecord;
    } else {
      rawList.unshift(updatedRecord);
    }

    writeRawCollection(rawList);
    return {
      ok: true,
      record: Object.freeze(updatedRecord)
    };
  }

  /**
   * Crea y guarda un nuevo experimento a partir del estado de laboratorio activo.
   * @param {object} labState
   * @param {string} [title]
   * @param {object} [meta]
   * @returns {{ ok: boolean, record?: object, errors?: string[] }}
   */
  function createFromLabState(labState, title = '', meta = {}) {
    try {
      const envelope = createExperimentEnvelope(labState, title, meta);
      return save(envelope);
    } catch (err) {
      return {
        ok: false,
        errors: [err.message]
      };
    }
  }

  /**
   * Duplica un experimento existente generando un nuevo identificador estable y título "(Copia)".
   * @param {string} sourceId
   * @returns {{ ok: boolean, record?: object, errors?: string[] }}
   */
  function duplicate(sourceId) {
    const existing = getById(sourceId);
    if (!existing) {
      return {
        ok: false,
        errors: [`No se encontró el experimento con ID "${sourceId}" para duplicar.`]
      };
    }

    if (existing.status === 'corrupted') {
      return {
        ok: false,
        errors: ['No se puede duplicar un experimento en cuarentena. Primero debe repararse.']
      };
    }

    const nowIso = new Date().toISOString();
    const cloneId = `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const clonedRecord = {
      ...existing,
      id: cloneId,
      title: `${existing.title} (Copia)`,
      createdAt: nowIso,
      updatedAt: nowIso,
      traceability: {
        ...existing.traceability,
        duplicatedFromId: sourceId,
        duplicatedAt: nowIso
      }
    };

    return save(clonedRecord);
  }

  /**
   * Elimina un experimento por su ID (válido o en cuarentena).
   * La confirmación interactiva se gestiona en la capa de UI.
   * @param {string} id
   * @returns {{ ok: boolean, deletedId: string }}
   */
  function deleteById(id) {
    const rawList = readRawCollection();
    const filtered = rawList.filter((item) => !item || item.id !== id);
    writeRawCollection(filtered);
    return { ok: true, deletedId: id };
  }

  /**
   * Exporta la colección de experimentos (o una selección de IDs) en formato JSON estructurado.
   * @param {string[]|null} [selectedIds]
   * @returns {string} JSON stringificado
   */
  function exportJson(selectedIds = null) {
    const { experiments } = list();
    let toExport = experiments;

    if (Array.isArray(selectedIds) && selectedIds.length > 0) {
      const idSet = new Set(selectedIds);
      toExport = experiments.filter((e) => idSet.has(e.id));
    }

    const exportPackage = {
      appId: APP_META.appId,
      exportVersion: 1,
      exportedAt: new Date().toISOString(),
      appVersion: CURRENT_ENGINE_VERSION,
      experimentCount: toExport.length,
      experiments: toExport
    };

    return JSON.stringify(exportPackage, null, 2);
  }

  /**
   * Importa experimentos desde un texto JSON, validando esquema y aislando registros corruptos.
   * @param {string} jsonString
   * @returns {{ ok: boolean, importedCount: number, quarantinedCount: number, errors: string[] }}
   */
  function importJson(jsonString) {
    if (typeof jsonString !== 'string' || !jsonString.trim()) {
      return { ok: false, importedCount: 0, quarantinedCount: 0, errors: ['El contenido JSON está vacío.'] };
    }

    let parsed = null;
    try {
      parsed = JSON.parse(jsonString);
    } catch (err) {
      // Inyección en cuarentena del archivo corrupto
      const rawList = readRawCollection();
      const quarantinedEntry = {
        id: `corrupt_import_${Date.now()}`,
        title: 'Archivo Importado con JSON Corrupto',
        status: 'corrupted',
        rawText: jsonString.slice(0, 1000),
        errors: [`Error sintáctico de JSON: ${err.message}`],
        quarantinedAt: new Date().toISOString()
      };
      rawList.unshift(quarantinedEntry);
      writeRawCollection(rawList);

      return {
        ok: false,
        importedCount: 0,
        quarantinedCount: 1,
        errors: [`JSON inválido: ${err.message}. Se envió a cuarentena.`]
      };
    }

    let candidates = [];
    if (Array.isArray(parsed)) {
      candidates = parsed;
    } else if (parsed && typeof parsed === 'object') {
      if (Array.isArray(parsed.experiments)) {
        candidates = parsed.experiments;
      } else if (parsed.id && (parsed.title || parsed.name)) {
        // Objeto de experimento individual
        candidates = [parsed];
      }
    }

    if (candidates.length === 0) {
      return {
        ok: false,
        importedCount: 0,
        quarantinedCount: 0,
        errors: ['No se encontraron experimentos válidos en el archivo importado.']
      };
    }

    let importedCount = 0;
    let quarantinedCount = 0;
    const importErrors = [];
    const rawList = readRawCollection();

    for (const candidate of candidates) {
      if (!candidate || typeof candidate !== 'object') {
        const qEntry = {
          id: `corrupt_item_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          title: 'Elemento importado no es un objeto',
          status: 'corrupted',
          rawRecord: candidate,
          errors: ['El elemento dentro del arreglo de importación no es un objeto.'],
          quarantinedAt: new Date().toISOString()
        };
        rawList.unshift(qEntry);
        quarantinedCount++;
        continue;
      }

      // Si es legacy, migrar
      if (isLegacyRecord(candidate)) {
        const migration = migrateExperimentRecord(candidate);
        if (migration.success) {
          rawList.unshift(migration.record);
          importedCount++;
          continue;
        } else {
          const qEntry = {
            id: candidate.id || `corrupt_import_legacy_${Date.now()}`,
            title: candidate.title || candidate.name || 'Ensayo Heredado Inválido',
            status: 'corrupted',
            rawRecord: candidate,
            errors: migration.errors,
            quarantinedAt: new Date().toISOString()
          };
          rawList.unshift(qEntry);
          quarantinedCount++;
          continue;
        }
      }

      const validation = validateExperimentRecord(candidate);
      if (validation.valid) {
        // Asegurar ID único si ya existiese
        const existingIdx = rawList.findIndex((item) => item && item.id === candidate.id);
        const recordToSave = { ...candidate };
        if (existingIdx >= 0) {
          recordToSave.id = `${candidate.id}_imp_${Date.now().toString(36)}`;
          recordToSave.title = `${candidate.title} (Importado)`;
        }
        rawList.unshift(recordToSave);
        importedCount++;
      } else {
        const qEntry = {
          id: candidate.id || `corrupt_import_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          title: candidate.title || candidate.name || 'Ensayo Importado con Errores',
          status: 'corrupted',
          rawRecord: candidate,
          errors: validation.errors,
          quarantinedAt: new Date().toISOString()
        };
        rawList.unshift(qEntry);
        quarantinedCount++;
        importErrors.push(`ID ${candidate.id || 'desconocido'}: ${validation.errors.join(', ')}`);
      }
    }

    writeRawCollection(rawList);
    return {
      ok: importedCount > 0 || quarantinedCount > 0,
      importedCount,
      quarantinedCount,
      errors: importErrors
    };
  }

  /**
   * Intenta reparar un registro en cuarentena aplicando un parche.
   * @param {string} id
   * @param {object} patch
   * @returns {{ ok: boolean, record?: object, errors?: string[] }}
   */
  function repairQuarantined(id, patch = {}) {
    const rawList = readRawCollection();
    const idx = rawList.findIndex((item) => item && item.id === id && item.status === 'corrupted');
    if (idx < 0) {
      return { ok: false, errors: [`No se encontró registro en cuarentena con ID "${id}".`] };
    }

    const corruptedEntry = rawList[idx];
    const baseRecord = (corruptedEntry.rawRecord && typeof corruptedEntry.rawRecord === 'object' && !Array.isArray(corruptedEntry.rawRecord))
      ? corruptedEntry.rawRecord
      : {};
    const autoDefaults = Object.keys(patch || {}).length === 0 ? {
      id: corruptedEntry.id || baseRecord.id || `exp_repaired_${Date.now()}`,
      title: baseRecord.title || corruptedEntry.title || 'Ensayo Reparado',
      createdAt: baseRecord.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      schemaVersion: 1,
      engineVersion: CURRENT_ENGINE_VERSION,
      catalogVersion: baseRecord.catalogVersion || '1.1.0',
      rulesetVersion: baseRecord.rulesetVersion || '1.1.0',
      vesselState: (baseRecord.vesselState && baseRecord.vesselState.vessels) ? baseRecord.vesselState : {
        activeVesselId: 'beaker_250',
        vessels: {
          beaker_250: { id: 'beaker_250', nameEs: 'Vaso de precipitados 250 mL', capacityMl: 250, maxCapacityMl: 250, components: [], currentVolumeMl: 0, currentMassG: 0, totalMassG: 0 }
        }
      },
      conditions: (baseRecord.conditions && typeof baseRecord.conditions.temperatureC === 'number') ? baseRecord.conditions : { temperatureC: 20 }
    } : {};
    const merged = { ...baseRecord, ...autoDefaults, ...patch };

    // Si sigue siendo legacy, migrar
    let candidateToTest = merged;
    if (isLegacyRecord(candidateToTest)) {
      const mig = migrateExperimentRecord(candidateToTest);
      if (mig.success) candidateToTest = mig.record;
    }

    const validation = validateExperimentRecord(candidateToTest);
    if (!validation.valid) {
      // Actualizar errores en cuarentena
      rawList[idx] = {
        ...corruptedEntry,
        rawRecord: merged,
        errors: validation.errors,
        lastRepairAttemptAt: new Date().toISOString()
      };
      writeRawCollection(rawList);
      return { ok: false, errors: validation.errors };
    }

    // Reparado exitosamente: sale de cuarentena y entra a la colección válida
    rawList[idx] = candidateToTest;
    writeRawCollection(rawList);
    return { ok: true, record: Object.freeze(candidateToTest) };
  }

  /**
   * Calcula métricas de almacenamiento y límites documentados.
   * @returns {{ estimatedBytes: number, experimentCount: number, quarantinedCount: number, quotaWarning: boolean, maxRecommendedBytes: number, isLocalStorage: boolean }}
   */
  function getStorageMetrics() {
    let raw = '';
    const isLocal = isLocalStorageAvailable();
    if (isLocal) {
      try {
        raw = window.localStorage.getItem(storageKey) || '';
      } catch {
        raw = memoryCache.get(storageKey) || '';
      }
    } else {
      raw = memoryCache.get(storageKey) || '';
    }

    const estimatedBytes = raw.length * 2; // Estimación UTF-16 en memoria
    const { experiments, quarantined } = list();

    return {
      estimatedBytes,
      experimentCount: experiments.length,
      quarantinedCount: quarantined.length,
      quotaWarning: estimatedBytes > (RECOMMENDED_MAX_STORAGE_BYTES * 0.8),
      maxRecommendedBytes: RECOMMENDED_MAX_STORAGE_BYTES,
      isLocalStorage: isLocal
    };
  }

  /**
   * Limpia todos los experimentos (válidos y en cuarentena).
   * Solo para pruebas o reinicio total. NO toca preferencias.
   */
  function clearAll() {
    memoryCache.delete(storageKey);
    if (isLocalStorageAvailable()) {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignorar
      }
    }
  }

  return Object.freeze({
    list,
    getById,
    save,
    createFromLabState,
    duplicate,
    deleteById,
    exportJson,
    importJson,
    repairQuarantined,
    getStorageMetrics,
    clearAll
  });
}

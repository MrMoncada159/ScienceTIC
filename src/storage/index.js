/**
 * LAB QUEST 2.5D — Storage & Persistence Public Barrel
 * Capa: Almacenamiento y Persistencia (Fase 12)
 */

export {
  CURRENT_EXPERIMENT_SCHEMA_VERSION,
  CURRENT_ENGINE_VERSION,
  CURRENT_CATALOG_VERSION,
  CURRENT_RULESET_VERSION,
  validateExperimentRecord,
  isLegacyRecord,
  migrateExperimentRecord,
  createExperimentEnvelope
} from './experimentSchema.js';

export {
  saveUserPreferences,
  loadUserPreferences,
  clearUserPreferences
} from './preferencesStorage.js';

export {
  EXPERIMENTS_STORAGE_KEY,
  RECOMMENDED_MAX_STORAGE_BYTES,
  createExperimentRepository
} from './experimentStorage.js';

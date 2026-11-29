/**
 * LAB QUEST 2.5D — Chemistry Layer Boundary (Fase 5 Activa: Motor de Reacciones Basado en Datos)
 * Capa: Lógica Química Pura (Desacoplada de UI y DOM)
 *
 * Módulos integrados y verificados:
 * - Catálogo Químico y Repositorio de Búsqueda (Fase 3)
 * - Utilidades de Fórmulas y Pesos Atómicos IUPAC 2021 (Fase 5)
 * - Esquema y Validador de Balance de Reacciones (Fase 5)
 * - Reglas Declarativas Verificadas de Reacción (Fase 5)
 * - Motor Estequiométrico Determinista de Reacciones (Fase 5)
 */

export {
  VALID_ENTITY_KINDS,
  FORBIDDEN_ENTITY_KINDS,
  VALID_CATEGORIES,
  VALID_REFERENCE_STATES,
  VALID_VERIFICATION_STATUSES,
  VALID_PROPERTY_STATUSES,
  VALID_PRESENTATION_FORMS,
  REQUIRED_PROPERTY_KEYS,
  normalizeFormulaAscii,
  isValidChemicalFormula,
  validatePropertyDescriptor,
  validateSubstanceRecord,
  validateCatalogCollection
} from './catalogSchema.js';

export {
  INITIAL_CATALOG_DATA,
  findChemicalById
} from './catalogData.js';

export {
  RAW_ELEMENTS,
  ELEMENTS_LIST,
  ELEMENTS_BY_SYM,
  ELEMENTS_BY_Z,
  findElementBySymbol,
  findElementByZ,
  TOTAL_ELEMENTS_COUNT
} from './elementsData.js';

export {
  MASTER_SUBSTANCES_200,
  SUBSTANCES_BY_ID,
  findMasterSubstanceById,
  MASTER_SUBSTANCES_COUNT
} from './masterCatalogData.js';

export {
  sortSlotsHill,
  sortSlotsElectronegative,
  evaluateSynthesizedCompound,
  customCompoundsStore
} from './synthesizerEngine.js';

export {
  normalizeSearchToken,
  isPropertyUsableForCriticalCalculation,
  createCatalogRepository
} from './catalogService.js';

export {
  ATOMIC_WEIGHTS,
  parseFormula,
  computeMolarMass,
  toAsciiFormula,
  toDisplayFormula,
  formatChargeSuperscript
} from './formulaUtils.js';

export {
  VALID_REACTION_TYPES,
  VALID_EQUATION_PHASES,
  VALID_RESULT_PHASES,
  VALID_PRODUCT_FATES,
  VALID_RULE_VERIFICATION,
  VALID_CONFIDENCE_LEVELS,
  computeSideTotals,
  checkEquationBalance,
  formatEquation,
  validateReactionRule,
  validateReactionRuleset
} from './reactionSchema.js';

export {
  REACTION_RULESET_VERSION,
  INITIAL_REACTION_RULES,
  REACTION_DATABASE,
  findReactionRule
} from './reactionData.js';

export {
  ENGINE_VERSION,
  normalizeVesselInventory,
  createReactionEngine
} from './reactionEngine.js';

export const CHEMISTRY_LAYER_CONTRACT = Object.freeze({
  layerName: 'chemistry-core',
  status: 'scientific-expansion-active-phase13',
  unlockPhases: Object.freeze({
    chemicalCatalog: 3,
    reactionEngine: 5,
    visualEventsPresentation: 6,
    unitsAndConcentrations: 7,
    temperatureAndTime: 8,
    thermalPhSolubility: 8,
    flameTestAndSpectra: 9,
    instrumentsAndGases: 9,
    pluginsAndMinigames: 10,
    educationalTools: 11,
    storageAndVersioning: 12,
    scientificExpansion: 13
  }),
  requiredSubstanceFields: Object.freeze([
    'id',
    'entityKind',
    'category',
    'names',
    'formula',
    'symbol',
    'synonyms',
    'referenceState',
    'verificationStatus',
    'sourceRecord',
    'properties',
    'presentations',
    'tags'
  ]),
  requiredReactionFields: Object.freeze([
    'id',
    'version',
    'reactionType',
    'priority',
    'names',
    'reactants',
    'products',
    'conditions',
    'observables',
    'quantitative',
    'sourceRecord',
    'verificationStatus',
    'confidence',
    'assumptionsEs',
    'assumptionsEn'
  ])
});

export {
  SUPPORTED_QUANTITIES,
  ALL_SUPPORTED_UNITS,
  getQuantityType,
  areUnitsDimensionallyCompatible,
  convertUnit,
  resolveVerifiedMolarMass,
  resolveVerifiedDensity,
  computeMolesFromMass,
  computeMolesFromVolumeAndConcentration,
  computeMassFromMoles,
  computeVolumeFromMassAndDensity,
  computeMolarity,
  formatQuantityForDisplay,
  buildQuantitativeBreakdown
} from './unitSystem.js';

export {
  TEMPERATURE_LIMITS,
  clampTemperature,
  clampHeaterTemperature,
  validateTemperatureInput,
  evaluateThermalState,
  simulateTemperatureMeasurement,
  isRuleThermallyActive,
  createThermalHistoryEntry
} from './temperatureModel.js';

export {
  PH_CONSTANTS,
  computeVesselPh,
  recordPhTransition
} from './phEngine.js';

export {
  INDICATOR_PROFILES,
  getIndicatorColorForPh,
  resolveVesselIndicatorAppearance,
  getPhScaleGradientCss
} from './indicatorData.js';

export {
  SOLUBILITY_DATA_POINTS,
  normalizeSolubilityId,
  getSoluteSolubilityProfile,
  getSolubilityLimitGPer100Ml,
  evaluateVesselSolubility
} from './solubilityEngine.js';

export {
  FLAME_TEST_EDUCATIONAL_DISCLAIMER,
  FLAME_EMISSION_PROFILES,
  NON_DIAGNOSTIC_EMISSION,
  resolveVesselFlameEmission,
  getFlameEmissionByCation
} from './flameEmissionData.js';


export {
  GUIDED_EXPERIMENTS,
  getGuidedExperimentById
} from './guidedExperimentsData.js';

export {
  GAS_SAFETY_DISCLAIMER,
  GAS_PROFILES,
  resolveAvailableVesselGases,
  evaluateVirtualSplintTest
} from './gasTestingData.js';

export {
  SUBSTANCE_PHYSICS_TABLE,
  getSubstancePhysicsProfile,
  computeLiquidLayers,
  computeBuoyancyTargetY,
  computeFillAmountForVessel
} from './vesselPhysics.js';

/**
 * Consulta del estado de activación del motor de reacciones y capas científicas.
 */
export function evaluateMixturePhaseGuard() {
  return Object.freeze({
    allowed: true,
    currentPhase: 15,
    engineVersion: '1.7.0-phase15',
    reason: 'Reaction engine, metrology, thermal controls, virtual clock, pH indicators, solubility, flame test, gas analysis, plugins, periodic table, persistence, content expansion, accessibility, responsive multi-viewport, offline PWA and final extensibility audit are fully active and validated in Phase 15.'
  });
}

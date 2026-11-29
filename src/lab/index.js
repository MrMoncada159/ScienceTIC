/**
 * LAB QUEST 2.5D — Laboratory Workbench & Vessels Layer Boundary (Fase 4 Activa)
 * Capa: Estado de Mesa, Recipientes e Instrumentos
 *
 * En la Fase 4 está activo el modelo de experimento y recipientes (`beaker_250`,
 * `erlenmeyer_150`, `test_tube_1`), adición validada de sustancias y limpieza.
 * El motor de reacciones (Fase 5), variables térmicas/pH (Fase 8) e instrumentos
 * de llama y gases (Fase 9) continúan bloqueados honestamente.
 */

export {
  DEFAULT_VESSEL_SPECS,
  VALID_DOSING_UNITS,
  deepFreeze,
  cloneAndFreeze,
  resolvePresentationPhase,
  getCompatibleUnitsForPresentation,
  createEmptyVesselState,
  createInitialLabState,
  validateAdditionRequest,
  applySubstanceAddition,
  applyPartialDrainVessel,
  applyClearVessel,
  applySetAmbientConditions,
  applyReactionEvaluation,
  applySetTemperature,
  applySetTimeSpeed,
  applyAdvanceVirtualTime,
  applyStartReactionPlayback,
  applyUpdateReactionProgress,
  applyPauseReactionPlayback,
  applyResumeReactionPlayback,
  applySkipReactionPlayback,
  applyCancelReactionPlayback,
  applySelectInstrument,
  applyExecuteInstrumentAction,
  applyCancelInstrument,
  applyCloseInstrument
} from '../state/labModel.js';

export {
  INSTRUMENT_REQUIRED_FIELDS,
  validateInstrumentContract,
  REGISTERED_INSTRUMENTS,
  getInstrumentDefinition,
  listRegisteredInstruments,
  createInitialInstrumentsState
} from './instrumentRegistry.js';

export {
  scheduleBeakerRestore,
  cancelBeakerRestore
} from './beakerRestore.js';

export {
  initAudio,
  toggleAudio,
  isAudioEnabled,
  setAudioEnabled,
  playLabSound
} from './soundEffects.js';

export const LAB_LAYER_CONTRACT = Object.freeze({
  layerName: 'lab-vessels-instruments',
  status: 'plugins-minigames-active-phase10',
  unlockPhase: 4,
  visualEventsPhase: 6,
  quantitativePhase: 7,
  thermalPhase: 8,
  thermalPhSolubilityPhase: 8,
  instrumentsPhase: 9,
  pluginsPhase: 10,
  plannedInstruments: Object.freeze([
    { id: 'beaker_main', evidence: 'CONFIRMADO-PÚBLICO', phase: 4, active: true },
    { id: 'erlenmeyer_flask', evidence: 'PROPUESTO', phase: 4, active: true },
    { id: 'test_tube_rack', evidence: 'PROPUESTO', phase: 4, active: true },
    { id: 'dosing_control', evidence: 'CONFIRMADO-PÚBLICO', phase: 4, active: true },
    { id: 'thermal_controller', evidence: 'CONFIRMADO-PÚBLICO', phase: 8, active: true },
    { id: 'ph_meter', evidence: 'CONFIRMADO-PÚBLICO', phase: 8, active: true },
    { id: 'indicator_dropper', evidence: 'CONFIRMADO-PÚBLICO', phase: 9, active: true },
    { id: 'bunsen_burner', evidence: 'CONFIRMADO-PÚBLICO', phase: 9, active: true },
    { id: 'flame_tester', evidence: 'CONFIRMADO-PÚBLICO', phase: 9, active: true },
    { id: 'gas_collector_tester', evidence: 'CONFIRMADO-PÚBLICO', phase: 9, active: true },
    { id: 'flame_and_gas_igniter', evidence: 'CONFIRMADO-PÚBLICO', phase: 9, active: true },
    { id: 'minigame_plugin_host', evidence: 'PROPUESTO', phase: 10, active: true }
  ])
});

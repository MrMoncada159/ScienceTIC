/**
 * LAB QUEST 2.5D — Encapsulated State & Navigation Store
 * Capa: Estado y Navegación (Fases 1–4 Activas)
 * Sin variables globales en window: todo acceso ocurre mediante instancias o importación ES Module.
 */

import {
  APP_META,
  DEFAULT_SETTINGS,
  ROUTE_IDS,
  VALID_LANGUAGES,
  VALID_QUALITIES
} from '../config/defaults.js';
import { loadRecord, saveRecord, removeRecord } from '../persistence/storage.js';
import { createAppError } from '../errors/errorBoundary.js';
import {
  createInitialLabState,
  applySubstanceAddition,
  applyPartialDrainVessel,
  applyClearVessel,
  applyReplaceExplodedVessel,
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
  applyCloseInstrument,
  applyRestoreExperimentState,
  cloneAndFreeze,
  deepFreeze
} from './labModel.js';
import {
  createExperimentRepository,
  CURRENT_CATALOG_VERSION,
  CURRENT_RULESET_VERSION
} from '../storage/index.js';
import { deriveVisualReactionEvents } from '../visuals/reactionVisuals.js';
import { createCatalogRepository } from '../chemistry/catalogService.js';
import { resetVirtualClock } from './virtualClock.js';
import { findElementBySymbol, findElementByZ } from '../chemistry/elementsData.js';
import { evaluateSynthesizedCompound } from '../chemistry/synthesizerEngine.js';
import { GUIDED_EXPERIMENTS, getGuidedExperimentById } from '../chemistry/guidedExperimentsData.js';
import { playLabSound, setSfxVolume, setBgmVolume } from '../lab/soundEffects.js';
import { apiClient } from '../api/client.js';

import {
  createPluginManager,
  arcadeEquationBalancerPlugin,
  diagnosticProbePlugin,
  missingDependencySamplePlugin,
  periodicTablePlugin,
  equationBalancerToolPlugin,
  titrationPlugin,
  saltAnalysisPlugin,
  pedagogicalModulePlugin
} from '../plugins/index.js';

let defaultCatalogRepoInstance = null;
function getFallbackCatalogRepo() {
  if (!defaultCatalogRepoInstance) {
    defaultCatalogRepoInstance = createCatalogRepository();
  }
  return defaultCatalogRepoInstance;
}

/* Patrones de marcas de terceros prohibidas por regla de propiedad intelectual (Parte A.4 y A.5) */
const FORBIDDEN_BRAND_PATTERNS = [
  /unreal\s*chemist/i,
  /pixel\s*miller/i,
  /peanuts/i,
  /snoopy/i,
  /charlie\s*brown/i
];

/**
 * Valida y sanea un objeto parcial de configuración.
 * @param {object} currentSettings
 * @param {object} patch
 * @returns {{ ok: boolean, settings?: object, errorCode?: string }}
 */
export function validateSettingsPatch(currentSettings, patch = {}) {
  const next = { ...currentSettings };

  if ('gameTitle' in patch) {
    const rawTitle = String(patch.gameTitle ?? '').trim();
    if (rawTitle.length < 3 || rawTitle.length > 40) {
      return { ok: false, errorCode: 'INVALID_GAME_TITLE' };
    }
    if (FORBIDDEN_BRAND_PATTERNS.some((regex) => regex.test(rawTitle))) {
      return { ok: false, errorCode: 'FORBIDDEN_BRAND_NAME' };
    }
    next.gameTitle = rawTitle;
  }

  if ('language' in patch) {
    if (!VALID_LANGUAGES.includes(patch.language)) {
      return { ok: false, errorCode: 'INVALID_LANGUAGE' };
    }
    next.language = patch.language;
  }

  if ('visualQuality' in patch) {
    if (!VALID_QUALITIES.includes(patch.visualQuality)) {
      return { ok: false, errorCode: 'INVALID_QUALITY' };
    }
    next.visualQuality = patch.visualQuality;
  }

  if ('crtScanlines' in patch) {
    next.crtScanlines = Boolean(patch.crtScanlines);
  }

  if ('chromaticAberration' in patch) {
    next.chromaticAberration = Boolean(patch.chromaticAberration);
  }

  if ('halftoneTexture' in patch) {
    next.halftoneTexture = Boolean(patch.halftoneTexture);
  }

  if ('reducedMotion' in patch) {
    next.reducedMotion = Boolean(patch.reducedMotion);
  }

  if ('showPhaseBadges' in patch) {
    next.showPhaseBadges = Boolean(patch.showPhaseBadges);
  }

  if ('sfxVolume' in patch) {
    const rawSfx = Number(patch.sfxVolume);
    if (Number.isFinite(rawSfx)) {
      next.sfxVolume = Math.round(Math.min(100, Math.max(0, rawSfx)));
    }
  }

  if ('bgmVolume' in patch) {
    const rawBgm = Number(patch.bgmVolume);
    if (Number.isFinite(rawBgm)) {
      next.bgmVolume = Math.round(Math.min(100, Math.max(0, rawBgm)));
    }
  }

  return { ok: true, settings: Object.freeze(next) };
}

/**
 * Crea una instancia aislada del store de estado de LAB QUEST 2.5D.
 * Permite crear instancias limpias tanto en producción como en suites de pruebas.
 */
export const SYNTH_PRESETS = Object.freeze({
  h2o: { id: 'h2o', name: 'Agua', formula: 'H₂O', slots: [{ element: 'H', count: 2 }, { element: 'O', count: 1 }] },
  h2so4: { id: 'h2so4', name: 'Ácido Sulfúrico', formula: 'H₂SO₄', slots: [{ element: 'H', count: 2 }, { element: 'S', count: 1 }, { element: 'O', count: 4 }] },
  nacl: { id: 'nacl', name: 'Cloruro de Sodio', formula: 'NaCl', slots: [{ element: 'Na', count: 1 }, { element: 'Cl', count: 1 }] },
  naoh: { id: 'naoh', name: 'Hidróxido de Sodio', formula: 'NaOH', slots: [{ element: 'Na', count: 1 }, { element: 'O', count: 1 }, { element: 'H', count: 1 }] },
  fe2o3: { id: 'fe2o3', name: 'Óxido de Hierro(III)', formula: 'Fe₂O₃', slots: [{ element: 'Fe', count: 2 }, { element: 'O', count: 3 }] },
  cuso4: { id: 'cuso4', name: 'Sulfato de Cobre(II)', formula: 'CuSO₄', slots: [{ element: 'Cu', count: 1 }, { element: 'S', count: 1 }, { element: 'O', count: 4 }] },
  kmno4: { id: 'kmno4', name: 'Permanganato de Potasio', formula: 'KMnO₄', slots: [{ element: 'K', count: 1 }, { element: 'Mn', count: 1 }, { element: 'O', count: 4 }] },
  agno3: { id: 'agno3', name: 'Nitrato de Plata', formula: 'AgNO₃', slots: [{ element: 'Ag', count: 1 }, { element: 'N', count: 1 }, { element: 'O', count: 3 }] },
  c12h22o11: { id: 'c12h22o11', name: 'Sacarosa', formula: 'C₁₂H₂₂O₁₁', slots: [{ element: 'C', count: 12 }, { element: 'H', count: 22 }, { element: 'O', count: 11 }] },
  nh3: { id: 'nh3', name: 'Amoníaco', formula: 'NH₃', slots: [{ element: 'N', count: 1 }, { element: 'H', count: 3 }] }
});

export function createAppStore(options = {}) {
  const settingsKey = options.settingsKey || APP_META.storageKeys.settings;
  const navKey = options.navKey || APP_META.storageKeys.navigation;

  // Cargar configuración persistida y validarla
  const loadedSettingsRecord = loadRecord(settingsKey, DEFAULT_SETTINGS);
  const validatedInit = validateSettingsPatch(DEFAULT_SETTINGS, loadedSettingsRecord.data || {});
  const initialSettings = validatedInit.ok ? validatedInit.settings : Object.freeze({ ...DEFAULT_SETTINGS });
  setSfxVolume(initialSettings.sfxVolume ?? 80);
  setBgmVolume(initialSettings.bgmVolume ?? 50);

  // Cargar ruta y estado de sesión previo si existe
  const loadedNavRecord = loadRecord(navKey, {
    currentRoute: 'home',
    researcherNote: '',
    parallaxOffset: 0,
    rimLight: 'cyan'
  });

  const savedRoute = ROUTE_IDS.includes(loadedNavRecord.data?.currentRoute)
    ? loadedNavRecord.data.currentRoute
    : 'home';

  const experimentsKey = options.experimentsKey || APP_META.storageKeys.experiments;
  const experimentRepo = options.experimentRepo || createExperimentRepository({
    storageKey: experimentsKey
  });
  const initialExperimentsList = experimentRepo.list();
  const initialMetrics = experimentRepo.getStorageMetrics();
  const isTestEnv = Boolean(
    options.experimentsKey ||
    (typeof window !== 'undefined' && window.location?.pathname?.includes('tests.html'))
  );
  const initialAuth = isTestEnv
    ? { user: null, token: null }
    : apiClient.getStoredAuthSession();

  let state = {
    currentRoute: savedRoute,
    previousRoute: null,
    navigationCount: 0,
    settings: initialSettings,
    auth: {
      user: initialAuth.user || null,
      token: initialAuth.token || null,
      modalOpen: false,
      modalTab: 'login',
      error: null,
      notice: null
    },
    session: {
      researcherNote: String(loadedNavRecord.data?.researcherNote || ''),
      lastSavedFeedback: false
    },
    labPreview: {
      parallaxOffset: clampNumber(loadedNavRecord.data?.parallaxOffset, -25, 25, 0),
      rimLight: loadedNavRecord.data?.rimLight === 'magenta' ? 'magenta' : 'cyan'
    },
    catalogUi: {
      searchQuery: '',
      categoryFilter: 'all',
      verificationFilter: 'all',
      entityKindFilter: 'all',
      selectedSubstanceId: 'h2o'
    },
    pluginsUi: {
      activePluginId: null
    },
    savedExperiments: {
      list: initialExperimentsList.experiments,
      quarantined: initialExperimentsList.quarantined,
      metrics: initialMetrics,
      searchQuery: '',
      activeFilter: 'all',
      selectedExperimentId: null,
      traceabilityWarning: null,
      lastFeedback: null
    },
    lab: createInitialLabState(),
    activeError: null,
    errorLog: []
  };

  const pluginManager = options.pluginManager || createPluginManager({
    hostApi: {
      get language() { return state.settings.language; },
      get visualQuality() { return state.settings.visualQuality; },
      get reducedMotion() { return state.settings.reducedMotion; },
      get authUser() { return state.auth?.user || null; }
    }
  });

  // Registrar plugins core predeterminados si no están ya registrados
  if (!pluginManager.getPlugin('pedagogical_path_module')) {
    pluginManager.registerPlugin(pedagogicalModulePlugin);
  }
  if (!pluginManager.getPlugin('arcade_equation_balancer')) {
    pluginManager.registerPlugin(arcadeEquationBalancerPlugin);
  }
  if (!pluginManager.getPlugin('periodic_table_explorer')) {
    pluginManager.registerPlugin(periodicTablePlugin);
  }
  if (!pluginManager.getPlugin('analytical_equation_balancer')) {
    pluginManager.registerPlugin(equationBalancerToolPlugin);
  }
  if (!pluginManager.getPlugin('acid_base_titration_simulator')) {
    pluginManager.registerPlugin(titrationPlugin);
  }
  if (!pluginManager.getPlugin('qualitative_salt_analyzer')) {
    pluginManager.registerPlugin(saltAnalysisPlugin);
  }
  if (!pluginManager.getPlugin('diagnostic_probe')) {
    pluginManager.registerPlugin(diagnosticProbePlugin);
  }
  if (!pluginManager.getPlugin('advanced_titration_analyzer')) {
    pluginManager.registerPlugin(missingDependencySamplePlugin);
  }

  const listeners = new Set();
  let batchDepth = 0;

  function notify() {
    if (batchDepth > 0) return;
    const snapshot = getState();
    for (const listener of listeners) {
      listener(snapshot);
    }
  }

  function persistSessionSnapshot() {
    saveRecord(navKey, {
      currentRoute: state.currentRoute,
      researcherNote: state.session.researcherNote,
      parallaxOffset: state.labPreview.parallaxOffset,
      rimLight: state.labPreview.rimLight
    });
  }

  function getState() {
    return deepFreeze({
      currentRoute: state.currentRoute,
      previousRoute: state.previousRoute,
      navigationCount: state.navigationCount,
      settings: { ...state.settings },
      auth: {
        user: state.auth.user ? { ...state.auth.user } : null,
        token: state.auth.token || null,
        modalOpen: Boolean(state.auth.modalOpen),
        modalTab: state.auth.modalTab || 'login',
        error: state.auth.error || null,
        notice: state.auth.notice || null
      },
      session: { ...state.session },
      labPreview: { ...state.labPreview },
      catalogUi: { ...state.catalogUi },
      pluginsUi: { ...state.pluginsUi },
      savedExperiments: state.savedExperiments ? {
        list: state.savedExperiments.list,
        quarantined: state.savedExperiments.quarantined,
        metrics: state.savedExperiments.metrics,
        searchQuery: state.savedExperiments.searchQuery,
        activeFilter: state.savedExperiments.activeFilter,
        selectedExperimentId: state.savedExperiments.selectedExperimentId,
        traceabilityWarning: state.savedExperiments.traceabilityWarning,
        lastFeedback: state.savedExperiments.lastFeedback
      } : null,
      pluginList: pluginManager.listPlugins(),
      activePluginId: pluginManager.getActivePluginId() || state.pluginsUi.activePluginId,
      lab: cloneAndFreeze(state.lab),
      activeError: state.activeError ? { ...state.activeError } : null,
      errorLog: state.errorLog.map((e) => ({ ...e }))
    });
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function navigate(routeId) {
    const normalized = String(routeId || '').trim().toLowerCase();
    if (!ROUTE_IDS.includes(normalized)) {
      reportError('UNKNOWN_ROUTE', { severity: 'warning' });
      return false;
    }

    if (state.currentRoute === normalized) {
      return true;
    }

    state = {
      ...state,
      previousRoute: state.currentRoute,
      currentRoute: normalized,
      navigationCount: state.navigationCount + 1,
      session: {
        ...state.session,
        lastSavedFeedback: false
      }
    };

    persistSessionSnapshot();
    notify();
    return true;
  }

  function updateSettings(patch) {
    const check = validateSettingsPatch(state.settings, patch);
    if (!check.ok) {
      reportError(check.errorCode, { severity: 'warning' });
      return { ok: false, errorCode: check.errorCode };
    }

    const saveRes = saveRecord(settingsKey, check.settings);
    setSfxVolume(check.settings.sfxVolume ?? 80);
    setBgmVolume(check.settings.bgmVolume ?? 50);
    state = {
      ...state,
      settings: check.settings,
      session: {
        ...state.session,
        lastSavedFeedback: true
      },
      activeError: saveRes.ok ? null : createAppError(saveRes.errorCode, check.settings.language)
    };

    notify();
    return { ok: true, settings: check.settings };
  }

  function resetSettings() {
    removeRecord(settingsKey);
    const fresh = Object.freeze({ ...DEFAULT_SETTINGS });
    saveRecord(settingsKey, fresh);
    setSfxVolume(fresh.sfxVolume ?? 80);
    setBgmVolume(fresh.bgmVolume ?? 50);

    state = {
      ...state,
      settings: fresh,
      session: {
        ...state.session,
        lastSavedFeedback: true
      },
      activeError: null
    };

    notify();
    return { ok: true, settings: fresh };
  }

  function updateSessionNote(noteText) {
    const clean = String(noteText ?? '').slice(0, 280);
    state = {
      ...state,
      session: {
        ...state.session,
        researcherNote: clean
      }
    };
    persistSessionSnapshot();
    notify();
  }

  function updateLabPreview(patch = {}) {
    const nextOffset = 'parallaxOffset' in patch
      ? clampNumber(patch.parallaxOffset, -25, 25, state.labPreview.parallaxOffset)
      : state.labPreview.parallaxOffset;

    const nextLight = 'rimLight' in patch
      ? (patch.rimLight === 'magenta' ? 'magenta' : 'cyan')
      : state.labPreview.rimLight;

    state = {
      ...state,
      labPreview: {
        parallaxOffset: nextOffset,
        rimLight: nextLight
      }
    };
    persistSessionSnapshot();
    notify();
  }

  function updateCatalogUi(patch = {}) {
    const next = { ...state.catalogUi };
    if ('searchQuery' in patch) {
      next.searchQuery = String(patch.searchQuery ?? '').slice(0, 120);
    }
    if ('categoryFilter' in patch) {
      next.categoryFilter = String(patch.categoryFilter || 'all');
    }
    if ('verificationFilter' in patch) {
      next.verificationFilter = String(patch.verificationFilter || 'all');
    }
    if ('entityKindFilter' in patch) {
      next.entityKindFilter = String(patch.entityKindFilter || 'all');
    }
    if ('selectedSubstanceId' in patch) {
      next.selectedSubstanceId = patch.selectedSubstanceId ? String(patch.selectedSubstanceId) : null;
    }

    state = {
      ...state,
      catalogUi: next
    };
    notify();
    return Object.freeze({ ...next });
  }

  function resetCatalogFilters() {
    state = {
      ...state,
      catalogUi: {
        ...state.catalogUi,
        searchQuery: '',
        categoryFilter: 'all',
        verificationFilter: 'all',
        entityKindFilter: 'all'
      }
    };
    notify();
  }

  /* === Acciones de Laboratorio y Recipientes (Fase 4) === */

  const VESSEL_CAROUSEL_IDS = Object.freeze(['erlenmeyer_150', 'beaker_250', 'test_tube_1']);

  function rotateVessel(direction = 'next') {
    const curId = state.lab.activeVesselId;
    let idx = VESSEL_CAROUSEL_IDS.indexOf(curId);
    if (idx === -1) idx = 1;
    if (direction === 'next') {
      idx = (idx + 1) % VESSEL_CAROUSEL_IDS.length;
    } else {
      idx = (idx - 1 + VESSEL_CAROUSEL_IDS.length) % VESSEL_CAROUSEL_IDS.length;
    }
    const nextId = VESSEL_CAROUSEL_IDS[idx];
    state = {
      ...state,
      lab: {
        ...state.lab,
        vesselCarouselIndex: idx
      }
    };
    return selectVessel(nextId);
  }

  function setWaterFlowSpeed(speed) {
    const s = Number(speed);
    const valid = [1, 10, 100].includes(s) ? s : 10;
    state = {
      ...state,
      lab: {
        ...state.lab,
        waterFlowSpeed: valid
      }
    };
    notify();
  }

  function saveActiveExperiment() {
    const customTitle = state.lab.experimentName || 'Experimento Químico 1';
    const notesText = (Array.isArray(state.lab.typewriterCards) ? state.lab.typewriterCards : [])
      .map((c) => `[${c.title}] ${c.text}`)
      .join(' | ');
    const repoResult = saveCurrentExperiment(customTitle, { notes: notesText });
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const id = repoResult?.record?.id || `sciencetic_exp_${Date.now()}`;
        const payload = {
          id,
          name: customTitle,
          timestamp: Date.now(),
          vessels: state.lab.vessels,
          reactions: state.lab.reactionLog || [],
          typewriterCards: state.lab.typewriterCards || []
        };
        localStorage.setItem(id, JSON.stringify(payload));
        return { ok: true, id, record: repoResult?.record || null };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }
    return { ok: true, record: repoResult?.record || null };
  }

  function reorderTypewriterCards(draggedId, targetId) {
    if (!draggedId || !targetId || draggedId === targetId) return;
    const prev = Array.isArray(state.lab.typewriterCards) ? [...state.lab.typewriterCards] : [];
    const fromIdx = prev.findIndex((c) => c.id === draggedId);
    const toIdx = prev.findIndex((c) => c.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = prev.splice(fromIdx, 1);
    prev.splice(toIdx, 0, moved);
    state = {
      ...state,
      lab: {
        ...state.lab,
        typewriterCards: prev
      }
    };
    notify();
  }

  function addTypewriterCard(cardData = {}) {
    const prev = Array.isArray(state.lab.typewriterCards) ? state.lab.typewriterCards : [];
    const newCard = {
      id: `twc_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      timestamp: Date.now(),
      title: cardData.title || `Ficha #${prev.length + 1}`,
      text: cardData.text || '',
      reactionIds: Array.isArray(cardData.reactionIds) ? cardData.reactionIds : [],
      reactionEquations: Array.isArray(cardData.reactionEquations) ? cardData.reactionEquations : [],
      verified: true
    };
    state = {
      ...state,
      lab: {
        ...state.lab,
        typewriterCards: [...prev, newCard]
      }
    };
    notify();
    return newCard;
  }

  function removeTypewriterCard(cardId) {
    const prev = Array.isArray(state.lab.typewriterCards) ? state.lab.typewriterCards : [];
    state = {
      ...state,
      lab: {
        ...state.lab,
        typewriterCards: prev.filter(c => c.id !== cardId)
      }
    };
    notify();
  }

  function openReactionDetail(idxOrId) {
    let item = null;
    const log = Array.isArray(state.lab.reactionLog) ? state.lab.reactionLog : [];
    if (typeof idxOrId === 'number') {
      item = log[idxOrId];
    } else {
      item = log.find(r => r.id === idxOrId);
    }
    state = {
      ...state,
      lab: {
        ...state.lab,
        activeReactionDetail: item || null,
        activeModal: 'reaction_detail'
      }
    };
    notify();
  }

  function openAiTutorDirect() {
    const log = Array.isArray(state.lab.reactionLog) ? state.lab.reactionLog : [];
    const activeVessel = state.lab.vessels?.[state.lab.activeVesselId];
    const formulas = (activeVessel?.components || []).map((c) => c.formula || c.nameEs).join(' + ');
    const fallbackRxn = {
      equation: formulas ? `${formulas} (Ensayo activo)` : 'H₂O + Reactivos del Laboratorio 2.5D',
      name: 'Tutoría Química Interactiva',
      deltaH: `T = ${Number(activeVessel?.temperatureC ?? 20).toFixed(1)} °C`,
      isExothermic: false,
      description: formulas
        ? `Mezcla actual en ${activeVessel?.shortEs || 'recipiente'}: ${formulas}. Puedes consultar propiedades, seguridad o posibles reacciones.`
        : 'El recipiente está listo. Pregunta sobre cualquier elemento, experimento guiado o balance estequiométrico.',
      netIonic: ''
    };
    state = {
      ...state,
      lab: {
        ...state.lab,
        activeReactionDetail: log[log.length - 1] || fallbackRxn,
        activeModal: 'reaction_detail'
      }
    };
    notify();
  }

  function setTutorSpriteId(spriteId) {
    const parsed = Number(spriteId);
    const next = Number.isFinite(parsed)
      ? Math.min(50, Math.max(1, Math.round(parsed)))
      : null;
    state = {
      ...state,
      lab: {
        ...state.lab,
        tutorSpriteId: next
      }
    };
    notify();
  }

  function selectVessel(vesselId) {
    const normalizedId = String(vesselId || '').trim();
    const targetVessel = state.lab.vessels[normalizedId];
    if (!targetVessel) {
      reportError('INVALID_VESSEL', { severity: 'warning' });
      return { ok: false, errorCode: 'INVALID_VESSEL' };
    }

    if (state.lab.activeVesselId === normalizedId) {
      return { ok: true, vessel: targetVessel };
    }

    const actionStep = state.lab.actionHistory.length;
    const actionRecord = deepFreeze({
      actionId: `act_${state.lab.experimentSequence}_${actionStep}`,
      stepNumber: actionStep,
      actionType: 'vessel_selected',
      vesselId: normalizedId,
      summaryEs: `Recipiente activo cambiado a ${targetVessel.shortEs} (${targetVessel.currentVolumeMl}/${targetVessel.maxCapacityMl} mL).`,
      summaryEn: `Active vessel switched to ${targetVessel.shortEn} (${targetVessel.currentVolumeMl}/${targetVessel.maxCapacityMl} mL).`
    });

    state = {
      ...state,
      lab: deepFreeze({
        ...state.lab,
        activeVesselId: normalizedId,
        actionHistory: [...state.lab.actionHistory, actionRecord]
      })
    };

    notify();
    return { ok: true, vessel: targetVessel };
  }

  function setExperimentName(nameText) {
    const cleaned = String(nameText ?? '').slice(0, 60);
    state = {
      ...state,
      lab: deepFreeze({
        ...state.lab,
        experimentName: cleaned
      })
    };
    notify();
    return cleaned;
  }

  function updateDosingDraft(patch = {}, catalogRepo = null) {
    const currentDraft = state.lab.dosingDraft;
    const nextDraft = { ...currentDraft };
    const effectiveCatalog = catalogRepo || getFallbackCatalogRepo();

    if ('substanceId' in patch) {
      const nextSubId = String(patch.substanceId || '').trim();
      nextDraft.substanceId = nextSubId;
      if (effectiveCatalog) {
        const sub = effectiveCatalog.getSubstanceById(nextSubId);
        if (sub && sub.presentations.length > 0 && !('presentationId' in patch)) {
          nextDraft.presentationId = sub.presentations[0].id;
          if (!('unit' in patch)) {
            nextDraft.unit = sub.presentations[0].defaultUnit;
          }
        }
      }
    }

    if ('presentationId' in patch) {
      const nextPresId = String(patch.presentationId || '').trim();
      nextDraft.presentationId = nextPresId;
      if (effectiveCatalog && !('unit' in patch)) {
        const sub = effectiveCatalog.getSubstanceById(nextDraft.substanceId);
        const pres = sub?.presentations?.find((p) => p.id === nextPresId);
        if (pres) {
          nextDraft.unit = pres.defaultUnit;
        }
      }
    }

    if ('amountInput' in patch) {
      nextDraft.amountInput = String(patch.amountInput ?? '').slice(0, 24);
    }

    if ('unit' in patch) {
      nextDraft.unit = String(patch.unit ?? '').trim();
    }

    state = {
      ...state,
      lab: deepFreeze({
        ...state.lab,
        dosingDraft: nextDraft
      })
    };

    notify();
    return cloneAndFreeze(nextDraft);
  }

  function addSubstanceToVessel(payload = {}, catalogRepo = null) {
    const draft = state.lab.dosingDraft;
    const isUsingDraftSubstance = payload.substanceId === undefined || payload.substanceId === draft.substanceId;
    const effectivePayload = {
      vesselId: payload.vesselId !== undefined ? payload.vesselId : state.lab.activeVesselId,
      substanceId: payload.substanceId !== undefined ? payload.substanceId : draft.substanceId,
      presentationId: payload.presentationId !== undefined ? payload.presentationId : (isUsingDraftSubstance ? draft.presentationId : undefined),
      amount: payload.amount !== undefined ? payload.amount : draft.amountInput,
      unit: payload.unit !== undefined ? payload.unit : (isUsingDraftSubstance ? draft.unit : undefined)
    };

    const effectiveCatalog = catalogRepo || getFallbackCatalogRepo();
    const res = applySubstanceAddition(state.lab, effectivePayload, effectiveCatalog);
    if (!res.ok) {
      reportError(res.errorCode, { severity: 'warning', ...res.meta });
      return { ok: false, errorCode: res.errorCode, meta: res.meta };
    }

    state = {
      ...state,
      lab: res.labState,
      activeError: null
    };

    notify();
    return {
      ok: true,
      additionRecord: res.additionRecord,
      vessel: res.vessel
    };
  }

  function partialDrainVessel(vesselId, drainFraction = 0.5) {
    const res = applyPartialDrainVessel(state.lab, vesselId, drainFraction);
    if (!res.ok) {
      reportError(res.errorCode, { severity: 'warning' });
      return { ok: false, errorCode: res.errorCode };
    }

    state = {
      ...state,
      lab: res.labState,
      activeError: null
    };
    notify();
    return { ok: true, vessel: res.vessel };
  }

  function clearVessel(vesselId) {
    const res = applyClearVessel(state.lab, vesselId);
    if (!res.ok) {
      reportError(res.errorCode, { severity: 'warning' });
      return { ok: false, errorCode: res.errorCode };
    }

    state = {
      ...state,
      lab: {
        ...res.labState,
        quickIndicator: 'none'
      },
      activeError: null
    };
    notify();
    return { ok: true, vessel: res.vessel };
  }

  function replaceExplodedVessel(vesselId = null) {
    stopPlaybackTimer();
    const res = applyReplaceExplodedVessel(state.lab, vesselId);
    if (!res.ok) {
      return { ok: false, errorCode: res.errorCode };
    }

    state = {
      ...state,
      lab: deepFreeze({
        ...res.labState,
        reactionPlayback: deepFreeze({
          state: 'idle',
          progress: 0.0,
          vesselId: null,
          outcomeType: null,
          visualEvents: null,
          elapsedMs: 0,
          durationMs: 2400
        })
      }),
      activeError: null
    };
    notify();
    return { ok: true, vessel: res.vessel, labState: state.lab };
  }

  function resetExperiment() {
    const nextSeq = (state.lab.experimentSequence || 1) + 1;
    const freshLab = createInitialLabState({
      experimentSequence: nextSeq,
      experimentName: `Ensayo de Mesa #${nextSeq}`
    });

    state = {
      ...state,
      lab: freshLab,
      activeError: null
    };

    notify();
    return { ok: true, labState: freshLab };
  }

  let playbackTimer = null;
  let lastTickTime = 0;

  function stopPlaybackTimer() {
    if (playbackTimer !== null) {
      if (typeof cancelAnimationFrame === 'function' && typeof playbackTimer === 'number') {
        cancelAnimationFrame(playbackTimer);
      } else {
        clearTimeout(playbackTimer);
      }
      playbackTimer = null;
    }
  }

  function startPlaybackLoop() {
    stopPlaybackTimer();
    lastTickTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

    const tick = () => {
      const current = state.lab.reactionPlayback;
      if (!current || current.state !== 'running') {
        stopPlaybackTimer();
        return;
      }

      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const deltaMs = Math.max(16, now - lastTickTime);
      lastTickTime = now;

      const nextElapsed = current.elapsedMs + deltaMs;
      const progress = Math.min(1.0, nextElapsed / current.durationMs);

      if (progress >= 1.0) {
        stopPlaybackTimer();
        state = {
          ...state,
          lab: applySkipReactionPlayback(state.lab)
        };
        notify();
      } else {
        state = {
          ...state,
          lab: applyUpdateReactionProgress(state.lab, progress, nextElapsed)
        };
        notify();
        if (typeof requestAnimationFrame === 'function') {
          playbackTimer = requestAnimationFrame(tick);
        } else {
          playbackTimer = setTimeout(tick, 32);
        }
      }
    };

    if (typeof requestAnimationFrame === 'function') {
      playbackTimer = requestAnimationFrame(tick);
    } else {
      playbackTimer = setTimeout(tick, 32);
    }
  }

  function runVesselReaction(options = {}, catalogRepo = null, customEngine = null) {
    stopPlaybackTimer();
    const effectiveCatalog = catalogRepo || getFallbackCatalogRepo();
    const res = applyReactionEvaluation(state.lab, options, effectiveCatalog, customEngine);
    if (!res.ok) {
      reportError(res.errorCode, { severity: 'warning', ...res.meta });
      return res;
    }

    const targetId = options.vesselId || state.lab.activeVesselId;
    const updatedVessel = res.vessel;
    const visualEvents = deriveVisualReactionEvents(res.evaluationResult, updatedVessel, {
      language: state.settings.language,
      catalogRepo: effectiveCatalog
    });

    const isImmediate = state.settings.visualQuality === 'low' || state.settings.reducedMotion;
    let labWithPlayback = applyStartReactionPlayback(res.labState, visualEvents, targetId, {
      immediateCompleted: isImmediate,
      durationMs: 2400
    });

    if (res.evaluationResult?.executed) {
      const nextLog = Array.isArray(state.lab.reactionLog) ? [...state.lab.reactionLog] : [];
      const eqMol = res.evaluationResult.equations?.molecular || res.evaluationResult.summaryEs || 'Reacción';
      const eqNet = res.evaluationResult.equations?.netIonic || '';
      const outcome = res.evaluationResult.outcomeType || 'reaction';
      const isExplosion = Boolean(res.evaluationResult.execution?.explosion || outcome === 'explosion');
      const matchingRule = res.evaluationResult.execution?.rule || res.evaluationResult.rule;
      const heatObs = matchingRule?.observables?.find((o) => o.type === 'heat_release' || o.enthalpyKJPerMolWater != null || o.deltaH != null);
      const deltaHNum = res.evaluationResult.thermo?.deltaHkJ ?? heatObs?.enthalpyKJPerMolWater ?? heatObs?.deltaH ?? matchingRule?.thermodynamics?.deltaH ?? (isExplosion ? -250 : -55.84);
      const isExo = deltaHNum < 0;
      const deltaHFormatted = `${deltaHNum > 0 ? '+' : ''}${deltaHNum.toFixed(1)} kJ/mol`;
      nextLog.unshift({
        id: `rxn_${Date.now()}`,
        timestamp: Date.now(),
        name: matchingRule?.names?.es || res.evaluationResult.summaryEs || 'Neutralización',
        outcomeType: outcome,
        equation: eqMol,
        netIonic: eqNet,
        isExothermic: isExo,
        deltaH: deltaHFormatted,
        description: res.evaluationResult.summaryEs || 'Reacción completada con conservación estricta de masa.'
      });
      if (nextLog.length > 10) nextLog.pop();
      labWithPlayback = {
        ...labWithPlayback,
        reactionLog: nextLog
      };
    }

    state = {
      ...state,
      lab: labWithPlayback,
      activeError: null
    };

    notify();

    if (!isImmediate && typeof window !== 'undefined') {
      startPlaybackLoop();
    }

    return res;
  }

  function pauseReactionPlayback() {
    stopPlaybackTimer();
    state = {
      ...state,
      lab: applyPauseReactionPlayback(state.lab)
    };
    notify();
    return state.lab.reactionPlayback;
  }

  function resumeReactionPlayback() {
    state = {
      ...state,
      lab: applyResumeReactionPlayback(state.lab)
    };
    notify();
    if (typeof window !== 'undefined') {
      startPlaybackLoop();
    }
    return state.lab.reactionPlayback;
  }

  function skipReactionPlayback() {
    stopPlaybackTimer();
    state = {
      ...state,
      lab: applySkipReactionPlayback(state.lab)
    };
    notify();
    return state.lab.reactionPlayback;
  }

  function cancelReactionPlayback() {
    stopPlaybackTimer();
    state = {
      ...state,
      lab: applyCancelReactionPlayback(state.lab)
    };
    notify();
    return state.lab.reactionPlayback;
  }

  function setAmbientConditions(patch = {}) {
    const nextLab = applySetAmbientConditions(state.lab, patch);
    state = {
      ...state,
      lab: nextLab
    };
    notify();
    return nextLab.ambientConditions;
  }

  function setTemperature(tempInput, reason = 'termostato_mesa') {
    const res = applySetTemperature(state.lab, tempInput, reason);
    if (!res.ok) {
      reportError(res.errorCode, { severity: 'warning', messageEs: res.messageEs, messageEn: res.messageEn });
      return { ok: false, errorCode: res.errorCode };
    }
    const syncedTemp = res.vessel.temperatureC;
    state = {
      ...state,
      lab: {
        ...res.labState,
        heaterTarget: syncedTemp,
        burnerActive: syncedTemp !== 20
      },
      activeError: null
    };
    notify();
    return { ok: true, vessel: res.vessel, thermalEntry: res.thermalEntry };
  }

  function setTimeSpeed(multiplier) {
    const res = applySetTimeSpeed(state.lab, multiplier);
    state = {
      ...state,
      lab: res.labState
    };
    notify();
    return { ok: true, virtualClock: res.virtualClock };
  }

  function advanceVirtualTime(deltaMs) {
    const res = applyAdvanceVirtualTime(state.lab, deltaMs);
    state = {
      ...state,
      lab: res.labState
    };
    notify();
    return { ok: true, virtualClock: res.virtualClock };
  }

  function pauseVirtualClock() {
    return setTimeSpeed(0);
  }

  function resumeVirtualClock(speed = 1.0) {
    return setTimeSpeed(speed);
  }

  function selectInstrument(instrumentId) {
    const res = applySelectInstrument(state.lab, instrumentId);
    if (!res.ok) {
      reportError(res.errorCode, { severity: 'warning', messageEs: res.messageEs, messageEn: res.messageEn });
      return { ok: false, errorCode: res.errorCode };
    }
    state = {
      ...state,
      lab: res.labState,
      activeError: null
    };
    notify();
    return { ok: true, activeInstrumentId: res.labState.activeInstrumentId };
  }

  function executeInstrumentAction(arg1, arg2 = {}, arg3 = {}) {
    let instrumentId = state.lab.activeInstrumentId;
    let actionId = arg1;
    let params = arg2;

    if (typeof arg2 === 'string') {
      instrumentId = arg1;
      actionId = arg2;
      params = arg3;
    }

    if (!instrumentId) {
      reportError('NO_ACTIVE_INSTRUMENT', { severity: 'warning' });
      return { ok: false, errorCode: 'NO_ACTIVE_INSTRUMENT' };
    }

    const effectiveCatalog = getFallbackCatalogRepo();
    const res = applyExecuteInstrumentAction(state.lab, instrumentId, actionId, params, effectiveCatalog);
    if (!res.ok) {
      reportError(res.errorCode, { severity: 'warning', messageEs: res.messageEs, messageEn: res.messageEn });
      return { ok: false, errorCode: res.errorCode, messageEs: res.messageEs };
    }
    state = {
      ...state,
      lab: res.labState,
      activeError: null
    };
    notify();
    return { ok: true, actionResult: res.instrumentResult, labState: res.labState };
  }

  function cancelInstrument(instrumentId = null) {
    const targetId = instrumentId || state.lab.activeInstrumentId;
    const nextLab = applyCancelInstrument(state.lab, targetId);
    state = {
      ...state,
      lab: nextLab
    };
    notify();
    return { ok: true, labState: nextLab };
  }

  function closeInstrument() {
    const nextLab = applyCloseInstrument(state.lab);
    state = {
      ...state,
      lab: nextLab
    };
    notify();
    return { ok: true, labState: nextLab };
  }

  function setDose(val, mode = 'std') {
    const normalizedMode = mode === 'fill' ? 'fill' : (mode === 'gotas' ? 'gotas' : 'std');
    const numericDose = normalizedMode === 'fill'
      ? (state.lab.currentDose || 100)
      : (Number(val) || 10);
    state = {
      ...state,
      lab: {
        ...state.lab,
        currentDose: numericDose,
        currentDoseMode: normalizedMode
      }
    };
    notify();
  }

  function setLabCategory(category) {
    state = {
      ...state,
      lab: {
        ...state.lab,
        currentCategory: category
      }
    };
    notify();
  }

  function setChemSearchQuery(query) {
    state = {
      ...state,
      lab: {
        ...state.lab,
        chemSearchQuery: String(query || '')
      }
    };
    notify();
  }

  function updateHeaterTarget(val) {
    const rawStr = typeof val === 'string' ? val.trim() : val;
    if (rawStr === '') return;
    const parsed = Number(rawStr);
    const safeVal = Number.isFinite(parsed) ? parsed : 20;
    const num = Math.min(800, Math.max(-40, Math.round(safeVal * 10) / 10));
    const nextBurner = num !== 20;
    state = {
      ...state,
      lab: {
        ...state.lab,
        heaterTarget: num,
        burnerActive: nextBurner
      }
    };
    setTemperature(num, 'termostato_slider');
  }

  function toggleBurner() {
    const next = !state.lab.burnerActive;
    const prevInst = state.lab.instrumentsState || {};
    state = {
      ...state,
      lab: {
        ...state.lab,
        burnerActive: next,
        instrumentsState: {
          ...prevInst,
          bunsen_burner: Object.freeze({
            ignited: next,
            flameMode: next ? 'non_luminous' : 'off',
            flameTempC: next ? 950 : 0
          })
        }
      }
    };
    notify();
  }

  function toggleStirrer() {
    const next = !state.lab.stirrerActive;
    state = {
      ...state,
      lab: {
        ...state.lab,
        stirrerActive: next
      }
    };
    notify();
  }

  function toggleFlameTest() {
    const next = !state.lab.flameTestActive;
    const prevInst = state.lab.instrumentsState || {};
    state = {
      ...state,
      lab: {
        ...state.lab,
        flameTestActive: next,
        burnerActive: next ? true : state.lab.burnerActive,
        instrumentsState: next ? {
          ...prevInst,
          bunsen_burner: Object.freeze({
            ignited: true,
            flameMode: 'non_luminous',
            flameTempC: 950
          })
        } : prevInst
      }
    };
    if (next) {
      selectInstrument('flame_tester');
    } else {
      closeInstrument();
    }
  }

  function clearReactionLog() {
    state = {
      ...state,
      lab: {
        ...state.lab,
        reactionLog: []
      }
    };
    notify();
  }



  function openLabModal(modalId) {
    state = {
      ...state,
      lab: {
        ...state.lab,
        activeModal: modalId
      }
    };
    notify();
  }

  function closeLabModal() {
    state = {
      ...state,
      lab: {
        ...state.lab,
        activeModal: null
      }
    };
    notify();
  }

  function selectPeriodicElement(elementId) {
    const el = findElementBySymbol(elementId) || findElementByZ(elementId);
    state = {
      ...state,
      lab: {
        ...state.lab,
        selectedPeriodicElement: el ? el.id : elementId
      }
    };
    notify();
  }

  function addPeriodicElementToBeaker(elementId, catalogRepo = null) {
    const el = findElementBySymbol(elementId) || findElementByZ(elementId);
    if (!el) return { ok: false, error: 'Elemento no encontrado' };
    const effectiveRepo = catalogRepo || getFallbackCatalogRepo();
    const catalogSub = effectiveRepo.getSubstanceById(el.id);
    const defaultPres = catalogSub?.presentations?.[0] || null;
    const curDose = state.lab.currentDose ?? 10;
    const curMode = state.lab.currentDoseMode || 'std';
    const unit = defaultPres?.defaultUnit || ((el.state === 'gas' || el.state === 'liquido') ? 'mL' : 'g');
    const amount = unit === 'mol' ? 0.002 : (curMode === 'gotas' ? 0.5 : curDose);
    const addRes = addSubstanceToVessel({
      substanceId: el.id,
      presentationId: defaultPres?.id,
      amount,
      unit
    }, effectiveRepo);
    const soundType = el.state === 'solido' ? 'solid' : (el.state === 'gas' ? 'fizz' : 'drop');
    playLabSound(soundType);
    closeLabModal();
    return addRes;
  }

  function setPtModalStateFilter(stateFilter) {
    const valid = ['all', 'solido', 'liquido', 'gas'];
    const next = valid.includes(stateFilter) ? stateFilter : 'all';
    state = {
      ...state,
      lab: {
        ...state.lab,
        ptModalStateFilter: next
      }
    };
    notify();
  }

  function setPtModalCategoryFilter(categoryFilter) {
    const next = String(categoryFilter || 'all');
    state = {
      ...state,
      lab: {
        ...state.lab,
        ptModalCategoryFilter: next
      }
    };
    notify();
  }

  function setExperimentsBookPage(page) {
    const totalPages = Math.max(1, Math.ceil(GUIDED_EXPERIMENTS.length / 6));
    const parsed = Number(page);
    const next = Number.isFinite(parsed) ? Math.min(totalPages, Math.max(1, Math.round(parsed))) : 1;
    state = {
      ...state,
      lab: {
        ...state.lab,
        experimentsBookPage: next,
        inspectedExperimentId: null
      }
    };
    notify();
  }

  function toggleInspectGuidedExperiment(expId) {
    const current = state.lab.inspectedExperimentId;
    const next = current === expId ? null : String(expId || '');
    state = {
      ...state,
      lab: {
        ...state.lab,
        inspectedExperimentId: next || null
      }
    };
    notify();
  }

  function sendPeriodicElementToSynth(elementId) {
    const el = findElementBySymbol(elementId) || findElementByZ(elementId);
    const sym = el ? el.id : String(elementId).trim();
    addSynthSlot(sym);
    state = {
      ...state,
      lab: {
        ...state.lab,
        activeModal: 'synthesizer'
      }
    };
    notify();
  }

  function setSynthSearchQuery(query) {
    state = {
      ...state,
      lab: {
        ...state.lab,
        synthSearchQuery: String(query || '')
      }
    };
    notify();
  }

  function addSynthSlot(elementSymbol) {
    const sym = String(elementSymbol || '').trim();
    if (!sym) return;
    const currentSlots = state.lab.synthChamberSlots || [];
    const idx = currentSlots.findIndex((s) => s.element.toLowerCase() === sym.toLowerCase());
    let nextSlots;
    if (idx >= 0) {
      nextSlots = currentSlots.map((s, i) => i === idx ? { ...s, count: s.count + 1 } : s);
    } else {
      nextSlots = [...currentSlots, { element: sym, count: 1 }];
    }
    state = {
      ...state,
      lab: {
        ...state.lab,
        synthChamberSlots: nextSlots
      }
    };
    notify();
  }

  function updateSynthSlotCount(elementSymbol, delta) {
    const sym = String(elementSymbol || '').trim();
    const currentSlots = state.lab.synthChamberSlots || [];
    const nextSlots = currentSlots
      .map((s) => s.element.toLowerCase() === sym.toLowerCase() ? { ...s, count: s.count + delta } : s)
      .filter((s) => s.count > 0);
    state = {
      ...state,
      lab: {
        ...state.lab,
        synthChamberSlots: nextSlots
      }
    };
    notify();
  }

  function removeSynthSlot(elementSymbol) {
    const sym = String(elementSymbol || '').trim();
    const currentSlots = state.lab.synthChamberSlots || [];
    const nextSlots = currentSlots.filter((s) => s.element.toLowerCase() !== sym.toLowerCase());
    state = {
      ...state,
      lab: {
        ...state.lab,
        synthChamberSlots: nextSlots
      }
    };
    notify();
  }

  function clearSynthSlots() {
    state = {
      ...state,
      lab: {
        ...state.lab,
        synthChamberSlots: []
      }
    };
    notify();
  }

  function loadSynthPreset(presetId) {
    const key = String(presetId || '').toLowerCase();
    const preset = SYNTH_PRESETS[key];
    if (preset) {
      state = {
        ...state,
        lab: {
          ...state.lab,
          synthChamberSlots: [...preset.slots]
        }
      };
      notify();
    }
  }

  function synthesizeCompound(options = {}, catalogRepo = null) {
    const slots = state.lab.synthChamberSlots || [];
    if (slots.length === 0) return { ok: false, error: 'Cámara vacía' };
    const evalRes = evaluateSynthesizedCompound(slots);
    const sub = evalRes.substance;
    const effectiveRepo = catalogRepo || getFallbackCatalogRepo();

    if (options.addToBeaker) {
      const catalogSub = effectiveRepo.getSubstanceById(sub.id);
      const preferredUnit = (sub?.state === 'liquido' || sub?.state === 'gas') ? 'mL' : 'g';
      const defaultPres = catalogSub?.presentations?.[0] || null;
      const unit = defaultPres?.defaultUnit || preferredUnit;
      const curDose = state.lab.currentDose ?? 10;
      const curMode = state.lab.currentDoseMode || 'std';
      const amount = unit === 'mol' ? 0.002 : (curMode === 'gotas' ? 0.5 : curDose);
      addSubstanceToVessel({
        substanceId: sub.id,
        presentationId: defaultPres?.id,
        amount,
        unit
      }, effectiveRepo);
      playLabSound('fizz');
      closeLabModal();
    } else if (options.saveOnly) {
      state = {
        ...state,
        lab: {
          ...state.lab,
          currentCategory: 'sintetizados',
          activeModal: null
        }
      };
      notify();
    }
    return { ok: true, compound: sub, source: evalRes.source };
  }

  function loadGuidedExperiment(experimentId, catalogRepo = null) {
    const exp = getGuidedExperimentById(experimentId);
    if (!exp) return { ok: false, error: 'Experimento no encontrado' };
    const effectiveRepo = catalogRepo || getFallbackCatalogRepo();

    let rxnRes;
    batchDepth += 1;
    try {
      // 1. Limpiar vaso y reiniciar indicador rápido, quemador y agitador
      clearVessel();
      setQuickIndicator('none');
      setExperimentName(exp.title || 'Experimento Guiado');
      state = {
        ...state,
        lab: {
          ...state.lab,
          burnerActive: false,
          stirrerActive: Boolean(exp.stirrerActive),
          heaterTarget: 20.0
        }
      };

      // 2. Ajustar temperatura si el experimento lo requiere
      if (typeof exp.thermalTarget === 'number') {
        updateHeaterTarget(exp.thermalTarget);
        const shouldIgniteThermal = exp.thermalTarget > 25 || exp.thermalTarget < 20;
        state = {
          ...state,
          lab: {
            ...state.lab,
            burnerActive: shouldIgniteThermal
          }
        };
      }

      // 3. Dosificar pasos del experimento secuencialmente
      for (const step of exp.steps) {
        if (step.indicator) {
          setQuickIndicator(step.indicator);
        } else if (step.substanceId) {
          addSubstanceToVessel({
            vesselId: state.lab.activeVesselId,
            substanceId: step.substanceId,
            presentationId: step.presentationId,
            amount: step.amount,
            unit: step.unit
          }, effectiveRepo);
        }
      }

      // 4. Disparar evaluación de reacción
      if (exp.sparkTrigger) {
        rxnRes = runVesselReaction({ trigger: 'chispa_ignicion', hasSpark: true, stirrerActive: Boolean(exp.stirrerActive) }, effectiveRepo);
      } else {
        rxnRes = runVesselReaction({ stirrerActive: Boolean(exp.stirrerActive) }, effectiveRepo);
      }

      // 5. Cerrar modal
      closeLabModal();
    } finally {
      batchDepth = Math.max(0, batchDepth - 1);
    }

    notify();

    return { ok: true, experiment: exp, reactionResult: rxnRes };
  }

  function setQuickIndicator(indicatorId) {
    state = {
      ...state,
      lab: {
        ...state.lab,
        quickIndicator: String(indicatorId || 'none')
      }
    };
    notify();
  }

  function resetVirtualClockTime() {
    state = {
      ...state,
      lab: {
        ...state.lab,
        virtualClock: resetVirtualClock(state.lab.virtualClock)
      }
    };
    notify();
  }

  function reportError(codeOrError, meta = {}) {
    const errObj = createAppError(codeOrError, state.settings.language, meta);
    state = {
      ...state,
      activeError: errObj,
      errorLog: [errObj, ...state.errorLog].slice(0, 20)
    };
    notify();
    return errObj;
  }

  function clearError() {
    if (!state.activeError) return;
    state = {
      ...state,
      activeError: null
    };
    notify();
  }

  function selectPlugin(pluginId) {
    state = {
      ...state,
      pluginsUi: {
        ...state.pluginsUi,
        activePluginId: pluginId
      }
    };
    notify();
    return { ok: true, activePluginId: pluginId };
  }

  function closePlugin() {
    const cur = state.pluginsUi.activePluginId || pluginManager.getActivePluginId();
    if (cur) {
      pluginManager.unmountPlugin(cur);
    }
    state = {
      ...state,
      pluginsUi: {
        ...state.pluginsUi,
        activePluginId: null
      }
    };
    notify();
    return { ok: true };
  }

  function pausePlugin(pluginId) {
    pluginManager.pausePlugin(pluginId);
    notify();
  }

  function resumePlugin(pluginId) {
    pluginManager.resumePlugin(pluginId);
    notify();
  }

  function resetPlugin(pluginId) {
    pluginManager.resetPlugin(pluginId);
    notify();
  }

  function refreshSavedExperimentsList() {
    const listRes = experimentRepo.list();
    const metrics = experimentRepo.getStorageMetrics();
    state = {
      ...state,
      savedExperiments: {
        ...state.savedExperiments,
        list: listRes.experiments,
        quarantined: listRes.quarantined,
        metrics
      }
    };
    notify();
  }

  function saveCurrentExperiment(customTitle = '', meta = {}) {
    const saveRes = experimentRepo.createFromLabState(state.lab, customTitle, {
      ...meta,
      userId: state.auth.user?.id || null,
      userEmail: state.auth.user?.email || null
    });
    refreshSavedExperimentsList();
    if (saveRes.ok) {
      const isLoggedIn = Boolean(state.auth.user && state.auth.token);
      state = {
        ...state,
        savedExperiments: {
          ...state.savedExperiments,
          selectedExperimentId: saveRes.record.id,
          lastFeedback: {
            type: 'success',
            messageEs: isLoggedIn
              ? `Experimento "${saveRes.record.title}" guardado en la base de datos y en tu bitácora (${state.auth.user.nombre}).`
              : `Experimento "${saveRes.record.title}" guardado en la bitácora.`
          }
        }
      };
      if (isLoggedIn) {
        apiClient.saveUserExperiment(saveRes.record).then((dbRes) => {
          if (dbRes && !dbRes.ok) {
            state = {
              ...state,
              savedExperiments: {
                ...state.savedExperiments,
                lastFeedback: {
                  type: 'error',
                  messageEs: dbRes.message || 'No se pudo sincronizar el experimento con la base de datos.'
                }
              }
            };
            notify();
          }
        }).catch(() => {});
      }
    } else {
      state = {
        ...state,
        savedExperiments: {
          ...state.savedExperiments,
          lastFeedback: {
            type: 'error',
            messageEs: `Error al guardar: ${(saveRes.errors || []).join('; ')}`
          }
        }
      };
    }
    notify();
    return saveRes;
  }

  function loadExperimentIntoLab(id) {
    const experiment = experimentRepo.getById(id);
    if (!experiment) {
      const err = { ok: false, errorCode: 'EXPERIMENT_NOT_FOUND', errors: [`No se encontró el experimento "${id}".`] };
      state = {
        ...state,
        savedExperiments: {
          ...state.savedExperiments,
          lastFeedback: { type: 'error', messageEs: `No se encontró el experimento "${id}".` }
        }
      };
      notify();
      return err;
    }
    if (experiment.status === 'corrupted') {
      const err = { ok: false, errorCode: 'CORRUPTED_EXPERIMENT_RECORD', errors: experiment.errors || ['Registro en cuarentena.'] };
      state = {
        ...state,
        savedExperiments: {
          ...state.savedExperiments,
          lastFeedback: { type: 'error', messageEs: `El experimento "${id}" está en cuarentena y no puede cargarse.` }
        }
      };
      notify();
      return err;
    }

    const nextLab = applyRestoreExperimentState(state.lab, experiment);
    const catalogMismatch = experiment.catalogVersion !== CURRENT_CATALOG_VERSION;
    const rulesetMismatch = experiment.rulesetVersion !== CURRENT_RULESET_VERSION;
    const traceabilityWarning = (catalogMismatch || rulesetMismatch) ? {
      catalogMismatch,
      rulesetMismatch,
      savedCatalogVersion: experiment.catalogVersion,
      currentCatalogVersion: CURRENT_CATALOG_VERSION,
      savedRulesetVersion: experiment.rulesetVersion,
      currentRulesetVersion: CURRENT_RULESET_VERSION
    } : null;

    state = {
      ...state,
      lab: nextLab,
      savedExperiments: {
        ...state.savedExperiments,
        selectedExperimentId: id,
        traceabilityWarning,
        lastFeedback: {
          type: 'info',
          messageEs: `Experimento "${experiment.title}" cargado en el matraz.`
        }
      }
    };
    notify();
    return { ok: true, experiment, traceabilityWarning };
  }

  function duplicateExperiment(id) {
    const res = experimentRepo.duplicate(id);
    refreshSavedExperimentsList();
    if (res.ok) {
      state = {
        ...state,
        savedExperiments: {
          ...state.savedExperiments,
          selectedExperimentId: res.record.id,
          lastFeedback: {
            type: 'success',
            messageEs: `Experimento duplicado como "${res.record.title}".`
          }
        }
      };
      if (state.auth.user && state.auth.token) {
        apiClient.saveUserExperiment(res.record).catch(() => {});
      }
    } else {
      state = {
        ...state,
        savedExperiments: {
          ...state.savedExperiments,
          lastFeedback: {
            type: 'error',
            messageEs: `Error al duplicar: ${(res.errors || []).join('; ')}`
          }
        }
      };
    }
    notify();
    return res;
  }

  function deleteExperiment(id) {
    const res = experimentRepo.deleteById(id);
    refreshSavedExperimentsList();
    if (state.auth.user && state.auth.token) {
      apiClient.deleteUserExperiment(id).catch(() => {});
    }
    state = {
      ...state,
      savedExperiments: {
        ...state.savedExperiments,
        selectedExperimentId: state.savedExperiments.selectedExperimentId === id ? null : state.savedExperiments.selectedExperimentId,
        lastFeedback: {
          type: 'info',
          messageEs: `Experimento con ID "${id}" eliminado.`
        }
      }
    };
    notify();
    return res;
  }

  function exportSavedExperiments(ids = null) {
    return experimentRepo.exportJson(ids);
  }

  function importSavedExperiments(jsonString) {
    const res = experimentRepo.importJson(jsonString);
    refreshSavedExperimentsList();
    state = {
      ...state,
      savedExperiments: {
        ...state.savedExperiments,
        lastFeedback: {
          type: res.ok ? 'success' : 'error',
          messageEs: `Importación finalizada: ${res.importedCount} cargados, ${res.quarantinedCount} en cuarentena.`
        }
      }
    };
    notify();
    return res;
  }

  function repairQuarantinedExperiment(id, patch) {
    const res = experimentRepo.repairQuarantined(id, patch);
    refreshSavedExperimentsList();
    state = {
      ...state,
      savedExperiments: {
        ...state.savedExperiments,
        lastFeedback: {
          type: res.ok ? 'success' : 'error',
          messageEs: res.ok ? `Registro "${id}" reparado con éxito.` : `Error en reparación: ${(res.errors || []).join('; ')}`
        }
      }
    };
    notify();
    return res;
  }

  function setSavedSearchQuery(query) {
    state = {
      ...state,
      savedExperiments: {
        ...state.savedExperiments,
        searchQuery: String(query || '')
      }
    };
    notify();
  }

  function setSavedFilter(filter) {
    state = {
      ...state,
      savedExperiments: {
        ...state.savedExperiments,
        activeFilter: filter || 'all'
      }
    };
    notify();
  }

  function clearSavedFeedback() {
    state = {
      ...state,
      savedExperiments: {
        ...state.savedExperiments,
        lastFeedback: null
      }
    };
    notify();
  }

  /* === Autenticación de Usuarios y Sincronización con Base de Datos === */

  function openAuthModal(tab = 'login', notice = null) {
    state = {
      ...state,
      auth: {
        ...state.auth,
        modalOpen: true,
        modalTab: tab === 'register' ? 'register' : 'login',
        error: null,
        notice: notice || null
      }
    };
    notify();
  }

  function closeAuthModal() {
    state = {
      ...state,
      auth: {
        ...state.auth,
        modalOpen: false,
        error: null,
        notice: null
      }
    };
    notify();
  }

  function switchAuthTab(tab = 'login') {
    state = {
      ...state,
      auth: {
        ...state.auth,
        modalTab: tab === 'register' ? 'register' : 'login',
        error: null
      }
    };
    notify();
  }

  function setAuthError(errorMessage) {
    state = {
      ...state,
      auth: {
        ...state.auth,
        error: errorMessage ? String(errorMessage) : null
      }
    };
    notify();
  }

  function setAuthUser(user, token, notice = null) {
    state = {
      ...state,
      auth: {
        ...state.auth,
        user: user ? { ...user } : null,
        token: token || null,
        modalOpen: false,
        error: null,
        notice: null
      },
      savedExperiments: {
        ...state.savedExperiments,
        lastFeedback: notice
          ? { type: 'success', messageEs: notice }
          : state.savedExperiments.lastFeedback
      }
    };
    notify();
  }

  function clearAuthUser() {
    state = {
      ...state,
      auth: {
        ...state.auth,
        user: null,
        token: null,
        modalOpen: false,
        error: null,
        notice: null
      },
      savedExperiments: {
        ...state.savedExperiments,
        lastFeedback: {
          type: 'info',
          messageEs: 'Has cerrado sesión. Inicia sesión nuevamente para guardar experimentos en la base de datos.'
        }
      }
    };
    notify();
  }

  function syncUserExperimentsFromDb(dbRecords = []) {
    if (!Array.isArray(dbRecords)) return;
    experimentRepo.clearAll();
    // Insertar en orden inverso para conservar el orden DESC de la base de datos al usar unshift()
    for (let i = dbRecords.length - 1; i >= 0; i--) {
      const rec = dbRecords[i];
      if (rec && typeof rec === 'object') {
        experimentRepo.save(rec);
      }
    }
    refreshSavedExperimentsList();
  }

  return Object.freeze({
    getState,
    subscribe,
    navigate,
    updateSettings,
    resetSettings,
    updateSessionNote,
    updateLabPreview,
    updateCatalogUi,
    resetCatalogFilters,
    selectVessel,
    setExperimentName,
    updateDosingDraft,
    addSubstanceToVessel,
    partialDrainVessel,
    clearVessel,
    replaceExplodedVessel,
    runVesselReaction,
    pauseReactionPlayback,
    resumeReactionPlayback,
    skipReactionPlayback,
    cancelReactionPlayback,
    setAmbientConditions,
    setTemperature,
    setTimeSpeed,
    advanceVirtualTime,
    pauseVirtualClock,
    resumeVirtualClock,
    selectInstrument,
    executeInstrumentAction,
    cancelInstrument,
    closeInstrument,
    setDose,
    setLabCategory,
    setChemSearchQuery,
    updateHeaterTarget,
    toggleBurner,
    toggleStirrer,
    toggleFlameTest,
    openLabModal,
    closeLabModal,
    rotateVessel,
    setWaterFlowSpeed,
    saveActiveExperiment,
    addTypewriterCard,
    removeTypewriterCard,
    reorderTypewriterCards,
    openReactionDetail,
    openAiTutorDirect,
    setTutorSpriteId,
    selectPeriodicElement,
    addPeriodicElementToBeaker,
    sendPeriodicElementToSynth,
    setPtModalStateFilter,
    setPtModalCategoryFilter,
    setExperimentsBookPage,
    toggleInspectGuidedExperiment,
    setSynthSearchQuery,
    addSynthSlot,
    updateSynthSlotCount,
    removeSynthSlot,
    clearSynthSlots,
    loadSynthPreset,
    synthesizeCompound,
    loadGuidedExperiment,
    setQuickIndicator,
    clearReactionLog,
    resetVirtualClockTime,
    resetExperiment,
    getPluginManager: () => pluginManager,
    getActivePluginId: () => pluginManager.getActivePluginId() || state.pluginsUi.activePluginId,
    selectPlugin,
    closePlugin,
    pausePlugin,
    resumePlugin,
    resetPlugin,
    refreshSavedExperimentsList,
    saveCurrentExperiment,
    loadExperimentIntoLab,
    duplicateExperiment,
    deleteExperiment,
    exportSavedExperiments,
    importSavedExperiments,
    repairQuarantinedExperiment,
    getSavedExperiments: () => state.savedExperiments.list,
    getQuarantinedExperiments: () => state.savedExperiments.quarantined,
    getStorageMetrics: () => experimentRepo.getStorageMetrics(),
    getExperimentRepository: () => experimentRepo,
    setSavedSearchQuery,
    setSavedFilter,
    clearSavedFeedback,
    openAuthModal,
    closeAuthModal,
    switchAuthTab,
    setAuthError,
    setAuthUser,
    clearAuthUser,
    syncUserExperimentsFromDb,
    reportError,
    clearError
  });
}

function clampNumber(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

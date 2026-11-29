import { apiClient } from './api/client.js';
import { DEMO_CREDENTIALS } from './pedagogy/pedagogyData.js';
/**
 * LAB QUEST 2.5D — Application Controller
 * Capa: Coordinación de UI, Router, Atributos Visuales y Eventos (Fases 1–4 Activas)
 */

import { ROUTES } from './config/defaults.js';
import { getDictionary } from './i18n/messages.js';
import { createAppStore } from './state/store.js';
import { createCatalogRepository } from './chemistry/index.js';
import { attachGlobalErrorHandlers } from './errors/errorBoundary.js';
import {
  renderHeader,
  renderNavigation,
  renderErrorBanner,
  renderFooter,
  escapeHtml
} from './ui/components.js';
import { renderActiveView } from './ui/views.js';
import { renderAuthModalHtml, renderAuthGateScreen, renderRobotSpriteHtml, resolveTutorSpriteForState, resolveSpriteForAiSpeech } from './ui/modals.js';
import {
  initAudio,
  toggleAudio,
  playLabSound,
  setSfxVolume,
  setBgmVolume,
  ensureLoginBgm,
  isLabBgmPlaying,
  toggleLabBgm,
  stopLabBgm,
  duckBgm,
  muffleSfx,
  playEarRing,
  startLoop,
  setLoopRate,
  stopLoop
} from './lab/soundEffects.js';
import { cancelBeakerRestore } from './lab/beakerRestore.js';
import {
  initLabCanvas,
  updateCanvasLabState,
  spawnPourParticles,
  triggerSparkVisualEffect,
  triggerReactionVisualEffect,
  getCanvasLabState,
  setOnExplosionRestoreCallback,
  setOnHitstopEnd,
  isCanvasHitstopActive,
  setCanvasFeelOptions,
  getClickedBenchVesselId,
  clearCanvasVesselParticles
} from './visuals/labCanvasRenderer.js';
import {
  computeFillAmountForVessel,
  getSubstancePhysicsProfile
} from './chemistry/vesselPhysics.js';
import { ELEMENTS_LIST } from './chemistry/elementsData.js';
import {
  classifyReactionIntensity,
  createInputBuffer,
  pushBufferedInput,
  drainBufferedInputs
} from './visuals/gameFeel.js';
import {
  ensureJuiceLayer,
  floatText,
  flashViewport,
  haptic,
  setJuiceOptions
} from './ui/juice.js';
import { getIndicatorColorForPh } from './chemistry/indicatorData.js';
import { resolveVesselFlameEmission } from './chemistry/flameEmissionData.js';
import { evaluateVesselSolubility } from './chemistry/solubilityEngine.js';
import { formatVirtualTime } from './state/virtualClock.js';

const ELEMENTS_STATE_MAP = new Map(ELEMENTS_LIST.map((el) => [el.id.toLowerCase(), el.state]));

function resolveComponentState(comp) {
  const ph = String(comp?.physicalPhase || '').toLowerCase();
  if (ph === 'gas') return 'gas';
  if (ph === 'liquid' || ph === 'aqueous' || ph === 'liquid_aqueous' || ph === 'pure_liquid') {
    return 'liquido';
  }
  if (ph === 'solid' || ph === 'solid_powder' || ph === 'solid_crystals') {
    return 'solido';
  }
  const elState = ELEMENTS_STATE_MAP.get(String(comp?.substanceId || '').toLowerCase());
  return elState || 'solido';
}

const QUICK_INDICATOR_ID_MAP = {
  'Fenolftaleína': 'phenolphthalein',
  'Indicador Universal': 'universal_indicator',
  'Azul de Bromotimol': 'bromothymol_blue',
  'Naranja de Metilo': 'methyl_orange'
};

function resolveCanvasLiquidColor(labState, activeVessel) {
  if (!activeVessel || (activeVessel.currentVolumeMl || 0) <= 0) {
    return '#8AB8CE';
  }
  const currentPh = typeof activeVessel.ph?.value === 'number' ? activeVessel.ph.value : 7.0;
  const quickInd = labState?.quickIndicator;
  if (quickInd && quickInd !== 'none') {
    if (quickInd === 'Azul de Metileno') return '#1D4ED8';
    const mappedId = QUICK_INDICATOR_ID_MAP[quickInd] || quickInd;
    const indColor = getIndicatorColorForPh(mappedId, currentPh);
    if (indColor) return indColor;
  }
  if (activeVessel.indicatorAppearance?.isTransformed && activeVessel.indicatorAppearance?.colorHex) {
    return activeVessel.indicatorAppearance.colorHex;
  }
  if (labState?.result?.execution?.liquidColorOverride) {
    return labState.result.execution.liquidColorOverride;
  }
  const baseColor = activeVessel.dominantColorHex || '#8AB8CE';
  return baseColor;
}

const mountedRoots = new WeakMap();

/**
 * Inicializa y monta la aplicación LAB QUEST 2.5D sobre el nodo raíz indicado.
 * @param {HTMLElement} rootElement
 * @param {object} [storeOptions]
 */
export function mountLabQuestApp(rootElement, storeOptions = {}) {
  if (!rootElement) {
    throw new Error('Root element #app not found.');
  }
  const previousMount = mountedRoots.get(rootElement);
  if (previousMount) {
    try {
      previousMount.unmount();
    } catch {}
    mountedRoots.delete(rootElement);
  }

  const store = createAppStore(storeOptions);
  const catalogRepo = createCatalogRepository(storeOptions.catalogRecords);
  const isTestContext = Boolean(
    storeOptions.experimentsKey ||
    (typeof window !== 'undefined' && window.location?.pathname?.includes('tests.html'))
  );
  const requireAuthGate = storeOptions.requireAuthGate !== undefined
    ? Boolean(storeOptions.requireAuthGate)
    : !isTestContext;

  if (isTestContext) {
    setCanvasFeelOptions({ hitstop: false, shake: false, flash: false });
    setJuiceOptions({ enabled: false, haptics: false });
  } else {
    setCanvasFeelOptions({ hitstop: true, shake: true, flash: true });
    setJuiceOptions({ enabled: true, haptics: true });
    ensureJuiceLayer();
  }

  function isGateLocked(state = store.getState()) {
    if (!requireAuthGate) return false;
    return !(state?.auth?.user && state?.auth?.token);
  }

  const lifecycleController = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const listenerOpts = lifecycleController ? { signal: lifecycleController.signal } : undefined;
  attachGlobalErrorHandlers(store, lifecycleController?.signal);
  let activeCanvasInstance = null;
  let persistedLabCanvas = null;
  let lastRenderedState = null;
  let isDraggingRangeSlider = false;
  let reactionBannerTimer = null;
  let reactionBannerFadeTimer = null;
  let lastReactionBannerTs = 0;
  let waterTapInterval = null;
  let drainTapInterval = null;
  let chemHoldDelayTimer = null;
  let chemHoldInterval = null;
  let chemHoldBtn = null;
  let didContinuousChemHold = false;
  let pourStepCount = 0;
  let lastHeaterBucket = null;
  let lastDetent = null;
  const actionInputBuffer = createInputBuffer();
  const BUFFERABLE_ACTIONS = new Set([
    'quick-add-chem',
    'quick-water',
    'run-reaction',
    'quick-ignite',
    'set-dose',
    'toggle-burner',
    'toggle-stirrer'
  ]);

  function clearReactionBannerTimers() {
    if (reactionBannerTimer) {
      clearTimeout(reactionBannerTimer);
      reactionBannerTimer = null;
    }
    if (reactionBannerFadeTimer) {
      clearTimeout(reactionBannerFadeTimer);
      reactionBannerFadeTimer = null;
    }
  }

  function syncReactionBannerAutoHide(state) {
    const res = state?.lab?.result;
    if (!res?.executed || !res?.bannerVisibleUntil) {
      clearReactionBannerTimers();
      lastReactionBannerTs = 0;
      return;
    }
    if (res.executedAt && res.executedAt !== lastReactionBannerTs) {
      clearReactionBannerTimers();
      lastReactionBannerTs = res.executedAt;
      const remainingMs = Math.max(0, res.bannerVisibleUntil - Date.now());
      reactionBannerTimer = setTimeout(() => {
        reactionBannerTimer = null;
        const banner = rootElement.querySelector('#reactionBanner');
        if (banner) {
          banner.style.opacity = '0';
          reactionBannerFadeTimer = setTimeout(() => {
            reactionBannerFadeTimer = null;
            const currentBanner = rootElement.querySelector('#reactionBanner');
            if (currentBanner && Date.now() >= (store.getState().lab?.result?.bannerVisibleUntil || 0)) {
              currentBanner.style.display = 'none';
            }
          }, 360);
        }
      }, remainingMs);
    }
  }

  setOnExplosionRestoreCallback((explodedVesselId = null) => {
    clearCanvasVesselParticles();
    store.replaceExplodedVessel(explodedVesselId);
    floatText('✨ Recipiente nuevo vacío', { color: '#74B743', size: 17, kind: 'restore' });
    haptic('restore');
  });

  function fireReactionFx(evalResult, outcome) {
    const ve = store.getState().lab.reactionPlayback?.visualEvents;
    const level = classifyReactionIntensity(evalResult, outcome, ve);
    if (outcome !== 'explosion') {
      const intensityMap = { violent: 1.2, exothermic: 1.0, endothermic: 0.7, mild: 0.6 };
      playLabSound(level === 'violent' ? 'fizz_violent' : 'fizz', {
        intensity: intensityMap[level] ?? 0.6
      });
    }
    triggerReactionVisualEffect(ve, outcome, evalResult);
    const dH = store.getState().lab.reactionLog?.[0]?.deltaH;
    if (dH) {
      floatText(`ΔH ${dH}`, {
        color: String(dH).startsWith('-') ? '#FF6B00' : '#00F0FF',
        size: level === 'explosion' ? 20 : 16,
        kind: 'enthalpy'
      });
    }
    if (outcome === 'explosion') {
      floatText('¡BOOM!', { color: '#FFEE00', size: 34, kind: 'boom' });
      flashViewport('#FFEE00', 0.35, 180);
      haptic('explosion');
      duckBgm();
      muffleSfx();
      playEarRing();
    } else {
      haptic(level === 'mild' ? 'dose' : 'reaction');
    }
  }

  setOnHitstopEnd(() => {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const pending = drainBufferedInputs(actionInputBuffer, nowMs);
    for (const entry of pending) {
      const syntheticBtn = {
        getAttribute: (name) => (Object.prototype.hasOwnProperty.call(entry.attrs, name) ? entry.attrs[name] : null),
        hasAttribute: (name) => Object.prototype.hasOwnProperty.call(entry.attrs, name),
        disabled: false
      };
      handleDataAction(entry.action, syntheticBtn);
    }
  });

  function syncDocumentAttributes(state) {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    html.lang = state.settings.language;
    html.setAttribute('data-visual-quality', state.settings.visualQuality);
    html.setAttribute('data-crt', state.settings.crtScanlines ? 'on' : 'off');
    html.setAttribute('data-aberration', state.settings.chromaticAberration ? 'on' : 'off');
    html.setAttribute('data-halftone', state.settings.halftoneTexture ? 'on' : 'off');
    html.setAttribute('data-reduced-motion', state.settings.reducedMotion ? 'true' : 'false');
    html.setAttribute('data-phase-badges', state.settings.showPhaseBadges ? 'on' : 'off');
    document.title = state.settings.gameTitle;
  }

  function isOnlyPlaybackRunningTick(prev, next) {
    if (!prev || !next) return false;
    if (prev.currentRoute !== 'lab' || next.currentRoute !== 'lab') return false;
    if (prev.settings !== next.settings || prev.activeError !== next.activeError || prev.auth !== next.auth) return false;
    const prevLab = prev.lab;
    const nextLab = next.lab;
    if (!prevLab || !nextLab) return false;
    if (prevLab.reactionPlayback === nextLab.reactionPlayback) return false;
    const prevPbState = prevLab.reactionPlayback?.state;
    const nextPbState = nextLab.reactionPlayback?.state;
    if (prevPbState !== 'running' || (nextPbState !== 'running' && nextPbState !== 'completed')) {
      return false;
    }
    return (
      prevLab.activeModal === nextLab.activeModal &&
      prevLab.vessels === nextLab.vessels &&
      prevLab.activeVesselId === nextLab.activeVesselId &&
      prevLab.dosingDraft === nextLab.dosingDraft &&
      prevLab.activeCategory === nextLab.activeCategory &&
      prevLab.chemSearchQuery === nextLab.chemSearchQuery &&
      prevLab.currentDose === nextLab.currentDose &&
      prevLab.currentDoseMode === nextLab.currentDoseMode &&
      prevLab.burnerActive === nextLab.burnerActive &&
      prevLab.stirrerActive === nextLab.stirrerActive &&
      prevLab.flameTestActive === nextLab.flameTestActive &&
      prevLab.quickIndicator === nextLab.quickIndicator &&
      prevLab.waterFlowSpeed === nextLab.waterFlowSpeed &&
      prevLab.activeInstrumentId === nextLab.activeInstrumentId &&
      prevLab.instrumentsState === nextLab.instrumentsState
    );
  }

  function safeFocusPreventScroll(el) {
    if (!el || typeof el.focus !== 'function') return;
    try {
      el.focus({ preventScroll: true });
    } catch {
      el.focus();
    }
  }

  function render() {
    const state = store.getState();
    const dict = getDictionary(state.settings.language);
    syncDocumentAttributes(state);

    // Bloqueo obligatorio de acceso: si no hay sesión iniciada, mostrar únicamente el Menú de Inicio
    if (isGateLocked(state)) {
      if (activeCanvasInstance) {
        activeCanvasInstance.destroy();
        activeCanvasInstance = null;
        persistedLabCanvas = null;
      }
      const prevEl = typeof document !== 'undefined' ? document.activeElement : null;
      const prevId = prevEl && rootElement.contains(prevEl) ? prevEl.id : null;
      rootElement.innerHTML = renderAuthGateScreen(state, dict);
      lastRenderedState = state;
      if (prevId && typeof document !== 'undefined') {
        const restored = document.getElementById(prevId);
        if (restored) safeFocusPreventScroll(restored);
      }
      return;
    }

    // Evitar destruir el DOM 60 veces por segundo ni al concluir los 2400 ms de reactionPlayback
    if (isOnlyPlaybackRunningTick(lastRenderedState, state)) {
      const pb = state.lab.reactionPlayback;
      const pct = Math.round((pb.progress || 0) * 100);
      const fillEl = rootElement.querySelector('#playback-progress-fill');
      if (fillEl) fillEl.style.width = `${pct}%`;
      const textEl = rootElement.querySelector('#playback-progress-text');
      if (textEl) textEl.textContent = `${pct}%`;
      if (pb.state === 'completed') {
        const pbBox = rootElement.querySelector('#lab-reaction-playback');
        if (pbBox) pbBox.setAttribute('data-playback-state', 'completed');
        const detailsBox = rootElement.querySelector('#lab-reaction-details');
        if (detailsBox) detailsBox.setAttribute('data-playback-state', 'completed');
        const stageBox = rootElement.querySelector('#lab-stage-25d');
        if (stageBox) stageBox.setAttribute('data-playback-state', 'completed');
        const statusBadge = rootElement.querySelector('#playback-status-badge');
        if (statusBadge) {
          statusBadge.setAttribute('data-playback-status', 'completed');
          statusBadge.className = 'badge badge-confirmed';
          statusBadge.textContent = dict.lab.playbackStates?.completed || 'completed';
        }
        const pauseBtn = rootElement.querySelector('#btn-reaction-pause');
        if (pauseBtn) pauseBtn.disabled = true;
        const skipBtn = rootElement.querySelector('#btn-reaction-skip');
        if (skipBtn) skipBtn.disabled = true;
        const cancelBtn = rootElement.querySelector('#btn-reaction-cancel');
        if (cancelBtn) cancelBtn.disabled = true;
      }
      lastRenderedState = state;
      return;
    }

    // Si el usuario está arrastrando un slider con el ratón/táctil, actualizar en vivo sin destruir el nodo input
    if (isDraggingRangeSlider && state.currentRoute === 'lab') {
      const activeVessel = state.lab.vessels[state.lab.activeVesselId] || Object.values(state.lab.vessels)[0];
      const heaterTargetVal = state.lab.heaterTarget ?? activeVessel?.temperatureC ?? 25;
      const targetTempLabel = rootElement.querySelector('#targetTempLabel');
      if (targetTempLabel) targetTempLabel.textContent = `Meta: ${Math.round(heaterTargetVal * 10) / 10}°C`;
      const heaterNumberInput = rootElement.querySelector('#heaterNumberInput');
      if (heaterNumberInput && document.activeElement !== heaterNumberInput) {
        heaterNumberInput.value = String(Math.round(heaterTargetVal * 10) / 10);
      }
      const labTempTargetVal = rootElement.querySelector('#lab-temp-target-val');
      if (labTempTargetVal) labTempTargetVal.textContent = `${Number(heaterTargetVal).toFixed(1)} °C`;
      const parallaxReadout = rootElement.querySelector('#parallax-readout');
      if (parallaxReadout) parallaxReadout.textContent = `${state.labPreview?.parallaxOffset ?? 0}px`;
      updateCanvasLabState({
        targetTemperature: heaterTargetVal,
        vesselTemperature: activeVessel?.temperatureC ?? 20.0,
        solubilitySnapshot: evaluateVesselSolubility(activeVessel, heaterTargetVal)
      });
      lastRenderedState = state;
      return;
    }

    // Preservar scroll de ventana y contenedores internos para evitar que la pantalla "brinque" al pulsar botones
    const hasWindow = typeof window !== 'undefined';
    const prevRoute = lastRenderedState?.currentRoute || null;
    const isSameRoute = prevRoute === state.currentRoute;
    const savedWinX = hasWindow ? (window.scrollX || window.pageXOffset || 0) : 0;
    const savedWinY = hasWindow ? (window.scrollY || window.pageYOffset || 0) : 0;
    const scrollSelectors = [
      '#catalogContainer',
      '#beakerContentsList',
      '#reactionLogContainer',
      '.catalog-list',
      '.sciencetic-modal-card',
      '#experimentsListContainer',
      '#synthElementPicker',
      '#synthSlotsContainer',
      '#typewriterDropZone',
      '#aiChatBox',
      '#periodicModal .ptable-scroll-wrap'
    ];
    const savedScrolls = new Map();
    if (isSameRoute) {
      for (const sel of scrollSelectors) {
        const node = rootElement.querySelector(sel);
        if (node && (node.scrollTop > 0 || node.scrollLeft > 0)) {
          savedScrolls.set(sel, { top: node.scrollTop, left: node.scrollLeft });
        }
      }
      const prevHeight = rootElement.offsetHeight;
      if (prevHeight > 0) {
        rootElement.style.minHeight = `${prevHeight}px`;
      }
    }

    // Conservar foco y estado efímero de formularios (bitácora, chat IA) si el usuario está escribiendo
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const activeId = activeEl && rootElement.contains(activeEl) ? activeEl.id : null;
    const selectionStart = activeEl && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;
    const selectionEnd = activeEl && typeof activeEl.selectionEnd === 'number' ? activeEl.selectionEnd : null;

    const prevTwTextarea = rootElement.querySelector('#typewriterTextInput');
    const savedTwText = prevTwTextarea ? prevTwTextarea.value : null;
    const savedTwChecks = new Set(
      Array.from(rootElement.querySelectorAll('.tw-rxn-check:checked')).map((cb) => cb.value)
    );
    const prevAiInput = rootElement.querySelector('#aiQuestionInput');
    const savedAiText = prevAiInput ? prevAiInput.value : null;
    const prevAiChatBox = rootElement.querySelector('#aiChatBox');
    const sameReactionDetail =
      lastRenderedState?.lab?.activeModal === 'reaction_detail' &&
      state.lab?.activeModal === 'reaction_detail' &&
      (lastRenderedState?.lab?.activeReactionDetail?.id || lastRenderedState?.lab?.activeReactionDetail?.equation) ===
        (state.lab?.activeReactionDetail?.id || state.lab?.activeReactionDetail?.equation);
    const savedAiChatHtml = sameReactionDetail && prevAiChatBox ? prevAiChatBox.innerHTML : null;

    rootElement.innerHTML = `
      ${renderHeader(state, dict)}
      ${renderNavigation(state, dict)}
      ${renderErrorBanner(state, dict)}
      <main class="app-main" id="main-content" role="main">
        ${renderActiveView(state, dict, catalogRepo, store.getPluginManager())}
      </main>
      ${renderFooter(state, dict)}
      ${renderAuthModalHtml(state, dict)}
    `;
    lastRenderedState = state;
    syncReactionBannerAutoHide(state);
    if (waterTapInterval) {
      const heldWaterBtn = rootElement.querySelector('#btn-hold-water-tap');
      if (heldWaterBtn) heldWaterBtn.classList.add('is-held');
    }
    if (drainTapInterval) {
      const heldDrainBtn = rootElement.querySelector('#btn-hold-drain-tap');
      if (heldDrainBtn) heldDrainBtn.classList.add('is-held');
    }

    if (savedTwText !== null) {
      const nextTwTextarea = rootElement.querySelector('#typewriterTextInput');
      if (nextTwTextarea) nextTwTextarea.value = savedTwText;
    }
    if (savedTwChecks.size > 0) {
      rootElement.querySelectorAll('.tw-rxn-check').forEach((cb) => {
        if (savedTwChecks.has(cb.value)) cb.checked = true;
      });
    }
    if (savedAiText !== null) {
      const nextAiInput = rootElement.querySelector('#aiQuestionInput');
      if (nextAiInput) nextAiInput.value = savedAiText;
    }
    if (savedAiChatHtml !== null) {
      const nextAiChatBox = rootElement.querySelector('#aiChatBox');
      if (nextAiChatBox) {
        nextAiChatBox.innerHTML = savedAiChatHtml;
        nextAiChatBox.scrollTop = nextAiChatBox.scrollHeight;
      }
    }

    // Si la vista activa es tools y hay un plugin seleccionado, montarlo en su contenedor
    if (state.currentRoute === 'tools' && state.pluginsUi?.activePluginId) {
      const pluginContainer = rootElement.querySelector('#plugin-mount-container');
      if (pluginContainer) {
        store.getPluginManager().mountPlugin(state.pluginsUi.activePluginId, pluginContainer);
      }
    }

    // Inicialización y preservación sin parpadeo del lienzo interactivo 2.5D en la vista Laboratorio
    if (state.currentRoute === 'lab') {
      const placeholderCanvas = rootElement.querySelector('#labCanvas');
      if (placeholderCanvas && typeof window !== 'undefined') {
        const activeVessel = state.lab.vessels[state.lab.activeVesselId] || Object.values(state.lab.vessels)[0];
        const activeComponents = activeVessel?.components || [];

        let liquidVolume = 0;
        let solidVolume = 0;
        let solidMass = 0;
        let gasVolume = 0;
        const mappedContents = activeComponents.map((c) => {
          const st = resolveComponentState(c);
          const phys = getSubstancePhysicsProfile(c);
          if (st === 'liquido') {
            liquidVolume += Number(c.occupiedVolumeMl || 0);
          } else if (st === 'gas') {
            gasVolume += Number(c.occupiedVolumeMl || 10);
          } else {
            solidMass += Number(c.addedMassG || 0);
            solidVolume += Number(c.occupiedVolumeMl || ((Number(c.addedMassG || 0)) / Math.max(0.5, phys.density)));
          }
          return {
            id: c.substanceId,
            name: c.nameEs,
            formula: c.formula,
            amount: c.occupiedVolumeMl || c.addedMassG || 10,
            massG: Number(c.addedMassG || 0),
            volumeMl: Number(c.occupiedVolumeMl || 0),
            density: phys.density,
            color: c.appearanceHex || c.dominantColorHex || '#8AB8CE',
            state: st,
            physics: phys
          };
        });

        const allVessels = Object.values(state.lab.vessels || {}).map((v) => {
          let vLiqVol = 0;
          (v.components || []).forEach((vc) => {
            if (resolveComponentState(vc) === 'liquido') {
              vLiqVol += Number(vc.occupiedVolumeMl || 0);
            }
          });
          return {
            id: v.id,
            type: v.type,
            liquidVol: vLiqVol,
            color: resolveCanvasLiquidColor(state.lab, v)
          };
        });

        const flameState = state.lab.instrumentsState?.flame_tester;
        const emission = flameState?.emissionResult;
        const liveEmission = (emission?.diagnostic ? emission : null) ||
          (state.lab.flameTestActive ? resolveVesselFlameEmission(activeVessel) : null);

        const liveSol = evaluateVesselSolubility(activeVessel, activeVessel?.temperatureC ?? 20.0);
        const hasActiveIndicatorColor = Boolean(
          (state.lab.quickIndicator && state.lab.quickIndicator !== 'none') ||
          activeVessel?.indicatorAppearance?.isTransformed ||
          state.lab.result?.execution?.liquidColorOverride
        );

        updateCanvasLabState({
          activeVesselId: activeVessel?.id || 'beaker_250',
          activeVesselType: activeVessel?.type || 'beaker',
          vesselInstanceNumber: activeVessel?.instanceNumber || 1,
          vesselTemperature: activeVessel?.temperatureC ?? 20.0,
          targetTemperature: state.lab.heaterTarget ?? 25.0,
          burnerActive: state.lab.burnerActive ?? false,
          stirrerActive: state.lab.stirrerActive ?? false,
          flameTestActive: state.lab.flameTestActive ?? false,
          activeFlameColor: liveEmission?.diagnostic ? liveEmission.colorHex : (state.lab.flameTestActive ? '#FF6B00' : null),
          activeFlameName: liveEmission?.diagnostic ? `${liveEmission.spectrumLabelEs} (${liveEmission.cationSymbol})` : null,
          clockSpeed: state.lab.virtualClock?.speedMultiplier ?? 1.0,
          totalVolume: liquidVolume,
          totalSolidMass: solidMass,
          totalSolidVolume: solidVolume,
          totalOccupiedVolume: activeVessel?.currentVolumeMl ?? (liquidVolume + solidVolume),
          totalGasVolume: gasVolume,
          allVessels,
          solubilitySnapshot: liveSol,
          hasIndicatorTintLock: hasActiveIndicatorColor,
          targetLiquidColor: resolveCanvasLiquidColor(state.lab, activeVessel),
          ...(activeComponents.length === 0 ? { precipitates: [], surfaceDarters: [], columnEffect: null, beakerCracked: false, dissolveProgressById: {} } : {}),
          contents: mappedContents
        });

        if (persistedLabCanvas && activeCanvasInstance) {
          placeholderCanvas.replaceWith(persistedLabCanvas);
        } else {
          persistedLabCanvas = placeholderCanvas;
          activeCanvasInstance = initLabCanvas(persistedLabCanvas, (temp, liveClockSec, speedFactor) => {
            const tempReadout = rootElement.querySelector('#tempReadout');
            if (tempReadout) {
              tempReadout.textContent = `${temp.toFixed(1)} °C`;
            }
            if (typeof liveClockSec === 'number') {
              const clockReadout = rootElement.querySelector('#clockReadout');
              if (clockReadout) {
                clockReadout.textContent = `${speedFactor || 1}× [${formatVirtualTime(liveClockSec)}]`;
              }
            }
          });
        }
      }
    } else if (activeCanvasInstance) {
      activeCanvasInstance.destroy();
      activeCanvasInstance = null;
      persistedLabCanvas = null;
    }

    // Restaurar scroll de contenedores y de ventana sin saltos
    if (isSameRoute && savedScrolls.size > 0) {
      for (const [sel, pos] of savedScrolls.entries()) {
        const targetNode = rootElement.querySelector(sel);
        if (targetNode) {
          targetNode.scrollTop = pos.top;
          targetNode.scrollLeft = pos.left;
        }
      }
    }

    if (activeId && typeof document !== 'undefined') {
      const restored = document.getElementById(activeId);
      if (restored) {
        safeFocusPreventScroll(restored);
        if (selectionStart !== null && typeof restored.setSelectionRange === 'function') {
          try {
            restored.setSelectionRange(selectionStart, selectionEnd);
          } catch {
            // Ignorar en inputs que no soportan selección de texto
          }
        }
      }
    }

    rootElement.style.minHeight = '';
    if (hasWindow && typeof window.scrollTo === 'function') {
      if (isSameRoute) {
        if (window.scrollX !== savedWinX || window.scrollY !== savedWinY) {
          window.scrollTo(savedWinX, savedWinY);
        }
      } else if (prevRoute && !isTestContext) {
        window.scrollTo(0, 0);
      }
    }
  }

  function requireAuthForSave(
    noticeMsg = 'Debes iniciar sesión o registrarte para guardar tus experimentos y bitácora en la base de datos.'
  ) {
    const auth = store.getState().auth;
    if (auth && auth.user && auth.token) {
      return true;
    }
    playLabSound('click');
    store.openAuthModal('login', noticeMsg);
    return false;
  }

  async function hydrateUserFromDatabase() {
    const curAuth = store.getState().auth;
    if (!curAuth || !curAuth.token) return;
    try {
      const meRes = await apiClient.getCurrentUser();
      if (!meRes.ok || !meRes.user) {
        store.clearAuthUser();
        return;
      }
      store.setAuthUser(meRes.user, curAuth.token);
      const expsRes = await apiClient.getUserExperiments();
      if (expsRes.ok && Array.isArray(expsRes.data)) {
        store.syncUserExperimentsFromDb(expsRes.data);
      }
    } catch {
      // Fallo de red no bloqueante
    }
  }

  function syncBgmButtonsDom() {
    const playing = isLabBgmPlaying();
    rootElement.querySelectorAll('#btn-toggle-bgm, #btn-gate-toggle-bgm').forEach((btn) => {
      btn.classList.toggle('btn-primary', playing);
      btn.classList.toggle('btn-arcade', !playing);
      btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      const prefix = btn.id === 'btn-gate-toggle-bgm' ? '🎵 Música:' : '🔀 Música:';
      btn.innerHTML = `<span>${prefix} ${playing ? 'ON' : 'OFF'}</span>${playing ? '<span class="arcade-eq-indicator" aria-hidden="true"><span class="arcade-eq-bar"></span><span class="arcade-eq-bar"></span><span class="arcade-eq-bar"></span></span>' : ''}`;
    });
  }

  // Delegación de clics
  rootElement.addEventListener('click', (event) => {
    if (event.target && event.target.id === 'labCanvas') {
      const clickedVessel = getClickedBenchVesselId(event.target, event.clientX, event.clientY);
      if (clickedVessel && clickedVessel !== store.getState().lab.activeVesselId) {
        store.selectVessel(clickedVessel);
        playLabSound('vessel_rotate');
        haptic('tap');
        return;
      }
    }

    if (event.target.classList && event.target.classList.contains('sciencetic-modal-backdrop')) {
      playLabSound('modal_close');
      if (event.target.id === 'authModal') {
        store.closeAuthModal();
      } else {
        store.closeLabModal();
      }
      return;
    }

    const navBtn = event.target.closest('[data-nav-route]');
    if (navBtn && !navBtn.disabled) {
      playLabSound('tab');
      const routeId = navBtn.getAttribute('data-nav-route');
      store.navigate(routeId);
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        window.history.replaceState(null, '', `#${routeId}`);
      }
      return;
    }

    const selectSubstanceBtn = event.target.closest('[data-select-substance]');
    if (selectSubstanceBtn && !selectSubstanceBtn.disabled) {
      const substanceId = selectSubstanceBtn.getAttribute('data-select-substance');
      store.updateCatalogUi({ selectedSubstanceId: substanceId });
      return;
    }

    const selectVesselBtn = event.target.closest('[data-select-vessel]');
    if (selectVesselBtn && !selectVesselBtn.disabled) {
      const vesselId = selectVesselBtn.getAttribute('data-select-vessel');
      store.selectVessel(vesselId);
      return;
    }

    const instrumentSelectBtn = event.target.closest('[data-instrument-select]');
    if (instrumentSelectBtn && !instrumentSelectBtn.disabled) {
      const instId = instrumentSelectBtn.getAttribute('data-instrument-select');
      store.selectInstrument(instId);
      return;
    }

    const instrumentActionBtn = event.target.closest('[data-instrument-action]');
    if (instrumentActionBtn && !instrumentActionBtn.disabled) {
      const actId = instrumentActionBtn.getAttribute('data-instrument-action');
      const params = {};
      if (instrumentActionBtn.hasAttribute('data-param-flame-mode')) {
        params.flameMode = instrumentActionBtn.getAttribute('data-param-flame-mode');
      }
      if (instrumentActionBtn.hasAttribute('data-param-step-celsius')) {
        params.stepCelsius = Number(instrumentActionBtn.getAttribute('data-param-step-celsius'));
      }
      if (instrumentActionBtn.hasAttribute('data-param-indicator-id')) {
        params.indicatorId = instrumentActionBtn.getAttribute('data-param-indicator-id');
      }
      if (instrumentActionBtn.hasAttribute('data-param-drops')) {
        params.drops = Number(instrumentActionBtn.getAttribute('data-param-drops'));
      }
      store.executeInstrumentAction(actId, params);
      return;
    }

    const actionBtn = event.target.closest('[data-action]');
    if (!actionBtn || actionBtn.disabled) return;

    const action = actionBtn.getAttribute('data-action');
    if (BUFFERABLE_ACTIONS.has(action) && isCanvasHitstopActive()) {
      const attrs = Object.fromEntries(
        Array.from(actionBtn.attributes || []).map((a) => [a.name, a.value])
      );
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      pushBufferedInput(actionInputBuffer, { action, attrs }, nowMs);
      return;
    }
    handleDataAction(action, actionBtn);
  }, listenerOpts);

  function isVesselShattered() {
    const cs = getCanvasLabState();
    return Boolean(cs && cs.vesselDamageLevel === 2 && cs.beakerCracked);
  }

  function addSingleChemDose(chemId, allowFillMode = true) {
    if (!chemId) return false;
    if (isVesselShattered()) {
      floatText('Espera al vaso nuevo...', { color: '#FFEE00', size: 15, kind: 'warning' });
      return false;
    }
    const stNow = store.getState().lab;
    const curDose = stNow.currentDose ?? 10;
    const curMode = stNow.currentDoseMode || 'std';
    const sub = catalogRepo.getSubstanceById(chemId);
    const activeVesselId = stNow.activeVesselId;
    const activeVessel = stNow.vessels[activeVesselId];
    const presentation = sub?.presentations?.[0] || null;
    const presentationId = presentation?.id || null;
    const isLiquidRef = sub?.referenceState === 'liquid' || sub?.referenceState === 'aqueous' || sub?.category === 'liquido';
    const unit = presentation?.defaultUnit || (curMode === 'gotas' ? 'mL' : (isLiquidRef ? 'mL' : 'g'));
    let amount = unit === 'mol' ? 0.001 : (curMode === 'gotas' ? 0.5 : curDose);

    if (allowFillMode && curMode === 'fill' && sub && activeVessel) {
      const fillCalc = computeFillAmountForVessel(activeVessel, sub, presentation, unit, 0.75);
      amount = fillCalc.amount;
      if (amount <= 0) {
        floatText('Recipiente lleno', { color: '#FFEE00', size: 15, kind: 'dose' });
        return false;
      }
    }

    const addRes = store.addSubstanceToVessel({
      substanceId: chemId,
      presentationId,
      amount,
      unit
    }, catalogRepo);

    if (!addRes?.ok) {
      return false;
    }

    const isLiquidUnit = unit === 'mL' || unit === 'L' || unit === 'drops';
    playLabSound(isLiquidUnit ? 'drop' : 'solid');
    if (sub) {
      spawnPourParticles(sub, amount, 600, 190, 220);
    }
    floatText(`+${amount} ${unit}`, {
      color: sub?.color || sub?.colorHex || '#8AB8CE',
      size: 15,
      kind: 'dose'
    });
    haptic('dose');

    const nextVessel = store.getState().lab.vessels[activeVesselId];
    const shouldAutoEval = Boolean(
      nextVessel &&
      (nextVessel.components.length >= 2 || ((nextVessel.temperatureC ?? 20) >= 34 && nextVessel.components.length >= 1))
    );
    if (shouldAutoEval) {
      const rxnRes = store.runVesselReaction({
        trigger: 'auto_add',
        stirrerActive: store.getState().lab.stirrerActive
      }, catalogRepo);
      if (rxnRes?.evaluationResult?.executed) {
        const isExplosion = Boolean(rxnRes.evaluationResult.execution?.explosion || rxnRes.evaluationResult.outcomeType === 'explosion');
        const outcome = isExplosion ? 'explosion' : rxnRes.evaluationResult.outcomeType;
        fireReactionFx(rxnRes.evaluationResult, outcome);
      }
    }
    return true;
  }

  function checkThermalAutoReaction() {
    if (isVesselShattered()) return;
    const st = store.getState().lab;
    const activeVessel = st.vessels[st.activeVesselId];
    if (!activeVessel || activeVessel.components.length === 0) return;
    const rxnRes = store.runVesselReaction({
      trigger: 'calor',
      stirrerActive: st.stirrerActive
    }, catalogRepo);
    if (rxnRes?.evaluationResult?.executed) {
      const isExplosion = Boolean(rxnRes.evaluationResult.execution?.explosion || rxnRes.evaluationResult.outcomeType === 'explosion');
      const outcome = isExplosion ? 'explosion' : rxnRes.evaluationResult.outcomeType;
      fireReactionFx(rxnRes.evaluationResult, outcome);
    }
  }

  function startContinuousChemHold(chemId, btnEl) {
    stopContinuousChemHold();
    if (!chemId || isTestContext) return;
    if (store.getState().lab.currentDoseMode === 'fill') return;
    chemHoldBtn = btnEl;
    chemHoldDelayTimer = setTimeout(() => {
      chemHoldDelayTimer = null;
      didContinuousChemHold = true;
      if (chemHoldBtn) chemHoldBtn.classList.add('is-held');
      addSingleChemDose(chemId, false);
      chemHoldInterval = setInterval(() => {
        const ok = addSingleChemDose(chemId, false);
        if (!ok || isVesselShattered()) {
          stopContinuousChemHold();
        }
      }, 150);
    }, 340);
  }

  function stopContinuousChemHold() {
    if (chemHoldDelayTimer) {
      clearTimeout(chemHoldDelayTimer);
      chemHoldDelayTimer = null;
    }
    if (chemHoldInterval) {
      clearInterval(chemHoldInterval);
      chemHoldInterval = null;
    }
    if (chemHoldBtn) {
      chemHoldBtn.classList.remove('is-held');
      chemHoldBtn = null;
    }
  }

  function handleDataAction(action, actionBtn) {
    if (action === 'dismiss-error') {
      store.clearError();
    } else if (action === 'reset-settings') {
      store.resetSettings();
    } else if (action === 'trigger-test-error') {
      store.reportError('SELF_TEST_ERROR', { severity: 'info' });
    } else if (action === 'set-rim-light') {
      const rim = actionBtn.getAttribute('data-rim');
      store.updateLabPreview({ rimLight: rim });
    } else if (action === 'reset-parallax') {
      store.updateLabPreview({ parallaxOffset: 0 });
    } else if (action === 'reset-catalog-filters') {
      store.resetCatalogFilters();
    } else if (action === 'add-to-vessel') {
      store.addSubstanceToVessel({}, catalogRepo);
    } else if (action === 'partial-drain-vessel') {
      store.partialDrainVessel();
    } else if (action === 'clear-vessel') {
      clearCanvasVesselParticles();
      store.clearVessel();
    } else if (action === 'run-reaction') {
      if (isVesselShattered()) {
        floatText('Espera al vaso nuevo...', { color: '#FFEE00', size: 15, kind: 'warning' });
        return;
      }
      const rxnRes = store.runVesselReaction({}, catalogRepo);
      if (rxnRes?.evaluationResult?.executed) {
        const isExplosion = Boolean(rxnRes.evaluationResult.execution?.explosion || rxnRes.evaluationResult.outcomeType === 'explosion');
        const outcome = isExplosion ? 'explosion' : rxnRes.evaluationResult.outcomeType;
        fireReactionFx(rxnRes.evaluationResult, outcome);
      }
    } else if (action === 'reaction-pause') {
      const pb = store.getState().lab.reactionPlayback;
      if (pb?.state === 'paused') {
        store.resumeReactionPlayback();
      } else {
        store.pauseReactionPlayback();
      }
    } else if (action === 'reaction-skip') {
      store.skipReactionPlayback();
    } else if (action === 'reaction-cancel') {
      store.cancelReactionPlayback();
    } else if (action === 'reset-experiment') {
      clearCanvasVesselParticles();
      store.resetExperiment();
    } else if (action === 'temp-step') {
      const step = Number(actionBtn.getAttribute('data-step') || 0);
      const activeVesselId = store.getState().lab.activeVesselId;
      const vessel = store.getState().lab.vessels[activeVesselId];
      const currentTemp = vessel?.temperatureC ?? vessel?.temperature?.targetCelsius ?? 20;
      store.setTemperature(currentTemp + step, 'termostato_paso');
      checkThermalAutoReaction();
    } else if (action === 'temp-set') {
      const parsedTemp = Number(actionBtn.getAttribute('data-temp'));
      store.setTemperature(Number.isFinite(parsedTemp) ? parsedTemp : 20, 'termostato_fijar');
      checkThermalAutoReaction();
    } else if (action === 'select-vessel') {
      const vesselId = actionBtn.getAttribute('data-vessel-id');
      if (vesselId) {
        store.selectVessel(vesselId);
        playLabSound('vessel_rotate');
      }
    } else if (action === 'clock-speed') {
      const speed = Number(actionBtn.getAttribute('data-speed') || 1);
      store.setTimeSpeed(speed);
    } else if (action === 'instrument-cancel') {
      store.cancelInstrument();
    } else if (action === 'instrument-close') {
      store.closeInstrument();
    } else if (action === 'send-substance-to-lab') {
      const substanceId = actionBtn.getAttribute('data-substance-id');
      if (substanceId) {
        store.updateDosingDraft({ substanceId }, catalogRepo);
        store.navigate('lab');
        if (typeof window !== 'undefined' && window.history?.replaceState) {
          window.history.replaceState(null, '', '#lab');
        }
      }
    } else if (action === 'plugin-launch') {
      const pluginId = actionBtn.getAttribute('data-plugin-id');
      if (pluginId) {
        store.selectPlugin(pluginId);
      }
    } else if (action === 'plugin-close' || action === 'plugin-exit') {
      store.closePlugin();
    } else if (action === 'open-auth-modal') {
      playLabSound('modal_open');
      const tab = actionBtn.getAttribute('data-tab') || 'login';
      store.openAuthModal(tab);
      return;
    } else if (action === 'close-auth-modal') {
      playLabSound('modal_close');
      store.closeAuthModal();
      return;
    } else if (action === 'switch-auth-tab') {
      playLabSound('tab');
      const tab = actionBtn.getAttribute('data-tab') || 'login';
      store.switchAuthTab(tab);
      return;
    } else if (action === 'fill-demo-credentials') {
      playLabSound('click');
      const roleKey = actionBtn.getAttribute('data-demo-role') === 'profesor' ? 'profesor' : 'estudiante';
      const demo = DEMO_CREDENTIALS[roleKey];
      if (demo) {
        if (store.getState().auth?.modalTab !== 'login') {
          store.switchAuthTab('login');
        }
        const userEl = rootElement.querySelector('#auth-login-username');
        const passEl = rootElement.querySelector('#auth-login-password');
        if (userEl) userEl.value = demo.username;
        if (passEl) passEl.value = demo.password;
        const submitEl = rootElement.querySelector('#btn-auth-login-submit');
        if (submitEl) safeFocusPreventScroll(submitEl);
      }
      return;
    } else if (action === 'auth-logout') {
      playLabSound('click');
      apiClient.logoutUser().finally(() => {
        store.syncUserExperimentsFromDb([]);
        store.clearAuthUser();
        if (!isTestContext) ensureLoginBgm(syncBgmButtonsDom);
      });
      return;
    } else if (action === 'sync-db-experiments') {
      playLabSound('click');
      hydrateUserFromDatabase();
      return;
    } else if (action === 'save-current-lab') {
      if (!requireAuthForSave()) return;
      store.saveCurrentExperiment();
    } else if (action === 'export-all-saved') {
      const json = store.exportSavedExperiments();
      downloadJsonFile(`labquest_experiments_${Date.now()}.json`, json);
    } else if (action === 'trigger-import-file') {
      const fileInput = rootElement.querySelector('#saved-file-input');
      if (fileInput) fileInput.click();
    } else if (action === 'set-saved-filter') {
      const filter = actionBtn.getAttribute('data-filter');
      store.setSavedFilter(filter);
    } else if (action === 'dismiss-saved-feedback') {
      store.clearSavedFeedback();
    } else if (action === 'open-experiment') {
      const expId = actionBtn.getAttribute('data-id');
      const res = store.loadExperimentIntoLab(expId);
      if (res.ok) {
        store.navigate('lab');
        if (typeof window !== 'undefined' && window.history?.replaceState) {
          window.history.replaceState(null, '', '#lab');
        }
      }
    } else if (action === 'duplicate-experiment') {
      if (!requireAuthForSave('Inicia sesión para duplicar y guardar experimentos en la base de datos.')) return;
      const expId = actionBtn.getAttribute('data-id');
      store.duplicateExperiment(expId);
    } else if (action === 'export-single-experiment') {
      const expId = actionBtn.getAttribute('data-id');
      const json = store.exportSavedExperiments([expId]);
      downloadJsonFile(`experiment_${expId}.json`, json);
    } else if (action === 'delete-experiment' || action === 'delete-quarantined') {
      const expId = actionBtn.getAttribute('data-id');
      if (typeof window === 'undefined' || typeof window.confirm !== 'function' || window.confirm('¿Deseas eliminar este experimento permanentemente?')) {
        store.deleteExperiment(expId);
      }
    } else if (action === 'repair-quarantined') {
      const expId = actionBtn.getAttribute('data-id');
      store.repairQuarantinedExperiment(expId, {});
    } else 
    // --- Carrusel Rotativo de Recipientes (< y >) ---
    if (action === 'vessel-prev') {
      store.rotateVessel('prev');
      playLabSound('vessel_rotate');
      return;
    }
    if (action === 'vessel-next') {
      store.rotateVessel('next');
      playLabSound('vessel_rotate');
      return;
    }

    // --- Selector de Velocidad de Flujo del Agua ---
    if (action === 'set-water-speed') {
      const sp = Number(actionBtn.getAttribute('data-speed')) || 10;
      store.setWaterFlowSpeed(sp);
      return;
    }

    // --- Guardar Experimento Activo ---
    if (action === 'save-active-experiment') {
      if (!requireAuthForSave('Debes iniciar sesión o registrarte para guardar tu experimento y bitácora en la base de datos.')) return;
      const inp = rootElement.querySelector('#input-experiment-name');
      if (inp) store.setExperimentName(inp.value);
      store.saveActiveExperiment();
      const notice = rootElement.querySelector('#experimentSaveNotice');
      if (notice) {
        notice.style.display = 'block';
        setTimeout(() => {
          const currentNotice = rootElement.querySelector('#experimentSaveNotice');
          if (currentNotice) currentNotice.style.display = 'none';
        }, 2500);
      }
      playLabSound('drop');
      return;
    }

    // --- Modal de Bitácora Retro ---
    if (action === 'open-modal-typewriter-log') {
      store.openLabModal('typewriter_log');
      return;
    }

    // --- Máquina de Escribir: Probar Sonido Tecla ---
    if (action === 'test-typewriter-sound') {
      playLabSound('typewriter');
      return;
    }

    // --- Generar Ficha de Bitácora ---
    if (action === 'generate-typewriter-card') {
      const ta = rootElement.querySelector('#typewriterTextInput');
      const textVal = ta ? ta.value.trim() : '';
      if (!textVal) return;
      const checkedBoxes = Array.from(rootElement.querySelectorAll('.tw-rxn-check:checked'));
      const reactionIds = checkedBoxes.map((cb) => cb.value);
      const reactionEquations = checkedBoxes.map((cb) => cb.getAttribute('data-eq') || '');

      store.addTypewriterCard({
        title: `Nota de Laboratorio #${Date.now().toString().slice(-4)}`,
        text: textVal,
        reactionIds,
        reactionEquations
      });
      const freshTa = rootElement.querySelector('#typewriterTextInput');
      if (freshTa) freshTa.value = '';
      playLabSound('typewriter');
      return;
    }

    // --- Eliminar Ficha de Bitácora ---
    if (action === 'delete-typewriter-card') {
      const cardId = actionBtn.getAttribute('data-card-id');
      if (cardId) store.removeTypewriterCard(cardId);
      return;
    }

    // --- Guardar Bitácora Completa ---
    if (action === 'save-typewriter-log') {
      if (!requireAuthForSave('Inicia sesión o regístrate para guardar tu bitácora y experimentos en la base de datos.')) return;
      store.saveActiveExperiment();
      const notif = rootElement.querySelector('#twSaveNotification');
      if (notif) {
        notif.style.display = 'inline-block';
        setTimeout(() => {
          const currentNotif = rootElement.querySelector('#twSaveNotification');
          if (currentNotif) currentNotif.style.display = 'none';
        }, 2500);
      }
      playLabSound('typewriter');
      return;
    }

    // --- Abrir Modal de Desglose y Consulta IA desde Registro de Reacciones ---
    if (action === 'open-reaction-detail') {
      const rxnIdx = Number(actionBtn.getAttribute('data-reaction-index'));
      const rxnId = actionBtn.getAttribute('data-reaction-id');
      store.openReactionDetail(Number.isFinite(rxnIdx) ? rxnIdx : rxnId);
      return;
    }

    if (action === 'open-ai-tutor-direct') {
      playLabSound('modal_open');
      store.openAiTutorDirect();
      return;
    }

    // --- Píldoras Rápidas de Pregunta IA ---
    if (action === 'ask-ai-prompt') {
      const promptText = actionBtn.getAttribute('data-prompt');
      if (promptText) {
        sendAiTutorQuestion(store, rootElement, promptText);
      }
      return;
    }

    // --- Enviar Pregunta Libre al Tutor IA ---
    if (action === 'send-ai-question') {
      const inp = rootElement.querySelector('#aiQuestionInput');
      const question = inp ? inp.value.trim() : '';
      if (question) {
        inp.value = '';
        sendAiTutorQuestion(store, rootElement, question);
      }
      return;
    }

    if (action === 'open-modal-periodic-table') {
      playLabSound('modal_open');
      store.openLabModal('periodic_table');
    } else if (action === 'open-modal-synthesizer') {
      playLabSound('modal_open');
      store.openLabModal('synthesizer');
    } else if (action === 'open-modal-guided') {
      playLabSound('modal_open');
      store.openLabModal('guided_experiments');
    } else if (action === 'close-modal') {
      playLabSound('modal_close');
      store.closeLabModal();
    } else if (action === 'select-pt-element') {
      const elId = actionBtn.getAttribute('data-element-id');
      if (elId) store.selectPeriodicElement(elId);
    } else if (action === 'set-pt-modal-state-filter') {
      playLabSound('tab');
      const st = actionBtn.getAttribute('data-state') || 'all';
      store.setPtModalStateFilter(st);
    } else if (action === 'pt-add-beaker') {
      if (isVesselShattered()) {
        floatText('Espera al vaso nuevo...', { color: '#FFEE00', size: 15, kind: 'warning' });
        return;
      }
      const elId = actionBtn.getAttribute('data-element-id');
      if (elId) {
        const res = store.addPeriodicElementToBeaker(elId, catalogRepo);
        if (res?.ok) {
          const sub = catalogRepo.getSubstanceById(elId);
          if (sub) {
            spawnPourParticles(sub, 10, 600, 190, 220);
            floatText(`+${sub.formula || elId}`, {
              color: sub.color || sub.appearanceHex || '#F5D033',
              size: 15,
              kind: 'dose'
            });
          }
          haptic('dose');
          const curVessel = store.getState().lab.vessels[store.getState().lab.activeVesselId];
          if (curVessel && (curVessel.components.length >= 2 || ((curVessel.temperatureC ?? 20) >= 34 && curVessel.components.length >= 1))) {
            const rxnRes = store.runVesselReaction({ trigger: 'auto_add', stirrerActive: store.getState().lab.stirrerActive }, catalogRepo);
            if (rxnRes?.evaluationResult?.executed) {
              const isExp = Boolean(rxnRes.evaluationResult.execution?.explosion || rxnRes.evaluationResult.outcomeType === 'explosion');
              fireReactionFx(rxnRes.evaluationResult, isExp ? 'explosion' : rxnRes.evaluationResult.outcomeType);
            }
          }
        }
      }
    } else if (action === 'pt-send-synth') {
      const elId = actionBtn.getAttribute('data-element-id');
      if (elId) store.sendPeriodicElementToSynth(elId);
    } else if (action === 'add-synth-element') {
      const sym = actionBtn.getAttribute('data-symbol');
      if (sym) store.addSynthSlot(sym);
    } else if (action === 'synth-slot-minus') {
      const sym = actionBtn.getAttribute('data-symbol');
      if (sym) store.updateSynthSlotCount(sym, -1);
    } else if (action === 'synth-slot-plus') {
      const sym = actionBtn.getAttribute('data-symbol');
      if (sym) store.updateSynthSlotCount(sym, 1);
    } else if (action === 'remove-synth-slot') {
      const sym = actionBtn.getAttribute('data-symbol');
      if (sym) store.removeSynthSlot(sym);
    } else if (action === 'clear-synth-slots') {
      store.clearSynthSlots();
    } else if (action === 'load-synth-preset') {
      const preset = actionBtn.getAttribute('data-preset');
      if (preset) store.loadSynthPreset(preset);
    } else if (action === 'synth-and-add') {
      if (isVesselShattered()) {
        floatText('Espera al vaso nuevo...', { color: '#FFEE00', size: 15, kind: 'warning' });
        return;
      }
      playLabSound('synth');
      const synthRes = store.synthesizeCompound({ addToBeaker: true }, catalogRepo);
      if (synthRes?.ok && synthRes.compound) {
        spawnPourParticles(synthRes.compound, 10, 600, 190, 220);
        floatText(`+${synthRes.compound.formula || synthRes.compound.name}`, {
          color: synthRes.compound.color || '#00F0FF',
          size: 15,
          kind: 'dose'
        });
        haptic('dose');
        const curVessel = store.getState().lab.vessels[store.getState().lab.activeVesselId];
        if (curVessel && (curVessel.components.length >= 2 || ((curVessel.temperatureC ?? 20) >= 34 && curVessel.components.length >= 1))) {
          const rxnRes = store.runVesselReaction({ trigger: 'auto_add', stirrerActive: store.getState().lab.stirrerActive }, catalogRepo);
          if (rxnRes?.evaluationResult?.executed) {
            const isExp = Boolean(rxnRes.evaluationResult.execution?.explosion || rxnRes.evaluationResult.outcomeType === 'explosion');
            fireReactionFx(rxnRes.evaluationResult, isExp ? 'explosion' : rxnRes.evaluationResult.outcomeType);
          }
        }
      }
    } else if (action === 'synth-save-only') {
      playLabSound('synth');
      store.synthesizeCompound({ saveOnly: true }, catalogRepo);
    } else if (action === 'exp-book-page') {
      playLabSound('page_flip');
      const page = actionBtn.getAttribute('data-page');
      store.setExperimentsBookPage(page);
    } else if (action === 'inspect-guided-experiment') {
      playLabSound('click');
      const expId = actionBtn.getAttribute('data-exp-id');
      if (expId) store.toggleInspectGuidedExperiment(expId);
    } else if (action === 'load-guided-experiment') {
      playLabSound('click');
      const expId = actionBtn.getAttribute('data-exp-id');
      if (expId) {
        cancelBeakerRestore();
        updateCanvasLabState({
          precipitates: [],
          surfaceDarters: [],
          columnEffect: null,
          beakerCracked: false,
          vesselDamageLevel: 0,
          dissolveProgressById: {},
          replaceBannerUntil: 0
        });
        const expRes = store.loadGuidedExperiment(expId, catalogRepo);
        const evalRes = expRes?.reactionResult?.evaluationResult;
        if (evalRes?.executed) {
          const isExplosion = Boolean(evalRes.execution?.explosion || evalRes.outcomeType === 'explosion');
          const outcome = isExplosion ? 'explosion' : evalRes.outcomeType;
          fireReactionFx(evalRes, outcome);
        }
      }
    } else if (action === 'toggle-audio') {
      toggleAudio();
      render();
    } else if (action === 'toggle-bgm') {
      toggleLabBgm();
      render();
    } else if (action === 'set-dose') {
      playLabSound('dose');
      const rawVal = actionBtn.getAttribute('data-val');
      const mode = actionBtn.getAttribute('data-mode') || (rawVal === 'fill' ? 'fill' : 'std');
      store.setDose(rawVal === 'fill' ? 100 : (Number(rawVal) || 10), mode);
    } else if (action === 'switch-lab-category') {
      playLabSound('tab');
      const cat = actionBtn.getAttribute('data-cat') || 'acidos';
      store.setLabCategory(cat);
    } else if (action === 'clear-chem-search') {
      store.setChemSearchQuery('');
    } else if (action === 'quick-add-chem') {
      if (didContinuousChemHold) {
        didContinuousChemHold = false;
        return;
      }
      const chemId = actionBtn.getAttribute('data-chem-id');
      if (chemId) {
        addSingleChemDose(chemId, true);
      }
    } else if (action === 'quick-water') {
      if (isVesselShattered()) {
        floatText('Espera al vaso nuevo...', { color: '#FFEE00', size: 15, kind: 'warning' });
        return;
      }
      const addRes = store.addSubstanceToVessel({ substanceId: 'h2o', amount: 50, unit: 'mL' }, catalogRepo);
      if (addRes?.ok) {
        playLabSound('drop');
        const sub = catalogRepo.getSubstanceById('h2o');
        if (sub) {
          spawnPourParticles(sub, 50, 600, 190, 220);
        }
        floatText('+50 mL', { color: '#8AB8CE', size: 15, kind: 'dose' });
        const curV = store.getState().lab.vessels[store.getState().lab.activeVesselId];
        if (curV && curV.components.length >= 2) {
          const rxnRes = store.runVesselReaction({ trigger: 'auto_add', stirrerActive: store.getState().lab.stirrerActive }, catalogRepo);
          if (rxnRes?.evaluationResult?.executed) {
            const isExp = Boolean(rxnRes.evaluationResult.execution?.explosion || rxnRes.evaluationResult.outcomeType === 'explosion');
            fireReactionFx(rxnRes.evaluationResult, isExp ? 'explosion' : rxnRes.evaluationResult.outcomeType);
          }
        }
      }
    } else if (action === 'quick-ignite') {
      if (isVesselShattered()) {
        floatText('Espera al vaso nuevo...', { color: '#FFEE00', size: 15, kind: 'warning' });
        return;
      }
      triggerSparkVisualEffect();
      playLabSound('bunsen_spark', { intensity: 0.9 });
      const res = store.runVesselReaction({ trigger: 'chispa_ignicion', hasSpark: true }, catalogRepo);
      if (res?.evaluationResult?.executed) {
        const isExplosion = Boolean(res.evaluationResult.execution?.explosion || res.evaluationResult.outcomeType === 'explosion');
        const outcome = isExplosion ? 'explosion' : res.evaluationResult.outcomeType;
        fireReactionFx(res.evaluationResult, outcome);
      }
    } else if (action === 'toggle-burner') {
      playLabSound('bunsen_spark');
      store.toggleBurner();
    } else if (action === 'toggle-stirrer') {
      playLabSound('switch');
      store.toggleStirrer();
      if (store.getState().lab.stirrerActive && !isVesselShattered()) {
        const rxnRes = store.runVesselReaction({ trigger: 'agitador', stirrerActive: true }, catalogRepo);
        if (rxnRes?.evaluationResult?.executed) {
          const isExplosion = Boolean(rxnRes.evaluationResult.execution?.explosion || rxnRes.evaluationResult.outcomeType === 'explosion');
          const outcome = isExplosion ? 'explosion' : rxnRes.evaluationResult.outcomeType;
          fireReactionFx(rxnRes.evaluationResult, outcome);
        }
      }
    } else if (action === 'toggle-flame-test') {
      playLabSound('salt_flame');
      store.toggleFlameTest();
    } else if (action === 'clear-beaker') {
      clearCanvasVesselParticles();
      store.clearVessel();
      playLabSound('empty');
      updateCanvasLabState({ clearParticles: true, contents: [], precipitates: [], surfaceDarters: [], columnEffect: null, beakerCracked: false, vesselDamageLevel: 0, dissolveProgressById: {}, totalVolume: 0, totalSolidMass: 0, totalGasVolume: 0 });
    } else if (action === 'clear-reaction-log') {
      store.clearReactionLog();
    } else if (action === 'clock-reset') {
      store.resetVirtualClockTime();
    }
  }

  // Delegación de cambios en inputs en vivo
  rootElement.addEventListener('input', (event) => {
    const target = event.target;
    if (!target) return;

    if (target.id === 'session-note-input') {
      store.updateSessionNote(target.value);
    } else if (target.id === 'cfg-sfx-volume') {
      const vol = Math.min(100, Math.max(0, Math.round(Number(target.value) || 0)));
      setSfxVolume(vol);
      const badge = rootElement.querySelector('#cfg-sfx-volume-val');
      if (badge) badge.textContent = `${vol}%`;
    } else if (target.id === 'cfg-bgm-volume') {
      const vol = Math.min(100, Math.max(0, Math.round(Number(target.value) || 0)));
      setBgmVolume(vol);
      const badge = rootElement.querySelector('#cfg-bgm-volume-val');
      if (badge) badge.textContent = `${vol}%`;
    } else if (target.id === 'aiQuestionInput') {
      const hasText = target.value.trim().length > 0;
      const headerSprite = rootElement.querySelector('#reactionDetailModal .ai-modal-tutor-sprite');
      const moodPill = rootElement.querySelector('#aiModalMoodPill');
      if (hasText) {
        setSpriteFramePose(headerSprite, 6, 'idle');
        if (moodPill) moodPill.textContent = '✏️ ESCUCHANDO TU PREGUNTA...';
      } else {
        const tutorState = resolveTutorSpriteForState(store.getState().lab);
        setSpriteFramePose(headerSprite, tutorState.spriteId, 'idle');
        if (moodPill) moodPill.textContent = `💬 ${tutorState.moodLabel}`;
      }
    } else if (target.id === 'parallax-slider') {
      store.updateLabPreview({ parallaxOffset: Number(target.value) });
    } else if (target.id === 'catalog-search-input') {
      store.updateCatalogUi({ searchQuery: target.value });
    } else if (target.id === 'lab-experiment-name-input' || target.id === 'input-experiment-name') {
      store.setExperimentName(target.value);
    } else if (target.id === 'typewriterTextInput') {
      playLabSound('typewriter');
    } else if (target.id === 'lab-amount-input') {
      store.updateDosingDraft({ amountInput: target.value }, catalogRepo);
    } else if (target.id === 'saved-search-input') {
      store.setSavedSearchQuery(target.value);
    } else if (target.id === 'synthElemSearch') {
      store.setSynthSearchQuery(target.value);
    } else if (target.id === 'chemSearchInput') {
      store.setChemSearchQuery(target.value);
    } else if (target.id === 'heaterSlider') {
      let val = parseFloat(target.value);
      if (!Number.isNaN(val)) {
        const DETENTS = [0, 25, 100];
        let matchedDetent = null;
        for (const d of DETENTS) {
          if (Math.abs(val - d) <= 0.8) {
            matchedDetent = d;
            val = d;
            target.value = String(d);
            break;
          }
        }
        const bucket = Math.floor(val / 10);
        if (bucket !== lastHeaterBucket) {
          lastHeaterBucket = bucket;
          playLabSound('dial');
          haptic('tick');
        }
        if (matchedDetent !== null && matchedDetent !== lastDetent) {
          lastDetent = matchedDetent;
          playLabSound('clink', { intensity: 0.4 });
          haptic('detent');
        } else if (matchedDetent === null) {
          lastDetent = null;
        }
        const numInput = rootElement.querySelector('#heaterNumberInput');
        if (numInput) numInput.value = String(val);
        store.updateHeaterTarget(val);
      }
    } else if (target.id === 'heaterNumberInput') {
      const raw = target.value.trim();
      if (raw !== '' && raw !== '-') {
        const val = parseFloat(raw);
        if (Number.isFinite(val)) {
          store.updateHeaterTarget(val);
        }
      }
    }
  }, listenerOpts);

  // Delegación de cambios en selectores del catálogo y del laboratorio
  rootElement.addEventListener('change', (event) => {
    const target = event.target;
    if (!target) return;

    if (target.id === 'ptModalCategorySelect') {
      playLabSound('tab');
      store.setPtModalCategoryFilter(target.value);
    } else if (target.id === 'heaterNumberInput') {
      const val = parseFloat(target.value);
      if (Number.isFinite(val)) {
        store.updateHeaterTarget(val);
        checkThermalAutoReaction();
      }
    } else if (target.id === 'quickIndicatorSelect') {
      store.setQuickIndicator(target.value);
    } else if (target.id === 'catalog-category-select') {
      store.updateCatalogUi({ categoryFilter: target.value });
    } else if (target.id === 'catalog-verification-select') {
      store.updateCatalogUi({ verificationFilter: target.value });
    } else if (target.id === 'lab-substance-select') {
      store.updateDosingDraft({ substanceId: target.value }, catalogRepo);
    } else if (target.id === 'lab-presentation-select') {
      store.updateDosingDraft({ presentationId: target.value }, catalogRepo);
    } else if (target.id === 'lab-unit-select') {
      store.updateDosingDraft({ unit: target.value }, catalogRepo);
    } else if (target.id === 'saved-file-input') {
      const file = target.files && target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          store.importSavedExperiments(e.target.result);
        };
        reader.readAsText(file);
      }
    }
  }, listenerOpts);

  // Envío de formularios (Configuración, Login y Registro)
  rootElement.addEventListener('submit', async (event) => {
    const loginForm = event.target.closest('#auth-login-form');
    if (loginForm) {
      event.preventDefault();
      const fd = new FormData(loginForm);
      const username = String(fd.get('username') || fd.get('email') || '').trim();
      const password = String(fd.get('password') || '');
      const res = await apiClient.loginUser({ username, password });
      if (!res.ok) {
        store.setAuthError(res.message || 'Usuario o contraseña incorrectos.');
        return;
      }
      playLabSound('login_success');
      floatText('¡ACCESO CONCEDIDO!', { color: '#74B743', size: 16 });
      store.setAuthUser(
        res.user,
        res.token,
        `Bienvenido, ${res.user.nombre}. Ya puedes guardar tus experimentos y bitácora en la base de datos.`
      );
      const expsRes = await apiClient.getUserExperiments();
      if (expsRes.ok && Array.isArray(expsRes.data)) {
        store.syncUserExperimentsFromDb(expsRes.data);
      }
      return;
    }

    const regForm = event.target.closest('#auth-register-form');
    if (regForm) {
      event.preventDefault();
      const fd = new FormData(regForm);
      const username = String(fd.get('username') || fd.get('nombre') || '').trim();
      const password = String(fd.get('password') || '');
      const rol = String(fd.get('rol') || 'estudiante').trim();
      const res = await apiClient.registerUser({ username, nombre: username, password, rol });
      if (!res.ok) {
        store.setAuthError(res.message || 'No se pudo crear la cuenta.');
        return;
      }
      playLabSound('login_success');
      floatText('¡CUENTA CREADA!', { color: '#74B743', size: 16 });
      store.setAuthUser(
        res.user,
        res.token,
        `¡Cuenta registrada en la base de datos! Bienvenido, ${res.user.nombre}.`
      );
      const expsRes = await apiClient.getUserExperiments();
      if (expsRes.ok && Array.isArray(expsRes.data)) {
        store.syncUserExperimentsFromDb(expsRes.data);
      }
      return;
    }

    const form = event.target.closest('#settings-form');
    if (!form) return;
    event.preventDefault();

    const formData = new FormData(form);
    const sfxEl = form.querySelector('#cfg-sfx-volume');
    const bgmEl = form.querySelector('#cfg-bgm-volume');
    store.updateSettings({
      gameTitle: formData.get('gameTitle'),
      language: formData.get('language'),
      visualQuality: formData.get('visualQuality'),
      sfxVolume: sfxEl ? Number(sfxEl.value) : store.getState().settings.sfxVolume,
      bgmVolume: bgmEl ? Number(bgmEl.value) : store.getState().settings.bgmVolume,
      crtScanlines: form.querySelector('#cfg-crt')?.checked ?? true,
      chromaticAberration: form.querySelector('#cfg-aberration')?.checked ?? true,
      halftoneTexture: form.querySelector('#cfg-halftone')?.checked ?? true,
      reducedMotion: form.querySelector('#cfg-reduced-motion')?.checked ?? false,
      showPhaseBadges: form.querySelector('#cfg-phase-badges')?.checked ?? false
    });
  }, listenerOpts);

  rootElement.addEventListener('change', (event) => {
    const target = event.target;
    if (!target) return;
    if (target.id === 'cfg-sfx-volume') {
      store.updateSettings({ sfxVolume: Number(target.value) });
    } else if (target.id === 'cfg-bgm-volume') {
      store.updateSettings({ bgmVolume: Number(target.value) });
    }
  }, listenerOpts);

  // --- Dispensador de Agua (Hold to Pour) y Drenaje (Hold to Drain) ---
  function startWaterTapPour() {
    if (waterTapInterval) return;
    const pourStep = () => {
      const st = store.getState();
      const activeVessel = st.lab.vessels[st.lab.activeVesselId] || Object.values(st.lab.vessels)[0];
      const remainingMl = activeVessel
        ? Math.max(0, (activeVessel.maxCapacityMl || 250) - (activeVessel.currentVolumeMl || 0))
        : 250;
      if (remainingMl <= 0.05) {
        stopWaterTapPour();
        const badge = rootElement.querySelector('#waterTapStatusBadge');
        if (badge) badge.textContent = 'Recipiente lleno';
        return;
      }
      const speedMlPerSec = st.lab.waterFlowSpeed || 10;
      const stepMl = Math.min(Number((speedMlPerSec * 0.1).toFixed(2)), Number(remainingMl.toFixed(2)));
      store.addSubstanceToVessel({
        substanceId: 'h2o',
        amount: stepMl,
        unit: 'mL'
      }, catalogRepo);
      const stAfter = store.getState();
      const vAfter = stAfter.lab.vessels[stAfter.lab.activeVesselId] || Object.values(stAfter.lab.vessels)[0];
      const fillAfter = vAfter ? Math.min(1, (vAfter.currentVolumeMl || 0) / (vAfter.maxCapacityMl || 250)) : 0;
      setLoopRate('pour', 0.92 + fillAfter * 0.25);
      pourStepCount += 1;
      if (pourStepCount % 3 === 1) {
        haptic('pour');
      }
      const sub = catalogRepo.getSubstanceById('h2o');
      if (sub) {
        spawnPourParticles(sub, stepMl, 600, 190, 220);
      }
      const badge = rootElement.querySelector('#waterTapStatusBadge');
      if (badge) badge.textContent = `Vertiendo (${speedMlPerSec} mL/s)...`;
    };
    const st0 = store.getState();
    const v0 = st0.lab.vessels[st0.lab.activeVesselId] || Object.values(st0.lab.vessels)[0];
    const fill0 = v0 ? Math.min(1, (v0.currentVolumeMl || 0) / (v0.maxCapacityMl || 250)) : 0;
    pourStepCount = 0;
    if (!startLoop('pour', { rate: 0.92 + fill0 * 0.25 })) {
      playLabSound('drop');
    }
    const wbStart = rootElement.querySelector('#btn-hold-water-tap');
    if (wbStart) wbStart.classList.add('is-held');
    pourStep();
    if (!waterTapInterval) {
      waterTapInterval = setInterval(pourStep, 100);
    }
  }

  function stopWaterTapPour() {
    stopLoop('pour');
    const wbStop = rootElement.querySelector('#btn-hold-water-tap');
    if (wbStop) wbStop.classList.remove('is-held');
    if (waterTapInterval) {
      clearInterval(waterTapInterval);
      waterTapInterval = null;
      const badge = rootElement.querySelector('#waterTapStatusBadge');
      if (badge) badge.textContent = 'Listo (H₂O Destilada)';
    }
  }

  function startDrainTapHold() {
    if (drainTapInterval) return;
    const dbStart = rootElement.querySelector('#btn-hold-drain-tap');
    if (dbStart) dbStart.classList.add('is-held');
    store.partialDrainVessel(null, 0.15);
    playLabSound('drop');
    drainTapInterval = setInterval(() => {
      store.partialDrainVessel(null, 0.15);
    }, 180);
  }

  function stopDrainTapHold() {
    const dbStop = rootElement.querySelector('#btn-hold-drain-tap');
    if (dbStop) dbStop.classList.remove('is-held');
    if (drainTapInterval) {
      clearInterval(drainTapInterval);
      drainTapInterval = null;
    }
  }

  let lastHoveredControl = null;
  rootElement.addEventListener('mouseover', (e) => {
    if (isTestContext) return;
    const ctrl = e.target?.closest?.('.nav-btn, .cat-tab, .dose-btn, .bench-vessel-pill, .chem-card, .lab-top-cmd-btn');
    if (!ctrl || ctrl.disabled || ctrl === lastHoveredControl) return;
    lastHoveredControl = ctrl;
    playLabSound('hover');
  }, listenerOpts);

  rootElement.addEventListener('mouseout', (e) => {
    if (lastHoveredControl && (!e.relatedTarget || !lastHoveredControl.contains(e.relatedTarget))) {
      lastHoveredControl = null;
    }
  }, listenerOpts);

  rootElement.addEventListener('pointerdown', (e) => {
    const ctrl = e.target?.closest?.('.btn, .chem-card, .dose-btn, .cat-tab, .nav-btn');
    if (ctrl && !ctrl.disabled) {
      initAudio();
      if (!isTestContext && !e.target?.closest?.('#btn-toggle-bgm, #btn-gate-toggle-bgm')) {
        ensureLoginBgm(syncBgmButtonsDom);
      }
      haptic('tap');
    } else if (!isTestContext) {
      initAudio();
      ensureLoginBgm(syncBgmButtonsDom);
    }
  }, listenerOpts);

  rootElement.addEventListener('mousedown', (e) => {
    didContinuousChemHold = false;
    if (e.target && e.target.matches && e.target.matches('input[type="range"]')) {
      isDraggingRangeSlider = true;
    }
    const waterBtn = e.target.closest('#btn-hold-water-tap');
    if (waterBtn && !waterBtn.disabled) {
      startWaterTapPour();
      return;
    }
    const drainBtn = e.target.closest('#btn-hold-drain-tap');
    if (drainBtn && !drainBtn.disabled) {
      startDrainTapHold();
      return;
    }
    const chemBtn = e.target.closest('[data-action="quick-add-chem"]');
    if (chemBtn && !chemBtn.disabled) {
      startContinuousChemHold(chemBtn.getAttribute('data-chem-id'), chemBtn);
    }
  }, listenerOpts);

  rootElement.addEventListener('touchstart', (e) => {
    didContinuousChemHold = false;
    if (e.target && e.target.matches && e.target.matches('input[type="range"]')) {
      isDraggingRangeSlider = true;
    }
    const waterBtn = e.target.closest('#btn-hold-water-tap');
    if (waterBtn && !waterBtn.disabled) {
      e.preventDefault();
      startWaterTapPour();
      return;
    }
    const drainBtn = e.target.closest('#btn-hold-drain-tap');
    if (drainBtn && !drainBtn.disabled) {
      e.preventDefault();
      startDrainTapHold();
      return;
    }
    const chemBtn = e.target.closest('[data-action="quick-add-chem"]');
    if (chemBtn && !chemBtn.disabled) {
      startContinuousChemHold(chemBtn.getAttribute('data-chem-id'), chemBtn);
    }
  }, lifecycleController ? { passive: false, signal: lifecycleController.signal } : { passive: false });

  rootElement.addEventListener('touchmove', () => {
    if (chemHoldDelayTimer) {
      clearTimeout(chemHoldDelayTimer);
      chemHoldDelayTimer = null;
    }
  }, listenerOpts);

  // --- Drag & Drop para Fichas de Bitácora Retro ---
  let draggedTwCardId = null;
  rootElement.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.retro-typewriter-card');
    if (card) {
      draggedTwCardId = card.getAttribute('data-card-id');
      card.style.opacity = '0.5';
    }
  }, listenerOpts);

  rootElement.addEventListener('dragend', (e) => {
    const card = e.target.closest('.retro-typewriter-card');
    if (card) card.style.opacity = '1';
    draggedTwCardId = null;
  }, listenerOpts);

  rootElement.addEventListener('dragover', (e) => {
    if (e.target.closest('#typewriterDropZone')) {
      e.preventDefault();
    }
  }, listenerOpts);

  rootElement.addEventListener('drop', (e) => {
    const dropZone = e.target.closest('#typewriterDropZone');
    if (dropZone && draggedTwCardId) {
      e.preventDefault();
      const targetCard = e.target.closest('.retro-typewriter-card');
      const targetId = targetCard ? targetCard.getAttribute('data-card-id') : null;
      if (targetId && targetId !== draggedTwCardId) {
        store.reorderTypewriterCards(draggedTwCardId, targetId);
      }
      draggedTwCardId = null;
    }
  }, listenerOpts);

  let onGlobalPointerUp = null;
  let onGlobalVisibilityChange = null;
  // Atajos de teclado (Alt+1..7 y Escape para cerrar modales/instrumentos/plugins/errores)
  let onKeydown = null;
  let onHashChange = null;
  if (typeof window !== 'undefined') {
    onGlobalPointerUp = () => {
      stopWaterTapPour();
      stopDrainTapHold();
      stopContinuousChemHold();
      if (isDraggingRangeSlider) {
        isDraggingRangeSlider = false;
        render();
        checkThermalAutoReaction();
      }
    };
    window.addEventListener('mouseup', onGlobalPointerUp);
    window.addEventListener('touchend', onGlobalPointerUp);
    window.addEventListener('pointercancel', onGlobalPointerUp);
    window.addEventListener('blur', onGlobalPointerUp);
    if (typeof document !== 'undefined') {
      onGlobalVisibilityChange = () => {
        if (document.hidden) {
          onGlobalPointerUp();
        }
      };
      document.addEventListener('visibilitychange', onGlobalVisibilityChange);
    }

    onKeydown = (event) => {
      if (!isTestContext) {
        initAudio();
        ensureLoginBgm(syncBgmButtonsDom);
      }
      if (event.key === 'Enter' && event.target && event.target.id === 'aiQuestionInput') {
        event.preventDefault();
        const question = event.target.value.trim();
        if (question) {
          event.target.value = '';
          sendAiTutorQuestion(store, rootElement, question);
        }
        return;
      }
      if (event.key === 'Escape') {
        const state = store.getState();
        if (state.auth?.modalOpen) {
          store.closeAuthModal();
          return;
        }
        if (state.activeError) {
          store.clearError();
          return;
        }
        if (state.lab?.activeModal) {
          store.closeLabModal();
          return;
        }
        if (state.pluginsUi?.activePluginId) {
          store.closePlugin();
          return;
        }
        if (state.lab?.activeInstrumentId) {
          store.closeInstrument();
          return;
        }
        if (state.catalogUi?.selectedSubstanceId) {
          store.updateCatalogUi({ selectedSubstanceId: null });
          return;
        }
        return;
      }

      if (!event.altKey || event.ctrlKey || event.metaKey) return;
      if (isGateLocked(store.getState())) return;
      const num = Number(event.key);
      if (num >= 1 && num <= ROUTES.length) {
        event.preventDefault();
        const route = ROUTES[num - 1];
        store.navigate(route.id);
      }
    };
    window.addEventListener('keydown', onKeydown);

    // Sincronización con hash inicial solo si el usuario tiene acceso
    const syncHashRoute = () => {
      if (isGateLocked(store.getState())) {
        render();
        return;
      }
      const nextHash = window.location.hash.replace(/^#/, '').trim().toLowerCase();
      if (nextHash && ROUTES.some((r) => r.id === nextHash)) {
        store.navigate(nextHash);
      }
    };
    onHashChange = syncHashRoute;
    window.addEventListener('hashchange', onHashChange);
    syncHashRoute();
  }

  const unsubscribeStore = store.subscribe(render);
  const unsubscribeCatalog = catalogRepo.subscribe(render);
  const pluginBus = store.getPluginManager().getEventBus();
  const unsubPluginExit = pluginBus.on('plugin:exit', () => {
    store.closePlugin();
  });
  const unsubPedagogyNav = pluginBus.on('pedagogy:navigate', (detail = {}) => {
    const targetPlugin = detail.pluginId;
    const targetRoute = detail.route || (targetPlugin ? 'tools' : 'lab');
    if (targetPlugin && targetRoute === 'tools') {
      store.closePlugin();
      store.navigate('tools');
      store.selectPlugin(targetPlugin);
    } else {
      store.closePlugin();
      store.navigate(targetRoute);
      if (targetRoute === 'lab' && detail.openGuidedModal) {
        store.openLabModal('guided_experiments');
      } else if (targetRoute === 'lab' && targetPlugin === 'periodic_table_explorer') {
        store.openLabModal('periodic_table');
      }
    }
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', `#${targetRoute}`);
    }
  });
  const unsubArcadeWon = pluginBus.on('arcade:game_won', (detail = {}) => {
    if (isTestContext || !store.getState().auth?.user) return;
    const finalScore = Math.max(0, Math.min(500, Number(detail.finalScore ?? 500)));
    apiClient.recordPedagogyAttempt({
      actividad_codigo: 'act_arcade_balanceo',
      modulo_codigo: 'mod_02_estequiometria',
      puntaje_obtenido: finalScore,
      puntaje_maximo: 500,
      retroalimentacion: `Reto Arcade completado con ${finalScore}/500 pts balanceando ecuaciones por conservación de átomos.`
    }).catch(() => {});
  });
  const unsubSaltEval = pluginBus.on('salt:deduction_evaluated', (detail = {}) => {
    if (isTestContext || !store.getState().auth?.user) return;
    const ok = Boolean(detail.isCorrect);
    apiClient.recordPedagogyAttempt({
      actividad_codigo: 'act_reto_sales',
      modulo_codigo: 'mod_03_acido_base_analisis',
      puntaje_obtenido: ok ? 100 : 40,
      puntaje_maximo: 100,
      aprobado: ok,
      retroalimentacion: detail.feedback?.feedbackEs || (ok ? 'Identificación cualitativa correcta.' : 'Deducción parcial; revisa los ensayos diagnósticos.')
    }).catch(() => {});
  });
  render();

  if (!isTestContext) {
    ensureLoginBgm(syncBgmButtonsDom);
  }

  if (!isTestContext && store.getState().auth?.token) {
    hydrateUserFromDatabase();
  }

  const appApi = Object.freeze({
    store,
    catalogRepo,
    render,
    unmount() {
      stopWaterTapPour();
      stopDrainTapHold();
      stopContinuousChemHold();
      stopLoop('pour', 40);
      stopLabBgm();
      clearReactionBannerTimers();
      cancelBeakerRestore();
      setOnExplosionRestoreCallback(null);
      setOnHitstopEnd(null);
      if (lifecycleController) {
        lifecycleController.abort();
      }
      if (typeof window !== 'undefined') {
        if (onKeydown) window.removeEventListener('keydown', onKeydown);
        if (onHashChange) window.removeEventListener('hashchange', onHashChange);
        if (onGlobalPointerUp) {
          window.removeEventListener('mouseup', onGlobalPointerUp);
          window.removeEventListener('touchend', onGlobalPointerUp);
          window.removeEventListener('pointercancel', onGlobalPointerUp);
          window.removeEventListener('blur', onGlobalPointerUp);
        }
      }
      if (typeof document !== 'undefined' && onGlobalVisibilityChange) {
        document.removeEventListener('visibilitychange', onGlobalVisibilityChange);
      }
      if (activeCanvasInstance) {
        activeCanvasInstance.destroy();
        activeCanvasInstance = null;
        persistedLabCanvas = null;
      }
      unsubPluginExit();
      unsubPedagogyNav();
      unsubArcadeWon();
      unsubSaltEval();
      store.closePlugin();
      unsubscribeStore();
      unsubscribeCatalog();
      if (mountedRoots.get(rootElement) === appApi) {
        mountedRoots.delete(rootElement);
      }
    }
  });
  mountedRoots.set(rootElement, appApi);
  return appApi;
}

/**
 * Registra el Service Worker de la PWA de forma segura si el navegador y entorno lo soportan.
 */
export function registerServiceWorker() {
  if (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' ||
     window.location.hostname === 'localhost' ||
     window.location.hostname === '127.0.0.1')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Fallo no crítico de registro (ej. entorno de pruebas local restringido)
      });
    });
  }
}

/**
 * Descarga una cadena como archivo JSON en el navegador.
 * @param {string} filename
 * @param {string} jsonString
 */
function downloadJsonFile(filename, jsonString) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return;
  }
  try {
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch {
    // Entorno sin soporte de descargas directas
  }
}


let activeAiThinkTimer = null;
let activeAiStreamTimer = null;

function isAiModalVisible(rootEl) {
  const modal = rootEl?.querySelector('#reactionDetailModal');
  return Boolean(modal && modal.style.display !== 'none' && rootEl.querySelector('#aiChatBox'));
}

function clearActiveAiAnimations() {
  if (activeAiThinkTimer !== null) {
    clearInterval(activeAiThinkTimer);
    activeAiThinkTimer = null;
  }
  if (activeAiStreamTimer !== null) {
    clearInterval(activeAiStreamTimer);
    activeAiStreamTimer = null;
  }
}

/**
 * Actualiza en sitio la pose (1..50) y el estado de animación ('idle' | 'thinking' | 'speaking') de un frame SVG del Robot Tutor.
 * @param {HTMLElement|null} frameEl
 * @param {number} spriteNum
 * @param {'idle'|'thinking'|'speaking'} mode
 */
function setSpriteFramePose(frameEl, spriteNum, mode = 'idle') {
  if (!frameEl || typeof document === 'undefined') return;
  const poseId = Math.min(50, Math.max(1, Math.round(Number(spriteNum) || 2)));
  frameEl.setAttribute('data-sprite-id', String(poseId));
  frameEl.classList.toggle('is-thinking', mode === 'thinking');
  frameEl.classList.toggle('is-speaking', mode === 'speaking');

  const tmp = document.createElement('div');
  tmp.innerHTML = renderRobotSpriteHtml(poseId, 68);
  const srcImg = tmp.querySelector('image');
  const dstImg = frameEl.querySelector('image');
  if (srcImg && dstImg) {
    const nextX = srcImg.getAttribute('x');
    const nextY = srcImg.getAttribute('y');
    if (nextX !== null) dstImg.setAttribute('x', nextX);
    if (nextY !== null) dstImg.setAttribute('y', nextY);
  }
}

/**
 * Envía una pregunta al Tutor Químico IA con la reacción y el recipiente actual,
 * anima el estado pensando/hablando y alinea el sprite al contenido real de la respuesta.
 * @param {object} store
 * @param {HTMLElement} rootElement
 * @param {string} question
 */
async function sendAiTutorQuestion(store, rootElement, question) {
  const historyBox = rootElement.querySelector('#aiChatBox');
  if (!historyBox) return;

  clearActiveAiAnimations();

  const userDiv = document.createElement('div');
  userDiv.style.cssText = 'align-self:flex-end; background:#8AB8CE; color:#1C1B18; padding:0.4rem 0.65rem; border-radius:4px; border:2px solid #1C1B18; max-width:85%; font-weight:700;';
  userDiv.innerHTML = `<strong>Tú:</strong> ${escapeHtml(question)}`;
  historyBox.appendChild(userDiv);

  const st = store.getState();
  const lab = st.lab || {};
  const activeVessel = lab.vessels?.[lab.activeVesselId] || Object.values(lab.vessels || {})[0] || null;
  const comps = Array.isArray(activeVessel?.components) ? activeVessel.components : [];
  const rxn = lab.activeReactionDetail || {};
  const isGenericFallback = rxn.name === 'Tutoría Química Interactiva';
  const rxnResult = lab.result || {};
  const parsedDeltaH = typeof rxn.deltaH === 'number'
    ? rxn.deltaH
    : (parseFloat(String(rxn.deltaH || '').replace(/[^0-9.-]/g, '')) || 0);

  const reactionContext = {
    vesselName: activeVessel?.nameEs || activeVessel?.shortEs || 'Recipiente activo',
    vesselComponents: comps.map((c) => ({
      id: c.id,
      symbol: c.symbol || c.formula || '',
      formula: c.formula || c.symbol || '',
      name: c.nameEs || c.name || c.formula || '',
      state: c.state || c.phase || '',
      moles: Number(c.moles || 0),
      volumeMl: Number(c.volumeMl || 0)
    })),
    temperatureC: Number.isFinite(Number(activeVessel?.temperatureC)) ? Number(activeVessel.temperatureC) : 25,
    phValue: Number.isFinite(Number(activeVessel?.phValue ?? activeVessel?.ph)) ? Number(activeVessel.phValue ?? activeVessel.ph) : 7,
    equation: isGenericFallback ? (comps.length ? comps.map((c) => c.formula || c.nameEs).join(' + ') : '') : (rxn.equation || rxn.fullEquation || ''),
    netIonic: rxn.netIonic || '',
    name: isGenericFallback ? (comps.length ? 'Mezcla activa en recipiente' : '') : (rxn.titleEs || rxn.name || ''),
    type: rxn.reactionType || rxn.type || rxn.outcomeType || rxnResult.reactionType || '',
    description: rxn.description || rxn.summaryEs || rxn.desc || '',
    observation: rxn.description || rxn.summaryEs || rxn.desc || '',
    deltaH: rxn.thermo?.deltaHkJ ?? rxn.enthalpyKj ?? rxn.deltaHKj ?? parsedDeltaH,
    limitingReactant: rxn.limitingReactant || rxnResult.limitingReactant || '',
    formedProducts: Array.isArray(rxn.formedProducts)
      ? rxn.formedProducts.join(', ')
      : (rxn.formedProducts || (Array.isArray(rxnResult.products) ? rxnResult.products.map((p) => p.formula || p.name || p).join(', ') : '')),
    excessReactants: Array.isArray(rxn.excessReactants) ? rxn.excessReactants.join(', ') : (rxn.excessReactants || '')
  };

  const isTestRunner = typeof window !== 'undefined' &&
    window.location?.pathname &&
    window.location.pathname.includes('tests.html');

  const botDiv = document.createElement('div');
  botDiv.style.cssText = 'align-self:flex-start; background:#F4EFE6; color:#1C1B18; padding:0.5rem 0.7rem; border-radius:4px; border:2px solid #1C1B18; max-width:95%; line-height:1.4; box-shadow:2px 2px 0 #1C1B18; display:flex; align-items:flex-start; gap:0.5rem;';
  historyBox.appendChild(botDiv);
  historyBox.scrollTop = historyBox.scrollHeight;

  const headerSprite = rootElement.querySelector('#reactionDetailModal .ai-modal-tutor-sprite');
  const moodPill = rootElement.querySelector('#aiModalMoodPill');
  const sourceBadge = rootElement.querySelector('#aiTutorSourceBadge');

  if (isTestRunner) {
    const localAnswer = apiClient.generateLocalChemistryExplanation(question, reactionContext);
    const alignedPose = resolveSpriteForAiSpeech(localAnswer, false);
    botDiv.innerHTML = `${renderRobotSpriteHtml(alignedPose, 38)}<div class="ai-msg-content"><strong>🤖 Newt-ON:</strong><br/>${escapeHtml(localAnswer).replace(/\n/g, '<br/>')}</div>`;
    setSpriteFramePose(headerSprite, 50, 'idle');
    if (moodPill) moodPill.textContent = '✅ ¡LISTO!';
    historyBox.scrollTop = historyBox.scrollHeight;
    try {
      const res = await apiClient.askChemistryAiTutor({ question, reactionContext });
      if (res && res.answer && res.answer !== localAnswer) {
        const nextPose = resolveSpriteForAiSpeech(res.answer, false);
        botDiv.innerHTML = `${renderRobotSpriteHtml(nextPose, 38)}<div class="ai-msg-content"><strong>🤖 Newt-ON:</strong><br/>${escapeHtml(res.answer).replace(/\n/g, '<br/>')}</div>`;
      }
    } catch {
      // Mantiene respuesta dinámica local en tests.html
    }
    return;
  }

  // Modo vivo en navegador: animación de pensamiento mientras se consulta la IA con el contexto real
  const thinkPoses = [8, 23, 47, 24, 35];
  let thinkIdx = 0;
  botDiv.innerHTML = `${renderRobotSpriteHtml(thinkPoses[0], 38, 'is-thinking')}<div class="ai-msg-content"><strong>🤖 Newt-ON:</strong><br/><span style="opacity:0.85;">Analizando recipiente y tu pregunta...</span><span class="ai-stream-cursor"></span></div>`;
  const msgSprite = botDiv.querySelector('.ai-robot-sprite-frame');
  setSpriteFramePose(headerSprite, thinkPoses[0], 'thinking');
  if (moodPill) moodPill.textContent = '🧠 ANALIZANDO REACCIÓN Y PREGUNTA...';
  if (sourceBadge) sourceBadge.textContent = 'PROCESANDO...';

  activeAiThinkTimer = setInterval(() => {
    if (!isAiModalVisible(rootElement)) {
      clearActiveAiAnimations();
      return;
    }
    thinkIdx = (thinkIdx + 1) % thinkPoses.length;
    const pose = thinkPoses[thinkIdx];
    setSpriteFramePose(headerSprite, pose, 'thinking');
    setSpriteFramePose(msgSprite, pose, 'thinking');
  }, 280);

  let finalAnswer = '';
  let finalSource = 'local_dynamic_analyzer';
  try {
    const res = await apiClient.askChemistryAiTutor({
      question,
      reactionContext
    });
    if (res && res.answer) {
      finalAnswer = String(res.answer).trim();
      finalSource = String(res.source || finalSource);
    }
  } catch {
    // Fallback dinámico si falla la red
  }

  if (!finalAnswer) {
    finalAnswer = apiClient.generateLocalChemistryExplanation(question, reactionContext);
  }

  if (activeAiThinkTimer !== null) {
    clearInterval(activeAiThinkTimer);
    activeAiThinkTimer = null;
  }

  const activeBox = rootElement.querySelector('#aiChatBox') || historyBox;
  if (!botDiv.parentNode) {
    if (!userDiv.parentNode) activeBox.appendChild(userDiv);
    activeBox.appendChild(botDiv);
  }

  const activeSourceBadge = rootElement.querySelector('#aiTutorSourceBadge');
  if (activeSourceBadge) {
    const isGeminiLive = finalSource.includes('gemini');
    activeSourceBadge.textContent = isGeminiLive ? 'GEMINI IA CONECTADO' : 'ANALIZADOR QUÍMICO IA';
  }

  // Animación de escritura progresiva + sincronización de sprite con lo que dice la IA
  const words = finalAnswer.split(/\s+/).filter(Boolean);
  const reducedMotion = Boolean(store.getState().settings?.reducedMotion);
  const textContainer = botDiv.querySelector('.ai-msg-content');
  const activeHeaderSprite = rootElement.querySelector('#reactionDetailModal .ai-modal-tutor-sprite');
  const activeMoodPill = rootElement.querySelector('#aiModalMoodPill');

  if (reducedMotion || words.length <= 4) {
    const pose = resolveSpriteForAiSpeech(finalAnswer, false);
    setSpriteFramePose(msgSprite, pose, 'idle');
    setSpriteFramePose(activeHeaderSprite, 50, 'idle');
    if (activeMoodPill) activeMoodPill.textContent = '✅ ¡LISTO!';
    if (textContainer) {
      textContainer.innerHTML = `<strong>🤖 Newt-ON:</strong><br/>${escapeHtml(finalAnswer).replace(/\n/g, '<br/>')}`;
    }
    activeBox.scrollTop = activeBox.scrollHeight;
    return;
  }

  let wordIdx = 0;
  let lastAlignedPose = resolveSpriteForAiSpeech(words.slice(0, 6).join(' '), false);
  setSpriteFramePose(msgSprite, lastAlignedPose, 'speaking');
  setSpriteFramePose(activeHeaderSprite, lastAlignedPose, 'speaking');
  if (activeMoodPill) activeMoodPill.textContent = '💬 EXPLICANDO RESULTADOS...';

  activeAiStreamTimer = setInterval(() => {
    if (!isAiModalVisible(rootElement)) {
      clearActiveAiAnimations();
      return;
    }
    const step = words.length > 90 ? 2 : 1;
    wordIdx = Math.min(words.length, wordIdx + step);
    const partial = words.slice(0, wordIdx).join(' ');
    const windowText = words.slice(Math.max(0, wordIdx - 10), wordIdx).join(' ');
    const alignedPose = resolveSpriteForAiSpeech(windowText, false);
    if (alignedPose !== lastAlignedPose) {
      lastAlignedPose = alignedPose;
      setSpriteFramePose(msgSprite, alignedPose, 'speaking');
      setSpriteFramePose(activeHeaderSprite, alignedPose, 'speaking');
    }
    if (wordIdx % 9 === 0) {
      playLabSound('typewriter');
    }

    const done = wordIdx >= words.length;
    if (textContainer) {
      textContainer.innerHTML = `<strong>🤖 Newt-ON:</strong><br/>${escapeHtml(partial).replace(/\n/g, '<br/>')}${done ? '' : '<span class="ai-stream-cursor"></span>'}`;
    }
    activeBox.scrollTop = activeBox.scrollHeight;

    if (done) {
      clearInterval(activeAiStreamTimer);
      activeAiStreamTimer = null;
      const finalMsgPose = resolveSpriteForAiSpeech(finalAnswer, false);
      setSpriteFramePose(msgSprite, finalMsgPose, 'idle');
      setSpriteFramePose(activeHeaderSprite, resolveSpriteForAiSpeech(finalAnswer, true), 'idle');
      if (activeMoodPill) activeMoodPill.textContent = '✅ ¡LISTO!';
    }
  }, 34);
}

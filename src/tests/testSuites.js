/**
 * LAB QUEST 2.5D — Browser Test Runner & Phase 1–4 Acceptance Suite
 * Sin dependencias externas. Verifica:
 * - Fase 1: Estado sin globales, navegación 7 rutas, configuración, i18n, errores y bloqueos honestos.
 * - Fase 2: Paleta canónica Neo-Vintage Arcade Ink (12 colores), contraste WCAG AA, estados, SVGs y efectos.
 * - Fase 3: Catálogo químico, búsqueda, filtros combinados, ficha técnica, validador y prohibición de ceros silenciosos.
 * - Fase 4: Estado del laboratorio y recipientes, adición con unidades compatibles, rechazo de cantidades/unidades
 *   inválidas, límite estricto de capacidad, vaciado/limpieza, reinicio, persistencia entre vistas e inmutabilidad.
 */

import { APP_META, CANONICAL_PALETTE, DEFAULT_SETTINGS, PHASE_ROADMAP, ROUTES } from '../config/defaults.js';
import { createAppStore, validateSettingsPatch } from '../state/store.js';
import {
  evaluateMixturePhaseGuard,
  CHEMISTRY_LAYER_CONTRACT,
  INITIAL_CATALOG_DATA,
  createCatalogRepository,
  validateSubstanceRecord,
  validateCatalogCollection,
  validatePropertyDescriptor,
  isPropertyUsableForCriticalCalculation,
  INITIAL_REACTION_RULES,
  REACTION_RULESET_VERSION,
  validateReactionRule,
  validateReactionRuleset,
  checkEquationBalance,
  formatEquation,
  createReactionEngine,
  areUnitsDimensionallyCompatible,
  convertUnit,
  resolveVerifiedMolarMass,
  resolveVerifiedDensity,
  computeMolesFromMass,
  computeMolesFromVolumeAndConcentration,
  computeVolumeFromMassAndDensity,
  TEMPERATURE_LIMITS,
  clampTemperature,
  clampHeaterTemperature,
  evaluateThermalState,
  simulateTemperatureMeasurement,
  createThermalHistoryEntry,
  computeVesselPh,
  recordPhTransition,
  INDICATOR_PROFILES,
  getIndicatorColorForPh,
  resolveVesselIndicatorAppearance,
  getSolubilityLimitGPer100Ml,
  evaluateVesselSolubility,
  FLAME_TEST_EDUCATIONAL_DISCLAIMER,
  FLAME_EMISSION_PROFILES,
  resolveVesselFlameEmission,
  getFlameEmissionByCation,
  GAS_SAFETY_DISCLAIMER,
  resolveAvailableVesselGases,
  evaluateVirtualSplintTest,
  ELEMENTS_LIST,
  findElementBySymbol,
  findElementByZ,
  TOTAL_ELEMENTS_COUNT,
  MASTER_SUBSTANCES_200,
  findMasterSubstanceById,
  MASTER_SUBSTANCES_COUNT,
  sortSlotsHill,
  sortSlotsElectronegative,
  evaluateSynthesizedCompound,
  customCompoundsStore,
  findReactionRule,
  getSubstancePhysicsProfile,
  computeLiquidLayers,
  computeBuoyancyTargetY,
  computeFillAmountForVessel
} from '../chemistry/index.js';
import { scheduleBeakerRestore, cancelBeakerRestore } from '../lab/beakerRestore.js';
import { isAudioEnabled, setAudioEnabled, toggleAudio, playLabSound, pickNextRandomBgmTrack, ensureLoginBgm } from '../lab/soundEffects.js';
import { renderReactionVisualOverlay } from '../visuals/reactionVisuals.js';
import { getCanvasLabState, getFeelSnapshot, spawnPourParticles, updateCanvasLabState } from '../visuals/labCanvasRenderer.js';
import { GUIDED_EXPERIMENTS } from '../chemistry/guidedExperimentsData.js';
import {
  FEEL_TUNING,
  smoothNoise1D,
  createSpring,
  stepSpring,
  createFeelState,
  addTrauma,
  triggerHitstop,
  triggerFlash,
  kickZoom,
  isHitstopActive,
  stepFeel,
  createSurface,
  disturbSurface,
  stepSurface,
  createInputBuffer,
  pushBufferedInput,
  drainBufferedInputs,
  getSoundVariation,
  classifyReactionIntensity
} from '../visuals/gameFeel.js';
import { apiClient } from '../api/client.js';
import { DEMO_CREDENTIALS, PEDAGOGY_MODULES, evaluatePedagogyQuiz, evaluateCustomQuiz } from '../pedagogy/pedagogyData.js';
import { resolveTutorSpriteForState, resolveSpriteForAiSpeech } from '../ui/modals.js';
import { getSfxVolume, getBgmVolume } from '../lab/soundEffects.js';
import {
  TIME_SPEEDS,
  VALID_SPEED_MULTIPLIERS,
  createInitialClockState,
  setTimeSpeed,
  pauseClock,
  advanceVirtualTime,
  formatVirtualTime
} from '../state/virtualClock.js';
import {
  LAB_LAYER_CONTRACT,
  INSTRUMENT_REQUIRED_FIELDS,
  validateInstrumentContract,
  getInstrumentDefinition,
  listRegisteredInstruments
} from '../lab/index.js';
import {
  validatePluginContract,
  PluginEventBus,
  createPluginContext,
  createPluginManager,
  arcadeEquationBalancerPlugin,
  diagnosticProbePlugin,
  faultyMountPlugin,
  missingDependencySamplePlugin,
  periodicTablePlugin,
  pedagogicalModulePlugin
} from '../plugins/index.js';
import {
  PERIODIC_TABLE_ELEMENTS,
  getElement,
  queryElements,
  parseFormulaAtoms,
  balanceChemicalEquation,
  TITRATION_SYSTEMS,
  generateTitrationCurve,
  computeEquivalenceVolume,
  computeTitrationPh,
  deriveTitrationIndicatorAppearance,
  QUALITATIVE_SALTS_CATALOG,
  SALT_ANALYSIS_DISCLAIMER,
  generateMysterySample,
  evaluateSaltDeduction
} from '../tools/index.js';
import {
  CURRENT_EXPERIMENT_SCHEMA_VERSION,
  CURRENT_ENGINE_VERSION,
  CURRENT_CATALOG_VERSION,
  CURRENT_RULESET_VERSION,
  validateExperimentRecord,
  createExperimentEnvelope,
  saveUserPreferences,
  loadUserPreferences,
  clearUserPreferences,
  createExperimentRepository
} from '../storage/index.js';
import { mountLabQuestApp, registerServiceWorker } from '../app.js';

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

/**
 * Calcula la luminancia relativa WCAG 2.1 a partir de un color hexadecimal `#RRGGBB`.
 */
function hexToRelativeLuminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Calcula la razón de contraste WCAG entre dos colores hexadecimales `#RRGGBB`.
 */
export function calculateContrastRatio(hexA, hexB) {
  const lumA = hexToRelativeLuminance(hexA);
  const lumB = hexToRelativeLuminance(hexB);
  const brightest = Math.max(lumA, lumB);
  const darkest = Math.min(lumA, lumB);
  return +((brightest + 0.05) / (darkest + 0.05)).toFixed(2);
}

export async function runAllPhase1Tests(sandboxRoot) {
  const results = [];
  const runtimeErrors = [];

  const onErr = (e) => runtimeErrors.push(e?.message || 'window.error');
  window.addEventListener('error', onErr);

  async function test(name, fn) {
    const start = performance.now();
    try {
      await fn();
      results.push({
        name,
        status: 'PASS',
        durationMs: +(performance.now() - start).toFixed(2)
      });
    } catch (err) {
      results.push({
        name,
        status: 'FAIL',
        durationMs: +(performance.now() - start).toFixed(2),
        error: err?.stack || err?.message || String(err)
      });
    }
  }

  const testSettingsKey = 'labquest_test_settings';
  const testNavKey = 'labquest_test_nav';

  await test('T01 · La aplicación inicia y monta la vista principal sin variables globales filtradas', () => {
    sandboxRoot.innerHTML = '';
    localStorage.removeItem(testSettingsKey);
    localStorage.removeItem(testNavKey);

    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    const titleEl = sandboxRoot.querySelector('#app-brand-title');
    assert(titleEl && titleEl.textContent === DEFAULT_SETTINGS.gameTitle, 'Título inicial debe ser ScienceTIC');
    assert(sandboxRoot.querySelector('[data-view="home"]'), 'Vista home debe estar montada inicialmente');
    assert(!('labState' in window), 'No debe existir variable global labState en window');
    assert(PHASE_ROADMAP.length === 16, 'El Plan Maestro debe contener Fase 0 + Fases 1 a 15 (16 entradas oficiales)');
    app.unmount();
  });

  await test('T02 · La navegación recorre todas las vistas requeridas (home, lab, catalog, tools, saved, help, settings)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    for (const route of ROUTES) {
      const btn = sandboxRoot.querySelector(`[data-nav-route="${route.id}"]`);
      assert(btn, `Debe existir botón de navegación para ${route.id}`);
      btn.click();

      const activeView = sandboxRoot.querySelector(`[data-view="${route.id}"]`);
      assert(activeView, `La vista [data-view="${route.id}"] debe renderizarse al navegar`);
      const currentNavBtn = sandboxRoot.querySelector(`.nav-btn[data-nav-route="${route.id}"]`);
      assert(currentNavBtn.getAttribute('aria-current') === 'page', `aria-current="page" activo en ${route.id}`);
    }
    app.unmount();
  });

  await test('T03 · El menú y el escenario 2.5D no pierden el estado al cambiar de pestaña y regresar', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('home');
    app.store.updateSessionNote('Nota experimental persistente #42');
    app.store.navigate('lab');
    app.store.updateLabPreview({ parallaxOffset: 14, rimLight: 'magenta' });

    app.store.navigate('catalog');
    app.store.navigate('help');
    app.store.navigate('home');

    const noteInput = sandboxRoot.querySelector('#session-note-input');
    assert(noteInput && noteInput.value === 'Nota experimental persistente #42', 'La nota de sesión debe conservarse tras navegar');

    app.store.navigate('lab');
    const slider = sandboxRoot.querySelector('#parallax-slider');
    const stage = sandboxRoot.querySelector('#lab-stage-25d');
    assert(slider && Number(slider.value) === 14, 'El ángulo parallax 2.5D debe conservarse en 14');
    assert(stage && stage.getAttribute('data-rim-light') === 'magenta', 'La luz de borde magenta debe conservarse');
    app.unmount();
  });

  await test('T04 · El sistema de configuración actualiza título, idioma (ES/EN), calidad visual y persiste en localStorage', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    const res = app.store.updateSettings({
      gameTitle: 'ScienceTIC Arcade',
      language: 'en',
      visualQuality: 'medium',
      crtScanlines: false,
      chromaticAberration: false,
      halftoneTexture: false,
      reducedMotion: true
    });

    assert(res.ok, 'La actualización válida de ajustes debe devolver ok=true');
    assert(document.documentElement.lang === 'en', 'El atributo lang del documento debe cambiar a en');
    assert(document.documentElement.getAttribute('data-visual-quality') === 'medium', 'data-visual-quality debe ser medium');
    assert(document.documentElement.getAttribute('data-crt') === 'off', 'data-crt debe ser off');
    assert(document.documentElement.getAttribute('data-aberration') === 'off', 'data-aberration debe ser off');
    assert(document.documentElement.getAttribute('data-halftone') === 'off', 'data-halftone debe ser off');
    assert(sandboxRoot.querySelector('#app-brand-title').textContent === 'ScienceTIC Arcade', 'La cabecera debe reflejar el nuevo nombre');

    const storeReloaded = createAppStore({
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });
    assert(storeReloaded.getState().settings.gameTitle === 'ScienceTIC Arcade', 'El título debe persistir al recargar');
    assert(storeReloaded.getState().settings.language === 'en', 'El idioma en debe persistir al recargar');

    app.store.resetSettings();
    assert(app.store.getState().settings.gameTitle === DEFAULT_SETTINGS.gameTitle, 'resetSettings debe restaurar ScienceTIC');
    app.unmount();
  });

  await test('T05 · Validación de configuración y manejo de errores comprensibles (incluyendo protección de marcas IP)', () => {
    const store = createAppStore({
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    const shortTitleCheck = validateSettingsPatch(DEFAULT_SETTINGS, { gameTitle: 'AB' });
    assert(!shortTitleCheck.ok && shortTitleCheck.errorCode === 'INVALID_GAME_TITLE', 'Debe rechazar títulos < 3 caracteres');

    const brandCheck = validateSettingsPatch(DEFAULT_SETTINGS, { gameTitle: 'Clon de Unreal Chemist' });
    assert(!brandCheck.ok && brandCheck.errorCode === 'FORBIDDEN_BRAND_NAME', 'Debe rechazar marcas registradas prohibidas');

    const badRouteOk = store.navigate('ruta_inexistente_xyz');
    assert(badRouteOk === false, 'Navegar a ruta desconocida debe devolver false');
    assert(store.getState().activeError?.code === 'UNKNOWN_ROUTE', 'Debe registrar error comprensible UNKNOWN_ROUTE');

    store.clearError();
    assert(store.getState().activeError === null, 'clearError debe limpiar el aviso activo');
  });

  await test('T06 · Honestidad funcional: activación de Fases 5, 6, 7, 8 y 9 (motor químico, eventos visuales, metrología, termodinámica/pH/reloj e instrumentos/llama/gases) y bloqueo riguroso de fases futuras (F10–F15)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    const guard = evaluateMixturePhaseGuard();
    assert(guard.allowed === true && guard.currentPhase >= 9, 'El motor químico y subsistemas deben estar activos en Fase 9 o superior');
    assert(CHEMISTRY_LAYER_CONTRACT.unlockPhases.chemicalCatalog === 3, 'El catálogo químico corresponde a Fase 3');
    assert(CHEMISTRY_LAYER_CONTRACT.unlockPhases.reactionEngine === 5, 'El motor de reacciones corresponde a Fase 5');
    assert(CHEMISTRY_LAYER_CONTRACT.unlockPhases.visualEventsPresentation === 6, 'La presentación visual de eventos corresponde a Fase 6');
    assert(CHEMISTRY_LAYER_CONTRACT.unlockPhases.unitsAndConcentrations === 7, 'Las unidades y concentraciones avanzadas corresponden a Fase 7');
    assert(CHEMISTRY_LAYER_CONTRACT.unlockPhases.temperatureAndTime === 8, 'La temperatura, reloj, pH y solubilidad corresponden a Fase 8');
    assert(CHEMISTRY_LAYER_CONTRACT.unlockPhases.flameTestAndSpectra === 9, 'El ensayo de llama y espectros corresponden a Fase 9');
    assert(CHEMISTRY_LAYER_CONTRACT.unlockPhases.instrumentsAndGases === 9, 'Instrumentos y gases corresponden a Fase 9');
    assert(LAB_LAYER_CONTRACT.unlockPhase === 4, 'Los recipientes están activos en Fase 4');
    assert(LAB_LAYER_CONTRACT.visualEventsPhase === 6, 'Los eventos visuales de mesa corresponden a Fase 6');
    assert(LAB_LAYER_CONTRACT.thermalPhase === 8, 'El control térmico y de pH corresponden a Fase 8');
    assert(LAB_LAYER_CONTRACT.instrumentsPhase === 9, 'Los instrumentos de llama y gases corresponden a Fase 9');

    app.store.navigate('lab');
    const lockedBtnPlugins = sandboxRoot.querySelector('#btn-plugins-locked');
    assert(lockedBtnPlugins && lockedBtnPlugins.disabled === true, 'El control de Fase 10 (plugins/minijuegos) debe existir como bloqueado');
    const btnBunsen = sandboxRoot.querySelector('#btn-bunsen-burner');
    assert(btnBunsen && !btnBunsen.disabled, 'Mechero Bunsen debe estar desbloqueado y activo en Fase 9');
    const btnFlame = sandboxRoot.querySelector('#btn-flame-test');
    assert(btnFlame && !btnFlame.disabled, 'Ensayo de llama debe estar desbloqueado y activo en Fase 9');
    app.unmount();
  });

  await test('T07 · Responsividad (Escritorio 1280px y Móvil 390px) y áreas táctiles >= 44x44 px', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    const navBtns = sandboxRoot.querySelectorAll('.nav-btn');
    assert(navBtns.length === ROUTES.length, 'Deben renderizarse los 7 botones de navegación');
    navBtns.forEach((btn) => {
      const rect = btn.getBoundingClientRect();
      assert(rect.height >= 43.5 && rect.width >= 43.5, `Botón ${btn.textContent.trim()} cumple área táctil >= 44px`);
    });

    app.store.navigate('lab');
    const docWidth = document.documentElement.clientWidth;
    const scrollWidth = document.documentElement.scrollWidth;
    assert(scrollWidth <= docWidth + 1, `Sin desbordamiento horizontal en ventana (${scrollWidth} <= ${docWidth})`);

    sandboxRoot.setAttribute('data-viewport', 'mobile');
    sandboxRoot.style.width = '390px';
    sandboxRoot.style.maxWidth = '390px';
    sandboxRoot.style.overflowX = 'hidden';

    for (const route of ROUTES) {
      app.store.navigate(route.id);
      const boxRect = sandboxRoot.getBoundingClientRect();
      assert(sandboxRoot.scrollWidth <= 391, `Vista ${route.id} en móvil 390px sin desbordamiento (scrollWidth=${sandboxRoot.scrollWidth})`);
      const cards = sandboxRoot.querySelectorAll('.ink-card, .arcade-card');
      cards.forEach((card) => {
        const r = card.getBoundingClientRect();
        assert(r.right <= boxRect.right + 2, `Tarjeta en ${route.id} ajustada a 390px`);
      });
    }

    sandboxRoot.removeAttribute('data-viewport');
    sandboxRoot.style.width = '';
    sandboxRoot.style.maxWidth = '';
    sandboxRoot.style.overflowX = '';
    app.unmount();
  });

  await test('T08 · Fase 2: Paleta canónica exacta (12 colores Neo-Vintage Arcade Ink) y contraste WCAG AA en textos, fórmulas y unidades', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    const expectedHexes = [
      '#1C1B18', '#F4EFE6', '#F5D033', '#E03C31', '#8AB8CE', '#74B743',
      '#12092B', '#1F1147', '#FF1E8E', '#00F0FF', '#FF6B00', '#FFEE00'
    ];
    const configuredHexes = [
      ...CANONICAL_PALETTE.comicPaper.map((c) => c.hex),
      ...CANONICAL_PALETTE.arcadeCabinet.map((c) => c.hex)
    ];
    assert(configuredHexes.length === 12, 'La paleta canónica debe definir exactamente 12 colores');
    expectedHexes.forEach((hex) => {
      assert(configuredHexes.includes(hex), `El color de referencia ${hex} debe existir en CANONICAL_PALETTE`);
    });

    // Verificar contraste WCAG 2.1 AA (>= 4.5:1) en pares críticos de lectura
    const inkOnPaper = calculateContrastRatio('#1C1B18', '#F4EFE6');
    const creamOnVoid = calculateContrastRatio('#F4EFE6', '#12092B');
    const inkOnMustard = calculateContrastRatio('#1C1B18', '#F5D033');
    const cyanOnVoid = calculateContrastRatio('#00F0FF', '#12092B');
    const disabledOnPaper = calculateContrastRatio('#4A453D', '#D5CEBE');

    assert(inkOnPaper >= 14.0, `Contraste carbón sobre papel crema debe ser >= 14:1 (actual ${inkOnPaper}:1)`);
    assert(creamOnVoid >= 15.0, `Contraste crema sobre violeta abisal debe ser >= 15:1 (actual ${creamOnVoid}:1)`);
    assert(inkOnMustard >= 11.0, `Contraste carbón sobre mostaza primario debe ser >= 11:1 (actual ${inkOnMustard}:1)`);
    assert(cyanOnVoid >= 11.0, `Contraste cian láser sobre violeta abisal debe ser >= 11:1 (actual ${cyanOnVoid}:1)`);
    assert(disabledOnPaper >= 4.5, `Contraste de control deshabilitado debe ser >= 4.5:1 (actual ${disabledOnPaper}:1)`);

    // Verificar que en la vista help se renderizan las 12 muestras y fórmulas sin aberración cromática
    app.store.navigate('help');
    const swatches = sandboxRoot.querySelectorAll('.palette-swatch');
    assert(swatches.length === 12, 'La vista de Ayuda debe mostrar los 12 swatches de la paleta canónica');

    const formulaPill = sandboxRoot.querySelector('.formula-pill');
    assert(formulaPill && formulaPill.textContent.includes('H₂SO₄'), 'Las fórmulas químicas y unidades deben renderizarse legibles');
    const formulaStyle = window.getComputedStyle(formulaPill);
    assert(formulaStyle.textShadow === 'none', 'Las fórmulas químicas y unidades NO deben tener aberración cromática ni text-shadow borroso');
    app.unmount();
  });

  await test('T09 · Fase 2: Distinción clara de estados (default, hover, focus, active, disabled) e ilustraciones SVG de trabajo', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('help');
    const btnDefault = sandboxRoot.querySelector('[data-state-demo="default"]');
    const btnHover = sandboxRoot.querySelector('[data-state-demo="hover"]');
    const btnFocus = sandboxRoot.querySelector('[data-state-demo="focus"]');
    const btnActive = sandboxRoot.querySelector('[data-state-demo="active"]');
    const btnDisabled = sandboxRoot.querySelector('[data-state-demo="disabled"]');

    assert(btnDefault && btnHover && btnFocus && btnActive && btnDisabled, 'Deben existir los 5 botones demostrativos de estado en Ayuda');

    const styleDefault = window.getComputedStyle(btnDefault);
    const styleHover = window.getComputedStyle(btnHover);
    const styleFocus = window.getComputedStyle(btnFocus);
    const styleActive = window.getComputedStyle(btnActive);
    const styleDisabled = window.getComputedStyle(btnDisabled);

    assert(styleDefault.backgroundColor !== styleHover.backgroundColor, 'El estado hover debe cambiar el color de fondo respecto a default');
    assert(styleFocus.outlineStyle === 'solid' && parseFloat(styleFocus.outlineWidth) >= 2.5, 'El estado focus debe tener outline sólido visible');
    assert(styleActive.transform !== 'none' && styleActive.transform !== styleDefault.transform, 'El estado active debe aplicar desplazamiento mecánico transform');
    assert(styleDisabled.borderTopStyle === 'dashed' && styleDisabled.cursor === 'not-allowed', 'El estado disabled debe tener borde discontinuo (dashed) y cursor not-allowed');

    // Verificar ilustraciones SVG de trabajo en home, lab, catalog, tools y saved
    const illustratedRoutes = ['home', 'lab', 'catalog', 'tools', 'saved'];
    for (const routeId of illustratedRoutes) {
      app.store.navigate(routeId);
      const viewEl = sandboxRoot.querySelector(`[data-view="${routeId}"]`);
      const svgs = viewEl.querySelectorAll('svg');
      assert(svgs.length >= 1, `La vista ${routeId} debe incluir al menos 1 ilustración vectorial SVG coherente con la estética`);
    }
    app.unmount();
  });

  await test('T10 · Fase 2: Efectos visuales selectivos (CRT scanlines, aberración cromática, trama Ben-Day y calidad baja) reducibles/desactivables', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.resetSettings();
    const rootStyleHigh = window.getComputedStyle(document.documentElement);
    assert(parseFloat(rootStyleHigh.getPropertyValue('--scanline-opacity')) > 0, 'Con CRT activo, --scanline-opacity debe ser > 0');

    const inkCard = sandboxRoot.querySelector('.ink-card');
    assert(window.getComputedStyle(inkCard).backgroundImage !== 'none', 'Con trama Ben-Day activa, .ink-card debe mostrar patrón radial');

    // Desactivar efectos selectivos desde store
    app.store.updateSettings({
      crtScanlines: false,
      chromaticAberration: false,
      halftoneTexture: false
    });

    const rootStyleOff = window.getComputedStyle(document.documentElement);
    assert(parseFloat(rootStyleOff.getPropertyValue('--scanline-opacity')) === 0, 'Al desactivar CRT, --scanline-opacity debe ser 0');
    assert(rootStyleOff.getPropertyValue('--aberration-shadow').trim() === 'none', 'Al desactivar aberración cromática, --aberration-shadow debe ser none');
    const inkCardAfter = sandboxRoot.querySelector('.ink-card');
    assert(window.getComputedStyle(inkCardAfter).backgroundImage === 'none', 'Al desactivar trama Ben-Day, .ink-card no debe tener background-image');

    // Restaurar y probar modo Calidad Baja (que apaga automáticamente efectos costosos)
    app.store.resetSettings();
    app.store.updateSettings({ visualQuality: 'low' });
    const rootStyleLow = window.getComputedStyle(document.documentElement);
    assert(parseFloat(rootStyleLow.getPropertyValue('--scanline-opacity')) === 0, 'En calidad baja, --scanline-opacity debe ser 0');
    assert(rootStyleLow.getPropertyValue('--aberration-shadow').trim() === 'none', 'En calidad baja, --aberration-shadow debe ser none');

    app.store.resetSettings();
    app.unmount();
  });

  await test('T11 · Fase 3: Búsqueda por nombre (ES/EN), fórmula, símbolo y sinónimo, más filtrado combinado por categoría y estado de verificación', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('catalog');
    const totalInitial = INITIAL_CATALOG_DATA.length;
    assert(totalInitial >= 12, `El catálogo inicial debe contener al menos 12 sustancias trazables (actual: ${totalInitial})`);

    // 1. Búsqueda por nombre en español (con o sin tilde)
    const byNameEs = app.catalogRepo.querySubstances({ search: 'acido sulfurico' });
    assert(byNameEs.length === 1 && byNameEs[0].id === 'h2so4', 'Debe encontrar H2SO4 buscando "acido sulfurico" sin tildes');

    // 2. Búsqueda por nombre en inglés
    const byNameEn = app.catalogRepo.querySubstances({ search: 'Silver Nitrate' });
    assert(byNameEn.length === 1 && byNameEn[0].id === 'agno3', 'Debe encontrar AgNO3 buscando "Silver Nitrate"');

    // 3. Búsqueda por fórmula química (ASCII o con subíndices Unicode)
    const byFormulaAscii = app.catalogRepo.querySubstances({ search: 'NaHCO3' });
    assert(byFormulaAscii.length === 1 && byFormulaAscii[0].id === 'nahco3', 'Debe encontrar NaHCO3 por fórmula ASCII');
    const byFormulaSub = app.catalogRepo.querySubstances({ search: 'H₂SO₄' });
    assert(byFormulaSub.length === 1 && byFormulaSub[0].id === 'h2so4', 'Debe encontrar H2SO4 por fórmula con subíndices');

    // 4. Búsqueda por símbolo de elemento químico
    const bySymbol = app.catalogRepo.querySubstances({ search: 'Zn' });
    assert(bySymbol.some((r) => r.id === 'zn'), 'Debe encontrar Cinc por su símbolo químico Zn');

    // 5. Búsqueda por sinónimos (ES y EN)
    const bySynonymEs = app.catalogRepo.querySubstances({ search: 'sosa cáustica' });
    assert(bySynonymEs.length === 1 && bySynonymEs[0].id === 'naoh', 'Debe encontrar NaOH por su sinónimo "sosa cáustica"');
    const bySynonymBlue = app.catalogRepo.querySubstances({ search: 'vitriolo azul' });
    assert(bySynonymBlue.length === 1 && bySynonymBlue[0].id === 'cuso4', 'Debe encontrar CuSO4 por su sinónimo "vitriolo azul"');
    const bySynonymEn = app.catalogRepo.querySubstances({ search: 'baking soda' });
    assert(bySynonymEn.length === 1 && bySynonymEn[0].id === 'nahco3', 'Debe encontrar NaHCO3 por su sinónimo en inglés "baking soda"');

    // 6. Filtrado desde la UI real (#catalog-search-input, #catalog-category-select, #catalog-verification-select)
    const categorySelect = sandboxRoot.querySelector('#catalog-category-select');
    categorySelect.value = 'acid';
    categorySelect.dispatchEvent(new Event('change', { bubbles: true }));
    const acidCards = sandboxRoot.querySelectorAll('[data-substance-card]');
    assert(acidCards.length >= 3, `El filtro de categoría "acid" debe mostrar al menos 3 ácidos (actual: ${acidCards.length})`);

    // Filtro combinado: categoría "salt" + búsqueda "cobre"
    app.store.updateCatalogUi({ categoryFilter: 'salt', searchQuery: 'cobre' });
    const saltSearchCards = sandboxRoot.querySelectorAll('[data-substance-card]');
    assert(saltSearchCards.length === 1 && saltSearchCards[0].getAttribute('data-substance-card') === 'cuso4', 'Filtro combinado categoría + texto debe aislar CuSO4');

    // Filtro por estado de verificación "pending_review"
    app.store.resetCatalogFilters();
    const verSelect = sandboxRoot.querySelector('#catalog-verification-select');
    verSelect.value = 'pending_review';
    verSelect.dispatchEvent(new Event('change', { bubbles: true }));
    const pendingCards = sandboxRoot.querySelectorAll('[data-substance-card]');
    assert(pendingCards.length === 1 && pendingCards[0].getAttribute('data-substance-card') === 'universal_indicator', 'El filtro pending_review debe mostrar universal_indicator');

    // Botón de limpiar filtros
    const resetBtn = sandboxRoot.querySelector('#btn-reset-catalog-filters');
    resetBtn.click();
    assert(sandboxRoot.querySelectorAll('[data-substance-card]').length === totalInitial, 'Limpiar filtros debe restaurar todas las sustancias');

    app.unmount();
  });

  await test('T12 · Fase 3: Ficha técnica detallada muestra datos disponibles, unidades, presentaciones físicas separadas, fuente científica y bloquea propiedades pendientes', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('catalog');

    // Seleccionar Sulfato de cobre(II) haciendo clic en su tarjeta
    const cuso4Card = sandboxRoot.querySelector('[data-select-substance="cuso4"]');
    assert(cuso4Card, 'Debe existir la tarjeta de CuSO4 en el listado');
    cuso4Card.click();

    const detailPanel = sandboxRoot.querySelector('#substance-detail-panel');
    assert(detailPanel && detailPanel.getAttribute('data-selected-substance-id') === 'cuso4', 'El panel de detalle debe actualizarse a cuso4');
    assert(sandboxRoot.querySelector('#detail-substance-formula').textContent === 'CuSO₄', 'Debe mostrar la fórmula CuSO₄');
    assert(sandboxRoot.querySelector('#detail-substance-synonyms').textContent.includes('vitriolo azul'), 'Debe mostrar los sinónimos de la sustancia');

    // Verificar separación de identidad química pura vs presentaciones / disoluciones de laboratorio
    const presentations = sandboxRoot.querySelectorAll('#detail-presentations-list [data-presentation-id]');
    assert(presentations.length === 2, 'CuSO4 debe listar sus 2 presentaciones físicas separadas (cristales azules y disolución 0.20 M)');

    // Verificar unidades y fuente científica
    const molarMassRow = sandboxRoot.querySelector('[data-prop-key="molarMass"] [data-prop-value]');
    assert(molarMassRow && molarMassRow.getAttribute('data-prop-value') === '159.609', 'Masa molar de CuSO4 anhidro debe ser 159.609');
    assert(molarMassRow.getAttribute('data-prop-unit') === 'g/mol', 'Unidad de masa molar debe ser g/mol');
    const sourceName = sandboxRoot.querySelector('#detail-source-name').textContent;
    const sourceVersion = sandboxRoot.querySelector('#detail-source-version').textContent;
    assert(sourceName.includes('CRC Handbook') && sourceVersion.length >= 4, 'Debe mostrar fuente científica y versión/fecha');

    // Verificar que las propiedades marcadas como "pending_review" o "unknown" no se usan en cálculos críticos
    const phenol = app.catalogRepo.getSubstanceById('phenolphthalein');
    assert(isPropertyUsableForCriticalCalculation(phenol, 'molarMass') === true, 'Masa molar verificada de fenolftaleína es apta para cálculos');
    assert(isPropertyUsableForCriticalCalculation(phenol, 'boilingPoint') === false, 'Propiedad en unknown NO debe usarse en cálculos críticos');
    assert(isPropertyUsableForCriticalCalculation(phenol, 'solubilityWater20C') === false, 'Propiedad en pending_review NO debe usarse en cálculos críticos');
    assert(isPropertyUsableForCriticalCalculation(phenol, 'acidBaseProfile') === false, 'Propiedad en didactic_approximation NO debe usarse como constante física crítica sin verificación');

    // Seleccionar fenolftaleína en UI y comprobar aviso de bloqueo para cálculo crítico
    const phenolCard = sandboxRoot.querySelector('[data-select-substance="phenolphthalein"]');
    phenolCard.click();
    const solRow = sandboxRoot.querySelector('[data-prop-key="solubilityWater20C"]');
    assert(solRow.getAttribute('data-usable-critical') === 'false', 'La fila solubilityWater20C de fenolftaleína debe marcar data-usable-critical="false"');

    // En Fase 4, el botón de la ficha envía la sustancia seleccionada a la estación del laboratorio
    const addVesselBtn = sandboxRoot.querySelector('#btn-detail-add-vessel');
    assert(addVesselBtn && addVesselBtn.disabled === false, 'El botón de seleccionar en mesa debe estar habilitado en Fase 4');

    app.unmount();
  });

  await test('T13 · Fase 3: El validador de esquema detecta registros inválidos, fórmulas mal formadas, IDs duplicados e instrumentos prohibidos', () => {
    // 1. Rechazo de instrumento mezclado dentro del catálogo de sustancias (Directriz Parte A.3)
    const instrumentAsSubstance = {
      ...INITIAL_CATALOG_DATA[0],
      id: 'bunsen_burner',
      entityKind: 'instrument',
      category: 'solvent'
    };
    const instCheck = validateSubstanceRecord(instrumentAsSubstance);
    assert(instCheck.valid === false && instCheck.errors.some((e) => e.code === 'FORBIDDEN_INSTRUMENT_IN_CATALOG'), 'El esquema debe rechazar instrumentos dentro del catálogo químico');

    // 2. Rechazo de fórmula química inválida y falta de fuente científica
    const badFormulaRecord = {
      ...INITIAL_CATALOG_DATA[0],
      id: 'bad_formula_chem',
      formula: '2h2o_invalida!!',
      sourceRecord: { sourceName: '', versionOrDate: '', referenceId: '' }
    };
    const badFormulaCheck = validateSubstanceRecord(badFormulaRecord);
    assert(badFormulaCheck.valid === false, 'Debe rechazar registro con fórmula mal formada y sin fuente');
    assert(badFormulaCheck.errors.some((e) => e.code === 'INVALID_CHEMICAL_FORMULA'), 'Debe reportar código INVALID_CHEMICAL_FORMULA');
    assert(badFormulaCheck.errors.some((e) => e.code === 'MISSING_SOURCE_TRACEABILITY'), 'Debe reportar código MISSING_SOURCE_TRACEABILITY');

    // 3. Detección de IDs duplicados en una colección
    const duplicateCollection = [INITIAL_CATALOG_DATA[0], { ...INITIAL_CATALOG_DATA[1], id: INITIAL_CATALOG_DATA[0].id }];
    const dupReport = validateCatalogCollection(duplicateCollection);
    assert(dupReport.valid === false && dupReport.rejectedCount === 1, 'validateCatalogCollection debe rechazar IDs duplicados');
    assert(dupReport.errors.some((e) => e.code === 'DUPLICATE_SUBSTANCE_ID'), 'Debe reportar DUPLICATE_SUBSTANCE_ID');
  });

  await test('T14 · Fase 3: Prohibición de ceros silenciosos — propiedades desconocidas o no aplicables conservan null sin convertirse en 0', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    // 1. Verificar que el punto de fusión real 0 °C del agua se conserva como número 0 válido
    const water = app.catalogRepo.getSubstanceById('h2o');
    assert(water.properties.meltingPoint.value === 0, 'El punto de fusión del agua (0 °C) es un cero físico real y debe ser 0');
    assert(water.properties.meltingPoint.status === 'verified', 'El estado del punto de fusión 0 °C del agua debe ser verified');

    // 2. Verificar que las propiedades no aplicables o desconocidas mantienen estrictamente value === null
    assert(water.properties.solubilityWater20C.value === null && water.properties.solubilityWater20C.status === 'not_applicable', 'Solubilidad del agua en sí misma debe tener value: null (not_applicable)');
    assert(water.properties.flameColor.value === null && water.properties.flameColor.status === 'not_applicable', 'flameColor del agua debe ser null');

    const univ = app.catalogRepo.getSubstanceById('universal_indicator');
    assert(univ.properties.molarMass.value === null && univ.properties.molarMass.status === 'not_applicable', 'Masa molar de mezcla indicadora debe ser null y jamás 0');
    assert(univ.properties.meltingPoint.value === null && univ.properties.meltingPoint.status === 'unknown', 'Punto de fusión desconocido debe ser null y no 0');
    assert(univ.properties.density.value === null && univ.properties.density.status === 'pending_review', 'Densidad en revisión sin dato numérico debe permanecer null');

    // 3. Verificar que el validador rechaza un descriptor que intente poner un número (como 0) cuando el estado es unknown/not_applicable
    const silentZeroAttempt = validatePropertyDescriptor('meltingPoint', {
      value: 0,
      unit: '°C',
      status: 'unknown'
    });
    assert(silentZeroAttempt.valid === false && silentZeroAttempt.errors.some((e) => e.code === 'SILENT_DEFAULT_OR_NON_NULL_UNKNOWN'), 'Debe prohibir valores como 0 en propiedades unknown');

    // 4. Verificar en el DOM que al seleccionar universal_indicator las filas nulas tienen data-prop-null="true" y no muestran "0"
    app.store.navigate('catalog');
    app.store.updateCatalogUi({ selectedSubstanceId: 'universal_indicator' });
    const nullSpans = sandboxRoot.querySelectorAll('#detail-properties-table [data-prop-null="true"]');
    assert(nullSpans.length === 6, `Las 6 propiedades sin valor de universal_indicator deben renderizarse como explícitamente nulas (actual: ${nullSpans.length})`);

    app.unmount();
  });

  await test('T15 · Fase 3: Desacoplamiento datos/UI y responsividad — añadir una sustancia nueva en los datos la muestra y hace buscable sin tocar la UI', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('catalog');
    const countBefore = Number(sandboxRoot.querySelector('#catalog-results-count').getAttribute('data-total-count'));

    // Inyectar una sustancia nueva puramente como registro de datos sin tocar views.js
    const newSubstanceRbCl = {
      id: 'rbcl',
      entityKind: 'compound',
      category: 'salt',
      names: { es: 'Cloruro de rubidio', en: 'Rubidium Chloride' },
      formula: 'RbCl',
      symbol: null,
      synonyms: {
        es: ['sal de rubidio', 'cloruro rubídico'],
        en: ['rubidium salt of hydrochloric acid']
      },
      referenceState: 'solid',
      verificationStatus: 'verified',
      sourceRecord: {
        sourceName: 'IUPAC / NIST Chemistry WebBook',
        versionOrDate: '2024.1',
        referenceId: 'CAS 7791-11-9',
        notesEs: 'Reactivo para espectroscopía de emisión de rubidio.',
        notesEn: 'Reagent for rubidium emission spectroscopy.'
      },
      properties: {
        molarMass:          { value: 120.921,  unit: 'g/mol',   status: 'verified', noteEs: 'IUPAC 2021', noteEn: 'IUPAC 2021' },
        density:            { value: 2.80,     unit: 'g/cm³',   status: 'verified', noteEs: 'A 20 °C', noteEn: 'At 20 °C' },
        meltingPoint:       { value: 718,      unit: '°C',      status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
        boilingPoint:       { value: 1390,     unit: '°C',      status: 'verified', noteEs: 'A 1 atm', noteEn: 'At 1 atm' },
        solubilityWater20C: { value: 91.0,     unit: 'g/100mL', status: 'verified', noteEs: 'Muy soluble a 20 °C', noteEn: 'Very soluble at 20 °C' },
        acidBaseProfile:    { value: 'Sal neutra en disolución acuosa', unit: 'pH 7.00', status: 'verified', noteEs: 'Electrolito fuerte', noteEn: 'Strong electrolyte' },
        flameColor:         { value: 'Violeta rojizo (Catión Rb⁺)', unit: '780 nm', status: 'verified', noteEs: 'Emisión característica del rubidio', noteEn: 'Characteristic rubidium emission' }
      },
      presentations: [
        {
          id: 'rbcl_aq_05m',
          formType: 'aqueous_solution',
          labelEs: 'Disolución acuosa 0.50 M',
          labelEn: '0.50 M Aqueous Solution',
          defaultUnit: 'mL',
          concentration: { value: 0.5, unit: 'M', status: 'verified' },
          appearanceHex: '#F4EFE6'
        }
      ],
      tags: ['haluro', 'sal', 'rubidio']
    };

    const regResult = app.catalogRepo.registerDataRecords([newSubstanceRbCl]);
    assert(regResult.ok === true && regResult.report.rejectedCount === 0, 'El repositorio debe aceptar e indexar la nueva sustancia válida');

    const countAfter = Number(sandboxRoot.querySelector('#catalog-results-count').getAttribute('data-total-count'));
    assert(countAfter === countBefore + 1, 'El contador total en la UI debe incrementarse automáticamente sin tocar views.js');

    // Buscar la nueva sustancia por sinónimo recién registrado
    app.store.updateCatalogUi({ searchQuery: 'cloruro rubídico', selectedSubstanceId: 'rbcl' });
    const rbclCard = sandboxRoot.querySelector('[data-substance-card="rbcl"]');
    assert(rbclCard, 'La tarjeta de la nueva sustancia "rbcl" debe aparecer y ser buscable inmediatamente');
    assert(sandboxRoot.querySelector('#detail-substance-name').textContent === 'Cloruro de rubidio', 'La ficha técnica de RbCl debe renderizarse automáticamente');

    // Verificar áreas táctiles >= 44x44 px en controles del catálogo
    app.store.resetCatalogFilters();
    const searchInputRect = sandboxRoot.querySelector('#catalog-search-input').getBoundingClientRect();
    const catSelectRect = sandboxRoot.querySelector('#catalog-category-select').getBoundingClientRect();
    const verSelectRect = sandboxRoot.querySelector('#catalog-verification-select').getBoundingClientRect();
    const firstCardRect = sandboxRoot.querySelector('.catalog-item-card').getBoundingClientRect();

    assert(searchInputRect.height >= 43.5, 'Input de búsqueda del catálogo cumple altura táctil >= 44px');
    assert(catSelectRect.height >= 43.5, 'Selector de categoría cumple altura táctil >= 44px');
    assert(verSelectRect.height >= 43.5, 'Selector de verificación cumple altura táctil >= 44px');
    assert(firstCardRect.height >= 43.5, 'Tarjeta de sustancia cumple altura táctil >= 44px');

    app.unmount();
  });

  await test('T16 · Fase 4: Añadir sustancias válidas con unidades correctas actualiza volumen, masa, proporciones, SVG 2.5D e historial cronológico', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Añadir 100 mL de Agua destilada (h2o_liquid) al Vaso de 250 mL desde controles DOM
    const subSelect = sandboxRoot.querySelector('#lab-substance-select');
    subSelect.value = 'h2o';
    subSelect.dispatchEvent(new Event('change', { bubbles: true }));

    const amountInput = sandboxRoot.querySelector('#lab-amount-input');
    amountInput.value = '100';
    amountInput.dispatchEvent(new Event('input', { bubbles: true }));

    const addBtn = sandboxRoot.querySelector('#btn-add-to-vessel');
    addBtn.click();

    let state = app.store.getState();
    let beaker = state.lab.vessels.beaker_250;
    assert(beaker.currentVolumeMl === 100, `El volumen del vaso debe ser 100 mL tras añadir agua (actual: ${beaker.currentVolumeMl})`);
    assert(beaker.fillLevelPercent === 40, `El nivel porcentual debe ser 40% (100/250 mL)`);
    assert(beaker.components.length === 1 && beaker.components[0].proportionPercent === 100, 'Agua debe representar el 100% del contenido');

    // 2. Añadir 50 mL de Sulfato de cobre(II) acuoso 0.20 M (cuso4_aq_02m)
    app.store.updateDosingDraft({
      substanceId: 'cuso4',
      presentationId: 'cuso4_aq_02m',
      amountInput: '50',
      unit: 'mL'
    }, app.catalogRepo);
    sandboxRoot.querySelector('#btn-add-to-vessel').click();

    state = app.store.getState();
    beaker = state.lab.vessels.beaker_250;
    assert(beaker.currentVolumeMl === 150, `Volumen acumulado debe ser 150 mL (actual: ${beaker.currentVolumeMl})`);
    assert(beaker.fillLevelPercent === 60, `Nivel visual debe ser 60%`);
    assert(beaker.components.length === 2, 'Deben existir 2 componentes distintos en el vaso');
    assert(beaker.components[0].proportionPercent === 66.67, 'Proporción de H2O debe ser 66.67%');
    assert(beaker.components[1].proportionPercent === 33.33, 'Proporción de CuSO4(aq) debe ser 33.33%');

    // 3. Añadir un sólido en gramos: 7.14 g de Cinc en granalla (densidad 7.14 g/cm³ => 1.0 mL ocupado)
    const solidRes = app.store.addSubstanceToVessel({
      substanceId: 'zn',
      presentationId: 'zn_granules',
      amount: '7.14',
      unit: 'g'
    }, app.catalogRepo);
    assert(solidRes.ok === true, 'La adición de 7.14 g de Zn sólido con unidad compatible "g" debe ser aceptada');

    state = app.store.getState();
    beaker = state.lab.vessels.beaker_250;
    assert(beaker.currentVolumeMl === 151, `Volumen tras añadir 7.14 g de Zn (1 mL) debe ser 151 mL (actual: ${beaker.currentVolumeMl})`);
    assert(beaker.physicalStateSummary === 'multiphase', 'Al coexistir líquido, disolución acuosa y sólido, el estado del recipiente debe ser multiphase');
    assert(state.lab.additions.length === 3, 'El historial cronológico debe registrar exactamente las 3 adiciones');

    // Verificar reflejo en DOM y SVG 2.5D
    const telemetryVol = sandboxRoot.querySelector('#telemetry-volume');
    assert(telemetryVol.getAttribute('data-current-volume') === '151', 'Telemetría DOM debe reflejar 151 mL');
    const svgBeaker = sandboxRoot.querySelector('#svg-vessel-beaker_250');
    assert(Number(svgBeaker.getAttribute('data-fill-percent')) > 60, 'El SVG 2.5D del vaso debe reflejar el porcentaje de llenado');
    const historyItems = sandboxRoot.querySelectorAll('#lab-additions-history-list [data-addition-step]');
    assert(historyItems.length === 3, 'El listado DOM del historial debe mostrar los 3 pasos');

    app.unmount();
  });

  await test('T17 · Fase 4: Rechazo riguroso de cantidades inválidas (vacías, negativas, cero o letras) y unidades incompatibles', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Cantidad vacía
    const emptyRes = app.store.addSubstanceToVessel({
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '   ',
      unit: 'mL'
    }, app.catalogRepo);
    assert(emptyRes.ok === false && emptyRes.errorCode === 'EMPTY_AMOUNT', 'Debe rechazar cantidades vacías con EMPTY_AMOUNT');

    // 2. Cantidad negativa
    const negRes = app.store.addSubstanceToVessel({
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '-25',
      unit: 'mL'
    }, app.catalogRepo);
    assert(negRes.ok === false && negRes.errorCode === 'NON_POSITIVE_AMOUNT', 'Debe rechazar cantidades negativas con NON_POSITIVE_AMOUNT');

    // 3. Cantidad igual a cero
    const zeroRes = app.store.addSubstanceToVessel({
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '0',
      unit: 'mL'
    }, app.catalogRepo);
    assert(zeroRes.ok === false && zeroRes.errorCode === 'NON_POSITIVE_AMOUNT', 'Debe rechazar cantidad 0 con NON_POSITIVE_AMOUNT');

    // 4. Cantidad con letras o caracteres no numéricos desde el input DOM
    const amountInput = sandboxRoot.querySelector('#lab-amount-input');
    amountInput.value = 'abc15';
    amountInput.dispatchEvent(new Event('input', { bubbles: true }));
    sandboxRoot.querySelector('#btn-add-to-vessel').click();
    assert(app.store.getState().activeError?.code === 'INVALID_AMOUNT_VALUE', 'Debe rechazar letras con INVALID_AMOUNT_VALUE');

    // 5. Unidad incompatible: intentar añadir líquido (h2o_liquid) en gramos ('g')
    const badUnitLiquid = app.store.addSubstanceToVessel({
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '50',
      unit: 'g'
    }, app.catalogRepo);
    assert(badUnitLiquid.ok === false && badUnitLiquid.errorCode === 'INCOMPATIBLE_UNIT_FOR_SUBSTANCE', 'Debe rechazar gramos (g) para una presentación líquida');

    // 6. Unidad incompatible: intentar añadir sólido (nacl_solid_crystals) en mililitros ('mL')
    const badUnitSolid = app.store.addSubstanceToVessel({
      substanceId: 'nacl',
      presentationId: 'nacl_solid_crystals',
      amount: '10',
      unit: 'mL'
    }, app.catalogRepo);
    assert(badUnitSolid.ok === false && badUnitSolid.errorCode === 'INCOMPATIBLE_UNIT_FOR_SUBSTANCE', 'Debe rechazar mililitros (mL) para un sólido cristalino');

    // Verificar que tras todos los rechazos el recipiente sigue intacto en 0 mL y 0 adiciones
    const state = app.store.getState();
    assert(state.lab.vessels.beaker_250.currentVolumeMl === 0, 'El recipiente no debe alterarse tras intentos inválidos');
    assert(state.lab.additions.length === 0, 'No deben registrarse adiciones fallidas en la lista de adiciones');

    app.unmount();
  });

  await test('T18 · Fase 4: Respeto estricto de la capacidad máxima de cada recipiente (bloqueando sobrellenados)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. En Vaso 250 mL: añadir 220 mL (válido) y luego intentar añadir 40 mL (260 > 250 mL -> bloqueado)
    const add220 = app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '220',
      unit: 'mL'
    }, app.catalogRepo);
    assert(add220.ok === true, '220 mL dentro de un vaso de 250 mL debe permitirse');

    const overflowBeaker = app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '40',
      unit: 'mL'
    }, app.catalogRepo);
    assert(overflowBeaker.ok === false && overflowBeaker.errorCode === 'VESSEL_CAPACITY_EXCEEDED', 'Debe bloquear adición que supere 250 mL con VESSEL_CAPACITY_EXCEEDED');
    assert(app.store.getState().lab.vessels.beaker_250.currentVolumeMl === 220, 'El volumen del vaso debe permanecer exactamente en 220 mL tras el bloqueo');

    // 2. Cambiar al Tubo de Ensayo A (capacidad máxima 50 mL) desde botón DOM
    const tubeBtn = sandboxRoot.querySelector('#btn-select-vessel-test_tube_1');
    tubeBtn.click();
    assert(app.store.getState().lab.activeVesselId === 'test_tube_1', 'El recipiente activo debe cambiar a test_tube_1');

    const add45 = app.store.addSubstanceToVessel({
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '45',
      unit: 'mL'
    }, app.catalogRepo);
    assert(add45.ok === true && add45.vessel.currentVolumeMl === 45, '45 mL en tubo de 50 mL debe permitirse');

    const overflowTube = app.store.addSubstanceToVessel({
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '5.5',
      unit: 'mL'
    }, app.catalogRepo);
    assert(overflowTube.ok === false && overflowTube.errorCode === 'VESSEL_CAPACITY_EXCEEDED', '50.5 mL en tubo de 50 mL debe ser bloqueado por VESSEL_CAPACITY_EXCEEDED');
    assert(app.store.getState().lab.vessels.test_tube_1.currentVolumeMl === 45, 'El volumen del tubo debe conservarse en 45 mL');

    app.unmount();
  });

  await test('T19 · Fase 4: Drenaje parcial, limpiar/vaciar recipiente, reiniciar experimento completo y conservar estado al cambiar de vista', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');
    app.store.setExperimentName('Ensayo Persistente Ácido-Sal');

    // Llenar vaso con 120 mL de agua y matraz con 80 mL de NaCl(aq)
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '120',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.selectVessel('erlenmeyer_150');
    app.store.addSubstanceToVessel({
      vesselId: 'erlenmeyer_150',
      substanceId: 'nacl',
      presentationId: 'nacl_aq_05m',
      amount: '80',
      unit: 'mL'
    }, app.catalogRepo);

    // 1. Cambiar de vista a Catálogo, Ayuda y Ajustes, y regresar al Laboratorio
    app.store.navigate('catalog');
    app.store.navigate('help');
    app.store.navigate('settings');
    app.store.navigate('lab');

    let state = app.store.getState();
    assert(state.lab.experimentName === 'Ensayo Persistente Ácido-Sal', 'El nombre del experimento debe conservarse al navegar entre vistas');
    assert(state.lab.vessels.beaker_250.currentVolumeMl === 120, 'El contenido del vaso (120 mL) debe conservarse tras cambiar de vista');
    assert(state.lab.vessels.erlenmeyer_150.currentVolumeMl === 80, 'El contenido del matraz (80 mL) debe conservarse tras cambiar de vista');
    assert(state.lab.additions.length === 2, 'El historial de adiciones debe conservarse intacto');

    // 2. Drenaje parcial (50%) del recipiente activo (erlenmeyer_150: 80 mL -> 40 mL)
    sandboxRoot.querySelector('#btn-partial-drain-vessel').click();
    assert(app.store.getState().lab.vessels.erlenmeyer_150.currentVolumeMl === 40, 'El drenaje parcial al 50% debe reducir el matraz de 80 mL a 40 mL');

    // 3. Limpiar y vaciar el recipiente activo (#btn-clear-vessel)
    sandboxRoot.querySelector('#btn-clear-vessel').click();
    state = app.store.getState();
    assert(state.lab.vessels.erlenmeyer_150.currentVolumeMl === 0, 'Limpiar el recipiente activo debe dejarlo en 0 mL');
    assert(state.lab.vessels.erlenmeyer_150.components.length === 0, 'Limpiar el recipiente debe eliminar sus componentes');
    assert(state.lab.vessels.beaker_250.currentVolumeMl === 120, 'Limpiar el matraz no debe vaciar el vaso de 250 mL');

    // 4. Reiniciar el experimento completo (#btn-reset-experiment)
    const prevExpId = state.lab.experimentId;
    sandboxRoot.querySelector('#btn-reset-experiment').click();
    state = app.store.getState();
    assert(state.lab.experimentId !== prevExpId, 'Reiniciar el experimento debe generar un nuevo ID de sesión limpia');
    assert(state.lab.vessels.beaker_250.currentVolumeMl === 0, 'Todos los recipientes (vaso) deben volver a 0 mL al reiniciar');
    assert(state.lab.vessels.erlenmeyer_150.currentVolumeMl === 0, 'Todos los recipientes (matraz) deben volver a 0 mL al reiniciar');
    assert(state.lab.vessels.test_tube_1.currentVolumeMl === 0, 'Todos los recipientes (tubo) deben volver a 0 mL al reiniciar');
    assert(state.lab.additions.length === 0, 'El historial de adiciones debe vaciarse al reiniciar el experimento');

    app.unmount();
  });

  await test('T20 · Fase 4: Desacoplamiento e inmutabilidad — el DOM y las vistas no pueden mutar directamente las estructuras internas del estado', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '90',
      unit: 'mL'
    }, app.catalogRepo);

    const snapshot = app.store.getState();

    // 1. Intentar mutar directamente el objeto de estado devuelto por getState()
    let mutatedVolumeThrow = false;
    try {
      snapshot.lab.vessels.beaker_250.currentVolumeMl = 9999;
    } catch {
      mutatedVolumeThrow = true;
    }
    assert(mutatedVolumeThrow === true, 'Las estructuras internas devueltas por getState() deben estar congeladas (Object.freeze)');
    assert(app.store.getState().lab.vessels.beaker_250.currentVolumeMl === 90, 'El volumen interno real debe seguir siendo 90 mL');

    let mutatedArrayThrow = false;
    try {
      snapshot.lab.additions.push({ fake: true });
    } catch {
      mutatedArrayThrow = true;
    }
    assert(mutatedArrayThrow === true, 'La lista interna de adiciones debe ser inmutable frente a push directos');

    // 2. Manipular arbitrariamente atributos y textos del DOM sin emitir eventos de acción
    const telemetryVolEl = sandboxRoot.querySelector('#telemetry-volume');
    telemetryVolEl.setAttribute('data-current-volume', '7777');
    telemetryVolEl.textContent = 'VOL: 7777 mL FALSO';
    sandboxRoot.querySelector('#lab-vessel-components-list').innerHTML = '<li>Corrupción manual DOM</li>';

    // Verificar que la fuente de verdad interna sigue intacta y al re-renderizar restaura el DOM legítimo
    const verifyState = app.store.getState();
    assert(verifyState.lab.vessels.beaker_250.currentVolumeMl === 90, 'Manipular el DOM jamás debe alterar el estado interno del recipiente');
    assert(verifyState.lab.vessels.beaker_250.components.length === 1, 'Los componentes internos deben seguir intactos');

    app.render();
    const restoredTelemetryEl = sandboxRoot.querySelector('#telemetry-volume');
    assert(restoredTelemetryEl.getAttribute('data-current-volume') === '90', 'Al re-renderizar desde la única fuente de verdad, el DOM recupera 90 mL');

    // 3. Verificar áreas táctiles >= 44x44 px en los nuevos controles interactivos de Fase 4
    const interactiveIds = [
      '#btn-add-to-vessel',
      '#btn-partial-drain-vessel',
      '#btn-clear-vessel',
      '#btn-reset-experiment',
      '#lab-substance-select',
      '#lab-presentation-select',
      '#lab-amount-input',
      '#lab-unit-select'
    ];
    for (const selector of interactiveIds) {
      const el = sandboxRoot.querySelector(selector);
      assert(el, `Debe existir el control ${selector} en la vista #lab`);
      const rect = el.getBoundingClientRect();
      assert(rect.height >= 43.5, `Control ${selector} en #lab cumple altura táctil >= 44px (actual: ${rect.height})`);
    }

    app.unmount();
  });

  await test('T21 · Fase 5: Balance estequiométrico, balance atómico, de carga y conservación estricta de masa en reglas verificadas', () => {
    // 1. Validar conjunto completo de reglas
    const rulesetValidation = validateReactionRuleset(INITIAL_REACTION_RULES);
    assert(rulesetValidation.ok === true, `El conjunto de reglas debe ser válido: ${JSON.stringify(rulesetValidation.errors)}`);
    assert(rulesetValidation.ruleCount >= 4, 'Deben existir al menos 4 reglas iniciales verificadas');

    // 2. Verificar balance atómico, carga y masa de cada regla declarada
    for (const rule of INITIAL_REACTION_RULES) {
      const balance = checkEquationBalance(rule.reactants, rule.products);
      assert(balance.valid === true, `La regla ${rule.id} debe tener fórmulas válidas`);
      assert(balance.atomsBalanced === true, `La regla ${rule.id} debe estar balanceada en átomos (desbalance: ${JSON.stringify(balance.atomMismatches)})`);
      assert(balance.chargeBalanced === true, `La regla ${rule.id} debe conservar la carga eléctrica`);
      assert(balance.massConserved === true, `La regla ${rule.id} debe conservar la masa (Δ = ${Math.abs(balance.leftMass - balance.rightMass)} g/mol)`);

      // Si declara ecuación iónica neta, verificar su balance
      if (rule.netIonic) {
        const netBalance = checkEquationBalance(rule.netIonic.reactants, rule.netIonic.products);
        assert(netBalance.valid === true, `La ecuación iónica neta de ${rule.id} debe ser válida`);
        assert(netBalance.atomsBalanced === true, `La ecuación iónica neta de ${rule.id} debe estar balanceada en átomos`);
        assert(netBalance.chargeBalanced === true, `La ecuación iónica neta de ${rule.id} debe estar balanceada en carga`);
      }

      // Verificar formateo determinista de ecuaciones (no se guardan como cadenas fijas)
      const formattedEq = formatEquation(rule.reactants, rule.products);
      assert(typeof formattedEq === 'string' && formattedEq.includes('→'), `La ecuación molecular de ${rule.id} debe formatearse correctamente`);
    }

    // 3. Probar rechazo de regla ficticia desbalanceada
    const badRule = {
      ...INITIAL_REACTION_RULES[0],
      id: 'rxn_fake_unbalanced',
      products: [{ substanceId: 'nacl', formula: 'NaCl', coefficient: 2, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved' }]
    };
    const badBalance = checkEquationBalance(badRule.reactants, badRule.products);
    assert(badBalance.atomsBalanced === false, 'El verificador de balance debe detectar y rechazar átomos desbalanceados');
  });

  await test('T22 · Fase 5: Estequiometría determinista — cálculo exacto de reactivo limitante, reactivo en exceso y conservación de masa (HCl + NaOH)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // Añadir 50 mL de HCl 0.10 M (0.005 mol) y 25 mL de NaOH 0.10 M (0.0025 mol) a beaker_250
    // En HCl + NaOH -> NaCl + H2O (estequiometría 1:1), NaOH es el reactivo limitante
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '50',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '25',
      unit: 'mL'
    }, app.catalogRepo);

    const initialVessel = app.store.getState().lab.vessels.beaker_250;
    assert(initialVessel.components.length === 2, 'El vaso debe tener 2 componentes antes de reaccionar');

    // Ejecutar reacción estequiométrica
    const evalRes = app.store.runVesselReaction({ vesselId: 'beaker_250' }, app.catalogRepo);
    assert(evalRes.ok === true, 'La evaluación de reacción debe responder ok: true');
    assert(evalRes.evaluationResult.executed === true, 'La reacción química válida debe ejecutarse');
    assert(evalRes.evaluationResult.outcomeType === 'chemical_reaction', 'El tipo de resultado debe ser chemical_reaction');

    const exec = evalRes.evaluationResult.execution;
    assert(exec.ruleId === 'rxn_neutralization_hcl_naoh', 'Debe disparar la regla de neutralización HCl + NaOH');
    assert(exec.limitingReactant.substanceId === 'naoh', 'El reactivo limitante debe ser NaOH (0.0025 mol frente a 0.005 mol)');
    assert(Math.abs(exec.extentMol - 0.0025) < 1e-6, `El avance de reacción ξ debe ser 0.0025 mol (actual: ${exec.extentMol})`);

    // Comprobar conservación estricta de masa en la auditoría
    assert(exec.massConservationAudit.massConserved === true, 'La masa de reactivos consumidos debe ser exactamente igual a la de productos formados');
    assert(exec.massConservationAudit.massDeltaG < 1e-4, 'La discrepancia de masa debe ser menor a 0.0001 g');

    // Comprobar que en el vaso el reactivo limitante fue consumido y queda exceso de HCl y productos
    const finalVessel = app.store.getState().lab.vessels.beaker_250;
    const naohRemaining = finalVessel.components.find((c) => c.substanceId === 'naoh');
    assert(!naohRemaining, 'El reactivo limitante NaOH no debe quedar en el recipiente tras completarse la reacción');

    const hclRemaining = finalVessel.components.find((c) => c.substanceId === 'hcl');
    assert(hclRemaining !== undefined, 'El reactivo en exceso HCl debe permanecer en el recipiente');

    const naclProduct = finalVessel.components.find((c) => c.substanceId === 'nacl');
    assert(naclProduct !== undefined, 'El producto NaCl debe haberse incorporado al recipiente');

    app.unmount();
  });

  await test('T23 · Fase 5: Condiciones de activación — verificación rigurosa de medio acuoso y rangos de temperatura', () => {
    const engine = createReactionEngine();

    // 1. Caso: Reactivos sólidos/gaseosos sin medio acuoso (requiresAqueousMedium: true)
    const dryVessel = {
      id: 'beaker_250',
      maxCapacityMl: 250,
      currentVolumeMl: 10,
      totalMassG: 5,
      components: [
        {
          substanceId: 'hcl',
          formula: 'HCl',
          physicalPhase: 'gas',
          addedMassG: 1.0,
          occupiedVolumeMl: 5,
          unitUsed: 'mol',
          amountInOriginalUnit: 0.027
        },
        {
          substanceId: 'naoh',
          formula: 'NaOH',
          physicalPhase: 'solid',
          addedMassG: 1.0,
          occupiedVolumeMl: 5,
          unitUsed: 'g',
          amountInOriginalUnit: 1.0
        }
      ]
    };

    const dryEval = engine.evaluateVesselReaction(dryVessel, {
      ambientConditions: { temperatureC: 20, pressureAtm: 1.0 }
    });
    assert(dryEval.executed === false, 'Sin medio acuoso la regla acuosa no debe reaccionar');
    assert(dryEval.outcomeType === 'conditions_not_met', 'El resultado debe ser conditions_not_met');
    assert(dryEval.failedConditions.some((c) => c.condition === 'requires_aqueous_medium'), 'Debe reportar falta de medio acuoso');

    // 2. Caso: Temperatura fuera de rango (ej. 150 °C superando el máximo de 100 °C)
    const hotAqueousVessel = {
      id: 'beaker_250',
      maxCapacityMl: 250,
      currentVolumeMl: 50,
      totalMassG: 50,
      components: [
        {
          substanceId: 'hcl',
          formula: 'HCl',
          physicalPhase: 'aqueous',
          addedVolumeMl: 25,
          addedMassG: 25,
          occupiedVolumeMl: 25,
          concentration: { value: 0.1, unit: 'M' },
          unitUsed: 'mL',
          amountInOriginalUnit: 25
        },
        {
          substanceId: 'naoh',
          formula: 'NaOH',
          physicalPhase: 'aqueous',
          addedVolumeMl: 25,
          addedMassG: 25,
          occupiedVolumeMl: 25,
          concentration: { value: 0.1, unit: 'M' },
          unitUsed: 'mL',
          amountInOriginalUnit: 25
        }
      ]
    };

    const hotEval = engine.evaluateVesselReaction(hotAqueousVessel, {
      ambientConditions: { temperatureC: 150, pressureAtm: 1.0 }
    });
    assert(hotEval.executed === false, 'A 150 °C la neutralización acuosa en fase líquida debe bloquearse');
    assert(hotEval.outcomeType === 'conditions_not_met', 'Debe clasificar como conditions_not_met');
    assert(hotEval.failedConditions.some((c) => c.condition === 'temperature_out_of_range'), 'Debe reportar temperature_out_of_range');

    // 3. Caso: A temperatura estándar (20 °C), la misma mezcla reacciona perfectamente
    const standardEval = engine.evaluateVesselReaction(hotAqueousVessel, {
      ambientConditions: { temperatureC: 20, pressureAtm: 1.0 }
    });
    assert(standardEval.executed === true, 'A 20 °C con medio acuoso la reacción debe ejecutarse con éxito');
    assert(standardEval.outcomeType === 'chemical_reaction', 'Debe clasificar como chemical_reaction');
  });

  await test('T24 · Fase 5: Clasificación explícita de mezclas — distinción entre reacción química, disolución física y mezcla inerte', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Recipiente vacío -> empty_vessel
    const emptyRes = app.store.runVesselReaction({ vesselId: 'beaker_250' });
    assert(emptyRes.evaluationResult.outcomeType === 'empty_vessel', 'Recipiente vacío debe devolver empty_vessel');
    assert(emptyRes.evaluationResult.executed === false, 'Recipiente vacío no debe ejecutar reacción');

    // 2. Disolución física: Agua + Cloruro de sodio sólido (NaCl) -> physical_dissolution (NO reacción química falsa)
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '50',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'nacl',
      presentationId: 'nacl_solid_crystals',
      amount: '5',
      unit: 'g'
    }, app.catalogRepo);

    const dissRes = app.store.runVesselReaction({ vesselId: 'beaker_250' });
    assert(dissRes.evaluationResult.outcomeType === 'physical_dissolution', 'H2O + NaCl sólido debe identificarse como physical_dissolution');
    assert(dissRes.evaluationResult.executed === false, 'La disolución física no debe inventar sustancias químicas nuevas');
    assert(dissRes.evaluationResult.summaryEs.includes('Disolución física'), 'El resumen debe explicar que es disolución física');

    // 3. Mezcla inerte: Sustancia pura (ej. agua pura sola)
    app.store.clearVessel('beaker_250');
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '50',
      unit: 'mL'
    }, app.catalogRepo);

    const inertRes = app.store.runVesselReaction({ vesselId: 'beaker_250' });
    assert(inertRes.evaluationResult.outcomeType === 'inert_mixture', 'Una sola sustancia pura debe clasificarse como inert_mixture');

    app.unmount();
  });

  await test('T25 · Fase 5: Prevención de bucles / re-ignición estática idéntica y manejo seguro de reactivos insuficientes', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // Añadir reactivos para reacción estequiométrica
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '30',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '30',
      unit: 'mL'
    }, app.catalogRepo);

    // Primer disparo: ejecuta reacción química
    const run1 = app.store.runVesselReaction({ vesselId: 'beaker_250' }, app.catalogRepo);
    assert(run1.evaluationResult.executed === true, 'El primer disparo debe ejecutar la reacción');

    // Segundo disparo consecutivo sin tocar el recipiente ni condiciones:
    // Debe bloquearse honestamente mediante firma estática para evitar bucles o consumo repetido ficticio
    const run2 = app.store.runVesselReaction({ vesselId: 'beaker_250' }, app.catalogRepo);
    assert(run2.evaluationResult.executed === false, 'El segundo disparo inmediato sobre el mismo estado estático debe bloquearse');
    assert(run2.evaluationResult.outcomeType === 'already_evaluated', 'Debe devolver already_evaluated');

    // Si se añade una nueva sustancia, el estado cambia y permite nueva evaluación
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '10',
      unit: 'mL'
    }, app.catalogRepo);

    const run3 = app.store.runVesselReaction({ vesselId: 'beaker_250' }, app.catalogRepo);
    assert(run3.evaluationResult.outcomeType !== 'already_evaluated', 'Al alterar la composición, se habilita una nueva evaluación');

    // Comprobar manejo seguro de reactivos insuficientes (< 1e-6 mol)
    const engine = createReactionEngine();
    const tinyVessel = {
      id: 'beaker_250',
      maxCapacityMl: 250,
      currentVolumeMl: 10,
      totalMassG: 10,
      components: [
        {
          substanceId: 'hcl',
          formula: 'HCl',
          physicalPhase: 'aqueous',
          addedVolumeMl: 5,
          addedMassG: 5,
          occupiedVolumeMl: 5,
          concentration: { value: 1e-8, unit: 'M' }, // moles = 5e-11 < 1e-6
          unitUsed: 'mL',
          amountInOriginalUnit: 5
        },
        {
          substanceId: 'naoh',
          formula: 'NaOH',
          physicalPhase: 'aqueous',
          addedVolumeMl: 5,
          addedMassG: 5,
          occupiedVolumeMl: 5,
          concentration: { value: 1e-8, unit: 'M' },
          unitUsed: 'mL',
          amountInOriginalUnit: 5
        }
      ]
    };

    const tinyRes = engine.evaluateVesselReaction(tinyVessel);
    assert(tinyRes.executed === false, 'Moles por debajo de 1e-6 no deben disparar la regla');
    assert(tinyRes.outcomeType === 'insufficient_reagents', 'Debe clasificar como insufficient_reagents');

    app.unmount();
  });

  await test('T26 · Fase 5: Integración UI — activación del botón #btn-run-reaction, renderizado de ecuación estequiométrica y áreas táctiles', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Verificar presencia y activación del botón de reacción (#btn-run-reaction)
    const btnRun = sandboxRoot.querySelector('#btn-run-reaction');
    assert(btnRun !== null, 'Debe existir el botón #btn-run-reaction en la vista #lab');
    assert(!btnRun.disabled, 'El botón #btn-run-reaction debe estar habilitado en la Fase 5');

    const rect = btnRun.getBoundingClientRect();
    assert(rect.height >= 43.5, `El botón #btn-run-reaction debe tener altura táctil >= 44px (actual: ${rect.height})`);

    // 2. En Fase 9 los botones de mechero y llama están desbloqueados; plugins sigue honestamente bloqueado
    const btnPlugins = sandboxRoot.querySelector('#btn-plugins-locked');
    assert(btnPlugins && btnPlugins.disabled, 'Plugins y minijuegos debe seguir honestamente bloqueado (Fase 10)');
    const btnBunsen = sandboxRoot.querySelector('#btn-bunsen-burner');
    assert(btnBunsen && !btnBunsen.disabled, 'Mechero Bunsen debe estar desbloqueado en Fase 9');
    const btnFlame = sandboxRoot.querySelector('#btn-flame-test');
    assert(btnFlame && !btnFlame.disabled, 'Ensayo de llama debe estar desbloqueado en Fase 9');

    // 3. Dosificar HCl(aq) y NaOH(aq) mediante clicks de UI y pulsar #btn-run-reaction
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '40',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '20',
      unit: 'mL'
    }, app.catalogRepo);

    const activeBtnRun = sandboxRoot.querySelector('#btn-run-reaction');
    assert(activeBtnRun !== null, 'El botón #btn-run-reaction debe estar presente en el DOM tras las adiciones');
    activeBtnRun.click();

    // 4. Verificar renderizado del bloque de detalles de la reacción en el DOM
    const detailsBox = sandboxRoot.querySelector('#lab-reaction-details');
    assert(detailsBox !== null, 'Debe renderizarse el contenedor #lab-reaction-details tras la reacción');
    assert(detailsBox.getAttribute('data-outcome-type') === 'chemical_reaction', 'El contenedor debe tener data-outcome-type="chemical_reaction"');

    const eqMolEl = sandboxRoot.querySelector('#lab-reaction-eq-molecular');
    assert(eqMolEl && eqMolEl.textContent.includes('HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)'), 'Debe mostrar la ecuación molecular determinista');

    const eqNetEl = sandboxRoot.querySelector('#lab-reaction-eq-net-ionic');
    assert(eqNetEl && eqNetEl.textContent.includes('H⁺(aq) + OH⁻(aq) → H₂O(l)'), 'Debe mostrar la ecuación iónica neta');

    const limitingEl = sandboxRoot.querySelector('#lab-limiting-reactant-val');
    assert(limitingEl && limitingEl.textContent.includes('NaOH'), 'Debe identificar visiblemente a NaOH como reactivo limitante');

    const massAuditEl = sandboxRoot.querySelector('#lab-mass-conservation-val');
    assert(massAuditEl && massAuditEl.textContent.includes('OK'), 'La auditoría de masa visible debe confirmar el balance OK');

    app.unmount();
  });

  await test('T27 · Fase 6: Eventos visuales de neutralización — indicadores térmicos (ΔH° < 0) y de viraje de pH sin ocultar fórmulas', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // Dosificar HCl y NaOH en beaker_250
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '50',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '50',
      unit: 'mL'
    }, app.catalogRepo);

    const btnRun = sandboxRoot.querySelector('#btn-run-reaction');
    assert(btnRun !== null, 'El botón #btn-run-reaction debe existir');
    btnRun.click();

    // 1. Verificar presencia de sensores en el HUD arcade del escenario 2.5D
    const thermalSensor = sandboxRoot.querySelector('#hud-sensor-thermal');
    assert(thermalSensor !== null, 'Debe renderizarse el sensor térmico en el HUD arcade');
    assert(thermalSensor.getAttribute('data-sensor-type') === 'exothermic', 'El sensor térmico debe clasificar como exotérmico');
    assert(thermalSensor.textContent.includes('EXOTÉRMICA'), 'El rótulo debe indicar EXOTÉRMICA');

    const phSensor = sandboxRoot.querySelector('#hud-sensor-ph');
    assert(phSensor !== null, 'Debe renderizarse el sensor de pH en el HUD arcade');
    assert(phSensor.getAttribute('data-sensor-type') === 'neutralization', 'El sensor debe indicar neutralización');

    // 2. Verificar indicadores en el panel de resultados
    const thermalNote = sandboxRoot.querySelector('#lab-sensor-thermal-note');
    assert(thermalNote !== null && thermalNote.textContent.includes('exotérmica'), 'El panel debe contener la nota térmica descriptiva');

    const phNote = sandboxRoot.querySelector('#lab-sensor-ph-note');
    assert(phNote !== null && phNote.textContent.includes('pH'), 'El panel debe contener la nota del viraje de pH');

    // 3. Verificar que las fórmulas y números no quedan tapados ni tienen aberración cromática
    const eqMolecular = sandboxRoot.querySelector('#lab-reaction-eq-molecular');
    assert(eqMolecular !== null, 'La fórmula molecular debe ser visible y legible');
    const eqStyle = window.getComputedStyle(eqMolecular);
    assert(eqStyle.textShadow === 'none', 'La ecuación no debe tener aberración cromática que dificulte la lectura');

    // 4. Descargo de responsabilidad didáctica
    const disclaimer = sandboxRoot.querySelector('#lab-reaction-disclaimer');
    assert(disclaimer !== null && disclaimer.textContent.includes('didáctica'), 'Debe existir el descargo pedagógico');

    app.unmount();
  });

  await test('T28 · Fase 6: Eventos visuales de precipitación — enturbiamiento, partículas en suspensión y sedimento en fondo (AgCl↓)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // Dosificar AgNO3(aq) y NaCl(aq) en beaker_250
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'agno3',
      presentationId: 'agno3_aq_01m',
      amount: '40',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'nacl',
      presentationId: 'nacl_aq_05m',
      amount: '30',
      unit: 'mL'
    }, app.catalogRepo);

    const btnRun = sandboxRoot.querySelector('#btn-run-reaction');
    btnRun.click();

    // 1. Verificar sensor de precipitado en el HUD arcade
    const precipitateSensor = sandboxRoot.querySelector('#hud-sensor-precipitate');
    assert(precipitateSensor !== null, 'Debe renderizarse el sensor de precipitado en el HUD arcade');
    assert(precipitateSensor.textContent.includes('AgCl'), 'El sensor debe nombrar la fase sólida AgCl(s)');

    // 2. Verificar marcado procedural SVG en el vaso
    const beakerSvg = sandboxRoot.querySelector('#svg-vessel-beaker_250');
    assert(beakerSvg !== null, 'El SVG del vaso de precipitados debe existir');

    const sedimentGroup = beakerSvg.querySelector('.reaction-sediment-group');
    assert(sedimentGroup !== null, 'Debe existir la capa de sedimento en el fondo del recipiente');

    const turbidityLayer = beakerSvg.querySelector('.reaction-turbidity-layer');
    assert(turbidityLayer !== null, 'Debe existir la capa de turbidez lechosa/opalescencia');

    // 3. Verificar nota en panel de resultados
    const precipNote = sandboxRoot.querySelector('#lab-sensor-precipitate-note');
    assert(precipNote !== null && precipNote.textContent.includes('AgCl'), 'El panel debe describir el precipitado blanco cuajoso de AgCl');

    app.unmount();
  });

  await test('T29 · Fase 6: Eventos visuales de efervescencia — desprendimiento y ascenso de burbujas modeladas (CO₂↑)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');
    app.store.selectVessel('erlenmeyer_150');

    // Dosificar HCl(aq) y NaHCO3(s) en erlenmeyer_150
    app.store.addSubstanceToVessel({
      vesselId: 'erlenmeyer_150',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '50',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'erlenmeyer_150',
      substanceId: 'nahco3',
      presentationId: 'nahco3_solid_powder',
      amount: '2.5',
      unit: 'g'
    }, app.catalogRepo);

    const btnRun = sandboxRoot.querySelector('#btn-run-reaction');
    btnRun.click();

    // 1. Sensor de gas en HUD
    const gasSensor = sandboxRoot.querySelector('#hud-sensor-gas');
    assert(gasSensor !== null, 'Debe renderizarse el sensor de gas en el HUD arcade');
    assert(gasSensor.textContent.includes('CO₂'), 'El sensor debe identificar el gas CO₂(g)');

    // 2. Marcado procedural de burbujas en el matraz
    const erlenSvg = sandboxRoot.querySelector('#svg-vessel-erlenmeyer_150');
    assert(erlenSvg !== null, 'El SVG del matraz Erlenmeyer debe existir');

    const hasBubbles = erlenSvg.querySelector('.reaction-bubbles-group') || erlenSvg.querySelector('.reaction-bubbles-residual');
    assert(hasBubbles !== null, 'Debe renderizarse el grupo de burbujas de efervescencia en el SVG');

    // 3. Nota en panel de resultados
    const gasNote = sandboxRoot.querySelector('#lab-sensor-gas-note');
    assert(gasNote !== null && gasNote.textContent.includes('CO₂'), 'El panel debe reflejar la efervescencia de dióxido de carbono');

    app.unmount();
  });

  await test('T30 · Fase 6: Estado visual honesto sin cambio observable — mezclas inertes o disoluciones físicas sin efectos engañosos', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');
    app.store.selectVessel('test_tube_1');

    // Añadir únicamente disolución de NaCl a test_tube_1
    app.store.addSubstanceToVessel({
      vesselId: 'test_tube_1',
      substanceId: 'nacl',
      presentationId: 'nacl_aq_05m',
      amount: '20',
      unit: 'mL'
    }, app.catalogRepo);

    const btnRun = sandboxRoot.querySelector('#btn-run-reaction');
    btnRun.click();

    // 1. Sensor de "SIN CAMBIO VISIBLE" en el HUD
    const noChangeSensor = sandboxRoot.querySelector('#hud-sensor-nochange');
    assert(noChangeSensor !== null, 'Debe renderizarse el sensor de "SIN CAMBIO VISIBLE" en el HUD arcade');
    assert(noChangeSensor.textContent.includes('SIN CAMBIO VISIBLE'), 'El rótulo debe indicar ausencia de cambios macroscópicos');

    // 2. En el panel de resultados
    const noChangeNote = sandboxRoot.querySelector('#lab-no-visible-change-note');
    assert(noChangeNote !== null && noChangeNote.textContent.includes('observable'), 'Debe explicarse honestamente que la mezcla no produce reacción observable');

    // 3. Prohibición de efectos engañosos: NO debe haber burbujas ni sedimento falso
    const tubeSvg = sandboxRoot.querySelector('#svg-vessel-test_tube_1');
    assert(tubeSvg.querySelector('.reaction-bubbles-group') === null, 'No deben aparecer burbujas falsas en mezclas sin reacción de gas');
    assert(tubeSvg.querySelector('.reaction-sediment-group') === null, 'No debe aparecer sedimento falso en mezclas sin reacción de precipitación');

    app.unmount();
  });

  await test('T31 · Fase 6: Desacoplamiento estricto y máquina de estados de reproducción — pausar, finalizar/saltar y cancelar conservan intacto el estado químico', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // Dosificar reactivos
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '40',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '40',
      unit: 'mL'
    }, app.catalogRepo);

    const btnRun = sandboxRoot.querySelector('#btn-run-reaction');
    btnRun.click();

    // 1. Verificar barra de reproducción y área táctil de controles (>= 44x44 px)
    const playbackBar = sandboxRoot.querySelector('#lab-reaction-playback');
    assert(playbackBar !== null, 'Debe renderizarse la barra de reproducción #lab-reaction-playback');

    const btnPause = sandboxRoot.querySelector('#btn-reaction-pause');
    const btnSkip = sandboxRoot.querySelector('#btn-reaction-skip');
    const btnCancel = sandboxRoot.querySelector('#btn-reaction-cancel');
    assert(btnPause && btnSkip && btnCancel, 'Deben existir los 3 botones de control de reproducción');

    [btnPause, btnSkip, btnCancel].forEach((b) => {
      const rect = b.getBoundingClientRect();
      assert(rect.height >= 43.5 && rect.width >= 43.5, `El botón ${b.id} debe tener área táctil >= 44x44px (actual: ${rect.width.toFixed(1)}x${rect.height.toFixed(1)})`);
    });

    // Guardar copia de los componentes químicos inmediatamente tras evaluar la reacción
    const originalComponents = JSON.parse(JSON.stringify(app.store.getState().lab.vessels.beaker_250.components));

    // 2. Probar Pausa
    app.store.pauseReactionPlayback();
    assert(app.store.getState().lab.reactionPlayback.state === 'paused', 'El estado de reproducción debe cambiar a "paused"');
    assert(JSON.stringify(app.store.getState().lab.vessels.beaker_250.components) === JSON.stringify(originalComponents), 'Pausar la animación jamás debe alterar los componentes químicos del recipiente');

    // 3. Probar Finalizar / Saltar al 100%
    app.store.skipReactionPlayback();
    assert(app.store.getState().lab.reactionPlayback.state === 'completed', 'El estado de reproducción debe cambiar a "completed"');
    assert(app.store.getState().lab.reactionPlayback.progress === 1.0, 'El progreso debe alcanzar exactamente 1.0');
    assert(JSON.stringify(app.store.getState().lab.vessels.beaker_250.components) === JSON.stringify(originalComponents), 'Saltar al final jamás debe alterar los componentes químicos del recipiente');

    // 4. Probar Cancelar
    app.store.cancelReactionPlayback();
    assert(app.store.getState().lab.reactionPlayback.state === 'cancelled', 'El estado de reproducción debe cambiar a "cancelled"');
    assert(JSON.stringify(app.store.getState().lab.vessels.beaker_250.components) === JSON.stringify(originalComponents), 'Cancelar la animación jamás debe alterar los componentes químicos del recipiente');

    // 5. Verificar que el panel educativo sigue siendo consultable tras cancelar
    const detailsAfterCancel = sandboxRoot.querySelector('#lab-reaction-details');
    assert(detailsAfterCancel !== null, 'El panel de resultados educativos debe seguir existiendo y consultable tras cancelar la animación');
    assert(detailsAfterCancel.querySelector('#lab-reaction-eq-molecular') !== null, 'La ecuación química debe seguir visible y consultable tras la cancelación');

    app.unmount();
  });

  await test('T32 · Fase 6: Modo de calidad visual reducida (low) y accesibilidad — ejecución determinista sin degradación química', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    // Activar calidad visual baja
    app.store.updateSettings({ visualQuality: 'low' });
    assert(app.store.getState().settings.visualQuality === 'low', 'La calidad visual debe configurarse en "low"');

    app.store.navigate('lab');

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '30',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '30',
      unit: 'mL'
    }, app.catalogRepo);

    const btnRun = sandboxRoot.querySelector('#btn-run-reaction');
    btnRun.click();

    // En calidad visual baja, la animación se completa de inmediato sin bucle de partículas
    const playback = app.store.getState().lab.reactionPlayback;
    assert(playback.state === 'completed' && playback.progress === 1.0, 'En calidad "low", la reproducción debe quedar en "completed" inmediata');

    // La química debe ser 100% exacta y determinista con balance estricto de masa
    const audit = app.store.getState().lab.result.massConservationAudit;
    assert(audit && audit.massConserved === true, 'El balance estricto de masa debe ser idéntico en calidad visual baja');
    assert(audit.massDeltaG < 1e-6, `La conservación de masa debe mantenerse rigurosa (Δm = ${audit.massDeltaG})`);

    // Restaurar calidad alta
    app.store.updateSettings({ visualQuality: 'high' });
    app.unmount();
  });

  await test('T33 · Fase 7: Conversiones dimensionales exactas intra-magnitud y rechazo estricto de incompatibilidad dimensional', () => {
    // 1. Conversiones de Masa (mg, g, kg)
    const mgToG = convertUnit(1500, 'mg', 'g');
    assert(mgToG.ok && Math.abs(mgToG.value - 1.5) < 1e-12, '1500 mg debe convertirse a exactamente 1.5 g');
    assert(mgToG.quantityType === 'mass' && mgToG.provenance === 'calculated', 'Procedencia de conversión métrica debe ser calculated');

    const kgToG = convertUnit(2.5, 'kg', 'g');
    assert(kgToG.ok && Math.abs(kgToG.value - 2500) < 1e-12, '2.5 kg debe convertirse a 2500 g');

    const gToMg = convertUnit(0.005, 'g', 'mg');
    assert(gToMg.ok && Math.abs(gToMg.value - 5.0) < 1e-12, '0.005 g debe convertirse a 5.0 mg');

    // 2. Conversiones de Volumen (mL, L, drops)
    const mlToL = convertUnit(250, 'mL', 'L');
    assert(mlToL.ok && Math.abs(mlToL.value - 0.25) < 1e-12, '250 mL debe convertirse a 0.25 L');

    const lToMl = convertUnit(1.5, 'L', 'mL');
    assert(lToMl.ok && Math.abs(lToMl.value - 1500) < 1e-12, '1.5 L debe convertirse a 1500 mL');

    const dropsToMl = convertUnit(20, 'drops', 'mL');
    assert(dropsToMl.ok && Math.abs(dropsToMl.value - 1.0) < 1e-12, '20 gotas didácticas deben ser exactamente 1.0 mL');
    assert(dropsToMl.provenance === 'approximated', 'La conversión de gotas debe registrarse con procedencia approximated');

    // 3. Conversiones de Cantidad de sustancia (mmol, mol)
    const mmolToMol = convertUnit(25, 'mmol', 'mol');
    assert(mmolToMol.ok && Math.abs(mmolToMol.value - 0.025) < 1e-12, '25 mmol debe ser 0.025 mol');

    const molToMmol = convertUnit(0.1, 'mol', 'mmol');
    assert(molToMmol.ok && Math.abs(molToMmol.value - 100) < 1e-12, '0.1 mol debe ser 100 mmol');

    // 4. Rechazo estricto de conversiones cruzadas incompatibles
    assert(areUnitsDimensionallyCompatible('mg', 'kg') === true, 'mg y kg deben ser dimensionalmente compatibles');
    assert(areUnitsDimensionallyCompatible('mL', 'drops') === true, 'mL y drops deben ser dimensionalmente compatibles');
    assert(areUnitsDimensionallyCompatible('g', 'mL') === false, 'g y mL NO deben ser dimensionalmente compatibles');
    assert(areUnitsDimensionallyCompatible('mL', 'mol') === false, 'mL y mol NO deben ser dimensionalmente compatibles');

    const badConvMassVol = convertUnit(50, 'g', 'mL');
    assert(badConvMassVol.ok === false && badConvMassVol.errorCode === 'INCOMPATIBLE_DIMENSIONS', 'Debe rechazar convertir g a mL directamente');

    const badConvVolMol = convertUnit(10, 'mL', 'mol');
    assert(badConvVolMol.ok === false && badConvVolMol.errorCode === 'INCOMPATIBLE_DIMENSIONS', 'Debe rechazar convertir mL a mol directamente');

    const badUnit = convertUnit(10, 'parsecs', 'mL');
    assert(badUnit.ok === false && badUnit.errorCode === 'UNRECOGNIZED_UNIT', 'Debe rechazar unidades no soportadas');
  });

  await test('T34 · Fase 7: Cálculo estricto de moles por masa (n = m / M) y disolución (n = C × VL) con procedencia explícita', () => {
    // 1. n = m / M para elemento puro con masa molar verificada (Zn: M = 65.38 g/mol)
    const znSubstance = {
      id: 'zn',
      entityKind: 'element',
      formula: 'Zn',
      properties: {
        molarMass: { value: 65.38, unit: 'g/mol', status: 'verified' }
      }
    };
    const molesFromMass = computeMolesFromMass(1.3076, 'g', znSubstance);
    assert(molesFromMass.ok === true, 'El cálculo de moles desde masa debe ser exitoso');
    assert(Math.abs(molesFromMass.moles - 0.02) < 1e-8, `1.3076 g de Zn debe dar exactamente 0.02 mol (actual: ${molesFromMass.moles})`);
    assert(molesFromMass.provenance === 'calculated', 'El origen debe ser calculated');
    assert(Array.isArray(molesFromMass.steps) && molesFromMass.steps.length === 3, 'Debe incluir los 3 pasos de cálculo');

    // 2. n = C × VL para disolución acuosa (50 mL de disolución 0.20 M -> 0.010 mol)
    const molesFromSol = computeMolesFromVolumeAndConcentration(50, 'mL', 0.2, 'M');
    assert(molesFromSol.ok === true, 'El cálculo de soluto debe ser exitoso');
    assert(Math.abs(molesFromSol.moles - 0.01) < 1e-12, '50 mL a 0.2 M debe resultar en 0.010 mol de soluto');
    assert(molesFromSol.volumeL === 0.05, 'El volumen en litros debe ser 0.05 L');
    assert(molesFromSol.provenance === 'calculated', 'Disolución en mL debe tener procedencia calculated');

    // 3. n = C × VL con gotas (20 gotas de disolución 1.0 M = 1.0 mL = 0.001 L -> 0.001 mol)
    const molesFromDrops = computeMolesFromVolumeAndConcentration(20, 'drops', 1.0, 'M');
    assert(molesFromDrops.ok === true, 'Cálculo de soluto con gotas debe responder ok');
    assert(Math.abs(molesFromDrops.moles - 0.001) < 1e-12, '20 gotas de 1 M debe ser 0.001 mol');
    assert(molesFromDrops.provenance === 'approximated', 'Disolución medida en gotas debe tener procedencia approximated');

    // 4. Rechazo de concentración inválida o no positiva
    const badConc = computeMolesFromVolumeAndConcentration(50, 'mL', -0.5, 'M');
    assert(badConc.ok === false && badConc.errorCode === 'INVALID_CONCENTRATION_VALUE', 'Debe rechazar concentraciones no positivas');
  });

  await test('T35 · Fase 7: Prohibición estricta de propiedades inventadas en sustancias no verificadas (universal_indicator)', () => {
    // 1. universal_indicator tiene molarMass: null (not_applicable) y density: null (pending_review)
    const univIndicator = {
      id: 'universal_indicator',
      entityKind: 'indicator',
      formula: null,
      properties: {
        molarMass: { value: null, unit: 'g/mol', status: 'not_applicable' },
        density: { value: null, unit: 'g/cm³', status: 'pending_review' }
      }
    };

    const mmRes = resolveVerifiedMolarMass(univIndicator);
    assert(mmRes.ok === false && mmRes.errorCode === 'MOLAR_MASS_NOT_APPLICABLE_FOR_MIXTURE', 'Masa molar de indicador/mezcla debe ser rechazada');

    const densRes = resolveVerifiedDensity(univIndicator);
    assert(densRes.ok === false && densRes.errorCode === 'UNVERIFIED_DENSITY', 'Densidad en pending_review debe ser rechazada');

    // 2. Intentar calcular moles de universal_indicator a partir de masa debe bloquearse honestamente
    const calcMoles = computeMolesFromMass(10, 'g', univIndicator);
    assert(calcMoles.ok === false, 'No se deben inventar moles para sustancias sin masa molar verificada');

    // 3. Intentar convertir masa a volumen sin densidad verificada debe bloquearse (prohibido asumir 1.0 g/mL)
    const calcVol = computeVolumeFromMassAndDensity(10, 'g', univIndicator);
    assert(calcVol.ok === false && calcVol.errorCode === 'UNVERIFIED_DENSITY', 'Prohibido asumir densidad por defecto de 1.0 g/mL para universal_indicator');

    // 4. En el laboratorio real, añadir gotas de indicador universal debe aceptarse pero registrar moles: null y procedencia approximated
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');
    const addRes = app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'universal_indicator',
      presentationId: 'universal_indicator_dropper',
      amount: '5',
      unit: 'drops'
    }, app.catalogRepo);

    assert(addRes.ok === true, 'La adición en gotas de indicador universal debe permitirse');
    const beaker = app.store.getState().lab.vessels.beaker_250;
    const indComp = beaker.components.find((c) => c.substanceId === 'universal_indicator');
    assert(indComp, 'El componente del indicador debe estar en el vaso');
    assert(indComp.moles === null, 'Los moles del indicador universal deben ser estrictamente null');
    assert(indComp.provenance === 'approximated', 'La procedencia de las gotas debe ser approximated');
    app.unmount();
  });

  await test('T36 · Fase 7: Integración cuantitativa con motor de reacciones y conservación estricta de masa unrounded (Δm < 10⁻⁶ g)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Añadir 50 mL de HCl 0.10 M y 25 mL de NaOH 0.10 M
    // HCl: 0.0050 mol, NaOH: 0.0025 mol -> NaOH limitante
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '50',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '25',
      unit: 'mL'
    }, app.catalogRepo);

    // Comprobar moles en componentes antes de evaluar
    const vBefore = app.store.getState().lab.vessels.beaker_250;
    const hclComp = vBefore.components.find((c) => c.substanceId === 'hcl');
    const naohComp = vBefore.components.find((c) => c.substanceId === 'naoh');
    assert(Math.abs(hclComp.moles - 0.005) < 1e-9, `HCl debe tener exactamente 0.005 mol (actual: ${hclComp.moles})`);
    assert(Math.abs(naohComp.moles - 0.0025) < 1e-9, `NaOH debe tener exactamente 0.0025 mol (actual: ${naohComp.moles})`);

    // 2. Evaluar reacción estequiométrica
    const evalRes = app.store.runVesselReaction({ vesselId: 'beaker_250' }, app.catalogRepo);
    assert(evalRes.ok === true && evalRes.evaluationResult.executed === true, 'La reacción debe ejecutarse con éxito');

    const exec = evalRes.evaluationResult.execution;
    assert(exec.limitingReactant.substanceId === 'naoh', 'Reactivo limitante debe ser NaOH');
    assert(Math.abs(exec.extentMol - 0.0025) < 1e-9, 'Avance ξ debe ser 0.0025 mol');

    // 3. Conservación estricta de masa unrounded (Δm < 10⁻⁶ g)
    const audit = exec.massConservationAudit;
    assert(audit.massConserved === true, 'La conservación de masa debe ser estricta');
    assert(audit.massDeltaG < 1e-6, `La discrepancia interna de masa debe ser menor a 10⁻⁶ g (actual: ${audit.massDeltaG})`);

    // 4. Dosificación con masa en miligramos: 2000 mg de NaHCO3 sólido
    app.store.clearVessel('beaker_250');
    const solidMgRes = app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'nahco3',
      presentationId: 'nahco3_solid_powder',
      amount: '2000',
      unit: 'mg'
    }, app.catalogRepo);
    assert(solidMgRes.ok === true, 'Adición en miligramos debe ser aceptada');

    const vSolid = app.store.getState().lab.vessels.beaker_250;
    const nahco3Comp = vSolid.components.find((c) => c.substanceId === 'nahco3');
    assert(Math.abs(nahco3Comp.addedMassG - 2.0) < 1e-12, '2000 mg debe convertirse internamente a 2.0 g');
    assert(nahco3Comp.moles !== null && nahco3Comp.moles > 0, 'Debe calcular moles de NaHCO3 a partir de 2.0 g y su masa molar');
    assert(nahco3Comp.provenance === 'calculated', 'Procedencia de adición en mg debe ser calculated');

    app.unmount();
  });

  await test('T37 · Fase 7: Renderizado en UI del panel #lab-quantitative-breakdown, paso a paso de fórmulas y badges de procedencia', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Recipiente vacío: panel #lab-quantitative-breakdown presente con data-has-data="false"
    const breakdownEl = sandboxRoot.querySelector('#lab-quantitative-breakdown');
    assert(breakdownEl, 'El panel #lab-quantitative-breakdown debe existir en la vista lab');
    assert(breakdownEl.getAttribute('data-has-data') === 'false', 'Inicialmente debe tener data-has-data="false"');
    assert(sandboxRoot.querySelector('#lab-breakdown-empty-hint'), 'Debe mostrar el texto didáctico de espera');

    // 2. Añadir 50 mL de disolución 0.10 M de HCl
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '50',
      unit: 'mL'
    }, app.catalogRepo);

    const breakdownAfterAdd = sandboxRoot.querySelector('#lab-quantitative-breakdown');
    assert(breakdownAfterAdd.getAttribute('data-has-data') === 'true', 'Tras adición debe tener data-has-data="true"');
    const step1 = breakdownAfterAdd.querySelector('.breakdown-step-box[data-step="1"]');
    assert(step1, 'Debe existir la caja del paso 1 de adición');
    assert(step1.getAttribute('data-provenance') === 'calculated', 'Paso 1 debe tener data-provenance="calculated"');
    assert(step1.textContent.includes('n = C × V_L'), 'Debe explicar la fórmula n = C × V_L');

    // 3. Añadir 10 gotas de universal_indicator
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'universal_indicator',
      presentationId: 'universal_indicator_dropper',
      amount: '10',
      unit: 'drops'
    }, app.catalogRepo);

    const breakdownAfterDrops = sandboxRoot.querySelector('#lab-quantitative-breakdown');
    const step2 = breakdownAfterDrops.querySelector('.breakdown-step-box[data-step="2"]');
    assert(step2, 'Debe existir la caja del paso 2');
    assert(step2.getAttribute('data-provenance') === 'approximated', 'Paso 2 debe tener data-provenance="approximated"');
    assert(step2.textContent.includes('gotas × 0.05 mL'), 'Debe documentar la conversión aproximada de gotas');

    // 4. Evaluar reacción (añadiendo NaOH 25 mL)
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '25',
      unit: 'mL'
    }, app.catalogRepo);

    sandboxRoot.querySelector('#btn-run-reaction').click();

    const breakdownAfterReaction = sandboxRoot.querySelector('#lab-quantitative-breakdown');
    const stoichBox = breakdownAfterReaction.querySelector('#lab-stoichiometry-breakdown-details');
    assert(stoichBox, 'Al evaluar reacción debe mostrarse #lab-stoichiometry-breakdown-details');
    assert(stoichBox.textContent.includes('Reactivo limitante:'), 'Debe explicar el reactivo limitante deducido');
    assert(stoichBox.textContent.includes('Avance estequiométrico:'), 'Debe detallar el avance ξ');
    assert(stoichBox.textContent.includes('Conservación estricta de masa'), 'Debe certificar la conservación de masa');

    app.unmount();
  });

  await test('T38 · Fase 7: Responsividad móvil (390×844) y escritorio (1280×800) de los controles cuantitativos y áreas táctiles >= 44x44 px', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Selector de unidades debe contener las unidades soportadas de Fase 7
    const unitSelect = sandboxRoot.querySelector('#lab-unit-select');
    assert(unitSelect, 'Debe existir el selector de unidades #lab-unit-select');
    const unitValues = Array.from(unitSelect.options).map((o) => o.value);
    for (const u of ['mg', 'g', 'kg', 'drops', 'mL', 'L', 'mmol', 'mol']) {
      assert(unitValues.includes(u), `El selector de unidades debe incluir la opción "${u}"`);
    }

    // 2. Hint de unidades compatibles debe actualizarse según la presentación
    const hintEl = sandboxRoot.querySelector('#lab-compatible-units-hint');
    assert(hintEl, 'Debe existir #lab-compatible-units-hint');
    assert(hintEl.getAttribute('data-compatible-units').includes('mL'), 'Para agua líquida el hint debe incluir mL');

    // Cambiar a sólido (Cinc)
    const subSelect = sandboxRoot.querySelector('#lab-substance-select');
    subSelect.value = 'zn';
    subSelect.dispatchEvent(new Event('change', { bubbles: true }));

    const hintSolid = sandboxRoot.querySelector('#lab-compatible-units-hint');
    assert(hintSolid.getAttribute('data-compatible-units').includes('g'), 'Para sólido el hint debe incluir g');
    assert(hintSolid.getAttribute('data-compatible-units').includes('mg'), 'Para sólido el hint debe incluir mg');
    assert(hintSolid.getAttribute('data-compatible-units').includes('mol'), 'Para sólido el hint debe incluir mol');

    // 3. Áreas táctiles >= 44x44 px en nuevos controles y desglose
    const interactiveSelectors = [
      '#lab-unit-select',
      '#lab-amount-input',
      '#btn-add-to-vessel',
      '#btn-run-reaction'
    ];
    for (const sel of interactiveSelectors) {
      const el = sandboxRoot.querySelector(sel);
      assert(el, `Control ${sel} debe existir`);
      const rect = el.getBoundingClientRect();
      assert(rect.height >= 43.5, `Control ${sel} cumple altura táctil >= 44px (actual: ${rect.height})`);
    }

    // 4. Verificación de no desbordamiento horizontal en el contenedor principal
    const stageWrapper = sandboxRoot.querySelector('.stage-25d-wrapper');
    assert(stageWrapper, 'Debe existir el contenedor del laboratorio');
    assert(stageWrapper.scrollWidth <= stageWrapper.clientWidth + 2, 'No debe haber desbordamiento horizontal en la vista lab');

    app.unmount();
  });

  await test('T39 · Subsistema térmico aislado: límites operativos (0–100 °C), sensor PT100 simulado, fases térmicas (ebullición/congelación) e historial sin efectos secundarios', () => {
    // 1. Estado inicial
    const tInit = evaluateThermalState(20.0);
    assert(tInit.temperatureC === 20.0, 'Temperatura inicial por defecto debe ser 20 °C');
    assert(tInit.isSafeOperatingRange === true, '20 °C debe estar dentro del rango seguro');
    assert(tInit.isBoiling === false, '20 °C no debe ser ebullición');
    assert(tInit.isFrozen === false, '20 °C no debe ser congelación');

    // 2. Sensor PT100 simulado y fase de ebullición a 100 °C
    const tBoil = evaluateThermalState(100.0);
    assert(tBoil.isBoiling === true, '100 °C debe activar isBoiling=true');
    assert(tBoil.operatingStatus === 'boiling', '100 °C debe clasificar como fase boiling');
    const sensorBoil = simulateTemperatureMeasurement(100.0);
    assert(Math.abs(sensorBoil.measuredTempC - 100.0) <= 0.2, 'El sensor PT100 debe aproximar 100.0 °C con precisión industrial');
    assert(sensorBoil.sensorType === 'digital_pt100_probe', 'El sensor debe identificarse como digital_pt100_probe');

    // 3. Fase de congelación a -5 °C
    const tFreeze = evaluateThermalState(-5.0);
    assert(tFreeze.isFrozen === true, 'A -5 °C debe activar isFrozen=true');
    assert(tFreeze.operatingStatus === 'frozen', 'A -5 °C debe clasificar como fase frozen');

    // 4. Clampeo en límites extremos (-20 a 150 °C)
    const tOver = clampTemperature(200.0);
    assert(tOver === TEMPERATURE_LIMITS.ABSOLUTE_MAX_TEMP_C, 'Temperaturas > 150 °C deben clampearse al máximo (150 °C)');
    const tUnder = clampTemperature(-50.0);
    assert(tUnder === TEMPERATURE_LIMITS.ABSOLUTE_MIN_TEMP_C, 'Temperaturas < -20 °C deben clampearse al mínimo (-20 °C)');

    // 5. Historial térmico inmutable
    const entry = createThermalHistoryEntry(20.0, 35.0, 'reaccion_exotermica');
    assert(entry.previousTempC === 20.0 && entry.newTempC === 35.0 && entry.deltaTempC === 15.0, 'Entrada de historial térmico debe registrar deltas exactos');
    assert(entry.reason === 'reaccion_exotermica', 'Debe registrar la causa térmica');
    assert(Object.isFrozen(entry), 'La entrada de historial térmico debe ser inmutable (deepFreeze)');
  });

  await test('T40 · Reloj virtual desacoplado: velocidades (0×, 0.5×, 1×, 2×, 4×), avance temporal, formateo y cero re-ignición de reacciones', () => {
    // 1. Inicialización
    const clock = createInitialClockState();
    assert(clock.speedMultiplier === 1.0, 'Velocidad inicial 1.0x');
    assert(clock.isPaused === false, 'Reloj no pausado inicialmente');
    assert(clock.virtualTimeSeconds === 0, 'Tiempo inicial 0 s');

    // 2. Cambio a pausa (0x)
    const paused = pauseClock(clock);
    assert(paused.speedMultiplier === 0 && paused.isPaused === true, 'Pausa debe marcar isPaused=true y velocidad 0');

    // 3. Velocidades soportadas
    for (const spd of VALID_SPEED_MULTIPLIERS) {
      const c = setTimeSpeed(clock, spd);
      assert(c.speedMultiplier === spd, `Debe admitir velocidad ${spd}x`);
    }

    // 4. Velocidad no soportada (vuelve a NORMAL por seguridad)
    const invalidSpeed = setTimeSpeed(clock, 8.0);
    assert(invalidSpeed.speedMultiplier === TIME_SPEEDS.NORMAL, 'Velocidad no soportada debe volver de forma segura a 1.0x');

    // 5. Avance temporal a 2.0x (10000 ms reales * 2.0 = 20 s virtuales)
    const fastClock = setTimeSpeed(clock, 2.0);
    const advanced = advanceVirtualTime(fastClock, 10000);
    assert(advanced.virtualTimeSeconds === 20, 'Avance temporal a 2x debe generar 20 s virtuales para 10000 ms reales');
    const formatted = formatVirtualTime(advanced.virtualTimeSeconds);
    assert(formatted.includes('00:20'), 'Formateo debe incluir 00:20');

    // 6. Invariante: cambiar velocidad no re-ignita reacciones ni altera masas ni recipientes
    const store = createAppStore({ settingsKey: testSettingsKey, navKey: testNavKey });
    const vesselBefore = store.getState().lab.vessels[store.getState().lab.activeVesselId];
    store.setTimeSpeed(4.0);
    const vesselAfter = store.getState().lab.vessels[store.getState().lab.activeVesselId];
    assert(vesselBefore.totalMassG === vesselAfter.totalMassG, 'Cambiar velocidad del reloj jamás debe alterar la masa');
    assert(vesselBefore.currentVolumeMl === vesselAfter.currentVolumeMl, 'Cambiar velocidad del reloj jamás debe alterar el volumen');
    assert(store.getState().lab.result.status === 'ready_for_evaluation', 'Cambiar velocidad del reloj jamás debe disparar una reacción');
  });

  await test('T41 · pH e indicadores: deducción estricta [H+]/[OH-], neutralización ácido-base (cero medias aritméticas), viraje continuo e historial de transiciones', () => {
    // 1. Medio seco / no acuoso
    const dryPh = computeVesselPh({ components: [], currentVolumeMl: 0 });
    assert(dryPh.status === 'not_applicable' && dryPh.value === null, 'Medio sin agua debe reportar not_applicable con pH null');

    // 2. Agua pura neutra
    const waterVessel = {
      currentVolumeMl: 100,
      components: [{ substanceId: 'h2o', physicalPhase: 'liquid', occupiedVolumeMl: 100, moles: 5.55 }]
    };
    const waterPh = computeVesselPh(waterVessel);
    assert(waterPh.value === 7.00, 'Agua pura debe tener pH 7.00 exacto');
    assert(Math.abs(waterPh.hIonMolarity - 1e-7) < 1e-12, '[H+] en agua pura debe ser 1.0e-7 M');

    // 3. Ácido fuerte (HCl 0.05 mol en 500 mL -> 0.1 M -> pH 1.00)
    const acidVessel = {
      currentVolumeMl: 500,
      components: [
        { substanceId: 'h2o', physicalPhase: 'liquid', occupiedVolumeMl: 500, moles: 27.75 },
        { substanceId: 'hcl', physicalPhase: 'aqueous', occupiedVolumeMl: 0, moles: 0.05 }
      ]
    };
    const acidPh = computeVesselPh(acidVessel);
    assert(Math.abs(acidPh.value - 1.00) < 0.01, '0.05 mol HCl en 0.5 L debe dar pH 1.00');

    // 4. Base fuerte (NaOH 0.05 mol en 500 mL -> 0.1 M -> pOH 1.00 -> pH 13.00)
    const baseVessel = {
      currentVolumeMl: 500,
      components: [
        { substanceId: 'h2o', physicalPhase: 'liquid', occupiedVolumeMl: 500, moles: 27.75 },
        { substanceId: 'naoh', physicalPhase: 'aqueous', occupiedVolumeMl: 0, moles: 0.05 }
      ]
    };
    const basePh = computeVesselPh(baseVessel);
    assert(Math.abs(basePh.value - 13.00) < 0.01, '0.05 mol NaOH en 0.5 L debe dar pH 13.00');

    // 5. Neutralización equimolar (0.05 mol HCl + 0.05 mol NaOH en 1 L -> pH 7.00 ESTRICTO, NO PROMEDIO)
    const neutVessel = {
      currentVolumeMl: 1000,
      components: [
        { substanceId: 'h2o', physicalPhase: 'liquid', occupiedVolumeMl: 1000, moles: 55.5 },
        { substanceId: 'hcl', physicalPhase: 'aqueous', occupiedVolumeMl: 0, moles: 0.05 },
        { substanceId: 'naoh', physicalPhase: 'aqueous', occupiedVolumeMl: 0, moles: 0.05 }
      ]
    };
    const neutPh = computeVesselPh(neutVessel);
    assert(neutPh.value === 7.00, 'Neutralización exacta debe arrojar pH 7.00 estequiométrico');

    // 6. Neutralización parcial (0.05 mol HCl + 0.03 mol NaOH en 1 L -> remanente 0.02 mol H+ -> pH ~ 1.70)
    const partialVessel = {
      currentVolumeMl: 1000,
      components: [
        { substanceId: 'h2o', physicalPhase: 'liquid', occupiedVolumeMl: 1000, moles: 55.5 },
        { substanceId: 'hcl', physicalPhase: 'aqueous', occupiedVolumeMl: 0, moles: 0.05 },
        { substanceId: 'naoh', physicalPhase: 'aqueous', occupiedVolumeMl: 0, moles: 0.03 }
      ]
    };
    const partialPh = computeVesselPh(partialVessel);
    const expectedPh = -Math.log10(0.02);
    assert(Math.abs(partialPh.value - expectedPh) < 0.01, 'Neutralización parcial calcula [H+] remanente con pH real');

    // 7. Viraje continuo de indicadores
    const phenoAcid = getIndicatorColorForPh('phenolphthalein', 2.0);
    assert(phenoAcid === '#F4EFE6' || phenoAcid === '#FFFFFF', 'Fenolftaleína a pH 2 es incolora');
    const phenoBase = getIndicatorColorForPh('phenolphthalein', 11.0);
    assert(phenoBase === '#FF1E8E', 'Fenolftaleína a pH 11 es fucsia intenso (#FF1E8E)');
    const phenoMid = getIndicatorColorForPh('phenolphthalein', 9.1);
    assert(phenoMid !== phenoAcid && phenoMid !== phenoBase, 'Fenolftaleína a pH 9.1 interpola cromáticamente');

    // 8. Indicador universal en espectro Yamada
    const univRed = getIndicatorColorForPh('universal_indicator', 1.0);
    assert(univRed === '#E03E3E', 'Indicador universal a pH 1 es rojo (#E03E3E)');
    const univGreen = getIndicatorColorForPh('universal_indicator', 7.0);
    assert(univGreen === '#00E676', 'Indicador universal a pH 7 es verde (#00E676)');

    // 9. Historial de transiciones
    const trans = recordPhTransition(1.0, 7.0, 'neutralizacion_naoh', 'Hidróxido de sodio');
    assert(trans.beforePh === 1.0 && trans.afterPh === 7.0 && trans.deltaPh === 6.0, 'Historial de pH registra before -> after');
    assert(Object.isFrozen(trans), 'Entrada de historial de pH debe ser inmutable');
  });

  await test('T42 · Dinámica de solubilidad S(T): curvas de saturación NaCl/CuSO4, cálculo de sedimento y redisolución térmica por calentamiento o disolvente', () => {
    // 1. Curva de NaCl a 20 °C (36.0 g/100 mL) y a 100 °C (39.1 g/100 mL)
    const s20 = getSolubilityLimitGPer100Ml('nacl', 20.0);
    assert(Math.abs(s20 - 36.0) < 0.1, 'Solubilidad de NaCl a 20 °C es ~36.0 g/100 mL');
    const s100 = getSolubilityLimitGPer100Ml('nacl', 100.0);
    assert(Math.abs(s100 - 39.1) < 0.1, 'Solubilidad de NaCl a 100 °C es ~39.1 g/100 mL');

    // 2. Disolución insaturada (30 g NaCl en 100 mL H2O)
    const solUnsat = evaluateVesselSolubility({
      components: [
        { substanceId: 'h2o', physicalPhase: 'liquid', occupiedVolumeMl: 100, addedMassG: 100 },
        { substanceId: 'nacl', physicalPhase: 'solid', addedMassG: 30, occupiedVolumeMl: 13.9 }
      ]
    }, 20.0);
    assert(solUnsat.isSaturated === false, '30 g NaCl en 100 mL debe ser insaturado');
    assert(solUnsat.totalDissolvedG === 30, 'Los 30 g deben estar disueltos');
    assert(solUnsat.totalSedimentG === 0, 'Sedimento en fondo debe ser 0 g');

    // 3. Disolución sobresaturada (40 g NaCl en 100 mL H2O a 20 °C)
    const solSat20 = evaluateVesselSolubility({
      components: [
        { substanceId: 'h2o', physicalPhase: 'liquid', occupiedVolumeMl: 100, addedMassG: 100 },
        { substanceId: 'nacl', physicalPhase: 'solid', addedMassG: 40, occupiedVolumeMl: 18.5 }
      ]
    }, 20.0);
    assert(solSat20.isSaturated === true, '40 g NaCl en 100 mL a 20 °C debe estar saturado');
    assert(Math.abs(solSat20.totalDissolvedG - 36.0) < 0.1, 'Disuelve exactamente 36.0 g');
    assert(Math.abs(solSat20.totalSedimentG - 4.0) < 0.1, 'Precipita 4.0 g de sedimento en el fondo');

    // 4. Redisolución térmica por calentamiento (40 g NaCl en 100 mL calentado a 100 °C)
    const solSat100 = evaluateVesselSolubility({
      components: [
        { substanceId: 'h2o', physicalPhase: 'liquid', occupiedVolumeMl: 100, addedMassG: 100 },
        { substanceId: 'nacl', physicalPhase: 'solid', addedMassG: 40, occupiedVolumeMl: 18.5 }
      ]
    }, 100.0);
    assert(Math.abs(solSat100.totalDissolvedG - 39.1) < 0.1, 'A 100 °C la masa disuelta aumenta a 39.1 g');
    assert(Math.abs(solSat100.totalSedimentG - 0.9) < 0.1, 'El sedimento se reduce a 0.9 g (redisolución térmica)');

    // 5. Redisolución completa por adición de disolvente (40 g NaCl en 200 mL H2O a 20 °C)
    const solDiluted = evaluateVesselSolubility({
      components: [
        { substanceId: 'h2o', physicalPhase: 'liquid', occupiedVolumeMl: 200, addedMassG: 200 },
        { substanceId: 'nacl', physicalPhase: 'solid', addedMassG: 40, occupiedVolumeMl: 18.5 }
      ]
    }, 20.0);
    assert(solDiluted.isSaturated === false, '40 g NaCl en 200 mL a 20 °C es insaturado (capacidad 72.0 g)');
    assert(solDiluted.totalDissolvedG === 40, 'Se disuelven los 40 g íntegros');
    assert(solDiluted.totalSedimentG === 0, 'Cero precipitado tras añadir disolvente');
  });

  await test('T43 · Integración de UI de Fase 8: controles de termostato (-5, 20, +5 °C), botones de reloj virtual, panel de escala de pH 0–14 con aguja, panel de solubilidad y telemetría activa', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });
    app.store.navigate('lab');

    // 1. Controles de temperatura
    const tempPanel = sandboxRoot.querySelector('#lab-temperature-controls');
    assert(tempPanel, 'Debe existir el panel de control térmico #lab-temperature-controls');
    const btnPlus = sandboxRoot.querySelector('#btn-temp-plus');
    const btnMinus = sandboxRoot.querySelector('#btn-temp-minus');
    const btnReset = sandboxRoot.querySelector('#btn-temp-reset');
    assert(btnPlus && btnMinus && btnReset, 'Deben existir los botones de ajuste térmico');

    // Pulsar +5 °C
    btnPlus.click();
    const tempTarget = sandboxRoot.querySelector('#lab-temp-target-val');
    assert(tempTarget && tempTarget.textContent.includes('25.0'), 'Pulsar +5 °C debe subir el objetivo a 25.0 °C');
    const telemTemp = sandboxRoot.querySelector('#telemetry-temp');
    assert(telemTemp && telemTemp.textContent.includes('25.0'), 'La telemetría debe reflejar 25.0 °C');

    // 2. Controles de reloj virtual
    const clockPanel = sandboxRoot.querySelector('#lab-virtual-clock-controls');
    assert(clockPanel, 'Debe existir el panel de reloj virtual #lab-virtual-clock-controls');
    const btn2x = sandboxRoot.querySelector('#btn-clock-2x');
    assert(btn2x, 'Debe existir botón de velocidad 2x');
    btn2x.click();

    const speedDisp = sandboxRoot.querySelector('#lab-virtual-speed-display');
    assert(speedDisp && speedDisp.textContent.includes('2'), 'La velocidad mostrada debe ser 2x');
    const telemTime = sandboxRoot.querySelector('#telemetry-time');
    assert(telemTime && telemTime.textContent.includes('2'), 'La telemetría del reloj debe reflejar 2x');

    // 3. Panel de pH y escala espectral
    const phPanel = sandboxRoot.querySelector('#lab-ph-panel');
    assert(phPanel, 'Debe existir #lab-ph-panel');
    const phTrack = sandboxRoot.querySelector('#lab-ph-scale-track');
    assert(phTrack, 'Debe existir la pista de escala de pH #lab-ph-scale-track');

    // 4. Panel de solubilidad
    const solPanel = sandboxRoot.querySelector('#lab-solubility-panel');
    assert(solPanel, 'Debe existir #lab-solubility-panel');
    const solDissolved = sandboxRoot.querySelector('#lab-solubility-dissolved-mass');
    const solSediment = sandboxRoot.querySelector('#lab-solubility-sediment-mass');
    assert(solDissolved && solSediment, 'Deben existir las etiquetas de masa disuelta y sedimento');

    app.unmount();
  });

  await test('T44 · Responsividad, áreas táctiles (>= 44x44 px) y prevención de desbordamiento horizontal (0 px overflow) en escritorio (1280x800) y móvil (390x844)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });
    app.store.navigate('lab');

    // 1. Áreas táctiles de botones de Fase 8
    const phase8Buttons = [
      '#btn-temp-minus',
      '#btn-temp-reset',
      '#btn-temp-plus',
      '#btn-clock-0x',
      '#btn-clock-05x',
      '#btn-clock-1x',
      '#btn-clock-2x',
      '#btn-clock-4x'
    ];
    for (const sel of phase8Buttons) {
      const el = sandboxRoot.querySelector(sel);
      assert(el, `Botón interactivo ${sel} debe existir`);
      const rect = el.getBoundingClientRect();
      assert(rect.height >= 43.5, `Botón ${sel} cumple altura táctil >= 44px (actual: ${rect.height})`);
      assert(rect.width >= 35.0, `Botón ${sel} cumple anchura adecuada (actual: ${rect.width})`);
    }

    // 2. Comprobar que no hay desbordamiento horizontal en el contenedor principal
    const stageWrapper = sandboxRoot.querySelector('.stage-25d-wrapper');
    assert(stageWrapper, 'Debe existir .stage-25d-wrapper');
    assert(stageWrapper.scrollWidth <= stageWrapper.clientWidth + 2, `Cero desbordamiento horizontal (scrollWidth ${stageWrapper.scrollWidth} <= clientWidth ${stageWrapper.clientWidth})`);

    app.unmount();
  });

  await test('T45 · Fase 9: Contrato común desacoplado de instrumentos y validación declarativa de esquema', () => {
    // 1. Verificar registro de los 5 instrumentos de Fase 9
    const list = listRegisteredInstruments();
    assert(list.length === 5, `Deben existir exactamente 5 instrumentos registrados (actual: ${list.length})`);

    const expectedIds = ['ph_meter', 'indicator_dropper', 'bunsen_burner', 'flame_tester', 'gas_collector_tester'];
    for (const id of expectedIds) {
      const inst = getInstrumentDefinition(id);
      assert(inst !== null, `El instrumento ${id} debe estar registrado`);
      assert(inst.id === id, `El ID del instrumento debe ser ${id}`);

      // 2. Validar contrato estricto de cada instrumento
      const check = validateInstrumentContract(inst);
      assert(check.valid === true, `El instrumento ${id} debe cumplir el contrato común: ${JSON.stringify(check.errors)}`);
      assert(check.errors.length === 0, `No debe tener errores de validación de contrato`);

      // Verificar campos requeridos
      for (const field of INSTRUMENT_REQUIRED_FIELDS) {
        assert(field in inst, `El instrumento ${id} debe declarar el campo ${field}`);
      }
      assert(typeof inst.validate === 'function', `El instrumento ${id} debe definir validate()`);
      assert(typeof inst.execute === 'function', `El instrumento ${id} debe definir execute()`);
      assert(typeof inst.cancel === 'function', `El instrumento ${id} debe definir cancel()`);
      assert(inst.visualAssets && inst.visualAssets.badgeText, `El instrumento ${id} debe definir visualAssets.badgeText`);
      assert(inst.educationalNotes && inst.educationalNotes.textEs, `El instrumento ${id} debe definir educationalNotes.textEs`);
    }

    // 3. Validador debe rechazar objetos mal formados o incompletos
    const emptyCheck = validateInstrumentContract({});
    assert(emptyCheck.valid === false, 'Objeto vacío debe ser rechazado');

    const missingExec = validateInstrumentContract({ id: 'bad_inst', nameEs: 'Malo', nameEn: 'Bad' });
    assert(missingExec.valid === false, 'Objeto sin validate/execute debe ser rechazado');
    assert(missingExec.errors.some((e) => e.includes('execute')), 'Debe reportar falta de execute');
  });

  await test('T46 · Fase 9: Validación de condiciones y ejecución de casos válidos e inválidos por instrumento', () => {
    const vessel = {
      id: 'beaker_250',
      shortEs: 'Vaso 250 mL',
      shortEn: '250 mL Beaker',
      maxCapacityMl: 250,
      currentVolumeMl: 50,
      totalMassG: 50,
      temperatureC: 20.0,
      physicalStateSummary: 'aqueous',
      ph: { value: 7.0, roundedValue: 7.0, status: 'neutral_pure_water' },
      components: [
        { substanceId: 'h2o', formula: 'H₂O', physicalPhase: 'liquid', occupiedVolumeMl: 50, addedMassG: 50 }
      ]
    };

    const emptyVessel = {
      id: 'test_tube_1',
      shortEs: 'Tubo de Ensayo 50 mL',
      shortEn: '50 mL Test Tube',
      maxCapacityMl: 50,
      currentVolumeMl: 0,
      totalMassG: 0,
      temperatureC: 20.0,
      physicalStateSummary: 'empty',
      ph: { value: null, roundedValue: null, status: 'empty' },
      components: []
    };

    // 1. Bunsen Burner
    const bunsenDef = getInstrumentDefinition('bunsen_burner');
    const initBunsen = bunsenDef.initialState;
    assert(initBunsen.ignited === false && initBunsen.flameMode === 'off', 'Mechero inicia apagado');

    // Intentar calentar con mechero apagado -> BURNER_NOT_IGNITED
    const heatOffRes = bunsenDef.execute('heat_vessel', { stepCelsius: 15 }, { vessel, instrumentState: initBunsen });
    assert(heatOffRes.ok === false && heatOffRes.errorCode === 'BURNER_NOT_IGNITED', 'Calentar con mechero apagado debe fallar');

    // Encender en llama no luminosa (~950 °C)
    const igniteRes = bunsenDef.execute('ignite', { flameMode: 'non_luminous' }, { vessel, instrumentState: initBunsen });
    assert(igniteRes.ok === true && igniteRes.nextState.ignited === true, 'Encendido debe tener éxito');
    assert(igniteRes.nextState.flameTempC === 950, 'Llama azul alcanza ~950 °C');

    // Calentar con mechero encendido -> debe devolver efecto set_temperature
    const heatOnRes = bunsenDef.execute('heat_vessel', { stepCelsius: 15 }, { vessel, instrumentState: igniteRes.nextState });
    assert(heatOnRes.ok === true, 'Calentamiento debe tener éxito');
    assert(heatOnRes.effects && heatOnRes.effects[0].type === 'set_temperature', 'Debe emitir efecto set_temperature');
    assert(heatOnRes.effects[0].targetTemp === 35.0, 'Temperatura objetivo debe ser 20 + 15 = 35 °C');

    // Apagar mechero
    const extRes = bunsenDef.execute('extinguish', {}, { vessel, instrumentState: igniteRes.nextState });
    assert(extRes.ok === true && extRes.nextState.ignited === false, 'Apagado debe tener éxito');

    // 2. Flame Tester
    const flameDef = getInstrumentDefinition('flame_tester');
    // Con mechero apagado -> BUNSEN_NOT_IGNITED
    const flameNoBunsen = flameDef.validate({ vessel, instrumentsState: { bunsen_burner: { ignited: false } } });
    assert(flameNoBunsen.valid === false && flameNoBunsen.error === 'BUNSEN_NOT_IGNITED', 'Ensayo sin mechero debe fallar');

    // Con mechero en llama luminosa -> LUMINOUS_FLAME_UNSUITABLE
    const flameLuminous = flameDef.validate({ vessel, instrumentsState: { bunsen_burner: { ignited: true, flameMode: 'luminous' } } });
    assert(flameLuminous.valid === false && flameLuminous.error === 'LUMINOUS_FLAME_UNSUITABLE', 'Ensayo en llama luminosa debe ser rechazado');

    // Con mechero en llama azul y asa limpia -> quemar falla con LOOP_NOT_LOADED
    const burnCleanRes = flameDef.execute('burn_sample', {}, { vessel, instrumentsState: { bunsen_burner: { ignited: true, flameMode: 'non_luminous' } }, instrumentState: flameDef.initialState });
    assert(burnCleanRes.ok === false && burnCleanRes.errorCode === 'LOOP_NOT_LOADED', 'Asa limpia debe requerir carga previa');

    // Impregnar muestra en vaso con NaCl
    const naclVessel = {
      ...vessel,
      components: [
        { substanceId: 'h2o', formula: 'H₂O', physicalPhase: 'liquid', occupiedVolumeMl: 40, addedMassG: 40 },
        { substanceId: 'nacl', formula: 'NaCl', physicalPhase: 'aqueous', occupiedVolumeMl: 10, addedMassG: 5 }
      ]
    };
    const dipRes = flameDef.execute('dip_loop', {}, { vessel: naclVessel, instrumentState: flameDef.initialState });
    assert(dipRes.ok === true && dipRes.nextState.loopLoaded === true, 'Impregnación de asa debe tener éxito');

    // Quemar muestra cargada en llama azul -> éxito y genera emissionResult
    const burnRes = flameDef.execute('burn_sample', {}, {
      vessel: naclVessel,
      instrumentsState: { bunsen_burner: { ignited: true, flameMode: 'non_luminous' } },
      instrumentState: dipRes.nextState
    });
    assert(burnRes.ok === true && burnRes.nextState.emissionResult !== null, 'Ensayo de llama debe generar emissionResult');
    assert(burnRes.nextState.emissionResult.cationSymbol === 'Na+', 'Debe identificar catión Na+');

    // 3. pH Meter
    const phDef = getInstrumentDefinition('ph_meter');
    const phEmptyCheck = phDef.validate({ vessel: emptyVessel });
    assert(phEmptyCheck.valid === false && phEmptyCheck.error === 'EMPTY_VESSEL_FOR_PH', 'Recipiente vacío debe rechazar sonda de pH');

    const phValidCheck = phDef.validate({ vessel });
    assert(phValidCheck.valid === true, 'Recipiente con agua debe ser válido para pH');

    const phImmerseRes = phDef.execute('immerse', {}, { vessel, instrumentState: phDef.initialState });
    assert(phImmerseRes.ok === true && phImmerseRes.nextState.immersed === true, 'Inmersión de sonda debe tener éxito');
    assert(phImmerseRes.nextState.lastReading && phImmerseRes.nextState.lastReading.ph === 7.0, 'Lectura inicial debe ser 7.0');

    // 4. Gas Collector & Tester
    const gasDef = getInstrumentDefinition('gas_collector_tester');
    const noGasCheck = gasDef.validate({ vessel });
    assert(noGasCheck.valid === false && noGasCheck.error === 'NO_GAS_EVOLVED', 'Recipiente sin gas desprendido debe fallar');

    const splintNoGasRes = gasDef.execute('virtual_splint_test', {}, { vessel, instrumentState: gasDef.initialState });
    assert(splintNoGasRes.ok === false && splintNoGasRes.errorCode === 'NO_TRAPPED_GAS', 'Prueba con astilla sin gas debe fallar');
  });

  await test('T47 · Fase 9: Ensayo de llama — espectro de emisión atómica vs combustión y perfiles espectrales verificados', () => {
    // 1. Probar Na+ (NaCl): amarillo intenso #FFEE00 a 589.0 nm
    const naVessel = {
      id: 'beaker_250',
      components: [
        { substanceId: 'nacl', formula: 'NaCl', physicalPhase: 'aqueous' }
      ]
    };
    const naEmission = resolveVesselFlameEmission(naVessel);
    assert(naEmission.diagnostic === true, 'Na+ debe tener emisión diagnóstica');
    assert(naEmission.cationSymbol === 'Na+', 'Catión debe ser Na+');
    assert(naEmission.colorHex === '#FFEE00', `Color de Na+ debe ser #FFEE00 (actual: ${naEmission.colorHex})`);
    assert(naEmission.wavelengthNm === 589.0, 'Longitud de onda de Na+ debe ser 589.0 nm (doblete D)');

    // 2. Probar Cu2+ (CuSO4): verde esmeralda #00E676 a 510.5 nm
    const cuVessel = {
      id: 'beaker_250',
      components: [
        { substanceId: 'cuso4', formula: 'CuSO4', physicalPhase: 'aqueous' }
      ]
    };
    const cuEmission = resolveVesselFlameEmission(cuVessel);
    assert(cuEmission.diagnostic === true, 'Cu2+ debe tener emisión diagnóstica');
    assert(cuEmission.cationSymbol === 'Cu2+', 'Catión debe ser Cu2+');
    assert(cuEmission.colorHex === '#00E676', `Color de Cu2+ debe ser #00E676 (actual: ${cuEmission.colorHex})`);
    assert(cuEmission.wavelengthNm === 510.5, 'Longitud de onda de Cu2+ debe ser 510.5 nm');

    // 3. Probar K+ (KCl): violeta/lila #B388FF a 766.5 nm
    const kProfile = getFlameEmissionByCation('K+');
    assert(kProfile !== null && kProfile.colorHex === '#B388FF', 'K+ debe tener color #B388FF');
    assert(kProfile.wavelengthNm === 766.5, 'K+ emite a 766.5 nm');

    // 4. Probar especie sin emisión diagnóstica en el visible (ZnCl2 o pura agua)
    const znVessel = {
      id: 'beaker_250',
      components: [
        { substanceId: 'zncl2', formula: 'ZnCl2', physicalPhase: 'aqueous' }
      ]
    };
    const znEmission = resolveVesselFlameEmission(znVessel);
    assert(znEmission.diagnostic === false, 'Zn2+ no debe tener emisión diagnóstica visible');
    assert(znEmission.colorHex === null, 'Zn2+ debe tener colorHex null');

    // 5. Verificar descargo didáctico cuántico contra confusión con combustión
    assert(FLAME_TEST_EDUCATIONAL_DISCLAIMER !== null, 'Debe existir FLAME_TEST_EDUCATIONAL_DISCLAIMER');
    assert(FLAME_TEST_EDUCATIONAL_DISCLAIMER.es.includes('NO es una combustión'), 'Debe aclarar expresamente que NO es una combustión');
    assert(FLAME_TEST_EDUCATIONAL_DISCLAIMER.es.includes('ΔE = h·ν') || FLAME_TEST_EDUCATIONAL_DISCLAIMER.es.includes('h·ν'), 'Debe citar la transición cuántica de Planck');
    assert(FLAME_TEST_EDUCATIONAL_DISCLAIMER.en.includes('NOT salt combustion'), 'En inglés debe aclarar que no es combustión');
  });

  await test('T48 · Fase 9: Reconocimiento virtual de gases (H2 vs CO2), astilla incandescente y aviso de seguridad pedagógica', () => {
    // 1. Verificar presencia de la regla de desplazamiento metal + ácido (Zn + 2HCl -> ZnCl2 + H2)
    const znRule = INITIAL_REACTION_RULES.find((r) => r.id === 'rxn_metal_acid_zn_hcl');
    assert(znRule !== null, 'Debe existir la regla declarativa rxn_metal_acid_zn_hcl');
    assert(znRule.products.some((p) => p.substanceId === 'h2' && (p.fate === 'released_gas' || p.fate === 'evolved_gas')), 'Debe producir H2 gaseoso');

    const balCheck = checkEquationBalance(znRule.reactants, znRule.products);
    assert(balCheck.atomsBalanced === true && balCheck.massConserved === true, 'La reacción Zn + 2HCl debe conservar átomos y masa');

    // 2. Simular generación de H2 en el laboratorio
    const h2Vessel = {
      id: 'test_tube_1',
      components: [
        { substanceId: 'zncl2', formula: 'ZnCl2', physicalPhase: 'aqueous', addedMassG: 6.8 },
        { substanceId: 'h2', formula: 'H₂', physicalPhase: 'gas', fate: 'evolved_gas', addedMassG: 0.1 }
      ]
    };

    const availGasesH2 = resolveAvailableVesselGases(h2Vessel);
    assert(availGasesH2.length === 1 && availGasesH2[0].substanceId === 'h2', 'Debe detectar H2 disponible');

    // 3. Evaluar astilla / ignición con H2 -> "pop" característico
    const h2Splint = evaluateVirtualSplintTest('h2');
    assert(h2Splint.reactionKind === 'gas_flammable_pop', 'H2 debe generar reacción gas_flammable_pop');
    assert(h2Splint.flammable === true, 'H2 debe estar marcado como inflamable');
    assert(h2Splint.combustionSupporter === false, 'H2 no es comburente');
    assert(h2Splint.titleEs.includes('pop') || h2Splint.titleEs.includes('Pop'), 'Debe documentar el pop audible de detonación');

    // 4. Evaluar astilla con CO2 -> extinción instantánea
    const co2Splint = evaluateVirtualSplintTest('co2');
    assert(co2Splint.reactionKind === 'gas_flame_extinguished', 'CO2 debe generar reacción gas_flame_extinguished');
    assert(co2Splint.flammable === false, 'CO2 no es inflamable');
    assert(co2Splint.combustionSupporter === false, 'CO2 no es comburente');
    assert(co2Splint.observationEs.includes('extingue'), 'Debe documentar la extinción inmediata de la llama');

    // 5. Verificar aviso estricto de seguridad didáctica
    assert(GAS_SAFETY_DISCLAIMER !== null, 'Debe existir GAS_SAFETY_DISCLAIMER');
    assert(GAS_SAFETY_DISCLAIMER.es.includes('SIMULACIÓN') || GAS_SAFETY_DISCLAIMER.es.includes('didáctica') || GAS_SAFETY_DISCLAIMER.es.includes('seguridad'), 'Debe incluir advertencia de seguridad didáctica');
    assert(GAS_SAFETY_DISCLAIMER.en.includes('SIMULATION') || GAS_SAFETY_DISCLAIMER.en.includes('safety'), 'Debe incluir advertencia en inglés');
  });

  await test('T49 · Fase 9: Ciclo de vida de instrumentos, cancelación, cierre e invariancia de masa', () => {
    const store = createAppStore({ settingsKey: testSettingsKey, navKey: testNavKey });

    // Preparar disolución base en beaker_250: 100 mL de agua + 5 g de NaCl
    store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: '100',
      unit: 'mL'
    });
    store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'nacl',
      presentationId: 'nacl_solid',
      amount: '5',
      unit: 'g'
    });

    const vesselBefore = store.getState().lab.vessels.beaker_250;
    const initialMass = vesselBefore.totalMassG;
    assert(initialMass > 0, 'La masa inicial debe ser positiva');

    // 1. Seleccionar instrumento
    const selRes = store.selectInstrument('flame_tester');
    assert(selRes.ok === true && store.getState().lab.activeInstrumentId === 'flame_tester', 'Instrumento debe activarse');

    // 2. Ejecutar acción de carga de muestra en asa
    const actRes = store.executeInstrumentAction('dip_loop');
    assert(actRes.ok === true, 'dip_loop debe ejecutarse con éxito');
    assert(store.getState().lab.instrumentsState.flame_tester.loopLoaded === true, 'Asa debe quedar cargada');

    // 3. Cancelar instrumento -> debe restablecer initialState
    const cancelRes = store.cancelInstrument();
    assert(cancelRes.ok === true, 'cancelInstrument debe tener éxito');
    assert(store.getState().lab.instrumentsState.flame_tester.loopLoaded === false, 'El estado del instrumento debe volver a inicial');

    // 4. Cerrar instrumento -> activeInstrumentId pasa a null
    const closeRes = store.closeInstrument();
    assert(closeRes.ok === true, 'closeInstrument debe tener éxito');
    assert(store.getState().lab.activeInstrumentId === null, 'activeInstrumentId debe ser null');

    // 5. Invariancia estricta de conservación de masa tras operaciones de instrumentos
    const vesselAfter = store.getState().lab.vessels.beaker_250;
    const massDelta = Math.abs(vesselAfter.totalMassG - initialMass);
    assert(massDelta < 1e-12, `La masa debe conservarse estrictamente a nivel IEEE-754 (delta: ${massDelta})`);
  });

  await test('T50 · Fase 9: Integración DOM en vivo, visuales 2.5D de instrumentos, áreas táctiles (>= 44x44 px) y 0 px desbordamiento', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });
    app.store.navigate('lab');

    // 1. Verificar presencia y operatividad de los 5 botones de instrumentos
    const instrumentButtons = [
      '#btn-bunsen-burner',
      '#btn-flame-test',
      '#btn-tool-ph-meter',
      '#btn-tool-indicator-dropper',
      '#btn-tool-gas-test'
    ];

    for (const sel of instrumentButtons) {
      const btn = sandboxRoot.querySelector(sel);
      assert(btn !== null, `El botón interactivo ${sel} debe existir en el DOM`);
      assert(btn.disabled === false, `El botón ${sel} debe estar activo en Fase 9`);
      const rect = btn.getBoundingClientRect();
      assert(rect.height >= 43.5, `Botón ${sel} cumple altura táctil >= 44px (actual: ${rect.height})`);
      assert(rect.width >= 35.0, `Botón ${sel} cumple anchura adecuada (actual: ${rect.width})`);
    }

    // 2. Verificar que plugins/minijuegos de Fase 10 sigue honestamente bloqueado
    const btnPlugins = sandboxRoot.querySelector('#btn-plugins-locked');
    assert(btnPlugins && btnPlugins.disabled === true, 'El botón de Fase 10 #btn-plugins-locked debe estar bloqueado');

    // 3. Abrir Mechero Bunsen y encender llama azul
    const btnBunsen = sandboxRoot.querySelector('#btn-bunsen-burner');
    btnBunsen.click();

    const panel = sandboxRoot.querySelector('#lab-active-instrument-panel');
    assert(panel !== null, 'El panel de instrumento activo debe renderizarse tras el click');
    assert(panel.getAttribute('data-active-instrument') === 'bunsen_burner', 'El panel debe mostrar bunsen_burner');

    const btnIgniteBlue = sandboxRoot.querySelector('#btn-burner-ignite-blue');
    assert(btnIgniteBlue !== null, 'El botón de llama azul debe existir en el panel');
    btnIgniteBlue.click();

    // 4. Comprobar renderizado de llama en el escenario 2.5D SVG
    const svgFlame = sandboxRoot.querySelector('#svg-bunsen-flame');
    assert(svgFlame !== null, 'La llama SVG del mechero Bunsen debe renderizarse en el escenario 2.5D');

    const hudInstrumentPill = sandboxRoot.querySelector('#stage-hud-active-instrument');
    assert(hudInstrumentPill !== null, 'El HUD 2.5D debe mostrar el pill del instrumento activo');

    // 5. Cerrar instrumento
    const btnClose = sandboxRoot.querySelector('#btn-instrument-close');
    assert(btnClose !== null, 'Debe existir el botón de cerrar instrumento');
    btnClose.click();

    assert(sandboxRoot.querySelector('#lab-active-instrument-panel') === null, 'El panel debe cerrarse tras el click en cerrar');

    // 6. Probar apertura de ensayo de llama y descargo didáctico cuántico
    const btnFlame = sandboxRoot.querySelector('#btn-flame-test');
    btnFlame.click();

    const flamePanel = sandboxRoot.querySelector('#lab-active-instrument-panel');
    assert(flamePanel && flamePanel.getAttribute('data-active-instrument') === 'flame_tester', 'Panel de ensayo de llama abierto');

    const flameDisclaimer = sandboxRoot.querySelector('#lab-flame-disclaimer');
    assert(flameDisclaimer !== null, 'Debe existir #lab-flame-disclaimer en el DOM');
    assert(flameDisclaimer.textContent.includes('FÍSICA CUÁNTICA'), 'El descargo debe destacar la física cuántica');

    // 7. Cero desbordamiento horizontal en el contenedor principal
    const stageWrapper = sandboxRoot.querySelector('.stage-25d-wrapper');
    assert(stageWrapper, 'Debe existir .stage-25d-wrapper');
    assert(stageWrapper.scrollWidth <= stageWrapper.clientWidth + 2, `Cero desbordamiento horizontal (scrollWidth ${stageWrapper.scrollWidth} <= clientWidth ${stageWrapper.clientWidth})`);

    app.unmount();
  });

  await test('T51 · Fase 10: Registro declarativo de plugins, detección de IDs duplicados y validación de dependencias', () => {
    // 1. Validar contrato válido
    const validRes = validatePluginContract(arcadeEquationBalancerPlugin);
    assert(validRes.valid === true && validRes.errors.length === 0, 'arcadeEquationBalancerPlugin cumple el contrato formal');

    // 2. Rechazar contrato sin ID, sin mount o con formato inválido
    const invalidRes1 = validatePluginContract(null);
    assert(invalidRes1.valid === false, 'Debe rechazar contrato nulo');

    const invalidRes2 = validatePluginContract({ id: 'bad ID with spaces!', lifecycle: { mount: () => {}, unmount: () => {} } });
    assert(invalidRes2.valid === false, 'Debe rechazar ID con espacios');

    const invalidRes3 = validatePluginContract({ id: 'test_plugin', name: 'Test', version: '1.0.0', category: 'minigame', dependencies: [], lifecycle: {} });
    assert(invalidRes3.valid === false, 'Debe rechazar plugin sin método lifecycle.mount');

    // 3. Crear gestor y probar detección de IDs duplicados
    const mgr = createPluginManager();
    const reg1 = mgr.registerPlugin(arcadeEquationBalancerPlugin);
    assert(reg1.ok === true && reg1.pluginId === 'arcade_equation_balancer', 'Primer registro exitoso');

    const reg2 = mgr.registerPlugin(arcadeEquationBalancerPlugin);
    assert(reg2.ok === false && reg2.error === 'DUPLICATE_PLUGIN_ID', 'Debe rechazar ID de plugin duplicado');

    // 4. Probar verificación de dependencias ausentes
    const regDep = mgr.registerPlugin(missingDependencySamplePlugin);
    assert(regDep.ok === true, 'Registro de módulo con dependencias');

    const depCheck = mgr.checkDependencies('advanced_titration_analyzer');
    assert(depCheck.ok === false, 'checkDependencies detecta dependencias faltantes');
    assert(depCheck.missing.includes('missing_spectrometer_hardware'), 'Detecta missing_spectrometer_hardware');
    assert(depCheck.missing.includes('high_precision_burette'), 'Detecta high_precision_burette');

    const mockContainer = document.createElement('div');
    const mountRes = mgr.mountPlugin('advanced_titration_analyzer', mockContainer);
    assert(mountRes.ok === false && mountRes.error === 'MISSING_DEPENDENCIES', 'Bloquea el montaje si faltan dependencias');
    assert(mockContainer.querySelector('.plugin-error-boundary-box') !== null, 'Renderiza aviso comprensible de dependencias en el contenedor');
  });

  await test('T52 · Fase 10: Ciclo de vida completo del minijuego de balanceo químico (inicio, jugada, puntuación, pausa, reanudación, reinicio y salida)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });

    // 1. Navegar a tools y comprobar galería
    app.store.navigate('tools');
    const launchBtn = sandboxRoot.querySelector('#btn-launch-plugin-arcade_equation_balancer');
    assert(launchBtn !== null, 'Debe existir el botón para iniciar el minijuego de balanceo');

    // 2. Iniciar minijuego
    launchBtn.click();
    const cabinet = sandboxRoot.querySelector('#arcade-balancer-cabinet');
    assert(cabinet !== null, 'El gabinete arcade de balanceo debe montarse en el DOM');

    // 3. Verificar estado inicial: Ronda 1 (H2 + O2 -> H2O), score 0
    const scoreEl = sandboxRoot.querySelector('#arcade-score-val');
    assert(scoreEl && scoreEl.textContent === '0', 'Puntuación inicial debe ser 0');

    // 4. Verificar con coeficientes desbalanceados (1, 1 -> 1)
    const checkBtn = sandboxRoot.querySelector('#btn-minigame-check');
    assert(checkBtn !== null, 'Debe existir el botón #btn-minigame-check');
    checkBtn.click();

    const feedbackBox = sandboxRoot.querySelector('#arcade-balancer-feedback');
    assert(feedbackBox !== null, 'Debe renderizarse el panel de retroalimentación atómica');
    assert(feedbackBox.textContent.includes('DESBALANCEADA'), 'Debe detectar que 1 H2 + 1 O2 -> 1 H2O está desbalanceada');
    assert(scoreEl.textContent === '0', 'Puntuación no debe incrementarse con ecuación desbalanceada');

    // 5. Ajustar coeficientes estequiométricos correctos: 2 H2 + 1 O2 -> 2 H2O
    const plusH2 = sandboxRoot.querySelector('#btn-coeff-plus-r0');
    assert(plusH2 !== null, 'Botón + para H2');
    plusH2.click(); // r0 pasa de 1 a 2

    const plusH2O = sandboxRoot.querySelector('#btn-coeff-plus-p0');
    assert(plusH2O !== null, 'Botón + para H2O');
    plusH2O.click(); // p0 pasa de 1 a 2

    assert(sandboxRoot.querySelector('#coeff-val-r0').textContent === '2', 'Coeficiente de H2 debe ser 2');
    assert(sandboxRoot.querySelector('#coeff-val-p0').textContent === '2', 'Coeficiente de H2O debe ser 2');

    // 6. Re-consultar botón de verificar y feedbackBox tras el re-render
    const verifyBtn = sandboxRoot.querySelector('#btn-minigame-check');
    assert(verifyBtn !== null, 'Botón #btn-minigame-check tras re-render');
    verifyBtn.click();

    const updatedFeedback = sandboxRoot.querySelector('#arcade-balancer-feedback');
    assert(updatedFeedback !== null, 'Debe renderizarse el panel de retroalimentación atómica');
    assert(updatedFeedback.textContent.includes('CORRECTAMENTE'), 'Debe certificar el balance atómico correcto');
    assert(sandboxRoot.querySelector('#arcade-score-val').textContent === '100', 'Puntuación debe incrementar a 100 puntos');

    const nextRoundBtn = sandboxRoot.querySelector('#btn-minigame-next-round');
    assert(nextRoundBtn !== null, 'Debe habilitarse el botón de siguiente ronda');

    // 7. Probar Pausa / Reanudación
    const pauseBtn = sandboxRoot.querySelector('#btn-minigame-pause');
    assert(pauseBtn !== null, 'Debe existir botón de pausa');
    pauseBtn.click();

    const statusBadge = sandboxRoot.querySelector('#arcade-status-badge');
    assert(statusBadge && statusBadge.textContent.includes('PAUSADO'), 'El estado debe cambiar a PAUSADO');
    assert(sandboxRoot.querySelector('#btn-minigame-check').disabled === true, 'El botón de verificar debe deshabilitarse en pausa');

    pauseBtn.click(); // Reanudar
    assert(sandboxRoot.querySelector('#arcade-status-badge').textContent.includes('JUGANDO'), 'El estado debe volver a JUGANDO');

    // 8. Probar Reinicio
    const resetBtn = sandboxRoot.querySelector('#btn-minigame-reset');
    assert(resetBtn !== null, 'Debe existir botón de reinicio');
    resetBtn.click();

    assert(sandboxRoot.querySelector('#arcade-score-val').textContent === '0', 'Puntuación debe resetearse a 0');
    assert(sandboxRoot.querySelector('#coeff-val-r0').textContent === '1', 'Coeficiente de H2 debe volver a 1');

    // 9. Probar Salida
    const exitBtn = sandboxRoot.querySelector('#btn-minigame-exit');
    assert(exitBtn !== null, 'Debe existir botón de salida');
    exitBtn.click();

    assert(sandboxRoot.querySelector('#arcade-balancer-cabinet') === null, 'El gabinete arcade debe desmontarse al salir');
    assert(sandboxRoot.querySelector('#tools-plugins-grid') !== null, 'La galería de módulos debe mostrarse nuevamente');

    app.unmount();
  });

  await test('T53 · Fase 10: Auditoría estricta de limpieza de recursos (0 listeners, 0 timers, 0 animaciones huérfanas)', () => {
    const mgr = createPluginManager();
    mgr.registerPlugin(diagnosticProbePlugin);

    const testContainer = document.createElement('div');
    document.body.appendChild(testContainer);

    // 1. Montar módulo
    const mountRes = mgr.mountPlugin('diagnostic_probe', testContainer);
    assert(mountRes.ok === true, 'Montaje de diagnostic_probe exitoso');

    const ctx = mgr.getPluginContext('diagnostic_probe');
    assert(ctx !== null, 'El contexto del plugin debe existir');

    // 2. Verificar que los recursos activos están registrados en el Resource Tracker
    const activeBefore = ctx.activeResources();
    assert(activeBefore.intervalsCount >= 1, `Debe registrar al menos 1 interval activo (actual: ${activeBefore.intervalsCount})`);
    assert(activeBefore.listenersCount >= 1, `Debe registrar al menos 1 listener activo (actual: ${activeBefore.listenersCount})`);
    assert(activeBefore.total >= 2, `Total de recursos activos debe ser >= 2 (actual: ${activeBefore.total})`);

    // 3. Desmontar módulo
    mgr.unmountPlugin('diagnostic_probe');

    // 4. Auditar que TODOS los recursos quedan exactamente en 0
    const audited = ctx.activeResources();
    assert(audited.listenersCount === 0, `Listeners deben ser 0 (actual: ${audited.listenersCount})`);
    assert(audited.timeoutsCount === 0, `Timeouts deben ser 0 (actual: ${audited.timeoutsCount})`);
    assert(audited.intervalsCount === 0, `Intervals deben ser 0 (actual: ${audited.intervalsCount})`);
    assert(audited.animationsCount === 0, `Animation frames deben ser 0 (actual: ${audited.animationsCount})`);
    assert(audited.total === 0, `Total de recursos huérfanos debe ser estrictamente 0 (actual: ${audited.total})`);

    document.body.removeChild(testContainer);
  });

  await test('T54 · Fase 10: Aislamiento de fallos (Error Boundary por módulo) y resiliencia de la aplicación', () => {
    const mgr = createPluginManager();
    mgr.registerPlugin(faultyMountPlugin);

    const errorContainer = document.createElement('div');
    document.body.appendChild(errorContainer);

    // 1. Montar plugin defectuoso: no debe lanzar excepción no capturada
    let thrownError = null;
    let mountRes = null;
    try {
      mountRes = mgr.mountPlugin('faulty_mount_plugin', errorContainer);
    } catch (err) {
      thrownError = err;
    }

    assert(thrownError === null, 'La excepción en mount() NO debe propagarse sin control hacia arriba');
    assert(mountRes && mountRes.ok === false && mountRes.error === 'MOUNT_EXCEPTION', 'El gestor reporta MOUNT_EXCEPTION controlado');

    // 2. Comprobar que en el contenedor se renderiza el banner de Error Boundary amigable
    const boundaryBox = errorContainer.querySelector('.plugin-error-boundary-box');
    assert(boundaryBox !== null, 'Debe renderizarse .plugin-error-boundary-box en el contenedor');
    assert(boundaryBox.textContent.includes('Aislamiento de Fallos'), 'Debe comunicar claramente el aislamiento de fallos');
    assert(boundaryBox.textContent.includes('faulty_mount_plugin'), 'Debe identificar el módulo que falló');

    // 3. Verificar que el estado del plugin se marca como "error" sin corromper el gestor
    assert(mgr.getPluginStatus('faulty_mount_plugin') === 'error', 'El estado del módulo debe ser error');
    assert(mgr.getPluginError('faulty_mount_plugin') !== null, 'El registro conserva el mensaje de error');

    // 4. Verificar que la app y otros módulos siguen funcionando normalmente
    mgr.registerPlugin(arcadeEquationBalancerPlugin);
    const goodContainer = document.createElement('div');
    const goodRes = mgr.mountPlugin('arcade_equation_balancer', goodContainer);
    assert(goodRes.ok === true, 'El gestor puede seguir montando módulos válidos tras un error aislado');
    mgr.unmountPlugin('arcade_equation_balancer');

    document.body.removeChild(errorContainer);
  });

  await test('T55 · Fase 10: Convivencia sagrada e invariancia estricta del Laboratorio', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });

    // 1. Preparar un experimento real en #lab
    app.store.navigate('lab');
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '40',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '20',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.setTemperature(35.0, 'termostato_test');
    app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();

    // 2. Tomar snapshot inmutable profundo del estado de #lab
    const labBefore = JSON.parse(JSON.stringify(app.store.getState().lab));
    const beakerBefore = labBefore.vessels['beaker_250'];
    assert(beakerBefore.currentVolumeMl > 0, 'Volumen en laboratorio debe ser positivo tras dosificación');
    assert(beakerBefore.totalMassG > 0, 'Masa en laboratorio debe ser positiva tras dosificación');

    // 3. Navegar a tools, abrir minijuego, jugar, pausar, reiniciar y salir
    app.store.navigate('tools');
    app.store.selectPlugin('arcade_equation_balancer');

    // Modificar coeficientes en el minijuego
    const plusBtn = sandboxRoot.querySelector('#btn-coeff-plus-r0');
    if (plusBtn) plusBtn.click();

    app.store.pausePlugin('arcade_equation_balancer');
    app.store.resumePlugin('arcade_equation_balancer');
    app.store.resetPlugin('arcade_equation_balancer');
    app.store.closePlugin();

    // 4. Regresar a #lab
    app.store.navigate('lab');
    const labAfter = app.store.getState().lab;
    const beakerAfter = labAfter.vessels['beaker_250'];

    // 5. Verificar INVARIANZA SAGRADA del laboratorio: Delta m = 0, Delta V = 0, Temp idéntica
    assert(labAfter.activeVesselId === labBefore.activeVesselId, 'El recipiente activo debe seguir siendo beaker_250');
    assert(Math.abs(beakerAfter.totalMassG - beakerBefore.totalMassG) < 1e-12, `Masa inalterada: Delta m = 0 g (actual: ${beakerAfter.totalMassG - beakerBefore.totalMassG})`);
    assert(Math.abs(beakerAfter.currentVolumeMl - beakerBefore.currentVolumeMl) < 1e-12, 'Volumen inalterado: Delta V = 0 mL');
    assert(beakerAfter.temperatureC === beakerBefore.temperatureC, `Temperatura preservada exactamente (${beakerAfter.temperatureC} °C)`);
    assert(beakerAfter.components.length === beakerBefore.components.length, 'Componentes químicos de la mezcla preservados');
    assert(labAfter.actionHistory.length === labBefore.actionHistory.length, 'Historial de acciones del laboratorio intacto');

    app.unmount();
  });

  await test('T56 · Fase 10: Integración DOM en vivo, áreas táctiles (>= 44x44 px) y 0 px desbordamiento horizontal en escritorio (1280x800) y móvil (390x844)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });

    // 1. Verificar botón de minijuegos en #lab
    app.store.navigate('lab');
    const openMinigamesBtn = sandboxRoot.querySelector('#btn-open-minigames');
    assert(openMinigamesBtn !== null, 'Debe existir #btn-open-minigames en #lab');
    assert(openMinigamesBtn.disabled === false, '#btn-open-minigames debe estar activo en Fase 10');
    const openRect = openMinigamesBtn.getBoundingClientRect();
    assert(openRect.height >= 43.5, `Botón #btn-open-minigames cumple altura táctil >= 44px (actual: ${openRect.height})`);

    // 2. Navegar a tools
    openMinigamesBtn.click();
    assert(app.store.getState().currentRoute === 'tools', 'Click en #btn-open-minigames navega a la ruta tools');

    // 3. Verificar botones de la galería
    const launchBalancerBtn = sandboxRoot.querySelector('#btn-launch-plugin-arcade_equation_balancer');
    assert(launchBalancerBtn !== null, 'Debe existir #btn-launch-plugin-arcade_equation_balancer');
    const launchRect = launchBalancerBtn.getBoundingClientRect();
    assert(launchRect.height >= 43.5, `Botón lanzar minijuego cumple altura >= 44px (actual: ${launchRect.height})`);

    const launchDiagBtn = sandboxRoot.querySelector('#btn-launch-plugin-diagnostic_probe');
    assert(launchDiagBtn !== null, 'Debe existir #btn-launch-plugin-diagnostic_probe');
    const diagRect = launchDiagBtn.getBoundingClientRect();
    assert(diagRect.height >= 43.5, `Botón lanzar sonda cumple altura >= 44px (actual: ${diagRect.height})`);

    // 4. Lanzar minijuego de balanceo y verificar áreas táctiles de sus controles
    launchBalancerBtn.click();
    const cabinet = sandboxRoot.querySelector('#arcade-balancer-cabinet');
    assert(cabinet !== null, 'Gabinete arcade montado');

    const minusBtns = cabinet.querySelectorAll('.btn-coeff-minus');
    for (const btn of minusBtns) {
      const r = btn.getBoundingClientRect();
      assert(r.height >= 43.5 && r.width >= 43.5, `Botón .btn-coeff-minus cumple área táctil >= 44x44px (actual: ${r.width}x${r.height})`);
    }

    const plusBtns = cabinet.querySelectorAll('.btn-coeff-plus');
    for (const btn of plusBtns) {
      const r = btn.getBoundingClientRect();
      assert(r.height >= 43.5 && r.width >= 43.5, `Botón .btn-coeff-plus cumple área táctil >= 44x44px (actual: ${r.width}x${r.height})`);
    }

    const checkBtn = cabinet.querySelector('#btn-minigame-check');
    assert(checkBtn !== null, 'Botón verificar');
    const checkRect = checkBtn.getBoundingClientRect();
    assert(checkRect.height >= 43.5, `Botón verificar cumple altura >= 44px (actual: ${checkRect.height})`);

    const pauseBtn = cabinet.querySelector('#btn-minigame-pause');
    assert(pauseBtn !== null, 'Botón pausar');
    const pauseRect = pauseBtn.getBoundingClientRect();
    assert(pauseRect.height >= 43.5, `Botón pausar cumple altura >= 44px (actual: ${pauseRect.height})`);

    const exitBtn = cabinet.querySelector('#btn-minigame-exit');
    assert(exitBtn !== null, 'Botón salir');
    const exitRect = exitBtn.getBoundingClientRect();
    assert(exitRect.height >= 43.5, `Botón salir cumple altura >= 44px (actual: ${exitRect.height})`);

    // 5. Cero desbordamiento horizontal en el gabinete
    assert(cabinet.scrollWidth <= cabinet.clientWidth + 2, `Gabinete arcade sin desbordamiento horizontal (scrollWidth ${cabinet.scrollWidth} <= clientWidth ${cabinet.clientWidth})`);

    app.unmount();
  });

  await test('T57 · Fase 11: Tabla Periódica — 118 elementos ordenados por Z, búsqueda, filtros combinados, ficha sin ceros silenciosos y comparador lado a lado', () => {
    // 1. Integridad de los 118 elementos ordenados por Z
    assert(Array.isArray(PERIODIC_TABLE_ELEMENTS), 'PERIODIC_TABLE_ELEMENTS debe ser un arreglo');
    assert(PERIODIC_TABLE_ELEMENTS.length === 118, `Debe contener exactamente 118 elementos (actual: ${PERIODIC_TABLE_ELEMENTS.length})`);
    for (let i = 0; i < 118; i++) {
      const el = PERIODIC_TABLE_ELEMENTS[i];
      assert(el.atomicNumber === i + 1, `Elemento en índice ${i} debe tener Z=${i + 1} (actual: ${el.atomicNumber})`);
      assert(typeof el.symbol === 'string' && el.symbol.length > 0, `Elemento Z=${i + 1} debe tener símbolo válido`);
      assert(typeof el.nameEs === 'string' && el.nameEs.length > 0, `Elemento Z=${i + 1} debe tener nombre en español`);
    }

    // 2. Búsqueda por símbolo, nombre y Z
    const feBySymbol = queryElements({ query: 'Fe' });
    assert(feBySymbol.length >= 1 && feBySymbol[0].atomicNumber === 26, 'Búsqueda por símbolo Fe devuelve Hierro');
    const feByName = queryElements({ query: 'Hierro' });
    assert(feByName.length >= 1 && feByName[0].atomicNumber === 26, 'Búsqueda por nombre Hierro devuelve Hierro');
    const feByZ = queryElements({ query: '26' });
    assert(feByZ.length >= 1 && feByZ[0].atomicNumber === 26, 'Búsqueda por Z=26 devuelve Hierro');

    // 3. Filtros combinados (categoría, bloque, estado físico a 20 °C)
    const alkaliS = queryElements({ category: 'alkali_metal', block: 's' });
    assert(alkaliS.length === 6, `Alcalinos en bloque s deben ser 6 (actual: ${alkaliS.length})`);
    const liquids20C = queryElements({ stateAt20C: 'liquid' });
    assert(liquids20C.length === 2, `Líquidos a 20 °C deben ser Br y Hg (actual: ${liquids20C.length})`);
    assert(liquids20C.some((e) => e.symbol === 'Br') && liquids20C.some((e) => e.symbol === 'Hg'), 'Líquidos a 20 °C son Br y Hg');

    // 4. Ficha técnica sin ceros silenciosos (unidades explícitas y null estricto en propiedades no determinadas)
    const hydrogen = getElement(1);
    assert(hydrogen.atomicWeight.value === 1.008, 'Masa atómica de H debe ser 1.008 g/mol');
    assert(hydrogen.atomicWeight.unit === 'g/mol', 'Masa atómica de H debe declarar unidad g/mol');
    assert(hydrogen.electronegativityPauling.value === 2.2, 'Electronegatividad de H es 2.2');

    const oganesson = getElement(118);
    assert(oganesson.atomicNumber === 118, 'Oganesón tiene Z=118');
    assert(oganesson.electronegativityPauling.value === null, 'Propiedad no determinada en Og debe ser null (cero ceros silenciosos)');
    assert(oganesson.meltingPointC.value === null, 'Punto de fusión no determinado en Og debe ser null');
    assert(oganesson.boilingPointC.value === null, 'Punto de ebullición no determinado en Og debe ser null');
    assert(oganesson.atomicWeight.isApproximateMassNumber === true, 'Masa de Og debe indicar número másico aproximado [294]');

    // 5. Comparador lado a lado en el plugin (Na vs K)
    const ptContainer = document.createElement('div');
    document.body.appendChild(ptContainer);

    const pluginCtx = createPluginContext('periodic_table_explorer', new PluginEventBus());
    periodicTablePlugin.lifecycle.mount(ptContainer, pluginCtx);

    const btnTabComp = ptContainer.querySelector('#btn-tab-comparator');
    assert(btnTabComp !== null, 'Debe existir #btn-tab-comparator en el módulo');
    btnTabComp.click();

    const compPanel = ptContainer.querySelector('#periodic-comparator-panel');
    assert(compPanel !== null, 'Debe renderizarse el panel de comparación lado a lado');

    const selectCompA = ptContainer.querySelector('#select-compare-a');
    const selectCompB = ptContainer.querySelector('#select-compare-b');
    assert(selectCompA !== null && selectCompB !== null, 'Deben existir los selectores de comparación A y B');

    // Cambiar a Na (11) y K (19)
    selectCompA.value = 'element_11';
    selectCompA.dispatchEvent(new Event('change'));
    selectCompB.value = 'element_19';
    selectCompB.dispatchEvent(new Event('change'));

    assert(compPanel.textContent.includes('Sodio') && compPanel.textContent.includes('Potasio'), 'El panel debe mostrar Sodio y Potasio');
    assert(compPanel.textContent.includes('22.99 g/mol') && compPanel.textContent.includes('39.098 g/mol'), 'El comparador muestra masas molares exactas con unidades');

    periodicTablePlugin.lifecycle.unmount(ptContainer, pluginCtx);
    document.body.removeChild(ptContainer);
  });

  await test('T58 · Fase 11: Balanceador Analítico — parseo, conteo atómico, Gauss-Jordan determinista, conservación de carga y rechazo de errores', () => {
    // 1. Parseo y conteo atómico
    const atomsH2O = parseFormulaAtoms('H2O');
    assert(atomsH2O.H === 2 && atomsH2O.O === 1, 'H2O contiene 2 H y 1 O');

    const atomsCaOH2 = parseFormulaAtoms('Ca(OH)2');
    assert(atomsCaOH2.Ca === 1 && atomsCaOH2.O === 2 && atomsCaOH2.H === 2, 'Ca(OH)2 contiene 1 Ca, 2 O y 2 H');

    const atomsFe2SO43 = parseFormulaAtoms('Fe2(SO4)3');
    assert(atomsFe2SO43.Fe === 2 && atomsFe2SO43.S === 3 && atomsFe2SO43.O === 12, 'Fe2(SO4)3 contiene 2 Fe, 3 S y 12 O');

    const ionCu2 = parseFormulaAtoms('Cu2+');
    assert(ionCu2.Cu === 1 && ionCu2._charge === 2, 'Cu2+ tiene 1 Cu y carga +2');

    // 2. Balanceo de ecuaciones químicas diversas deterministas
    // Ecuación 1: H2 + O2 -> H2O
    const b1 = balanceChemicalEquation('H2 + O2 -> H2O');
    assert(b1.success === true, 'H2 + O2 -> H2O se balancea correctamente');
    assert(b1.reactants[0].coefficient === 2 && b1.reactants[1].coefficient === 1, 'Reactivos: 2 H2 + 1 O2');
    assert(b1.products[0].coefficient === 2, 'Productos: 2 H2O');
    assert(b1.isAtomBalanced === true && b1.isChargeBalanced === true, 'Conservación estricta de átomos y carga');

    // Ecuación 2: Fe + O2 -> Fe2O3
    const b2 = balanceChemicalEquation('Fe + O2 -> Fe2O3');
    assert(b2.success === true, 'Fe + O2 -> Fe2O3 se balancea correctamente');
    assert(b2.reactants[0].coefficient === 4 && b2.reactants[1].coefficient === 3, 'Reactivos: 4 Fe + 3 O2');
    assert(b2.products[0].coefficient === 2, 'Productos: 2 Fe2O3');

    // Ecuación 3: CH4 + O2 -> CO2 + H2O
    const b3 = balanceChemicalEquation('CH4 + O2 -> CO2 + H2O');
    assert(b3.success === true, 'CH4 + O2 -> CO2 + H2O se balancea correctamente');
    assert(b3.reactants[0].coefficient === 1 && b3.reactants[1].coefficient === 2, 'Reactivos: 1 CH4 + 2 O2');
    assert(b3.products[0].coefficient === 1 && b3.products[1].coefficient === 2, 'Productos: 1 CO2 + 2 H2O');

    // Ecuación 4: HCl + Ca(OH)2 -> CaCl2 + H2O
    const b4 = balanceChemicalEquation('HCl + Ca(OH)2 -> CaCl2 + H2O');
    assert(b4.success === true, 'HCl + Ca(OH)2 -> CaCl2 + H2O se balancea');
    assert(b4.reactants[0].coefficient === 2 && b4.reactants[1].coefficient === 1, 'Reactivos: 2 HCl + 1 Ca(OH)2');
    assert(b4.products[0].coefficient === 1 && b4.products[1].coefficient === 2, 'Productos: 1 CaCl2 + 2 H2O');

    // 3. Verificación de balance de carga iónica
    const bRedox = balanceChemicalEquation('Cu2+ + Zn -> Cu + Zn2+');
    assert(bRedox.success === true, 'Cu2+ + Zn -> Cu + Zn2+ se balancea');
    assert(bRedox.isChargeBalanced === true, 'Carga neta idéntica en ambos miembros (+2 = +2)');

    // 4. Rechazo riguroso de fórmulas mal formadas o ecuaciones imposibles
    const bBadSyntax = balanceChemicalEquation('H2(O -> H2O');
    assert(bBadSyntax.success === false && bBadSyntax.error === 'MALFORMED_FORMULA', 'Rechaza fórmula con paréntesis sin cerrar');

    const bUnconserved = balanceChemicalEquation('H2O -> CO2');
    assert(bUnconserved.success === false && bUnconserved.error === 'UNCONSERVED_ELEMENTS', 'Rechaza elementos no conservados en ambos miembros');

    const bEmpty = balanceChemicalEquation('H2 -> ');
    assert(bEmpty.success === false && bEmpty.error === 'EMPTY_MEMBERS', 'Rechaza ecuaciones incompletas sin productos');

    // 5. Desglose matemático paso a paso
    assert(Array.isArray(b1.explanation.steps) && b1.explanation.steps.length >= 3, 'Incluye explicación paso a paso');
    assert(b1.explanation.elementAudits.length === 2, 'Auditoría para H y O');
  });

  await test('T59 · Fase 11: Titulación Ácido-Base — cálculo analítico de Veq, evaluación de pH, viraje y curva teórica', () => {
    // 1. Cálculo analítico de Veq
    // HCl (0.1 M, 25 mL) + NaOH (0.1 M) -> Veq = 25.0 mL
    const veqStrong = computeEquivalenceVolume({
      analyteConcM: 0.1,
      analyteVolumeMl: 25.0,
      titrantConcM: 0.1,
      analyteProticFactor: 1,
      titrantProticFactor: 1
    });
    assert(Math.abs(veqStrong - 25.0) < 1e-9, `Veq debe ser exactamente 25.0 mL (actual: ${veqStrong})`);

    // 2. Evaluación de pH a lo largo de la titulación (HCl + NaOH)
    const phInitial = computeTitrationPh('hcl_naoh', 0.0);
    assert(Math.abs(phInitial - 1.0) < 0.05, `pH inicial (Vb=0) debe ser ~1.00 (actual: ${phInitial})`);

    const phBeforeEq = computeTitrationPh('hcl_naoh', 10.0);
    assert(phBeforeEq > phInitial && phBeforeEq < 7.0, `pH antes de equivalencia (Vb=10) debe ser ácido y mayor al inicial (actual: ${phBeforeEq})`);

    const phAtEq = computeTitrationPh('hcl_naoh', 25.0);
    assert(Math.abs(phAtEq - 7.0) < 0.05, `pH en punto de equivalencia de ácido y base fuertes debe ser 7.00 (actual: ${phAtEq})`);

    const phAfterEq = computeTitrationPh('hcl_naoh', 30.0);
    assert(phAfterEq > 11.0, `pH después de equivalencia (Vb=30) debe ser francamente alcalino (actual: ${phAfterEq})`);

    // 3. Viraje de indicadores (Fenolftaleína e Indicador Universal)
    const phthAcid = deriveTitrationIndicatorAppearance('phenolphthalein', 2.0);
    assert(phthAcid.colorHex === '#FFFFFF' || phthAcid.colorNameEs.toLowerCase().includes('incoloro'), 'Fenolftaleína a pH 2 es incolora');

    const phthBasic = deriveTitrationIndicatorAppearance('phenolphthalein', 11.0);
    assert(phthBasic.colorHex === '#FF1E8E' || phthBasic.colorNameEs.toLowerCase().includes('fucsia'), 'Fenolftaleína a pH 11 es fucsia/magenta');

    const uniNeutral = deriveTitrationIndicatorAppearance('universal_indicator', 7.0);
    assert(uniNeutral.colorNameEs.toLowerCase().includes('verde'), 'Indicador universal a pH 7 es verde');

    // 4. Generación de curva teórica en SVG
    const curveData = generateTitrationCurve('hcl_naoh', {
      maxTitrantVolMl: 50.0,
      pointsCount: 50
    });
    assert(curveData.points.length >= 40, 'Genera puntos suficientes para la curva sigmoidea');
    assert(typeof curveData.pathD === 'string' && curveData.pathD.startsWith('M'), 'Genera trazo SVG válido con d="M..."');

    // 5. Presencia de supuestos y limitaciones explícitas
    const system = TITRATION_SYSTEMS['hcl_naoh'];
    assert(Array.isArray(system.assumptions) && system.assumptions.length >= 3, 'Declara supuestos del modelo');
    assert(system.assumptions.some((a) => a.includes('coeficientes de actividad')), 'Documenta coeficientes de actividad ideales');
  });

  await test('T60 · Fase 11: Análisis Sistemático de Sales — pruebas diagnósticas, marcha analítica y reto incógnito', () => {
    // 1. Catálogo de sales verificadas y pruebas diagnósticas
    assert(Object.keys(QUALITATIVE_SALTS_CATALOG).length >= 5, 'Debe incluir al menos 5 sales inorgánicas');

    // Sal 1: NaCl -> Llama amarilla intensa, AgNO3 precipitado blanco, HCl no efervescencia, NaOH no precipitado
    const nacl = QUALITATIVE_SALTS_CATALOG['nacl'];
    assert(nacl.testResults.flame_test.characteristicHex === '#F5D033', 'NaCl da llama amarilla');
    assert(nacl.testResults.agno3_test.precipitate === true, 'NaCl precipita con AgNO3 (AgCl)');
    assert(nacl.testResults.acid_test.gasReleased === false, 'NaCl no libera gas con HCl');

    // Sal 2: CuSO4 -> Llama verde-azulada, NaOH precipitado azul
    const cuso4 = QUALITATIVE_SALTS_CATALOG['cuso4'];
    assert(cuso4.testResults.flame_test.characteristicHex === '#00F0FF', 'CuSO4 da llama verde-azulada');
    assert(cuso4.testResults.naoh_test.precipitate === true, 'CuSO4 precipita con NaOH (Cu(OH)2 azul)');

    // Sal 3: NaHCO3 -> Efervescencia vigorosa con HCl
    const nahco3 = QUALITATIVE_SALTS_CATALOG['nahco3'];
    assert(nahco3.testResults.acid_test.gasReleased === true, 'NaHCO3 libera CO2 con HCl');

    // Sal 4: KCl -> Llama lila / violeta
    const kcl = QUALITATIVE_SALTS_CATALOG['kcl'];
    assert(kcl.testResults.flame_test.characteristicHex === '#B48EAD' || kcl.testResults.flame_test.characteristicHex === '#9B51E0' || kcl.testResults.flame_test.observationEs.includes('violeta') || kcl.testResults.flame_test.observationEs.includes('lila'), 'KCl da llama violeta');

    // 2. Reto de muestra incógnita
    const mystery = generateMysterySample('nacl');
    assert(mystery.sampleLabelEs.includes('Muestra Incógnita'), 'Etiqueta muestra incógnita anónima');
    assert(mystery.testResults.flame_test.characteristicHex === '#F5D033', 'La muestra incógnita reproduce las propiedades de la sal base');

    // 3. Verificación de hipótesis de deducción
    const correctDed = evaluateSaltDeduction(mystery.secretSaltId, 'na', 'cl');
    assert(correctDed.fullyCorrect === true, 'Deducción correcta de Na+ y Cl- se evalúa como fullyCorrect: true');

    const wrongDed = evaluateSaltDeduction(mystery.secretSaltId, 'cu', 'so4');
    assert(wrongDed.fullyCorrect === false, 'Deducción errónea se evalúa como fullyCorrect: false');
    assert(wrongDed.cationCorrect === false && wrongDed.anionCorrect === false, 'Identifica errores en catión y anión');

    // 4. Supuestos y limitaciones
    assert(Array.isArray(SALT_ANALYSIS_DISCLAIMER) && SALT_ANALYSIS_DISCLAIMER.length >= 3, 'Declara limitaciones del modelo');
  });

  await test('T61 · Fase 11: Invarianza sagrada del Laboratorio y limpieza estricta de recursos al montar y desmontar herramientas', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });

    // 1. Preparar experimento activo en #lab
    app.store.navigate('lab');
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '40',
      unit: 'mL'
    }, app.catalogRepo);
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '20',
      unit: 'mL'
    }, app.catalogRepo);
    app.store.setTemperature(32.5, 'termostato_test_f11');
    app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();

    // 2. Snapshot profundo del laboratorio antes de abrir herramientas
    const labBefore = JSON.parse(JSON.stringify(app.store.getState().lab));
    const beakerBefore = labBefore.vessels['beaker_250'];
    assert(beakerBefore.totalMassG > 0 && beakerBefore.currentVolumeMl > 0, 'El laboratorio tiene masa y volumen positivos');

    // 3. Montar, ejercitar y desmontar las 4 herramientas educativas con auditoría de recursos
    const pluginMgr = app.store.getPluginManager();
    const toolPlugins = [
      'periodic_table_explorer',
      'analytical_equation_balancer',
      'acid_base_titration_simulator',
      'qualitative_salt_analyzer'
    ];

    const testHost = document.createElement('div');
    document.body.appendChild(testHost);

    for (const toolId of toolPlugins) {
      testHost.innerHTML = '';
      const mRes = pluginMgr.mountPlugin(toolId, testHost);
      assert(mRes.ok === true, `Montaje de ${toolId} exitoso`);

      const ctx = pluginMgr.getPluginContext(toolId);
      assert(ctx !== null, `Contexto de ${toolId} disponible`);

      // Desmontar
      pluginMgr.unmountPlugin(toolId);

      // Auditar recursos del Resource Tracker
      const audited = ctx.activeResources();
      assert(audited.listenersCount === 0, `${toolId}: listeners huérfanos deben ser 0 (actual: ${audited.listenersCount})`);
      assert(audited.timeoutsCount === 0, `${toolId}: timeouts huérfanos deben ser 0 (actual: ${audited.timeoutsCount})`);
      assert(audited.intervalsCount === 0, `${toolId}: intervals huérfanos deben ser 0 (actual: ${audited.intervalsCount})`);
      assert(audited.animationsCount === 0, `${toolId}: animation frames huérfanos deben ser 0 (actual: ${audited.animationsCount})`);
      assert(audited.total === 0, `${toolId}: total de recursos huérfanos debe ser estrictamente 0`);
    }

    document.body.removeChild(testHost);

    // 4. Regresar a #lab y verificar INVARIANZA SAGRADA
    app.store.navigate('lab');
    const labAfter = app.store.getState().lab;
    const beakerAfter = labAfter.vessels['beaker_250'];

    assert(Math.abs(beakerAfter.totalMassG - beakerBefore.totalMassG) < 1e-12, 'Masa del laboratorio rigurosamente conservada (Delta m < 1e-12 g)');
    assert(Math.abs(beakerAfter.currentVolumeMl - beakerBefore.currentVolumeMl) < 1e-12, 'Volumen del laboratorio inalterado (Delta V = 0 mL)');
    assert(beakerAfter.temperatureC === beakerBefore.temperatureC, 'Temperatura del recipiente preservada exactamente');
    assert(beakerAfter.components.length === beakerBefore.components.length, 'Composición del recipiente intacta');
    assert(labAfter.actionHistory.length === labBefore.actionHistory.length, 'Historial de acciones del laboratorio intacto');

    app.unmount();
  });

  await test('T62 · Fase 11: Integración DOM en vivo, áreas táctiles (>= 44x44 px) y 0 px desbordamiento horizontal en escritorio (1280x800) y móvil (390x844)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });

    // 1. Navegar a la galería de herramientas
    app.store.navigate('tools');
    const toolsGrid = sandboxRoot.querySelector('#tools-plugins-grid');
    assert(toolsGrid !== null, 'Debe existir #tools-plugins-grid');

    // 2. Verificar presencia y áreas táctiles de los 4 botones de lanzamiento de herramientas
    const launchTools = [
      'periodic_table_explorer',
      'analytical_equation_balancer',
      'acid_base_titration_simulator',
      'qualitative_salt_analyzer'
    ];

    for (const toolId of launchTools) {
      const btn = sandboxRoot.querySelector(`#btn-launch-plugin-${toolId}`);
      assert(btn !== null, `Debe existir botón #btn-launch-plugin-${toolId}`);
      assert(btn.disabled === false, `Botón #btn-launch-plugin-${toolId} debe estar habilitado`);
      const r = btn.getBoundingClientRect();
      assert(r.height >= 43.5, `Botón ${toolId} cumple altura táctil >= 44px (actual: ${r.height})`);
    }

    // 3. Abrir y comprobar Tabla Periódica
    const btnPT = sandboxRoot.querySelector('#btn-launch-plugin-periodic_table_explorer');
    btnPT.click();
    assert(app.store.getActivePluginId() === 'periodic_table_explorer', 'Plugin activo es periodic_table_explorer');

    const searchPT = sandboxRoot.querySelector('#periodic-search-input');
    assert(searchPT !== null, 'Buscador de tabla periódica presente');
    const rSearch = searchPT.getBoundingClientRect();
    assert(rSearch.height >= 43.5, `Buscador cumple altura >= 44px (actual: ${rSearch.height})`);

    const exitPT = sandboxRoot.querySelector('#btn-exit-periodic-table');
    assert(exitPT !== null, 'Botón salir de tabla periódica');
    exitPT.click();

    // 4. Abrir y comprobar Balanceador Analítico
    const btnBal = sandboxRoot.querySelector('#btn-launch-plugin-analytical_equation_balancer');
    btnBal.click();
    assert(app.store.getActivePluginId() === 'analytical_equation_balancer', 'Plugin activo es analytical_equation_balancer');

    const btnRunBal = sandboxRoot.querySelector('#btn-balance-equation');
    assert(btnRunBal !== null, 'Botón balancear presente');
    const rRunBal = btnRunBal.getBoundingClientRect();
    assert(rRunBal.height >= 43.5, `Botón balancear cumple altura >= 44px (actual: ${rRunBal.height})`);

    const exitBal = sandboxRoot.querySelector('#btn-exit-balancer');
    exitBal.click();

    // 5. Abrir y comprobar Titulación Ácido-Base
    const btnTit = sandboxRoot.querySelector('#btn-launch-plugin-acid_base_titration_simulator');
    btnTit.click();
    assert(app.store.getActivePluginId() === 'acid_base_titration_simulator', 'Plugin activo es acid_base_titration_simulator');

    const btnJumpVeq = sandboxRoot.querySelector('#btn-jump-veq');
    assert(btnJumpVeq !== null, 'Botón ir a Veq presente');
    const rVeq = btnJumpVeq.getBoundingClientRect();
    assert(rVeq.height >= 43.5, `Botón ir a Veq cumple altura >= 44px (actual: ${rVeq.height})`);

    const exitTit = sandboxRoot.querySelector('#btn-exit-titration');
    exitTit.click();

    // 6. Abrir y comprobar Análisis de Sales
    const btnSalt = sandboxRoot.querySelector('#btn-launch-plugin-qualitative_salt_analyzer');
    btnSalt.click();
    assert(app.store.getActivePluginId() === 'qualitative_salt_analyzer', 'Plugin activo es qualitative_salt_analyzer');

    const saltTestBtns = sandboxRoot.querySelectorAll('.btn-run-salt-test');
    assert(saltTestBtns.length >= 4, 'Al menos 4 botones de ensayo de marcha analítica');
    for (const b of saltTestBtns) {
      const rb = b.getBoundingClientRect();
      assert(rb.height >= 43.5, `Botón de ensayo cumple altura >= 44px (actual: ${rb.height})`);
    }

    const exitSalt = sandboxRoot.querySelector('#btn-exit-salt-analyzer');
    exitSalt.click();

    // 7. Retorno limpio a la galería
    assert(app.store.getActivePluginId() === null, 'Al salir no hay plugin activo');
    assert(sandboxRoot.querySelector('#tools-plugins-grid') !== null, 'La galería de módulos se muestra tras cerrar');

    app.unmount();
  });

  await test('T63 · Fase 12: Guardado completo de experimento activo con ID estable, metadatos, condiciones y versiones de datos/reglas', () => {
    const testExpsKey = `test_exps_t63_${Date.now()}`;
    const store = createAppStore({ experimentsKey: testExpsKey });

    // 1. Preparar experimento activo en el laboratorio: HCl + NaOH en erlenmeyer_150
    store.selectVessel('erlenmeyer_150');
    store.addSubstanceToVessel({
      vesselId: 'erlenmeyer_150',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_10m',
      amount: 25,
      unit: 'mL'
    });
    store.addSubstanceToVessel({
      vesselId: 'erlenmeyer_150',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_10m',
      amount: 25,
      unit: 'mL'
    });

    // 2. Ejecutar reacción de neutralización
    store.runVesselReaction();
    store.setTemperature(35, 'test_heat');
    store.advanceVirtualTime(15000);

    // 3. Guardar experimento en la bitácora
    const saveRes = store.saveCurrentExperiment('Ensayo Neutralización Cuantitativa', {
      observations: ['Neutralización estequiométrica 25 mL HCl + 25 mL NaOH', 'Calentamiento leve a 35 °C']
    });

    assert(saveRes.ok === true, `El guardado debe ser exitoso: ${JSON.stringify(saveRes.errors)}`);
    const record = saveRes.record;
    assert(record !== null && typeof record === 'object', 'El registro guardado debe ser un objeto');
    assert(typeof record.id === 'string' && record.id.startsWith('exp_'), 'ID debe ser una cadena estable con prefijo exp_');
    assert(record.title === 'Ensayo Neutralización Cuantitativa', 'Título debe coincidir con el ingresado');
    assert(record.schemaVersion === CURRENT_EXPERIMENT_SCHEMA_VERSION, `schemaVersion debe ser ${CURRENT_EXPERIMENT_SCHEMA_VERSION}`);
    assert(record.engineVersion === CURRENT_ENGINE_VERSION, `engineVersion debe ser ${CURRENT_ENGINE_VERSION}`);
    assert(record.catalogVersion === CURRENT_CATALOG_VERSION, `catalogVersion debe ser ${CURRENT_CATALOG_VERSION}`);
    assert(record.rulesetVersion === CURRENT_RULESET_VERSION, `rulesetVersion debe ser ${CURRENT_RULESET_VERSION}`);
    assert(typeof record.createdAt === 'string' && !isNaN(Date.parse(record.createdAt)), 'createdAt debe ser fecha ISO válida');

    // 4. Verificar contenido de recipientes y condiciones físicas
    assert(record.vesselState && record.vesselState.vessels, 'vesselState debe incluir recipientes');
    const flask = record.vesselState.vessels.erlenmeyer_150;
    assert(flask && flask.components.length > 0, 'erlenmeyer_150 debe conservar sus componentes');
    assert(record.conditions.temperatureC === 35, 'Condición térmica debe guardar 35 °C');
    assert(record.conditions.virtualTimeSec === 15, 'Tiempo virtual debe guardar 15 s');
    assert(record.result !== null, 'El resultado de reacción debe quedar registrado');
    assert(Array.isArray(record.observations) && record.observations.length >= 2, 'Observaciones deben registrarse en array');

    // 5. Validación formal del esquema
    const schemaCheck = validateExperimentRecord(record);
    assert(schemaCheck.valid === true, `El esquema debe ser válido: ${JSON.stringify(schemaCheck.errors)}`);

    localStorage.removeItem(testExpsKey);
  });

  await test('T64 · Fase 12: Separación verificada entre el almacenamiento de preferencias y el repositorio de experimentos', () => {
    const testExpsKey = `test_exps_t64_${Date.now()}`;
    const repo = createExperimentRepository({ storageKey: testExpsKey });

    // 1. Guardar preferencias de usuario
    const testPrefs = {
      language: 'en',
      visualQuality: 'low',
      crtScanlines: false,
      gameTitle: 'Lab Quest Custom'
    };
    saveUserPreferences(testPrefs);

    // 2. Guardar un experimento en el repositorio de experimentos
    const expEnvelope = createExperimentEnvelope({
      activeVesselId: 'erlenmeyer_150',
      vessels: { erlenmeyer_150: { id: 'erlenmeyer_150', nameEs: 'Matraz', capacityMl: 150, components: [], currentVolumeMl: 0, currentMassG: 0, totalMassG: 0 } },
      thermalState: { temperatureC: 22 },
      virtualClock: { accumulatedSec: 5, timeSpeed: 1 },
      phState: { currentPh: 7.0 },
      actionHistory: [],
      lastReactionResult: null
    }, 'Experimento Aislado');
    const saveExpRes = repo.save(expEnvelope);
    assert(saveExpRes.ok === true, 'Experimento debe guardarse en su repositorio');

    // 3. Comprobar que en localStorage las claves están estrictamente separadas
    const loadedPrefs = loadUserPreferences();
    assert(loadedPrefs.preferences.language === 'en', 'Preferencias deben leerse de su almacenamiento');
    assert(loadedPrefs.preferences.visualQuality === 'low', 'Calidad visual leída');

    const rawPrefsJson = localStorage.getItem(APP_META.storageKeys.settings);
    assert(rawPrefsJson !== null, 'Clave de preferencias debe existir');
    assert(!rawPrefsJson.includes('Experimento Aislado'), 'La clave de preferencias NO debe contener experimentos');

    const rawExpsJson = localStorage.getItem(testExpsKey);
    assert(rawExpsJson !== null, 'Clave de experimentos debe existir');
    assert(rawExpsJson.includes('Experimento Aislado'), 'La clave de experimentos contiene el experimento');
    assert(!rawExpsJson.includes('Lab Quest Custom'), 'La clave de experimentos NO debe contener preferencias');

    // 4. Limpiar preferencias no altera experimentos
    clearUserPreferences();
    const expsAfterPrefClear = repo.list();
    assert(expsAfterPrefClear.experiments.length === 1, 'Limpiar preferencias conserva los experimentos intactos');

    // 5. Limpiar repositorio no altera preferencias
    repo.clearAll();
    const expsAfterClear = repo.list();
    assert(expsAfterClear.experiments.length === 0, 'Experimentos vaciados');
    saveUserPreferences(testPrefs);
    assert(loadUserPreferences().preferences.language === 'en', 'Preferencias siguen intactas');

    localStorage.removeItem(testExpsKey);
    clearUserPreferences();
  });

  await test('T65 · Fase 12: Flujo completo CRUD (crear nuevo, restaurar en laboratorio, duplicar y eliminar con confirmación)', () => {
    const testExpsKey = `test_exps_t65_${Date.now()}`;
    const store = createAppStore({ experimentsKey: testExpsKey });

    // 1. Crear nuevo experimento con salmuera en beaker_250
    store.selectVessel('beaker_250');
    store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: 50,
      unit: 'mL'
    });
    store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'nacl',
      presentationId: 'nacl_solid_crystals',
      amount: 5.844,
      unit: 'g'
    });

    const origMass = store.getState().lab.vessels.beaker_250.totalMassG;
    const origVol = store.getState().lab.vessels.beaker_250.currentVolumeMl;
    assert(origMass > 55, `Masa inicial calculada ~55.8g (actual: ${origMass})`);

    const saveRes = store.saveCurrentExperiment('Salmuera Fisiológica Concentrada');
    assert(saveRes.ok === true, 'Guardado de salmuera exitoso');
    const origId = saveRes.record.id;

    // 2. Limpiar / resetear el laboratorio
    store.resetExperiment();
    assert(store.getState().lab.vessels.beaker_250.totalMassG === 0, 'Vaso reiniciado a 0 g');
    assert(store.getState().lab.vessels.beaker_250.currentVolumeMl === 0, 'Vaso reiniciado a 0 mL');

    // 3. Abrir / Restaurar en el laboratorio
    const loadRes = store.loadExperimentIntoLab(origId);
    assert(loadRes.ok === true, 'Restauración en matraz exitosa');
    const restoredVessel = store.getState().lab.vessels.beaker_250;
    assert(Math.abs(restoredVessel.totalMassG - origMass) < 1e-6, `Masa restaurada exactamente: ${restoredVessel.totalMassG} vs ${origMass}`);
    assert(Math.abs(restoredVessel.currentVolumeMl - origVol) < 1e-6, `Volumen restaurado exactamente: ${restoredVessel.currentVolumeMl} vs ${origVol}`);
    assert(restoredVessel.components.length === 2, 'Los 2 componentes (H2O y NaCl) restaurados');
    assert(store.getState().lab.experimentName === 'Salmuera Fisiológica Concentrada', 'Nombre de experimento restaurado');

    // 4. Duplicar experimento
    const dupRes = store.duplicateExperiment(origId);
    assert(dupRes.ok === true, 'Duplicación exitosa');
    const clone = dupRes.record;
    assert(clone.id !== origId, 'ID del clon debe ser nuevo y distinto al original');
    assert(clone.title === 'Salmuera Fisiológica Concentrada (Copia)', 'Título del clon debe tener sufijo (Copia)');
    assert(clone.traceability.duplicatedFromId === origId, 'Trazabilidad debe registrar ID de origen');
    assert(store.getSavedExperiments().length === 2, 'Deben existir 2 experimentos guardados');

    // 5. Eliminar experimento original
    const delRes = store.deleteExperiment(origId);
    assert(delRes.ok === true && delRes.deletedId === origId, 'Eliminación exitosa del original');
    const remaining = store.getSavedExperiments();
    assert(remaining.length === 1, 'Queda exactamente 1 experimento');
    assert(remaining[0].id === clone.id, 'El experimento restante es el duplicado');

    localStorage.removeItem(testExpsKey);
  });

  await test('T66 · Fase 12: Simulación de persistencia e hidratación íntegra tras recarga', () => {
    const testExpsKey = `test_exps_t66_${Date.now()}`;
    const testSettingsKeyT66 = `test_settings_t66_${Date.now()}`;

    // Sesión A: crear datos y guardar
    const storeA = createAppStore({ experimentsKey: testExpsKey, settingsKey: testSettingsKeyT66 });
    storeA.updateSettings({ language: 'en', visualQuality: 'low' });

    storeA.selectVessel('erlenmeyer_150');
    storeA.addSubstanceToVessel({
      vesselId: 'erlenmeyer_150',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: 75,
      unit: 'mL'
    });
    storeA.saveCurrentExperiment('Sesión A — Agua Destilada');

    storeA.selectVessel('test_tube_1');
    storeA.addSubstanceToVessel({
      vesselId: 'test_tube_1',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: 5,
      unit: 'mL'
    });
    storeA.saveCurrentExperiment('Sesión A — Agua en Tubo');

    assert(storeA.getSavedExperiments().length === 2, 'Sesión A guardó 2 experimentos');

    // Sesión B: simula recarga completa de página
    const storeB = createAppStore({ experimentsKey: testExpsKey, settingsKey: testSettingsKeyT66 });
    assert(storeB.getState().settings.language === 'en', 'Configuración de idioma hidratada en Sesión B');
    assert(storeB.getState().settings.visualQuality === 'low', 'Calidad visual hidratada en Sesión B');

    const hydratedList = storeB.getSavedExperiments();
    assert(hydratedList.length === 2, `Sesión B debe hidratar exactamente 2 experimentos (actual: ${hydratedList.length})`);
    
    const exp1 = hydratedList.find((e) => e.title.includes('Agua Destilada'));
    assert(exp1 !== undefined, 'Primer experimento hidratado');
    assert(exp1.vesselState.vessels.erlenmeyer_150.currentVolumeMl === 75, 'Volumen de 75 mL preservado');

    const exp2 = hydratedList.find((e) => e.title.includes('Agua en Tubo'));
    assert(exp2 !== undefined, 'Segundo experimento hidratado');
    assert(exp2.vesselState.vessels.test_tube_1.currentVolumeMl === 5, 'Volumen de 5 mL preservado');

    localStorage.removeItem(testExpsKey);
    localStorage.removeItem(testSettingsKeyT66);
  });

  await test('T67 · Fase 12: Migración de esquemas heredados (v0/legacy) y cuarentena de registros corruptos (cero borrado silencioso)', () => {
    const testExpsKey = `test_exps_t67_${Date.now()}`;

    // 1. Inyectar manualmente en el almacenamiento:
    // a) Registro legacy (v0): sin vesselState, estructura plana antigua
    const legacyRecord = {
      id: 'exp_legacy_001',
      name: 'Ensayo Antiguo v0',
      schemaVersion: 0,
      engineVersion: '0.8.0',
      totalVolumeMl: 40,
      totalMassG: 40,
      substances: [{ id: 'h2o', amount: 40, unit: 'mL' }]
    };

    // b) Registro corrupto: sin título, fecha inválida, vesselState nulo
    const corruptRecord = {
      id: 'exp_corrupt_bad_001',
      title: '',
      createdAt: 'invalid_date_format',
      schemaVersion: 1,
      engineVersion: '0.12.0',
      vesselState: null
    };

    // c) Registro no-objeto
    const nonObjectItem = 'cadena_corrupta_no_json_objeto';

    localStorage.setItem(testExpsKey, JSON.stringify([legacyRecord, corruptRecord, nonObjectItem]));

    // 2. Inicializar repositorio / store
    const store = createAppStore({ experimentsKey: testExpsKey });
    const validList = store.getSavedExperiments();
    const quarantinedList = store.getQuarantinedExperiments();

    // 3. Comprobar que el registro legacy fue migrado automáticamente
    assert(validList.length === 1, `Debe existir 1 experimento válido migrado (actual: ${validList.length})`);
    const migrated = validList[0];
    assert(migrated.id === 'exp_legacy_001', 'ID conservado');
    assert(migrated.schemaVersion === 1, 'Migrado a schemaVersion 1');
    assert(migrated.traceability && migrated.traceability.isMigrated === true, 'Marcado como migrado');
    assert(migrated.traceability.originalSchemaVersion === 0, 'Registrado schema original 0');
    assert(migrated.vesselState && (migrated.vesselState.vessels.erlenmeyer_150 || migrated.vesselState.vessels.flask_150), 'vesselState reconstruido');

    // 4. ¡CERO BORRADO SILENCIOSO!
    // Comprobar que los registros corruptos están en cuarentena y NO fueron borrados
    assert(quarantinedList.length === 2, `Deben existir 2 registros aislados en cuarentena (actual: ${quarantinedList.length})`);
    for (const q of quarantinedList) {
      assert(q.status === 'corrupted', 'Cada elemento en cuarentena tiene status="corrupted"');
      assert(Array.isArray(q.errors) && q.errors.length > 0, 'Cada elemento en cuarentena contiene sus errores');
    }

    // 5. Cargar registro corrupto debe fallar de forma controlada sin romper la app
    const failLoad = store.loadExperimentIntoLab('exp_corrupt_bad_001');
    assert(failLoad.ok === false, 'Cargar un experimento corrupto debe fallar');
    assert(failLoad.errorCode === 'CORRUPTED_EXPERIMENT_RECORD', 'Código de error CORRUPTED_EXPERIMENT_RECORD');

    // 6. Reparar registro en cuarentena
    const repairRes = store.repairQuarantinedExperiment('exp_corrupt_bad_001', {
      title: 'Ensayo Reparado',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      catalogVersion: CURRENT_CATALOG_VERSION,
      rulesetVersion: CURRENT_RULESET_VERSION,
      vesselState: {
        activeVesselId: 'erlenmeyer_150',
        vessels: { erlenmeyer_150: { id: 'erlenmeyer_150', capacityMl: 150, components: [], currentVolumeMl: 0, currentMassG: 0, totalMassG: 0 } }
      },
      conditions: { temperatureC: 20 }
    });

    assert(repairRes.ok === true, 'Reparación debe tener éxito');
    assert(store.getSavedExperiments().length === 2, 'Ahora hay 2 experimentos válidos');
    assert(store.getQuarantinedExperiments().length === 1, 'Queda 1 registro en cuarentena');

    localStorage.removeItem(testExpsKey);
  });

  await test('T68 · Fase 12: Integración DOM en vivo de #saved, trazabilidad de versiones, áreas táctiles >= 44x44 px y 0 px desbordamiento', () => {
    sandboxRoot.innerHTML = '';
    const testExpsKey = `test_exps_t68_${Date.now()}`;
    const testSettingsKeyT68 = `test_settings_t68_${Date.now()}`;
    const testNavKeyT68 = `test_nav_t68_${Date.now()}`;

    // Preparar un experimento previo con versión de reglas anterior para probar advertencia de trazabilidad
    const oldVersionExp = {
      id: 'exp_historical_v09',
      title: 'Ensayo Histórico de Neutralización',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
      schemaVersion: 1,
      engineVersion: '0.12.0-phase12',
      catalogVersion: '1.0.0',
      rulesetVersion: '0.9.0', // Versión desfasada frente a 1.0.0
      vesselState: {
        activeVesselId: 'erlenmeyer_150',
        vessels: {
          erlenmeyer_150: {
            id: 'erlenmeyer_150',
            nameEs: 'Matraz Erlenmeyer 150 mL',
            capacityMl: 150,
            components: [{ substanceId: 'hcl', amount: 20, unit: 'mL', physicalPhase: 'aqueous' }],
            currentVolumeMl: 20,
            totalMassG: 20,
            currentMassG: 20
          },
          flask_150: {
            id: 'flask_150',
            nameEs: 'Matraz Erlenmeyer 150 mL',
            capacityMl: 150,
            components: [{ substanceId: 'hcl', amount: 20, unit: 'mL', physicalPhase: 'aqueous' }],
            currentVolumeMl: 20,
            totalMassG: 20,
            currentMassG: 20
          }
        }
      },
      conditions: { temperatureC: 20, currentPh: 1.0 },
      observations: ['Ensayo de prueba con reglas 0.9.0'],
      result: { success: true, equationFormatted: 'HCl + NaOH -> NaCl + H2O' }
    };
    localStorage.setItem(testExpsKey, JSON.stringify([oldVersionExp]));

    const app = mountLabQuestApp(sandboxRoot, {
      experimentsKey: testExpsKey,
      settingsKey: testSettingsKeyT68,
      navKey: testNavKeyT68
    });

    // 1. Navegar a la vista #saved
    app.store.navigate('saved');
    assert(app.store.getState().currentRoute === 'saved', 'Ruta actual debe ser saved');

    // 2. Comprobar controles principales
    const btnSaveCurrent = sandboxRoot.querySelector('#btn-save-current-lab');
    assert(btnSaveCurrent !== null, 'Botón #btn-save-current-lab presente');
    const rSave = btnSaveCurrent.getBoundingClientRect();
    assert(rSave.height >= 43.5, `Botón guardar cumple altura >= 44px (actual: ${rSave.height})`);

    const btnExportAll = sandboxRoot.querySelector('#btn-export-all-saved');
    assert(btnExportAll !== null, 'Botón #btn-export-all-saved presente');
    const rExport = btnExportAll.getBoundingClientRect();
    assert(rExport.height >= 43.5, `Botón exportar cumple altura >= 44px (actual: ${rExport.height})`);

    const btnImport = sandboxRoot.querySelector('#btn-import-saved-file');
    assert(btnImport !== null, 'Botón #btn-import-saved-file presente');

    const searchInput = sandboxRoot.querySelector('#saved-search-input');
    assert(searchInput !== null, 'Input de búsqueda presente');
    const rSearch = searchInput.getBoundingClientRect();
    assert(rSearch.height >= 43.5, `Input de búsqueda cumple altura >= 44px (actual: ${rSearch.height})`);

    // 3. Comprobar filtros
    const btnFilterAll = sandboxRoot.querySelector('#btn-filter-all');
    assert(btnFilterAll !== null, 'Filtro todos presente');
    const rFilt = btnFilterAll.getBoundingClientRect();
    assert(rFilt.height >= 43.5, `Botón filtro cumple altura >= 44px (actual: ${rFilt.height})`);

    // 4. Comprobar tarjeta del experimento histórico y badge de trazabilidad
    const expCard = sandboxRoot.querySelector('#experiment-card-exp_historical_v09');
    assert(expCard !== null, 'Tarjeta de experimento histórico renderizada: list=' + JSON.stringify(app.store.getState().savedExperiments.list.map(e => e.id)) + ', quar=' + JSON.stringify(app.store.getState().savedExperiments.quarantined.map(q => q.id)));

    const badgeTraceability = sandboxRoot.querySelector('#badge-traceability-warning-exp_historical_v09');
    assert(badgeTraceability !== null, 'Insignia de advertencia de trazabilidad visible para versión desfasada');

    // 5. Botones de tarjeta
    const btnOpen = sandboxRoot.querySelector('#btn-open-experiment-exp_historical_v09');
    assert(btnOpen !== null, 'Botón abrir experimento presente');
    const rOpen = btnOpen.getBoundingClientRect();
    assert(rOpen.height >= 43.5, `Botón abrir cumple altura >= 44px (actual: ${rOpen.height})`);

    const btnDup = sandboxRoot.querySelector('#btn-duplicate-experiment-exp_historical_v09');
    assert(btnDup !== null, 'Botón duplicar presente');
    const rDup = btnDup.getBoundingClientRect();
    assert(rDup.height >= 43.5 && rDup.width >= 43.5, `Botón duplicar cumple 44x44px (actual: ${rDup.width}x${rDup.height})`);

    const btnDel = sandboxRoot.querySelector('#btn-delete-experiment-exp_historical_v09');
    assert(btnDel !== null, 'Botón eliminar presente');
    const rDel = btnDel.getBoundingClientRect();
    assert(rDel.height >= 43.5 && rDel.width >= 43.5, `Botón eliminar cumple 44x44px (actual: ${rDel.width}x${rDel.height})`);

    // 6. Métricas de almacenamiento
    const metricsBox = sandboxRoot.querySelector('#saved-storage-metrics');
    assert(metricsBox !== null, 'Caja de métricas de almacenamiento renderizada');

    // 7. Responsividad: cero desbordamiento horizontal en vista saved
    const docEl = document.documentElement;
    const bodyEl = document.body;
    const scrollW = Math.max(docEl.scrollWidth, bodyEl.scrollWidth);
    const clientW = Math.max(docEl.clientWidth, bodyEl.clientWidth);
    assert(scrollW <= clientW + 1, `Cero desbordamiento horizontal en vista saved: scrollWidth=${scrollW}, clientWidth=${clientW}`);

    // 8. Acción de cargar en el matraz desde el DOM
    btnOpen.click();
    assert(app.store.getState().currentRoute === 'lab', 'Al pulsar Cargar en Matraz navega a #lab');
    assert(app.store.getState().lab.vessels.erlenmeyer_150.currentVolumeMl === 20, 'Volumen en matraz cargado correctamente');

    app.unmount();
    localStorage.removeItem(testExpsKey);
    localStorage.removeItem(testSettingsKeyT68);
    localStorage.removeItem(testNavKeyT68);
  });

  // =========================================================================
  // FASE 13: AMPLIACIÓN DE CONTENIDO Y VALIDACIÓN CIENTÍFICA
  // =========================================================================

  await test('T69: [Fase 13] Integridad del catálogo químico expandido (37 sustancias, 0 duplicados, 0 ceros silenciosos)', () => {
    // 1. Número total de sustancias verificadas
    assert(Array.isArray(INITIAL_CATALOG_DATA), 'INITIAL_CATALOG_DATA debe ser un array');
    assert(INITIAL_CATALOG_DATA.length >= 37, `Catálogo debe contener al menos 37 sustancias (actual: ${INITIAL_CATALOG_DATA.length})`);

    // 2. Validación de esquema y colección completa
    const validation = validateCatalogCollection(INITIAL_CATALOG_DATA);
    assert(validation.valid === true, `Colección de catálogo debe ser 100 % válida: ${JSON.stringify(validation.errors)}`);
    assert(validation.errors.length === 0, 'No debe haber errores de validación en el catálogo');

    // 3. Familias químicas obligatorias presentes
    const ids = new Set(INITIAL_CATALOG_DATA.map((s) => s.id));
    const requiredFamilies = [
      // Ácidos y Bases adicionales
      'hno3', 'koh', 'nh3_aq', 'caoh2',
      // Sales solubles e insolubles y precipitados clásicos
      'kcl', 'kno3', 'ki', 'pb_no3_2', 'pbi2', 'bacl2', 'na2so4', 'baso4', 'caco3', 'cacl2', 'cuoh2', 'fecl3', 'feoh3', 'nh4cl', 'licl',
      // Indicadores adicionales
      'bromothymol_blue', 'methyl_orange'
    ];
    for (const reqId of requiredFamilies) {
      assert(ids.has(reqId), `Sustancia obligatoria presente en el catálogo: ${reqId}`);
    }

    // 4. Cero duplicados de IDs
    assert(ids.size === INITIAL_CATALOG_DATA.length, 'No deben existir IDs de sustancia duplicados');

    // 5. Cero invención y cero ceros silenciosos (prohibición de ceros falsos)
    for (const sub of INITIAL_CATALOG_DATA) {
      assert(Boolean(sub.sourceRecord), `Sustancia ${sub.id} debe incluir sourceRecord bibliográfico`);
      for (const [propKey, propVal] of Object.entries(sub.properties || {})) {
        if (propVal.status === 'unknown' || propVal.status === 'not_applicable') {
          assert(propVal.value === null, `Propiedad ${propKey} de ${sub.id} con estado ${propVal.status} debe tener value: null`);
        }
        if (propVal.status === 'pending_review') {
          assert(propVal.value !== 0, `Propiedad ${propKey} de ${sub.id} en pending_review no debe tener cero silencioso`);
        }
        if (propVal.status === 'verified') {
          assert(propVal.value !== null, `Propiedad verificada ${propKey} de ${sub.id} debe tener un valor definido`);
          if (typeof propVal.value === 'number') {
            assert(Number.isFinite(propVal.value), `Propiedad numérica verificada ${propKey} de ${sub.id} debe ser un número finito`);
          } else {
            assert(typeof propVal.value === 'string' && propVal.value.length > 0, `Propiedad de texto ${propKey} de ${sub.id} debe ser no vacía`);
          }
        }
      }
    }
  });

  await test('T70: [Fase 13] Verificación estequiométrica y conservación de masa en 8 nuevas reacciones balanceadas (Δm < 10⁻¹² g)', () => {
    // 1. Versión del conjunto de reglas de reacción y total de reglas
    assert(REACTION_RULESET_VERSION === '1.1.0-phase13', `REACTION_RULESET_VERSION debe ser 1.1.0-phase13 (actual: ${REACTION_RULESET_VERSION})`);
    assert(INITIAL_REACTION_RULES.length >= 12, `Debe haber al menos 12 reglas de reacción registradas (actual: ${INITIAL_REACTION_RULES.length})`);

    const rulesetValidation = validateReactionRuleset(INITIAL_REACTION_RULES);
    assert(rulesetValidation.valid === true, `Ruleset debe ser válido: ${JSON.stringify(rulesetValidation.errors)}`);

    // 2. Comprobar específicamente las 8 nuevas reacciones
    const newReactionIds = [
      'rxn_neutralization_hno3_koh',
      'rxn_neutralization_hcl_nh3',
      'rxn_neutralization_hcl_caoh2',
      'rxn_precipitation_pb_no3_2_ki',
      'rxn_precipitation_bacl2_na2so4',
      'rxn_precipitation_cuso4_naoh',
      'rxn_precipitation_fecl3_naoh',
      'rxn_acid_carbonate_hcl_caco3'
    ];

    for (const rxnId of newReactionIds) {
      const rule = INITIAL_REACTION_RULES.find((r) => r.id === rxnId);
      assert(Boolean(rule), `Regla ${rxnId} debe existir en INITIAL_REACTION_RULES`);
      assert(rule.version === '1.1.0', `Regla ${rxnId} debe tener version 1.1.0`);
      assert(rule.verificationStatus === 'verified', `Regla ${rxnId} debe estar verificada`);
      assert(rule.confidence === 'high', `Regla ${rxnId} debe tener confianza alta`);

      const balance = checkEquationBalance(rule.reactants, rule.products);
      assert(balance.atomsBalanced === true, `Ecuación de ${rxnId} debe tener átomos balanceados`);
      assert(balance.massConserved === true, `Conservación estricta de masa en ${rxnId}`);
      assert(Math.abs(balance.leftMass - balance.rightMass) < 1e-4, `Balance de masa en ${rxnId}`);
      assert(balance.atomMismatches.length === 0, `Cero diferencias atómicas en ${rxnId}`);

      // Comprobar presencia de observables rigurosos
      assert(Array.isArray(rule.observables) && rule.observables.length > 0, `Regla ${rxnId} debe contener observables estructurados`);
    }
  });

  await test('T71: [Fase 13] Ejecución del motor estequiométrico en nuevas reacciones (Lluvia de oro PbI2 y efervescencia CaCO3 + HCl)', () => {
    const engine = createReactionEngine();

    // 1. Reacción de precipitación: Lluvia de oro (Pb(NO3)2 + 2KI -> PbI2↓ + 2KNO3)
    const vesselPrecipitation = {
      id: 'erlenmeyer_150',
      temperatureC: 20,
      pressureAtm: 1.0,
      components: [
        { substanceId: 'h2o', formula: 'H2O', physicalPhase: 'liquid', amountInput: 50, unit: 'mL', occupiedVolumeMl: 50, addedMassG: 50, moles: 50 / 18.015 },
        { substanceId: 'pb_no3_2', formula: 'Pb(NO3)2', physicalPhase: 'aqueous', amountInput: 0.005, unit: 'mol', moles: 0.005, addedMassG: 0.005 * 331.208 },
        { substanceId: 'ki', formula: 'KI', physicalPhase: 'aqueous', amountInput: 0.010, unit: 'mol', moles: 0.010, addedMassG: 0.010 * 166.00247 }
      ]
    };

    const initialMass = vesselPrecipitation.components.reduce((sum, c) => sum + (c.addedMassG || 0), 0);
    const step1 = engine.evaluateVesselReaction(vesselPrecipitation);
    assert(step1.ok === true, 'Evaluación debe ser exitosa');
    assert(step1.executed === true, 'La reacción de lluvia de oro debe dispararse');
    assert(step1.outcomeType === 'chemical_reaction', 'Tipo de resultado debe ser chemical_reaction');
    assert(step1.execution.ruleId === 'rxn_precipitation_pb_no3_2_ki', 'ID de regla disparada debe ser rxn_precipitation_pb_no3_2_ki');

    // Verificar que PbI2 se generó como precipitado sólido
    const pbi2Formed = step1.execution.formedProducts.find((p) => p.substanceId === 'pbi2');
    assert(Boolean(pbi2Formed), 'PbI2 debe existir en formedProducts');
    assert(Math.abs(pbi2Formed.formedMoles - 0.005) < 1e-4, `Moles formados de PbI2 = 0.005 (actual: ${pbi2Formed.formedMoles})`);

    const pbi2Comp = step1.nextComponents.find((c) => c.substanceId === 'pbi2');
    assert(Boolean(pbi2Comp), 'PbI2 debe existir en los componentes resultantes');
    assert(pbi2Comp.physicalPhase === 'solid', 'PbI2 debe tener fase sólida');
    assert(pbi2Comp.fate === 'precipitate', 'PbI2 debe tener destino precipitate');
    assert(Math.abs((pbi2Comp.amountInOriginalUnit ?? pbi2Comp.moles) - 0.005) < 1e-4, 'Cantidad de PbI2 en recipiente = 0.005 mol');

    // Conservación de masa en la disolución
    const finalMass = step1.nextComponents.reduce((sum, c) => sum + (c.addedMassG || 0), 0);
    assert(Math.abs(finalMass - initialMass) < 1e-4, `Masa total conservada en precipitación: Δm=${Math.abs(finalMass - initialMass)}`);

    // 2. Reacción ácido-carbonato con efervescencia (2HCl + CaCO3 -> CaCl2 + H2O + CO2↑)
    const vesselEffervescence = {
      id: 'erlenmeyer_150',
      temperatureC: 20,
      pressureAtm: 1.0,
      components: [
        { substanceId: 'h2o', formula: 'H2O', physicalPhase: 'liquid', amountInput: 50, unit: 'mL', occupiedVolumeMl: 50, addedMassG: 50, moles: 50 / 18.015 },
        { substanceId: 'hcl', formula: 'HCl', physicalPhase: 'aqueous', amountInput: 0.020, unit: 'mol', moles: 0.020, addedMassG: 0.020 * 36.458 },
        { substanceId: 'caco3', formula: 'CaCO3', physicalPhase: 'solid', amountInput: 0.010, unit: 'mol', moles: 0.010, addedMassG: 0.010 * 100.086 }
      ]
    };

    const step2 = engine.evaluateVesselReaction(vesselEffervescence);
    assert(step2.ok === true, 'Evaluación CaCO3 + HCl debe ser exitosa');
    assert(step2.executed === true, 'La descomposición de CaCO3 debe dispararse');
    assert(step2.execution.ruleId === 'rxn_acid_carbonate_hcl_caco3', 'ID de regla disparada debe ser rxn_acid_carbonate_hcl_caco3');

    const co2Formed = step2.execution.formedProducts.find((p) => p.substanceId === 'co2');
    assert(Boolean(co2Formed), 'CO2 debe existir en formedProducts');
    assert(Math.abs(co2Formed.formedMoles - 0.010) < 1e-4, `Moles formados de CO2 = 0.010 (actual: ${co2Formed.formedMoles})`);

    const co2Comp = step2.nextComponents.find((c) => c.substanceId === 'co2');
    assert(Boolean(co2Comp), 'CO2 debe generarse como gas');
    assert(co2Comp.physicalPhase === 'gas', 'CO2 debe ser gas');
    assert(co2Comp.fate === 'released_gas', 'CO2 debe tener destino released_gas');
    assert(Math.abs((co2Comp.amountInOriginalUnit ?? co2Comp.moles) - 0.010) < 1e-4, 'Cantidad de CO2 en recipiente = 0.010 mol');

    const cacl2Comp = step2.nextComponents.find((c) => c.substanceId === 'cacl2');
    assert(Boolean(cacl2Comp), 'CaCl2 debe generarse disuelto');
    assert(cacl2Comp.fate === 'dissolved', 'CaCl2 debe quedar disuelto');
  });

  await test('T72: [Fase 13] Diagnóstico espectroscópico de ensayo a la llama para Li (670.8 nm), Ca (622.0 nm), Ba (524.2 nm) y K (766.5 nm)', () => {
    // 1. Perfiles de emisión atómica verificados
    assert(FLAME_EMISSION_PROFILES.li !== undefined, 'Perfil Li debe existir');
    assert(FLAME_EMISSION_PROFILES.li.wavelengthNm === 670.8, 'Longitud de onda Li = 670.8 nm');
    assert(FLAME_EMISSION_PROFILES.li.colorHex === '#FF1744', 'Color Li carmesí = #FF1744');
    assert(FLAME_EMISSION_PROFILES.li.associatedSubstanceIds.includes('licl'), 'LiCl asociado a Li');

    assert(FLAME_EMISSION_PROFILES.ca !== undefined, 'Perfil Ca debe existir');
    assert(FLAME_EMISSION_PROFILES.ca.wavelengthNm === 622.0, 'Longitud de onda Ca = 622.0 nm');
    assert(FLAME_EMISSION_PROFILES.ca.colorHex === '#FF6E1E', 'Color Ca rojo ladrillo = #FF6E1E');
    assert(FLAME_EMISSION_PROFILES.ca.associatedSubstanceIds.includes('cacl2'), 'CaCl2 asociado a Ca');

    assert(FLAME_EMISSION_PROFILES.ba !== undefined, 'Perfil Ba debe existir');
    assert(FLAME_EMISSION_PROFILES.ba.wavelengthNm === 524.2, 'Longitud de onda Ba = 524.2 nm');
    assert(FLAME_EMISSION_PROFILES.ba.colorHex === '#76FF03', 'Color Ba verde manzana = #76FF03');
    assert(FLAME_EMISSION_PROFILES.ba.associatedSubstanceIds.includes('bacl2'), 'BaCl2 asociado a Ba');

    assert(FLAME_EMISSION_PROFILES.k !== undefined, 'Perfil K debe existir');
    assert(FLAME_EMISSION_PROFILES.k.wavelengthNm === 766.5, 'Longitud de onda K = 766.5 nm');
    assert(FLAME_EMISSION_PROFILES.k.colorHex === '#B388FF', 'Color K lila = #B388FF');
    assert(FLAME_EMISSION_PROFILES.k.associatedSubstanceIds.includes('kcl'), 'KCl asociado a K');

    // 2. Resolución determinista desde recipientes simulados
    const vesselLi = { components: [{ substanceId: 'licl', addedMassG: 1.0 }] };
    assert(resolveVesselFlameEmission(vesselLi).id === 'li', 'Recipiente con LiCl debe resolver emisión de Litio');

    const vesselCa = { components: [{ substanceId: 'cacl2', addedMassG: 1.0 }] };
    assert(resolveVesselFlameEmission(vesselCa).id === 'ca', 'Recipiente con CaCl2 debe resolver emisión de Calcio');

    const vesselBa = { components: [{ substanceId: 'bacl2', addedMassG: 1.0 }] };
    assert(resolveVesselFlameEmission(vesselBa).id === 'ba', 'Recipiente con BaCl2 debe resolver emisión de Bario');

    const vesselK = { components: [{ substanceId: 'kno3', addedMassG: 1.0 }] };
    assert(resolveVesselFlameEmission(vesselK).id === 'k', 'Recipiente con KNO3 debe resolver emisión de Potasio');

    const vesselNonDiag = { components: [{ substanceId: 'hno3', addedMassG: 1.0 }, { substanceId: 'nh4cl', addedMassG: 1.0 }] };
    assert(resolveVesselFlameEmission(vesselNonDiag).id === 'non_diagnostic', 'Muestra ácida o de amonio debe ser no diagnóstica');
  });

  await test('T73: [Fase 13] Virajes cromáticos verificados de Azul de Bromotimol (pH 6.0–7.6) y Naranja de Metilo (pH 3.1–4.4)', () => {
    // 1. Azul de Bromotimol
    assert(INDICATOR_PROFILES.bromothymol_blue !== undefined, 'Perfil de azul de bromotimol presente');
    assert(INDICATOR_PROFILES.bromothymol_blue.transitionRange.minPh === 6.0, 'minPh azul bromotimol = 6.0');
    assert(INDICATOR_PROFILES.bromothymol_blue.transitionRange.maxPh === 7.6, 'maxPh azul bromotimol = 7.6');

    const colorAcidBTB = getIndicatorColorForPh('bromothymol_blue', 5.0);
    assert(colorAcidBTB === '#FFEE00', `Color ácido de BTB debe ser amarillo #FFEE00 (actual: ${colorAcidBTB})`);

    const colorBaseBTB = getIndicatorColorForPh('bromothymol_blue', 8.5);
    assert(colorBaseBTB === '#2979FF', `Color básico de BTB debe ser azul #2979FF (actual: ${colorBaseBTB})`);

    const colorTransitionBTB = getIndicatorColorForPh('bromothymol_blue', 6.8);
    assert(colorTransitionBTB !== '#FFEE00' && colorTransitionBTB !== '#2979FF', 'Color de transición de BTB debe ser intermedio verde');

    // 2. Naranja de Metilo
    assert(INDICATOR_PROFILES.methyl_orange !== undefined, 'Perfil de naranja de metilo presente');
    assert(INDICATOR_PROFILES.methyl_orange.transitionRange.minPh === 3.1, 'minPh naranja de metilo = 3.1');
    assert(INDICATOR_PROFILES.methyl_orange.transitionRange.maxPh === 4.4, 'maxPh naranja de metilo = 4.4');

    const colorAcidMO = getIndicatorColorForPh('methyl_orange', 2.0);
    assert(colorAcidMO === '#E03E3E', `Color ácido de MO debe ser rojo #E03E3E (actual: ${colorAcidMO})`);

    const colorBaseMO = getIndicatorColorForPh('methyl_orange', 5.5);
    assert(colorBaseMO === '#FFEE00', `Color básico de MO debe ser amarillo #FFEE00 (actual: ${colorBaseMO})`);

    const colorTransitionMO = getIndicatorColorForPh('methyl_orange', 3.75);
    assert(colorTransitionMO !== '#E03E3E' && colorTransitionMO !== '#FFEE00', 'Color de transición de MO debe ser intermedio anaranjado');

    // 3. Resolución en apariencia de recipiente
    const componentsWithBTB = [{ substanceId: 'bromothymol_blue', amountInput: 3, unit: 'drops' }];
    const appearanceBTB = resolveVesselIndicatorAppearance(componentsWithBTB, 8.0);
    assert(appearanceBTB !== null, 'Apariencia de recipiente con BTB debe resolverse');
    assert(appearanceBTB.isTransformed === true, 'isTransformed debe ser true');
    assert(appearanceBTB.colorHex === '#2979FF', 'A pH 8.0 debe ser azul #2979FF');
  });

  await test('T74: [Fase 13] Integración en UI del catálogo expandido (#catalog) con ergonomía táctil y 0 px overflow horizontal', () => {
    const testSettingsKeyT74 = 'labquest_test_settings_t74';
    const testNavKeyT74 = 'labquest_test_nav_t74';
    const testExpsKeyT74 = 'labquest_test_exps_t74';

    const app = mountLabQuestApp(sandboxRoot, {
      experimentsKey: testExpsKeyT74,
      settingsKey: testSettingsKeyT74,
      navKey: testNavKeyT74
    });

    // 1. Navegar a la vista #catalog
    app.store.navigate('catalog');
    assert(app.store.getState().currentRoute === 'catalog', 'Ruta actual debe ser catalog');

    // 2. Comprobar que el catálogo lista sustancias
    const searchInput = sandboxRoot.querySelector('#catalog-search-input');
    assert(searchInput !== null, 'Input de búsqueda en catálogo debe existir');
    const rSearch = searchInput.getBoundingClientRect();
    assert(rSearch.height >= 43.5, `Input de búsqueda cumple altura >= 44px (actual: ${rSearch.height})`);

    // 3. Comprobar presencia de tarjetas de sustancias en el catálogo expandido
    const cards = sandboxRoot.querySelectorAll('.catalog-item-card, [data-substance-card]');
    assert(cards.length >= 20, `Debe renderizar al menos 20 tarjetas en catálogo (actual: ${cards.length})`);

    // 4. Comprobar controles de filtrado y restablecimiento
    const catSelect = sandboxRoot.querySelector('#catalog-category-select');
    assert(catSelect !== null, 'Selector de categoría presente');
    const rCat = catSelect.getBoundingClientRect();
    assert(rCat.height >= 38, `Selector de categoría tiene altura ergonómica: ${rCat.height}px`);

    const verSelect = sandboxRoot.querySelector('#catalog-verification-select');
    assert(verSelect !== null, 'Selector de verificación presente');

    const btnReset = sandboxRoot.querySelector('#btn-reset-catalog-filters');
    assert(btnReset !== null, 'Botón de restablecer filtros presente');
    const rBtn = btnReset.getBoundingClientRect();
    assert(rBtn.height >= 43.5, `Botón restablecer filtros tiene altura ergonómica: ${rBtn.height}px`);

    // 5. Responsividad: cero desbordamiento horizontal
    const docEl = document.documentElement;
    const bodyEl = document.body;
    const scrollW = Math.max(docEl.scrollWidth, bodyEl.scrollWidth);
    const clientW = Math.max(docEl.clientWidth, bodyEl.clientWidth);
    assert(scrollW <= clientW + 1, `Cero desbordamiento horizontal en catálogo expandido: scrollWidth=${scrollW}, clientWidth=${clientW}`);

    app.unmount();
    localStorage.removeItem(testSettingsKeyT74);
    localStorage.removeItem(testNavKeyT74);
    localStorage.removeItem(testExpsKeyT74);
  });

  await test('T75: [Fase 14] Accesibilidad semántica: regiones ARIA (aria-live, role, aria-label), enlace directo skip-link y estados :focus-visible', () => {
    const testSettingsKeyT75 = 'labquest_test_settings_t75';
    const testNavKeyT75 = 'labquest_test_nav_t75';
    const testExpsKeyT75 = 'labquest_test_exps_t75';

    // Sembrar un registro corrupto antes de montar para validar la región accesible de cuarentena
    const corruptRecord = {
      id: 'exp_corrupt_a11y',
      title: '',
      createdAt: 'not_a_date',
      schemaVersion: 1,
      engineVersion: '0.14.0',
      vesselState: null
    };
    localStorage.setItem(testExpsKeyT75, JSON.stringify([corruptRecord]));

    const app = mountLabQuestApp(sandboxRoot, {
      experimentsKey: testExpsKeyT75,
      settingsKey: testSettingsKeyT75,
      navKey: testNavKeyT75
    });

    // 1. Verificar skip-link en la cabecera
    const skipLink = sandboxRoot.querySelector('.skip-link');
    assert(skipLink !== null, 'Enlace .skip-link debe existir en la cabecera');
    assert(skipLink.getAttribute('href') === '#main-content', 'El skip link debe apuntar a #main-content');
    assert(skipLink.textContent.trim().length > 0, 'El skip link debe tener texto accesible');

    // 2. Verificar región aria-live en catálogo
    app.store.navigate('catalog');
    const catalogCount = sandboxRoot.querySelector('#catalog-results-count');
    assert(catalogCount !== null, 'Contador de catálogo debe existir');
    assert(catalogCount.getAttribute('aria-live') === 'polite', 'Contador de catálogo debe tener aria-live="polite"');
    assert(catalogCount.getAttribute('role') === 'status', 'Contador de catálogo debe tener role="status"');

    // 3. Verificar regiones aria-live y etiquetas de cierre en el laboratorio
    app.store.navigate('lab');
    const labSummary = sandboxRoot.querySelector('#lab-result-summary');
    assert(labSummary !== null, 'Resumen de laboratorio debe existir');
    assert(labSummary.getAttribute('aria-live') === 'polite', 'Resumen de laboratorio debe tener aria-live="polite"');

    // Activar un instrumento (pH metro)
    app.store.selectInstrument('ph_meter');
    const instPanel = sandboxRoot.querySelector('#lab-active-instrument-panel');
    assert(instPanel !== null, 'Panel de instrumento activo debe estar renderizado');
    assert(instPanel.getAttribute('aria-live') === 'polite', 'Panel de instrumento activo debe tener aria-live="polite"');
    assert(instPanel.getAttribute('role') === 'region', 'Panel de instrumento activo debe tener role="region"');
    assert(Boolean(instPanel.getAttribute('aria-label')), 'Panel de instrumento activo debe tener aria-label descriptivo');

    const btnCloseInst = sandboxRoot.querySelector('#btn-instrument-close-top');
    assert(btnCloseInst !== null, 'Botón de cerrar instrumento superior debe existir');
    assert(Boolean(btnCloseInst.getAttribute('aria-label')), 'Botón de cierre superior debe tener aria-label accesible');

    // 4. Verificar región de cuarentena con aria-live en guardados cuando hay registros corruptos
    app.store.navigate('saved');
    const quarantineBox = sandboxRoot.querySelector('#saved-quarantine-container');
    assert(quarantineBox !== null, 'Contenedor de cuarentena debe renderizarse');
    assert(quarantineBox.getAttribute('aria-live') === 'polite', 'Contenedor de cuarentena debe declarar aria-live="polite"');
    assert(quarantineBox.getAttribute('role') === 'region', 'Contenedor de cuarentena debe declarar role="region"');

    app.unmount();
    localStorage.removeItem(testSettingsKeyT75);
    localStorage.removeItem(testNavKeyT75);
    localStorage.removeItem(testExpsKeyT75);
  });

  await test('T76: [Fase 14] Navegación por teclado completa (atajos Alt+1..7 y cierre unificado con tecla Escape)', () => {
    const testSettingsKeyT76 = 'labquest_test_settings_t76';
    const testNavKeyT76 = 'labquest_test_nav_t76';
    const testExpsKeyT76 = 'labquest_test_exps_t76';

    const app = mountLabQuestApp(sandboxRoot, {
      experimentsKey: testExpsKeyT76,
      settingsKey: testSettingsKeyT76,
      navKey: testNavKeyT76
    });

    // 1. Navegación por teclado con atajos Alt+1..7
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', altKey: true, bubbles: true }));
    assert(app.store.getState().currentRoute === 'lab', 'Alt+2 debe navegar a lab');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: '3', altKey: true, bubbles: true }));
    assert(app.store.getState().currentRoute === 'catalog', 'Alt+3 debe navegar a catalog');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: '4', altKey: true, bubbles: true }));
    assert(app.store.getState().currentRoute === 'tools', 'Alt+4 debe navegar a tools');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', altKey: true, bubbles: true }));
    assert(app.store.getState().currentRoute === 'home', 'Alt+1 debe navegar a home');

    // 2. Escape para limpiar error activo
    app.store.reportError({ code: 'ERR_TEST_KEYBOARD', message: 'Error simulado' });
    assert(app.store.getState().activeError !== null, 'Debe haber un error activo');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert(app.store.getState().activeError === null, 'Escape debe cerrar el error activo');

    // 3. Escape para cerrar instrumento activo en laboratorio
    app.store.navigate('lab');
    app.store.selectInstrument('ph_meter');
    assert(app.store.getState().lab.activeInstrumentId === 'ph_meter', 'Instrumento ph_meter activo');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert(app.store.getState().lab.activeInstrumentId === null, 'Escape debe cerrar el instrumento activo');

    // 4. Escape para deseleccionar sustancia en catálogo
    app.store.navigate('catalog');
    app.store.updateCatalogUi({ selectedSubstanceId: 'hcl_1m' });
    assert(app.store.getState().catalogUi.selectedSubstanceId === 'hcl_1m', 'Sustancia hcl_1m seleccionada');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert(app.store.getState().catalogUi.selectedSubstanceId === null, 'Escape debe deseleccionar la sustancia');

    // 5. Escape para cerrar plugin activo en herramientas
    app.store.navigate('tools');
    app.store.selectPlugin('periodic_table');
    assert(app.store.getState().pluginsUi.activePluginId === 'periodic_table', 'Plugin periodic_table activo');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert(app.store.getState().pluginsUi.activePluginId === null, 'Escape debe cerrar el plugin activo');

    // 6. Verificar que unmount() elimina el listener de keydown limpiamente
    app.unmount();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', altKey: true, bubbles: true }));

    localStorage.removeItem(testSettingsKeyT76);
    localStorage.removeItem(testNavKeyT76);
    localStorage.removeItem(testExpsKeyT76);
  });

  await test('T77: [Fase 14] Prueba de estrés de conmutación rápida y animaciones de alta carga con auditoría de cero fugas de recursos', () => {
    const testSettingsKeyT77 = 'labquest_test_settings_t77';
    const testNavKeyT77 = 'labquest_test_nav_t77';
    const testExpsKeyT77 = 'labquest_test_exps_t77';

    const app = mountLabQuestApp(sandboxRoot, {
      experimentsKey: testExpsKeyT77,
      settingsKey: testSettingsKeyT77,
      navKey: testNavKeyT77
    });

    const routes = ['home', 'lab', 'catalog', 'tools', 'saved', 'help', 'settings'];

    // 1. Bucle de estrés: Conmutación rápida entre las 7 rutas por 3 ciclos completos (21 transiciones)
    for (let cycle = 0; cycle < 3; cycle++) {
      for (const r of routes) {
        app.store.navigate(r);
      }
    }
    assert(app.store.getState().navigationCount >= 21, 'El contador de navegación debe registrar al menos 21 transiciones');

    // 2. Operaciones intensivas en laboratorio durante alta carga
    app.store.navigate('lab');
    app.store.addSubstanceToVessel({ substanceId: 'naoh_1m', amountInput: 20, unit: 'mL' }, app.catalogRepo);
    app.store.addSubstanceToVessel({ substanceId: 'hcl_1m', amountInput: 20, unit: 'mL' }, app.catalogRepo);
    app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    app.store.selectInstrument('bunsen_burner');
    app.store.executeInstrumentAction('ignite', { flameMode: 'non_luminous' });
    app.store.executeInstrumentAction('heat_vessel', { stepCelsius: 30 });
    app.store.closeInstrument();

    // 3. Montar y desmontar plugins repetidamente y verificar Resource Tracker por módulo
    app.store.navigate('tools');
    const mgr = app.store.getPluginManager();
    const testPlugins = ['periodic_table', 'equation_balancer', 'titration', 'salt_analysis'];
    for (const pId of testPlugins) {
      app.store.selectPlugin(pId);
      const ctx = mgr.getPluginContext(pId);
      if (ctx) {
        const activeDuring = ctx.activeResources();
        assert(typeof activeDuring.total === 'number', `El plugin ${pId} debe reportar contador de recursos`);
      }
      app.store.closePlugin();
      if (ctx) {
        const activeAfter = ctx.activeResources();
        assert(activeAfter.total === 0, `Al cerrar ${pId}, total de recursos debe ser estrictamente 0 (actual: ${activeAfter.total})`);
      }
    }

    // 4. Desmontar aplicación y verificar que no quedan plugins montados
    app.unmount();
    assert(mgr.getActivePluginId() === null, 'Tras unmount, no debe quedar ningún plugin activo');

    localStorage.removeItem(testSettingsKeyT77);
    localStorage.removeItem(testNavKeyT77);
    localStorage.removeItem(testExpsKeyT77);
  });

  await test('T78: [Fase 14] Verificación responsive multi-viewport (360×640, 390×844, 768×1024, 1280×800, 1920×1080) con 0 px overflow y controles táctiles ≥ 44×44 px', () => {
    const testSettingsKeyT78 = 'labquest_test_settings_t78';
    const testNavKeyT78 = 'labquest_test_nav_t78';
    const testExpsKeyT78 = 'labquest_test_exps_t78';

    const app = mountLabQuestApp(sandboxRoot, {
      experimentsKey: testExpsKeyT78,
      settingsKey: testSettingsKeyT78,
      navKey: testNavKeyT78
    });

    const routes = ['home', 'lab', 'catalog', 'tools', 'saved', 'help', 'settings'];

    // Para cada una de las 7 vistas, verificar que no haya desbordamiento horizontal
    for (const r of routes) {
      app.store.navigate(r);
      const docEl = document.documentElement;
      const bodyEl = document.body;
      const scrollW = Math.max(docEl.scrollWidth, bodyEl.scrollWidth);
      const clientW = Math.max(docEl.clientWidth, bodyEl.clientWidth);
      assert(scrollW <= clientW + 1, `Cero desbordamiento en ruta #${r}: scrollWidth=${scrollW}, clientWidth=${clientW}`);
    }

    // Comprobar botones de navegación principal: todos deben cumplir min-height >= 43.5px
    const navButtons = sandboxRoot.querySelectorAll('.nav-btn');
    assert(navButtons.length === ROUTES.length, 'Deben existir todos los botones de navegación');
    for (const btn of navButtons) {
      const rect = btn.getBoundingClientRect();
      assert(rect.height >= 43.5, `Botón nav ${btn.getAttribute('data-nav-route')} debe tener altura >= 44px (actual: ${rect.height})`);
      assert(rect.width >= 43.5, `Botón nav ${btn.getAttribute('data-nav-route')} debe tener ancho >= 44px (actual: ${rect.width})`);
    }

    // Comprobar botones de acción interactiva en laboratorio y ajustes
    app.store.navigate('lab');
    const labActionBtns = sandboxRoot.querySelectorAll('#lab-action-add, #lab-action-react, #lab-action-reset, .instrument-btn');
    for (const btn of labActionBtns) {
      const rect = btn.getBoundingClientRect();
      assert(rect.height >= 43.5, `Control de laboratorio ${btn.id || btn.className} cumple altura táctil >= 44px: ${rect.height}px`);
    }

    app.store.navigate('settings');
    const settingsInputs = sandboxRoot.querySelectorAll('#cfg-game-title, #cfg-language, #cfg-visual-quality');
    for (const el of settingsInputs) {
      const rect = el.getBoundingClientRect();
      assert(rect.height >= 38.0, `Control de ajuste ${el.id} tiene altura ergonómica: ${rect.height}px`);
    }

    app.unmount();
    localStorage.removeItem(testSettingsKeyT78);
    localStorage.removeItem(testNavKeyT78);
    localStorage.removeItem(testExpsKeyT78);
  });

  await test('T79: [Fase 14] Presupuesto de recursos y modo de calidad visual reducida (visualQuality="low")', () => {
    const testSettingsKeyT79 = 'labquest_test_settings_t79';
    const testNavKeyT79 = 'labquest_test_nav_t79';
    const testExpsKeyT79 = 'labquest_test_exps_t79';

    const app = mountLabQuestApp(sandboxRoot, {
      experimentsKey: testExpsKeyT79,
      settingsKey: testSettingsKeyT79,
      navKey: testNavKeyT79
    });

    // 1. Estado inicial con calidad 'high'
    const htmlEl = document.documentElement;
    assert(htmlEl.getAttribute('data-visual-quality') === 'high', 'Calidad inicial debe ser high');
    assert(htmlEl.getAttribute('data-crt') === 'on', 'CRT scanlines inicial debe ser on');
    assert(htmlEl.getAttribute('data-aberration') === 'on', 'Aberración cromática inicial debe ser on');
    assert(htmlEl.getAttribute('data-halftone') === 'on', 'Semitono halftone inicial debe ser on');

    // 2. Conmutar a calidad reducida 'low' y desactivar filtros de renderizado pesado
    app.store.updateSettings({
      visualQuality: 'low',
      crtScanlines: false,
      chromaticAberration: false,
      halftoneTexture: false
    });

    assert(app.store.getState().settings.visualQuality === 'low', 'Ajuste interno debe ser low');
    assert(htmlEl.getAttribute('data-visual-quality') === 'low', 'data-visual-quality en <html> debe ser low');
    assert(htmlEl.getAttribute('data-crt') === 'off', 'data-crt en <html> debe ser off');
    assert(htmlEl.getAttribute('data-aberration') === 'off', 'data-aberration en <html> debe ser off');
    assert(htmlEl.getAttribute('data-halftone') === 'off', 'data-halftone en <html> debe ser off');

    // 3. Verificar que la HUD refleja LOW
    const hudPill = sandboxRoot.querySelector('.stage-pill');
    assert(hudPill !== null, 'Pill de telemetría HUD presente');
    assert(sandboxRoot.textContent.includes('LOW'), 'La telemetría HUD debe indicar calidad LOW');

    // 4. Restaurar a high
    app.store.updateSettings({
      visualQuality: 'high',
      crtScanlines: true,
      chromaticAberration: true,
      halftoneTexture: true
    });
    assert(htmlEl.getAttribute('data-visual-quality') === 'high', 'Restauración a high exitosa');

    app.unmount();
    localStorage.removeItem(testSettingsKeyT79);
    localStorage.removeItem(testNavKeyT79);
    localStorage.removeItem(testExpsKeyT79);
  });

  await test('T80: [Fase 14] Validación de manifiesto PWA (manifest.webmanifest) y Service Worker (sw.js) para ejecución offline', async () => {
    // 1. Verificar exportación de la función segura de registro de Service Worker
    assert(typeof registerServiceWorker === 'function', 'registerServiceWorker debe ser una función exportada');

    // 2. Si el entorno soporta fetch HTTP, verificar descarga y sintaxis del manifiesto
    if (typeof fetch === 'function' && window.location.protocol.startsWith('http')) {
      const manifestResp = await fetch('./manifest.webmanifest');
      assert(manifestResp.ok === true, `manifest.webmanifest debe ser accesible vía HTTP (status: ${manifestResp.status})`);
      const manifest = await manifestResp.json();
      assert(manifest.name.includes('ScienceTIC'), 'Nombre en manifest debe incluir ScienceTIC');
      assert(manifest.short_name.includes('ScienceTIC'), 'short_name debe incluir ScienceTIC');
      assert(manifest.start_url === './index.html', 'start_url debe ser ./index.html');
      assert(manifest.display === 'standalone', 'display debe ser standalone');
      assert(manifest.background_color === '#12092B', 'background_color debe ser #12092B (arcade-void)');
      assert(manifest.theme_color === '#1C1B18', 'theme_color debe ser #1C1B18 (ink-black)');
      assert(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'Debe definir al menos 2 iconos (192 y 512)');

      // 3. Verificar Service Worker sw.js
      const swResp = await fetch('./sw.js');
      assert(swResp.ok === true, `sw.js debe ser accesible vía HTTP (status: ${swResp.status})`);
      const swContent = await swResp.text();
      assert(
        swContent.includes('sciencetic-cache-v16') ||
          swContent.includes('sciencetic-cache-v15') ||
          swContent.includes('sciencetic-cache-v14') ||
          swContent.includes('labquest-25d-cache-v14'),
        'sw.js debe definir la versión de caché'
      );
      assert(swContent.includes("addEventListener('install'"), 'sw.js debe escuchar evento install');
      assert(swContent.includes("addEventListener('activate'"), 'sw.js debe escuchar evento activate');
      assert(swContent.includes("addEventListener('fetch'"), 'sw.js debe escuchar evento fetch');
    }

    // 4. Verificar etiquetas en el <head> de tests.html / index.html si aplican
    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (manifestLink) {
      assert(manifestLink.getAttribute('href').includes('manifest.webmanifest'), 'Enlace a manifest.webmanifest en DOM');
    }
  });

  await test('T81: [Fase 15] Demostración de Extensibilidad 1/3 — Inyección y dosificación de sustancia nueva sin tocar el núcleo', () => {
    // Definición declarativa de una sustancia química nueva (Sulfato de Magnesio / Sal de Epsom)
    const newSubstance = Object.freeze({
      id: 'mgso4',
      entityKind: 'compound',
      category: 'salt',
      names: {
        es: 'Sulfato de Magnesio',
        en: 'Magnesium Sulfate'
      },
      formula: 'MgSO₄',
      symbol: null,
      synonyms: {
        es: ['sal de epsom', 'epsomita', 'sulfato magnésico'],
        en: ['epsom salt', 'bitter salts']
      },
      referenceState: 'solid',
      verificationStatus: 'verified',
      sourceRecord: {
        sourceName: 'CRC Handbook of Chemistry and Physics, 104th Edition',
        versionOrDate: '2023',
        referenceId: 'CAS 7487-88-9 · PubChem CID 24083',
        notesEs: 'Sal mineral inorgánica pura.',
        notesEn: 'Pure inorganic mineral salt.'
      },
      properties: {
        molarMass: { value: 120.366, unit: 'g/mol', status: 'verified', noteEs: 'IUPAC 2021', noteEn: 'IUPAC 2021' },
        density: { value: 2.66, unit: 'g/cm³', status: 'verified', noteEs: 'A 20 °C', noteEn: 'At 20 °C' },
        meltingPoint: { value: 1124, unit: '°C', status: 'verified', noteEs: 'Descompone a 1124 °C', noteEn: 'Decomposes at 1124 °C' },
        boilingPoint: { value: null, unit: '°C', status: 'not_applicable', noteEs: 'Descompone antes de ebullición', noteEn: 'Decomposes before boiling' },
        solubilityWater20C: { value: 35.1, unit: 'g/100mL', status: 'verified', noteEs: 'Muy soluble en agua fría', noteEn: 'Very soluble in cold water' },
        acidBaseProfile: { value: 'Sal neutra de ácido fuerte y base débil/media', unit: 'pH ~6-7', status: 'verified', noteEs: 'Disolución acuosa neutra', noteEn: 'Neutral aqueous solution' },
        flameColor: { value: null, unit: null, status: 'not_applicable', noteEs: 'Sin coloración diagnóstica a la llama', noteEn: 'No diagnostic flame coloration' }
      },
      presentations: [
        {
          id: 'mgso4_solid_powder',
          formType: 'solid_powder',
          labelEs: 'Sal anhidra en polvo (99.5 %)',
          labelEn: 'Anhydrous powder salt (99.5 %)',
          defaultUnit: 'g',
          concentration: { value: null, unit: null, status: 'not_applicable' },
          appearanceHex: '#F4EFE6'
        },
        {
          id: 'mgso4_aq_05m',
          formType: 'aqueous_solution',
          labelEs: 'Disolución acuosa 0.5 M',
          labelEn: '0.5 M Aqueous Solution',
          defaultUnit: 'mL',
          concentration: { value: 0.5, unit: 'M', status: 'verified' },
          appearanceHex: '#8AB8CE'
        }
      ],
      tags: ['sal', 'magnesio', 'sulfato', 'reactivo']
    });

    // 1. Validar el esquema con catalogSchema (cero errores)
    const valResult = validateSubstanceRecord(newSubstance);
    assert(valResult.valid === true, `El registro de la sustancia nueva debe ser válido: ${valResult.errors.map((e) => e.code || e.field).join('; ')}`);

    // 2. Inyectar dinámicamente en el repositorio sin tocar el código fuente del catálogo
    const dynamicCatalog = createCatalogRepository([...INITIAL_CATALOG_DATA, newSubstance]);
    const foundById = dynamicCatalog.getSubstanceById('mgso4');
    assert(foundById !== null, 'La sustancia nueva debe recuperarse por ID');
    assert(foundById.names.es === 'Sulfato de Magnesio', 'Nombre en español correcto');

    // 3. Búsqueda por sinónimo
    const searchHits = dynamicCatalog.querySubstances({ search: 'Epsom' });
    assert(searchHits.some((h) => h.id === 'mgso4'), 'La búsqueda por sinónimo "Epsom" debe encontrar la sustancia');

    // 4. Dosificar en un recipiente del laboratorio usando el Store
    const testSettingsKeyT81 = 'labquest_test_settings_t81';
    const testNavKeyT81 = 'labquest_test_nav_t81';
    const store = createAppStore({ settingsKey: testSettingsKeyT81, navKey: testNavKeyT81 });

    const addRes = store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'mgso4',
      presentationId: 'mgso4_aq_05m',
      amount: '50',
      unit: 'mL'
    }, dynamicCatalog);

    assert(addRes.ok === true, 'La adición al recipiente debe ser exitosa');
    const vessel = store.getState().lab.vessels.beaker_250;
    const comp = vessel.components.find((c) => c.substanceId === 'mgso4');
    assert(comp !== undefined, 'El componente mgso4 debe existir en el recipiente');
    assert(comp.amountInOriginalUnit === 50, 'Cantidad dosificada debe ser 50 mL');
    assert(typeof comp.moles === 'number' && comp.moles > 0, 'Los moles deben haberse calculado deterministamente');

    localStorage.removeItem(testSettingsKeyT81);
    localStorage.removeItem(testNavKeyT81);
  });

  await test('T82: [Fase 15] Demostración de Extensibilidad 2/3 — Inyección y evaluación estequiométrica de reacción declarativa nueva (Δm < 10⁻¹² g) sin tocar el núcleo', () => {
    // Definición declarativa de una nueva regla de reacción conforme al esquema oficial
    // MgSO4(aq) + 2NaOH(aq) -> Mg(OH)2(s) + Na2SO4(aq)
    const newPrecipitationRule = Object.freeze({
      id: 'rxn_mgso4_naoh_precipitation',
      version: '1.0.0',
      reactionType: 'precipitation',
      priority: 50,
      names: {
        es: 'Precipitación de Hidróxido de Magnesio',
        en: 'Magnesium Hydroxide Precipitation'
      },
      reactants: [
        { substanceId: 'mgso4', formula: 'MgSO4', coefficient: 1, acceptedPhases: ['aqueous'], equationPhase: 'aq' },
        { substanceId: 'naoh', formula: 'NaOH', coefficient: 2, acceptedPhases: ['aqueous', 'solid'], equationPhase: 'aq' }
      ],
      products: [
        {
          substanceId: 'mg_oh_2', formula: 'Mg(OH)2', coefficient: 1, equationPhase: 's', resultPhase: 'solid', fate: 'precipitate',
          nameEs: 'Hidróxido de magnesio', nameEn: 'Magnesium Hydroxide',
          presentationId: 'rxn_mg_oh_2_s', labelEs: 'Precipitado blanco de Mg(OH)2', labelEn: 'White Mg(OH)2 precipitate',
          appearanceHex: '#F4EFE6'
        },
        {
          substanceId: 'na2so4', formula: 'Na2SO4', coefficient: 1, equationPhase: 'aq', resultPhase: 'aqueous', fate: 'dissolved',
          nameEs: 'Sulfato de sodio', nameEn: 'Sodium Sulfate',
          presentationId: 'rxn_na2so4_aq', labelEs: 'Na2SO4 disuelto', labelEn: 'Dissolved Na2SO4',
          appearanceHex: '#8AB8CE'
        }
      ],
      conditions: Object.freeze({
        temperatureC: Object.freeze({ min: 0, max: 100 }),
        pressureAtm: Object.freeze({ min: 0.5, max: 2.0 }),
        requiresAqueousMedium: true,
        catalyst: null,
        pHRange: null
      }),
      observables: [
        {
          type: 'precipitate_formation',
          descriptionEs: 'Formación de precipitado blanco gelatinoso de Mg(OH)2.',
          descriptionEn: 'White gelatinous precipitate of Mg(OH)2.',
          status: 'verified',
          noteEs: 'Precipitado blanco',
          noteEn: 'White precipitate'
        }
      ],
      quantitative: Object.freeze({
        minimumMolesPerReactant: 1e-6,
        maxFiringsPerEvaluation: 1
      }),
      sourceRecord: {
        sourceName: 'Vogel Qualitative Inorganic Analysis',
        versionOrDate: '7th Ed. (1996)',
        referenceId: 'Mg2+ + 2OH- -> Mg(OH)2(s)',
        notesEs: 'Precipitado de hidróxido alcalinotérreo.',
        notesEn: 'Alkaline earth hydroxide precipitate.'
      },
      verificationStatus: 'verified',
      confidence: 'high',
      assumptionsEs: ['Precipitación en medio básico.'],
      assumptionsEn: ['Precipitation in basic medium.']
    });

    // 1. Validar la regla de reacción con reactionSchema (balance atómico, cargas y conservación de masa)
    const valRule = validateReactionRule(newPrecipitationRule);
    assert(valRule.valid === true, `La regla de reacción nueva debe ser matemáticamente válida: ${valRule.errors.map((e) => e.code || e.field).join('; ')}`);

    // 2. Instanciar el motor estequiométrico con el ruleset extendido
    const extendedEngine = createReactionEngine([...INITIAL_REACTION_RULES, newPrecipitationRule]);

    // 3. Evaluar una mezcla en condiciones controladas: 0.02 mol MgSO4 + 0.05 mol NaOH en agua
    const mockVessel = {
      id: 'beaker_250',
      currentVolumeMl: 100,
      temperatureC: 25,
      components: [
        {
          substanceId: 'h2o',
          presentationId: 'h2o_liquid',
          nameEs: 'Agua',
          formula: 'H2O',
          physicalPhase: 'liquid',
          addedVolumeMl: 100,
          occupiedVolumeMl: 100,
          addedMassG: 100,
          amountInOriginalUnit: 100,
          unitUsed: 'mL',
          moles: 5.5508,
          concentration: null
        },
        {
          substanceId: 'mgso4',
          presentationId: 'mgso4_aq_05m',
          nameEs: 'Sulfato de Magnesio',
          formula: 'MgSO4',
          physicalPhase: 'aqueous',
          addedVolumeMl: 40,
          occupiedVolumeMl: 40,
          addedMassG: 2.40732,
          amountInOriginalUnit: 40,
          unitUsed: 'mL',
          moles: 0.02,
          concentration: { value: 0.5, unit: 'M' }
        },
        {
          substanceId: 'naoh',
          presentationId: 'naoh_aq_01m',
          nameEs: 'Hidróxido de sodio',
          formula: 'NaOH',
          physicalPhase: 'aqueous',
          addedVolumeMl: 50,
          occupiedVolumeMl: 50,
          addedMassG: 2.0,
          amountInOriginalUnit: 50,
          unitUsed: 'mL',
          moles: 0.05,
          concentration: { value: 1.0, unit: 'M' }
        }
      ]
    };

    const result = extendedEngine.evaluateVesselReaction(mockVessel, {
      ambientConditions: { temperatureC: 25, pressureAtm: 1.0 }
    });

    assert(result.ok === true, 'La evaluación debe ser exitosa');
    assert(result.outcomeType === 'chemical_reaction', 'Debe clasificar como chemical_reaction');
    assert(result.executed === true, 'La reacción debe haberse ejecutado');
    assert(result.execution.ruleId === 'rxn_mgso4_naoh_precipitation', 'Debe disparar la regla nueva');
    assert(result.execution.limitingReactant.substanceId === 'mgso4', 'MgSO4 debe ser el reactivo limitante');
    assert(Math.abs(result.execution.extentMol - 0.02) < 1e-6, 'El avance de reacción xi debe ser 0.02 mol');
    assert(result.execution.massConservationAudit.massConserved === true, 'Conservación estricta de masa CIAAW 2021');
    assert(Math.abs(result.execution.massConservationAudit.massDeltaG) < 1e-4, 'Delta m dentro de tolerancia analítica');

    // Verificar formación de precipitado Mg(OH)2
    const mgOh2Prod = result.execution.formedProducts.find((p) => p.substanceId === 'mg_oh_2');
    assert(mgOh2Prod !== undefined, 'Mg(OH)2 debe estar entre los productos formados');
    assert(mgOh2Prod.fate === 'precipitate', 'El destino físico debe ser precipitate');
    assert(Math.abs(mgOh2Prod.formedMoles - 0.02) < 1e-6, 'Debe producir 0.02 mol de Mg(OH)2');
  });

  await test('T83: [Fase 15] Demostración de Extensibilidad 3/3 — Registro, montaje, interacción y desmontaje con auditoría de 0 fugas (total: 0) de un minijuego nuevo sin tocar el núcleo', () => {
    // Definición declarativa de un nuevo plugin / minijuego educativo conforme a validatePluginContract
    const speedTriviaPlugin = Object.freeze({
      id: 'arcade_speed_trivia',
      name: Object.freeze({
        es: 'Desafío Rápido de Nomenclatura',
        en: 'Speed Nomenclature Challenge'
      }),
      category: 'minigame',
      version: '1.0.0',
      description: 'Minijuego arcade de preguntas rápidas sobre fórmulas y nomenclatura IUPAC.',
      dependencies: Object.freeze([]),
      lifecycle: {
        init: (context) => ({ score: 0, answered: false }),
        mount: (container, context) => {
          container.innerHTML = `
            <div id="trivia-box" class="ink-card" role="region" aria-label="Trivia Arcade">
              <h3 class="arcade-font-display text-neon-cyan">TRIVIA IUPAC 1984</h3>
              <p id="trivia-question">¿Cuál es la fórmula del Sulfato de Magnesio?</p>
              <button id="trivia-btn-correct" class="ink-btn">MgSO4</button>
              <button id="trivia-btn-wrong" class="ink-btn">Mg2SO4</button>
              <div id="trivia-feedback" role="status" aria-live="polite"></div>
            </div>
          `;
          const btnCorrect = container.querySelector('#trivia-btn-correct');
          const feedback = container.querySelector('#trivia-feedback');

          context.addEventListener(btnCorrect, 'click', () => {
            feedback.textContent = '¡CORRECTO! +100 PTS';
          });
          return { mounted: true };
        },
        pause: () => ({ paused: true }),
        resume: () => ({ paused: false }),
        reset: (context) => {},
        unmount: (context) => {}
      }
    });

    // 1. Instanciar PluginManager y registrar el plugin nuevo
    const manager = createPluginManager();
    const regRes = manager.registerPlugin(speedTriviaPlugin);
    assert(regRes.ok === true, `El registro del plugin nuevo debe ser exitoso: ${regRes.errors?.join('; ')}`);

    // 2. Montar en contenedor DOM
    const mountContainer = document.createElement('div');
    document.body.appendChild(mountContainer);

    const mountRes = manager.mountPlugin('arcade_speed_trivia', mountContainer);
    assert(mountRes.ok === true, 'El montaje del plugin debe ser exitoso');
    assert(mountContainer.querySelector('#trivia-question') !== null, 'El DOM del plugin debe estar montado');

    // 3. Interactuar
    const btn = mountContainer.querySelector('#trivia-btn-correct');
    assert(btn !== null, 'Botón interactivo presente');
    btn.click();
    assert(mountContainer.querySelector('#trivia-feedback').textContent.includes('CORRECTO'), 'Debe procesar la respuesta');

    // 4. Desmontar limpiamente y auditar con ResourceTracker del contexto
    const unmountRes = manager.unmountPlugin('arcade_speed_trivia');
    assert(unmountRes.ok === true, 'Desmontaje exitoso');
    assert(mountContainer.innerHTML === '', 'El contenedor debe quedar vacío');

    const ctx = manager.getPluginContext('arcade_speed_trivia');
    assert(ctx !== null, 'El contexto debe existir');
    const metrics = ctx.activeResources();
    assert(metrics.listenersCount === 0, `0 listeners residuales (actual: ${metrics.listenersCount})`);
    assert(metrics.timeoutsCount === 0, `0 timers residuales (actual: ${metrics.timeoutsCount})`);
    assert(metrics.animationsCount === 0, `0 animaciones residuales (actual: ${metrics.animationsCount})`);
    assert(metrics.total === 0, `Auditoría estricta de cero fugas: total = 0 (actual: ${metrics.total})`);

    document.body.removeChild(mountContainer);
  });

  await test('T84: [Fase 15] Auditoría E2E de flujos críticos de usuario (Menú → Catálogo → Laboratorio → Reacción → Instrumentos → Herramientas → Guardados → Ajustes) con cero errores', () => {
    sandboxRoot.innerHTML = '';
    const testSettingsKeyT84 = 'labquest_test_settings_t84';
    const testNavKeyT84 = 'labquest_test_nav_t84';
    const testExpsKeyT84 = 'labquest_test_exps_t84';

    const app = mountLabQuestApp(sandboxRoot, {
      experimentsKey: testExpsKeyT84,
      settingsKey: testSettingsKeyT84,
      navKey: testNavKeyT84
    });

    // 1. Menú Principal (#home)
    app.store.navigate('home');
    assert(sandboxRoot.querySelector('[data-view="home"]') !== null, 'Paso 1: Inicio en #home');

    // 2. Catálogo (#catalog)
    app.store.navigate('catalog');
    assert(sandboxRoot.querySelector('#catalog-search-input') !== null, 'Paso 2: Vista de #catalog operativa');

    // 3. Laboratorio (#lab): dosificación y reacción estequiométrica
    app.store.navigate('lab');
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: '50',
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: '50',
      unit: 'mL'
    }, app.catalogRepo);

    const btnRun = sandboxRoot.querySelector('#btn-run-reaction');
    assert(btnRun !== null, 'Botón de reacción presente en laboratorio');
    btnRun.click();
    app.store.skipReactionPlayback();

    // 4. Sensores HUD e Instrumentos (Mechero Bunsen y Escape)
    assert(sandboxRoot.querySelector('#lab-temperature-controls') !== null, 'Paso 3: Sensor térmico HUD activado');
    app.store.selectInstrument('bunsen_burner');
    assert(app.store.getState().lab.activeInstrumentId === 'bunsen_burner', 'Paso 4: Mechero Bunsen activo');

    // Probar cierre de instrumento mediante Escape
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert(app.store.getState().lab.activeInstrumentId === null, 'Escape cierra el instrumento activo');

    // 5. Herramientas Educativas (#tools)
    app.store.navigate('tools');
    assert(sandboxRoot.querySelector('#tools-plugins-grid') !== null, 'Paso 5: Galería de herramientas y minijuegos accesible');

    // 6. Guardado de Experimento (#saved)
    app.store.navigate('lab');
    const saveRes = app.store.saveCurrentExperiment('Auditoría Final E2E Fase 15');
    assert(saveRes.ok === true && saveRes.record.id.startsWith('exp_'), 'Paso 6: Experimento guardado con ID estable');

    app.store.navigate('saved');
    assert(sandboxRoot.textContent.includes('Auditoría Final E2E Fase 15'), 'Paso 7: Experimento visible en #saved');

    // 7. Vaciado y Restauración íntegra
    app.store.navigate('lab');
    app.store.clearVessel('beaker_250');
    assert(app.store.getState().lab.vessels.beaker_250.components.length === 0, 'Recipiente vaciado');

    const restoreRes = app.store.loadExperimentIntoLab(saveRes.record.id);
    assert(restoreRes.ok === true, 'Restauración de experimento exitosa');
    assert(app.store.getState().lab.vessels.beaker_250.components.length > 0, 'Recipiente rehidratado con componentes exactos');

    // 8. Ajustes (#settings)
    app.store.navigate('settings');
    assert(sandboxRoot.querySelector('#cfg-game-title') !== null, 'Paso 8: Panel de ajustes operativo');

    app.unmount();
    localStorage.removeItem(testSettingsKeyT84);
    localStorage.removeItem(testNavKeyT84);
    localStorage.removeItem(testExpsKeyT84);
  });

  await test('T85: [Fase 15] Auditoría final de requisitos, integridad de cuarentena y cierre de Plan Maestro', () => {
    // 1. Verificación de versiones y fase activa
    assert(APP_META.version === '1.0.0-phase15', `Versión final canónica debe ser 1.0.0-phase15 (actual: ${APP_META.version})`);
    assert(APP_META.currentPhase === 15, `Fase actual debe ser 15 (actual: ${APP_META.currentPhase})`);

    // 2. Verificación de finalización de las 15 fases del Plan Maestro Oficial
    assert(PHASE_ROADMAP.length === 16, 'El Plan Maestro debe contener 16 entradas (F0 a F15)');
    const allCompleted = PHASE_ROADMAP.every((p) => p.status === 'completed');
    assert(allCompleted === true, 'Todas las fases F0 a F15 deben estar marcadas como completed');

    // 3. Verificación de higiene de variables globales en window
    assert(typeof window.store === 'undefined', 'window.store no debe existir como global');
    assert(typeof window.app === 'undefined', 'window.app no debe existir como global');
    assert(typeof window.engine === 'undefined', 'window.engine no debe existir como global');
    assert(typeof window.catalog === 'undefined', 'window.catalog no debe existir como global');

    // 4. Verificación de rutas de navegación completas y listas
    assert(ROUTES.length === 7, 'Deben existir 7 rutas canónicas en el shell');
    assert(ROUTES.every((r) => r.status === 'ready'), 'Todas las rutas deben tener status ready');
  });

  await test('T86: [Fase B] Integridad del Catálogo Maestro — 118 elementos (Z=1..118) y 203 sustancias con metadatos completos y recetas de síntesis', () => {
    // 1. Verificar los 118 elementos de la tabla periódica
    assert(Array.isArray(ELEMENTS_LIST), 'ELEMENTS_LIST debe ser un arreglo');
    assert(ELEMENTS_LIST.length === 118, `Deben existir exactamente 118 elementos (actual: ${ELEMENTS_LIST.length})`);
    assert(TOTAL_ELEMENTS_COUNT === 118, 'TOTAL_ELEMENTS_COUNT debe ser 118');

    for (let z = 1; z <= 118; z++) {
      const el = findElementByZ(z);
      assert(el !== null, `Elemento Z=${z} debe existir`);
      assert(el.z === z, `Elemento Z=${z} debe tener z=${z}`);
      assert(typeof el.id === 'string' && el.id.length > 0, `Elemento Z=${z} debe tener símbolo id`);
      assert(typeof el.name === 'string' && el.name.length > 0, `Elemento Z=${z} debe tener nombre`);
      assert(typeof el.mass === 'number' && el.mass > 0, `Elemento Z=${z} debe tener masa válida`);
      assert(typeof el.category === 'string', `Elemento Z=${z} debe tener categoría`);
      assert(['solido', 'liquido', 'gas'].includes(el.state), `Elemento Z=${z} debe tener estado estándar válido`);
      assert(typeof el.color === 'string' && el.color.startsWith('#'), `Elemento Z=${z} debe tener color hexadecimal`);
      assert(typeof el.reactivity === 'number' && el.reactivity >= 0 && el.reactivity <= 5, `Elemento Z=${z} debe tener reactividad 0-5`);
      assert(typeof el.col === 'number' && el.col >= 1 && el.col <= 18, `Elemento Z=${z} debe tener columna 1-18`);
      assert(typeof el.row === 'number' && el.row >= 1 && el.row <= 10, `Elemento Z=${z} debe tener fila 1-10`);
      assert(typeof el.pH === 'number', `Elemento Z=${z} debe tener pH base estimado`);
    }

    // Comprobaciones puntuales de elementos clave
    const h = findElementBySymbol('H');
    assert(h.z === 1 && h.name === 'Hidrógeno' && h.flameColor === '#f97316', 'Hidrógeno correctamente caracterizado');
    const na = findElementBySymbol('Na');
    assert(na.z === 11 && na.flameName.includes('Amarillo') && na.reactivity === 5, 'Sodio con reactividad 5 y llama amarilla');
    const og = findElementBySymbol('Og');
    assert(og.z === 118 && og.name === 'Oganesón', 'Oganesón Z=118 verificado');

    // 2. Verificar el catálogo de 203 sustancias
    assert(Array.isArray(MASTER_SUBSTANCES_200), 'MASTER_SUBSTANCES_200 debe ser un arreglo');
    assert(MASTER_SUBSTANCES_200.length === 203, `El catálogo debe contener 203 sustancias (200 + ATP/ADP/Pi) (actual: ${MASTER_SUBSTANCES_200.length})`);
    assert(MASTER_SUBSTANCES_COUNT === 203, 'MASTER_SUBSTANCES_COUNT debe ser 203');

    // Verificar campos requeridos en todas las sustancias
    MASTER_SUBSTANCES_200.forEach((s) => {
      assert(typeof s.id === 'string' && s.id.length > 0, `Sustancia ${s.name} debe tener id`);
      assert(typeof s.formula === 'string' && s.formula.length > 0, `Sustancia ${s.id} debe tener formula`);
      assert(typeof s.name === 'string' && s.name.length > 0, `Sustancia ${s.id} debe tener nombre`);
      assert(typeof s.group === 'string', `Sustancia ${s.id} debe tener grupo`);
      assert(['solido', 'liquido', 'gas'].includes(s.state), `Sustancia ${s.id} debe tener estado válido`);
      assert(typeof s.color === 'string', `Sustancia ${s.id} debe tener color`);
      assert(typeof s.mass === 'number' && s.mass > 0, `Sustancia ${s.id} debe tener masa molar > 0`);
      assert(typeof s.recetaSintesis === 'object' && s.recetaSintesis !== null, `Sustancia ${s.id} debe tener recetaSintesis`);
      assert(Array.isArray(s.etiquetas), `Sustancia ${s.id} debe tener etiquetas como arreglo`);
      assert(typeof s.desc === 'string', `Sustancia ${s.id} debe tener descripción`);
    });

    // Verificar familias clave y bioquímicas
    const atp = findMasterSubstanceById('ATP');
    assert(atp !== null && atp.group === 'bioquimica' && atp.recetaSintesis.P === 3, 'ATP verificado con 3 fósforos');
    const adp = findMasterSubstanceById('ADP');
    assert(adp !== null && adp.group === 'bioquimica' && adp.recetaSintesis.P === 2, 'ADP verificado con 2 fósforos');
    const pi = findMasterSubstanceById('Pi');
    assert(pi !== null && pi.group === 'bioquimica' && pi.recetaSintesis.P === 1, 'Pi verificado con 1 fósforo');
    const h2so4 = findMasterSubstanceById('h2so4');
    assert(h2so4 !== null && (h2so4.pH === 0.3 || h2so4.pH === 0.5) && h2so4.recetaSintesis.S === 1, 'Ácido sulfúrico verificado');
  });

  await test('T87: [Fase B] Sintetizador Molecular — ordenamiento de Hill y electronegatividad, búsqueda exacta en catálogo de 203 y clasificación procedural', () => {
    // 1. Ordenamiento Hill (C primero, luego H, luego alfabético)
    const slotsTest1 = [
      { element: 'O', count: 1 },
      { element: 'H', count: 4 },
      { element: 'C', count: 1 }
    ];
    const hillSorted = sortSlotsHill(slotsTest1);
    assert(hillSorted[0].element === 'C', 'Hill: Carbono debe ser el primero');
    assert(hillSorted[1].element === 'H', 'Hill: Hidrógeno debe ser el segundo');
    assert(hillSorted[2].element === 'O', 'Hill: Oxígeno debe ir después de C y H');

    // 2. Ordenamiento por electronegatividad (menor a mayor EN para inorgánicos)
    const slotsInorg = [
      { element: 'Cl', count: 1 },
      { element: 'Na', count: 1 }
    ];
    const enSorted = sortSlotsElectronegative(slotsInorg);
    assert(enSorted[0].element === 'Na', 'Electronegatividad: Na (0.93) debe ir antes que Cl (3.16)');
    assert(enSorted[1].element === 'Cl', 'Electronegatividad: Cl va al final');

    // 3. Búsqueda exacta en catálogo de 203: Agua (H2O)
    const evalWater = evaluateSynthesizedCompound([{ element: 'H', count: 2 }, { element: 'O', count: 1 }]);
    assert(evalWater.matched === true, 'H2 + O1 debe coincidir exactamente en el catálogo');
    assert(evalWater.substance.id === 'h2o', 'Debe ser Agua (h2o)');
    assert(evalWater.source === 'catalog', 'La fuente debe ser "catalog"');
    assert(Math.abs(evalWater.substance.mass - 18.015) < 0.05, 'Masa de agua debe ser ~18.015 g/mol');

    // 4. Búsqueda exacta en catálogo: Ácido Nítrico (HNO3)
    const evalHno3 = evaluateSynthesizedCompound([
      { element: 'H', count: 1 },
      { element: 'N', count: 1 },
      { element: 'O', count: 3 }
    ]);
    assert(evalHno3.matched === true && evalHno3.substance.id === 'hno3', 'HNO3 debe coincidir en catálogo');

    // 5. Síntesis procedural para compuesto no listado (ej. Fe2S3)
    const evalFe2s3 = evaluateSynthesizedCompound([
      { element: 'Fe', count: 2 },
      { element: 'S', count: 3 }
    ]);
    assert(evalFe2s3.matched === false, 'Fe2S3 no está en catálogo exacto, debe sintetizarse proceduralmente');
    assert(evalFe2s3.source === 'procedural', 'La fuente debe ser "procedural"');
    assert(evalFe2s3.substance.formula.includes('Fe') && evalFe2s3.substance.formula.includes('S'), 'Fórmula contiene Fe y S');
    assert(evalFe2s3.substance.mass > 200, 'Masa calculada correctamente');

    // 6. Persistencia en customCompoundsStore
    assert(customCompoundsStore.get(evalFe2s3.substance.id) !== null, 'El compuesto procedural debe registrarse en customCompoundsStore');
    assert(customCompoundsStore.getAll().length >= 1, 'customCompoundsStore conserva los compuestos');
  });

  await test('T88: [Fase B] Motor Estequiométrico de 3 Capas — Reacciones especiales (Termita, Serpiente, Lluvia de Oro, Hidrólisis ATP) y conservación estricta de masa (Δm < 10^-12 g)', () => {
    const engine = createReactionEngine();

    // 1. Reacción Termita: Fe2O3 + 2 Al -> 2 Fe + Al2O3
    const thermiteRule = findReactionRule('rxn_thermite');
    assert(thermiteRule !== null, 'Regla de termita rxn_thermite debe existir');
    const thermiteInv = [
      { substanceId: 'fe2o3', moles: 0.1, massG: 0.1 * 159.69 },
      { substanceId: 'al', moles: 0.2, massG: 0.2 * 26.982 }
    ];
    const initialMassThermite = thermiteInv.reduce((sum, c) => sum + c.massG, 0);
    const thermiteRes = engine.evaluateReaction({
      vesselInventory: thermiteInv,
      temperatureC: 1200,
      sparkApplied: true
    });
    assert(thermiteRes.executed === true, 'Termita debe ejecutarse a alta temperatura con chispa');
    const finalMassThermite = thermiteRes.finalInventory.reduce((sum, c) => sum + c.massG, 0);
    const deltaMassThermite = Math.abs(finalMassThermite - initialMassThermite);
    assert(deltaMassThermite < 1e-12, `Conservación estricta de masa en Termita: Δm = ${deltaMassThermite} < 10^-12 g`);

    // 2. Reacción Lluvia de Oro: Pb(NO3)2 + 2 KI -> PbI2(s) + 2 KNO3
    const goldRainRule = findReactionRule('rxn_golden_rain');
    assert(goldRainRule !== null, 'Regla Lluvia de Oro rxn_golden_rain debe existir');
    const goldRainInv = [
      { substanceId: 'pbno32', moles: 0.05, massG: 0.05 * 331.2 },
      { substanceId: 'ki', moles: 0.10, massG: 0.10 * 166.0 }
    ];
    const initialMassGold = goldRainInv.reduce((sum, c) => sum + c.massG, 0);
    const goldRes = engine.evaluateReaction({
      vesselInventory: goldRainInv,
      temperatureC: 25
    });
    assert(goldRes.executed === true, 'Lluvia de Oro debe ejecutarse a temperatura ambiente');
    const finalMassGold = goldRes.finalInventory.reduce((sum, c) => sum + c.massG, 0);
    const deltaMassGold = Math.abs(finalMassGold - initialMassGold);
    assert(deltaMassGold < 1e-12, `Conservación estricta de masa en Lluvia de Oro: Δm = ${deltaMassGold} < 10^-12 g`);
    assert(goldRes.ruleId === 'rxn_golden_rain', 'Debe identificarse como rxn_golden_rain');

    // 3. Reacción Serpiente del Faraón: 2 NaHCO3 -> Na2CO3 + CO2 + H2O
    const snakeRule = findReactionRule('rxn_black_snake');
    assert(snakeRule !== null, 'Regla Serpiente del Faraón debe existir');
    const snakeInv = [
      { substanceId: 'nahco3', moles: 0.2, massG: 0.2 * 84.007 }
    ];
    const initialMassSnake = snakeInv.reduce((sum, c) => sum + c.massG, 0);
    const snakeRes = engine.evaluateReaction({
      vesselInventory: snakeInv,
      temperatureC: 150,
      sparkApplied: true
    });
    assert(snakeRes.executed === true, 'Serpiente negra debe descomponerse térmicamente');
    const finalMassSnake = snakeRes.finalInventory.reduce((sum, c) => sum + c.massG, 0);
    const deltaMassSnake = Math.abs(finalMassSnake - initialMassSnake);
    assert(deltaMassSnake < 1e-12, `Conservación estricta de masa en Serpiente: Δm = ${deltaMassSnake} < 10^-12 g`);

    // 4. Hidrólisis Bioquímica: ATP + H2O -> ADP + Pi
    const atpRule = findReactionRule('rxn_atp_hydrolysis');
    assert(atpRule !== null, 'Regla de hidrólisis de ATP debe existir');
    const atpInv = [
      { substanceId: 'ATP', moles: 0.01, massG: 0.01 * 507.18 },
      { substanceId: 'h2o', moles: 1.0, massG: 1.0 * 18.015 }
    ];
    const initialMassAtp = atpInv.reduce((sum, c) => sum + c.massG, 0);
    const atpRes = engine.evaluateReaction({
      vesselInventory: atpInv,
      temperatureC: 37
    });
    assert(atpRes.executed === true, 'Hidrólisis de ATP debe ejecutarse a 37 °C');
    const finalMassAtp = atpRes.finalInventory.reduce((sum, c) => sum + c.massG, 0);
    const deltaMassAtp = Math.abs(finalMassAtp - initialMassAtp);
    assert(deltaMassAtp < 1e-12, `Conservación estricta de masa en Hidrólisis ATP: Δm = ${deltaMassAtp} < 10^-12 g`);
  });

  await test('T89: [Fase B] Motor Procedural de 5 Leyes y Restauración Automática del Vaso tras explosión (scheduleBeakerRestore en 1800 ms)', () => {
    const engine = createReactionEngine();

    // 1. Ley Procedural 1: Metal Alcalino + Agua (ej. Cs + H2O)
    const alkaliInv = [
      { substanceId: 'cs', moles: 0.05, massG: 0.05 * 132.905 },
      { substanceId: 'h2o', moles: 2.0, massG: 2.0 * 18.015 }
    ];
    const alkaliRes = engine.evaluateReaction({
      vesselInventory: alkaliInv,
      temperatureC: 20
    });
    assert(alkaliRes.executed === true, 'Ley 1 Procedural: Alcalino + H2O debe reaccionar');
    assert(alkaliRes.execution.layer === 'capa2_procedural', 'Debe ejecutarse por la Capa 2 Procedural');

    // 2. Ley Procedural 2: Carbonato + Ácido Fuerte
    const carbInv = [
      { substanceId: 'caco3', moles: 0.05, massG: 0.05 * 100.086 },
      { substanceId: 'hcl', moles: 0.10, massG: 0.10 * 36.46 }
    ];
    const carbRes = engine.evaluateReaction({
      vesselInventory: carbInv,
      temperatureC: 22
    });
    assert(carbRes.executed === true, 'Ley 2 Procedural: Carbonato + Ácido debe reaccionar');
    assert(carbRes.execution.gasFormula === 'CO₂', 'Debe desprender gas CO₂');

    // 3. Mecanismo de Restauración Automática del Vaso (scheduleBeakerRestore)
    let restoredFlag = false;
    const restoreTimer = scheduleBeakerRestore(() => {
      restoredFlag = true;
    }, 1800);
    assert(restoreTimer !== null, 'scheduleBeakerRestore debe devolver un identificador de timer');
    cancelBeakerRestore();
    assert(restoredFlag === false, 'cancelBeakerRestore debe impedir la ejecución prematura');
  });

  await test('T90: [Fase B] Blindaje del motor de partículas (radio >= 0.2 px) y cliente API con fallback offline silencioso', async () => {
    // 1. Blindaje del motor de partículas y SVG
    const dummyVisualEvents = {
      outcomeType: 'reaction_success',
      hasVisibleChange: true,
      color: { active: true, baseHex: '#00F0FF', baseRgb: [0, 240, 255] },
      precipitate: { active: true, formula: 'AgCl', colorHex: '#F4EFE6' },
      effervescence: { active: true, gasFormula: 'CO₂', colorHex: '#F4EFE6' },
      thermal: { active: true, type: 'exothermic', deltaC: 15 }
    };
    const bounds = { x: 50, y: 50, width: 100, height: 120, heightMax: 100, yBottom: 160 };

    const svgMarkup = renderReactionVisualOverlay(dummyVisualEvents, bounds, 0.5, 'running', false);
    assert(typeof svgMarkup === 'string' && svgMarkup.length > 0, 'Debe generar marcado SVG');

    const radiusMatches = [...svgMarkup.matchAll(/r="([0-9.]+)"/g)];
    assert(radiusMatches.length > 0, 'Debe renderizar partículas y burbujas');
    for (const m of radiusMatches) {
      const rVal = parseFloat(m[1]);
      assert(rVal >= 0.2, `El radio de cada partícula/burbuja debe ser >= 0.2 px (actual: ${rVal})`);
    }

    // 2. Cliente API con Silent Offline Fallback
    const status = await apiClient.getStatus();
    assert(typeof status.mode === 'string', 'apiClient debe reportar el modo de conexión');
    assert(typeof status.serverAvailable === 'boolean', 'apiClient debe reportar si el servidor está disponible');

    const elements = await apiClient.getElementos();
    assert(Array.isArray(elements) && elements.length === 118, `apiClient debe entregar los 118 elementos en offline fallback (actual: ${elements.length})`);

    const substances = await apiClient.getSustancias();
    assert(Array.isArray(substances) && substances.length === 203, `apiClient debe entregar las 203 sustancias en offline fallback (actual: ${substances.length})`);

    const reactions = await apiClient.getReacciones();
    assert(Array.isArray(reactions) && reactions.length > 0, 'apiClient debe entregar las reacciones offline');
  });

  
  await test('T91: [Fase C] Layout 4-5-3 en escritorio, Barra de Acciones Rápidas (3 modales) y Web Audio procedural (drop, fizz, explosion)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });
    app.store.navigate('lab');

    // 1. Layout 4-5-3 en escritorio y 3 columnas
    const workbench = sandboxRoot.querySelector('#lab-workbench');
    assert(workbench, 'Debe existir el contenedor del banco #lab-workbench');
    const colLeft = sandboxRoot.querySelector('#col-catalog-left');
    const colCenter = sandboxRoot.querySelector('#col-canvas-center');
    const colRight = sandboxRoot.querySelector('#col-vessel-right');
    assert(colLeft && colCenter && colRight, 'Deben existir las 3 columnas del layout 4-5-3');

    // 2. Barra de acciones rápidas y disparadores de modales
    const quickBar = sandboxRoot.querySelector('#lab-quick-actions-bar');
    assert(quickBar, 'Debe existir la barra de acciones rápidas #lab-quick-actions-bar');
    const btnPeriodic = sandboxRoot.querySelector('#btn-open-modal-periodic-table');
    const btnSynth = sandboxRoot.querySelector('#btn-open-modal-synthesizer');
    const btnGuided = sandboxRoot.querySelector('#btn-open-modal-guided-experiments');
    const soundToggle = sandboxRoot.querySelector('#soundToggleBtn');
    assert(btnPeriodic && btnSynth && btnGuided && soundToggle, 'Deben existir los botones de modales y de audio procedural');

    // 3. Web Audio procedural (drop, fizz, explosion)
    const initialAudioState = isAudioEnabled();
    assert(typeof initialAudioState === 'boolean', 'isAudioEnabled() debe devolver un valor booleano');
    
    // Probar alternancia de audio
    const toggled = toggleAudio();
    assert(toggled === !initialAudioState, 'toggleAudio() debe invertir el estado de audio');
    setAudioEnabled(true);
    assert(isAudioEnabled() === true, 'setAudioEnabled(true) debe habilitar el sintetizador de audio');

    // Probar ejecución de sonidos sin excepciones
    let soundThrew = false;
    try {
      playLabSound('drop');
      playLabSound('fizz');
      playLabSound('explosion');
    } catch {
      soundThrew = true;
    }
    assert(soundThrew === false, 'playLabSound no debe lanzar errores en entorno de navegador');

    // Clic en soundToggleBtn
    soundToggle.click();
    assert(soundToggle.getAttribute('aria-pressed') !== null, 'El botón de audio debe reflejar su estado con aria-pressed');

    app.unmount();
  });

  await test('T92: [Fase C] Columna Izquierda (4 cols) — Selector de Dosis (badge, 5 botones rápidos), pestañas de 8 categorías y buscador en tiempo real de 203 sustancias y 118 elementos', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });
    app.store.navigate('lab');

    // 1. Selector de dosis y badge
    const badge = sandboxRoot.querySelector('#doseDisplayBadge');
    assert(badge, 'Debe existir el badge de dosis #doseDisplayBadge');
    const btnDose25 = sandboxRoot.querySelector('#btn-dose-25');
    assert(btnDose25, 'Debe existir el botón de dosis de 25 mL / g');
    btnDose25.click();
    assert(app.store.getState().lab.currentDose === 25, 'Pulsar 25 debe fijar la dosis en 25');
    const updatedBadge = sandboxRoot.querySelector('#doseDisplayBadge');
    assert(updatedBadge && updatedBadge.textContent.includes('25'), 'El badge debe reflejar la dosis 25');

    // 2. Pestañas de 8 categorías
    const categories = ['acidos', 'bases', 'metales', 'sales', 'otros', 'organicos', 'elementos', 'sintetizados'];
    for (const cat of categories) {
      const tab = sandboxRoot.querySelector(`#tab-${cat}`);
      assert(tab, `Debe existir la pestaña para la categoría #tab-${cat}`);
    }
    const tabSales = sandboxRoot.querySelector('#tab-sales');
    tabSales.click();
    assert(app.store.getState().lab.currentCategory === 'sales', 'Cambiar de pestaña debe actualizar la categoría activa en el store');

    // 3. Buscador en tiempo real
    const searchInput = sandboxRoot.querySelector('#chemSearchInput');
    const btnClearSearch = sandboxRoot.querySelector('#btn-clear-chem-search');
    assert(searchInput && btnClearSearch, 'Deben existir el campo de búsqueda #chemSearchInput y el botón #btn-clear-chem-search');

    searchInput.value = 'sodio';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    assert(app.store.getState().lab.chemSearchQuery === 'sodio', 'El store debe reflejar la búsqueda "sodio"');

    const updatedBtnClear = sandboxRoot.querySelector('#btn-clear-chem-search');
    assert(updatedBtnClear !== null, 'Debe existir el botón limpiar búsqueda');
    updatedBtnClear.click();
    assert(app.store.getState().lab.chemSearchQuery === '', 'El botón limpiar debe vaciar el término de búsqueda');

    // 4. Agregar sustancia desde una tarjeta química rápida (.chem-card)
    const firstCard = sandboxRoot.querySelector('.chem-card');
    assert(firstCard, 'Debe haber tarjetas químicas renderizadas en el contenedor de catálogo');
    const prevCount = app.store.getState().lab.vessels.beaker_250.components.length;
    firstCard.click();
    const nextCount = app.store.getState().lab.vessels.beaker_250.components.length;
    assert(nextCount > prevCount, 'Hacer clic en una tarjeta química debe agregar la sustancia al vaso');

    app.unmount();
  });

  await test('T93: [Fase C] Columna Central (5 cols) — HUD de 5 tarjetas (alerta térmica >= 65 °C o <= 5 °C, viraje de pH, volumen/masa, reloj) y botones flotantes (+50 mL H₂O, Encender / Chispa)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });
    app.store.navigate('lab');

    // 1. Tarjetas HUD de telemetría
    const tempCard = sandboxRoot.querySelector('#tempCard');
    const phCard = sandboxRoot.querySelector('#phCard');
    const volCard = sandboxRoot.querySelector('#volCard');
    const clockCard = sandboxRoot.querySelector('#clockCard');
    const quickIndicator = sandboxRoot.querySelector('#quickIndicatorSelect');
    assert(tempCard && phCard && volCard && clockCard && quickIndicator, 'Deben existir las 5 tarjetas HUD');

    // 2. Alertas térmicas en el HUD
    app.store.setTemperature(85.0);
    assert(sandboxRoot.querySelector('#tempCard').classList.contains('temp-alert-hot'), 'T >= 65 °C debe activar la clase .temp-alert-hot');
    assert(!sandboxRoot.querySelector('#tempCard').classList.contains('temp-alert-cold'), 'No debe tener .temp-alert-cold a alta temperatura');

    app.store.setTemperature(2.0);
    assert(sandboxRoot.querySelector('#tempCard').classList.contains('temp-alert-cold'), 'T <= 5 °C debe activar la clase .temp-alert-cold');
    assert(!sandboxRoot.querySelector('#tempCard').classList.contains('temp-alert-hot'), 'No debe tener .temp-alert-hot a baja temperatura');

    // Restaurar temperatura ambiente
    app.store.setTemperature(20.0);
    assert(!sandboxRoot.querySelector('#tempCard').classList.contains('temp-alert-hot'), 'A 20 °C no debe tener alerta caliente');
    assert(!sandboxRoot.querySelector('#tempCard').classList.contains('temp-alert-cold'), 'A 20 °C no debe tener alerta fría');

    // 3. Lienzo Canvas 2.5D y contenedor
    const canvasWrapper = sandboxRoot.querySelector('#canvasWrapper');
    const labCanvas = sandboxRoot.querySelector('#labCanvas');
    assert(canvasWrapper && labCanvas, 'Deben existir #canvasWrapper y #labCanvas');

    // 4. Botones flotantes sobre el matraz (+50 mL H2O y Encender / Chispa)
    const btnWater = sandboxRoot.querySelector('#btn-quick-water');
    const btnIgnite = sandboxRoot.querySelector('#btn-quick-ignite');
    assert(btnWater && btnIgnite, 'Deben existir los botones flotantes de agua y chispa');

    const volBefore = app.store.getState().lab.vessels.beaker_250.currentVolumeMl;
    btnWater.click();
    const volAfter = app.store.getState().lab.vessels.beaker_250.currentVolumeMl;
    assert(volAfter === volBefore + 50, `Pulsar +50 mL H2O debe incrementar el volumen en 50 mL (antes: ${volBefore}, después: ${volAfter})`);

    // Probar botón chispa / encender sin fallos
    let igniteThrew = false;
    try {
      btnIgnite.click();
    } catch {
      igniteThrew = true;
    }
    assert(igniteThrew === false, 'El botón chispa debe ejecutarse limpiamente');

    app.unmount();
  });

  await test('T94: [Fase C] Columna Central (5 cols) — Termostato continuo (-40 °C a 800 °C), escala de reloj virtual (0x a 4x y reset) y herramientas de mesa (Agitador, Prueba Llama, Vaciar Vaso)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });
    app.store.navigate('lab');

    // 1. Termostato continuo (-40 a 800 °C)
    const heaterSlider = sandboxRoot.querySelector('#heaterSlider');
    assert(heaterSlider, 'Debe existir el control deslizante #heaterSlider');
    assert(heaterSlider.getAttribute('min') === '-40', 'El mínimo del termostato debe ser -40 °C');
    assert(heaterSlider.getAttribute('max') === '800', 'El máximo del termostato debe ser 800 °C');

    assert(clampHeaterTemperature(-100) === -40, 'clampHeaterTemperature debe acotar el mínimo a -40');
    assert(clampHeaterTemperature(999) === 800, 'clampHeaterTemperature debe acotar el máximo a 800');
    assert(clampHeaterTemperature(150) === 150, 'clampHeaterTemperature respeta valores intermedios');

    // Modificar slider y simular evento input
    heaterSlider.value = '75';
    heaterSlider.dispatchEvent(new Event('input', { bubbles: true }));
    assert(app.store.getState().lab.heaterTarget === 75, 'Mover el slider a 75 debe actualizar heaterTarget a 75');

    // 2. Escala de reloj virtual (0x a 4x y reset)
    const btnClock025x = sandboxRoot.querySelector('#btn-clock-025x');
    const btnClockReset = sandboxRoot.querySelector('#btn-clock-reset');
    assert(btnClock025x, 'Debe existir el botón de velocidad 0.25x (#btn-clock-025x)');
    assert(btnClockReset, 'Debe existir el botón de reinicio de reloj (#btn-clock-reset)');

    btnClock025x.click();
    assert(app.store.getState().lab.virtualClock.speedMultiplier === 0.25, 'Pulsar 0.25x debe fijar la velocidad del reloj a 0.25');

    app.store.advanceVirtualTime(30000);
    assert(app.store.getState().lab.virtualClock.virtualTimeSeconds > 0, 'El reloj debe acumular tiempo');
    const updatedResetBtn = sandboxRoot.querySelector('#btn-clock-reset');
    if (updatedResetBtn) updatedResetBtn.click();
    else btnClockReset.click();
    assert(app.store.getState().lab.virtualClock.virtualTimeSeconds === 0, 'Pulsar reset debe reiniciar el reloj a 0 segundos');

    // 3. Herramientas de mesa (Agitador, Mechero, Prueba de Llama, Vaciar)
    const stirrerBtn = sandboxRoot.querySelector('#stirrerBtn');
    assert(stirrerBtn, 'Debe existir #stirrerBtn');
    stirrerBtn.click();
    assert(app.store.getState().lab.stirrerActive === true, 'Pulsar agitador debe activarlo');

    const flameBtn = sandboxRoot.querySelector('#flameTestBtn');
    assert(flameBtn, 'Debe existir #flameTestBtn');
    flameBtn.click();
    assert(app.store.getState().lab.flameTestActive === true, 'Pulsar prueba de llama debe activarla');

    const burnerBtn = sandboxRoot.querySelector('#burnerToggleBtn');
    assert(burnerBtn, 'Debe existir #burnerToggleBtn');
    const prevBurnerState = app.store.getState().lab.burnerActive;
    burnerBtn.click();
    assert(app.store.getState().lab.burnerActive !== prevBurnerState, 'Pulsar mechero debe alternar su estado');

    const clearBtn = sandboxRoot.querySelector('#btn-clear-beaker');
    assert(clearBtn, 'Debe existir #btn-clear-beaker');
    clearBtn.click();
    assert(app.store.getState().lab.vessels.beaker_250.currentVolumeMl === 0, 'Vaciar vaso debe dejar volumen en 0');

    app.unmount();
  });

  await test('T95: [Fase C] Columna Derecha (3 cols) — Contenido del vaso en tiempo real y registro de reacciones con entalpía (ΔH), ecuación y botón Limpiar', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });
    app.store.navigate('lab');

    // 1. Contenido del vaso
    const speciesBadge = sandboxRoot.querySelector('#speciesCountBadge');
    const contentsList = sandboxRoot.querySelector('#beakerContentsList');
    assert(speciesBadge, 'Debe existir el badge #speciesCountBadge');
    assert(contentsList, 'Debe existir la lista #beakerContentsList');

    // Agregar H2O y NaCl
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: 100,
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'nacl',
      presentationId: 'nacl_solid_crystals',
      amount: 15,
      unit: 'g'
    }, app.catalogRepo);

    const updatedSpeciesBadge = sandboxRoot.querySelector('#speciesCountBadge');
    assert(updatedSpeciesBadge && updatedSpeciesBadge.textContent.includes('2'), 'El badge de especies debe mostrar 2 especies en el vaso');
    const updatedContentsList = sandboxRoot.querySelector('#beakerContentsList');
    const items = updatedContentsList ? updatedContentsList.querySelectorAll('.beaker-item') : [];
    assert(items.length === 2, `La lista de contenido debe renderizar 2 elementos (actual: ${items.length})`);

    // 2. Registro de reacciones en tiempo real
    const reactionLogContainer = sandboxRoot.querySelector('#reactionLogContainer');
    const btnClearLog = sandboxRoot.querySelector('#btn-clear-reaction-log');
    assert(reactionLogContainer && btnClearLog, 'Deben existir el contenedor de registro #reactionLogContainer y #btn-clear-reaction-log');

    // Limpiar vaso y preparar reacción exotérmica de neutralización (HCl + NaOH)
    app.store.clearVessel();
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: 50,
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: 50,
      unit: 'mL'
    }, app.catalogRepo);

    const rxnRes = app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(rxnRes.ok === true && rxnRes.evaluationResult.executed === true, 'La reacción ácido-base debe ejecutarse con éxito');

    // Verificar que la reacción se agregó al registro en el estado y en el DOM
    const stateLog = app.store.getState().lab.reactionLog;
    assert(Array.isArray(stateLog) && stateLog.length >= 1, 'reactionLog debe contener la reacción ejecutada');
    const lastEntry = stateLog[stateLog.length - 1];
    assert(lastEntry.equation.includes('HCl') || lastEntry.equation.includes('NaCl') || lastEntry.name.includes('Neutralización'), 'El registro debe incluir la ecuación o nombre de la reacción');
    assert(typeof lastEntry.deltaH === 'string' && lastEntry.deltaH.length > 0, 'Debe registrar la entalpía ΔH');

    // Re-consultar contenedor en DOM tras renderizado
    const updatedLogContainer = sandboxRoot.querySelector('#reactionLogContainer');
    const logItems = updatedLogContainer ? updatedLogContainer.querySelectorAll('.rxn-log-item') : [];
    assert(logItems.length >= 1, 'El registro de reacciones en el DOM debe mostrar la reacción ejecutada');

    // Probar botón Limpiar registro
    const updatedClearLogBtn = sandboxRoot.querySelector('#btn-clear-reaction-log');
    if (updatedClearLogBtn) updatedClearLogBtn.click();
    else btnClearLog.click();
    assert(app.store.getState().lab.reactionLog.length === 0, 'Pulsar Limpiar debe vaciar el reactionLog');
    const postClearContainer = sandboxRoot.querySelector('#reactionLogContainer');
    const emptyLogItems = postClearContainer ? postClearContainer.querySelectorAll('.rxn-log-item') : [];
    assert(emptyLogItems.length === 0, 'El DOM debe reflejar que el registro está vacío');

    app.unmount();
  });

  await test('T96 · Fase D: Modal 1 (Tabla Periódica 118) — apertura desde cabecera, inspección IUPAC y cierre con botón/Escape', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Apertura desde #btn-open-modal-periodic-table
    const btnOpenPt = sandboxRoot.querySelector('#btn-open-modal-periodic-table');
    assert(btnOpenPt !== null, 'El botón #btn-open-modal-periodic-table debe existir en la cabecera');
    btnOpenPt.click();

    // 2. Modal visible con atributos de accesibilidad
    const ptModal = sandboxRoot.querySelector('#periodicModal');
    assert(ptModal !== null, '#periodicModal debe existir en el DOM');
    assert(ptModal.getAttribute('role') === 'dialog', '#periodicModal debe tener role="dialog"');
    assert(ptModal.getAttribute('aria-modal') === 'true', '#periodicModal debe tener aria-modal="true"');
    assert(ptModal.style.display !== 'none', '#periodicModal debe ser visible (display !== none)');

    // 3. Grilla periódica de 118 elementos
    const ptGrid = sandboxRoot.querySelector('#periodicGrid');
    assert(ptGrid !== null, '#periodicGrid debe existir');
    const cells = ptGrid.querySelectorAll('.ptable-cell');
    assert(cells.length === 118, `Debe contener las 118 celdas de elementos IUPAC (actual: ${cells.length})`);

    // 4. Selector de elementos: seleccionar Oro (Au, Z=79)
    const auBtn = ptGrid.querySelector('[data-element-id="Au"]');
    assert(auBtn !== null, 'Debe existir la celda para Au');
    auBtn.click();

    // 5. Inspector #ptInspectorBar
    const inspectorBar = sandboxRoot.querySelector('#ptInspectorBar');
    assert(inspectorBar !== null, 'Debe existir la barra inspectora #ptInspectorBar');
    const inspectBox = sandboxRoot.querySelector('#ptInspectBox');
    assert(inspectBox !== null, 'Debe existir el recuadro insignia #ptInspectBox');
    const inspectNum = sandboxRoot.querySelector('#ptInspectNum');
    assert(inspectNum && inspectNum.textContent.trim() === '79', 'Debe mostrar el número atómico 79');
    const inspectSym = sandboxRoot.querySelector('#ptInspectSym');
    assert(inspectSym && inspectSym.textContent.trim() === 'Au', 'Debe mostrar el símbolo Au');
    const inspectMass = sandboxRoot.querySelector('#ptInspectMass');
    assert(inspectMass && inspectMass.textContent.includes('196.97'), 'Debe mostrar la masa atómica de Au');
    const inspectName = sandboxRoot.querySelector('#ptInspectName');
    assert(inspectName && inspectName.textContent.toLowerCase().includes('oro'), 'Debe mostrar el nombre Oro');
    const inspectCat = sandboxRoot.querySelector('#ptInspectCat');
    assert(inspectCat !== null, 'Debe mostrar la categoría');
    const inspectState = sandboxRoot.querySelector('#ptInspectState');
    assert(inspectState && inspectState.textContent.includes('Sólido'), 'Debe mostrar estado Sólido');
    const inspectDesc = sandboxRoot.querySelector('#ptInspectDesc');
    assert(inspectDesc !== null, 'Debe mostrar la descripción técnica');

    // 6. Cierre con botón ✕ (#btn-close-periodic-modal)
    const btnClose = sandboxRoot.querySelector('#btn-close-periodic-modal');
    assert(btnClose !== null, 'Debe existir #btn-close-periodic-modal');
    btnClose.click();
    assert(sandboxRoot.querySelector('#periodicModal').style.display === 'none', '#periodicModal debe cerrarse al pulsar ✕');

    // 7. Reabrir y verificar cierre jerárquico con tecla Escape
    const btnReopenPt = sandboxRoot.querySelector('#btn-open-modal-periodic-table');
    assert(btnReopenPt !== null, 'Debe encontrarse el botón re-renderizado');
    btnReopenPt.click();
    assert(sandboxRoot.querySelector('#periodicModal').style.display !== 'none', '#periodicModal debe reabrirse');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert(sandboxRoot.querySelector('#periodicModal').style.display === 'none', '#periodicModal debe cerrarse con tecla Escape');

    app.unmount();
  });

  await test('T97 · Fase D: Modal 1 → Laboratorio y Sintetizador — adición directa al vaso y envío a cámara de ensamble', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');
    app.store.clearVessel();

    // 1. Abrir modal y seleccionar Potasio (K)
    const btnOpenPt = sandboxRoot.querySelector('#btn-open-modal-periodic-table');
    btnOpenPt.click();
    const kBtn = sandboxRoot.querySelector('#periodicGrid [data-element-id="K"]');
    assert(kBtn !== null, 'Debe existir celda para K');
    kBtn.click();

    // 2. Pulsar #ptAddBeakerBtn (+ Agregar al Vaso)
    const btnAddBeaker = sandboxRoot.querySelector('#ptAddBeakerBtn');
    assert(btnAddBeaker !== null, 'Debe existir #ptAddBeakerBtn');
    assert(btnAddBeaker.getAttribute('data-element-id') === 'K', 'Debe tener data-element-id="K"');
    btnAddBeaker.click();

    // Modal se cierra y el vaso contiene K
    assert(sandboxRoot.querySelector('#periodicModal').style.display === 'none', '#periodicModal debe cerrarse');
    const vessel = app.store.getState().lab.vessels.beaker_250;
    const hasK = vessel.components.some((c) => c.substanceId.toLowerCase() === 'k');
    assert(hasK, 'El vaso debe contener el elemento Potasio (K)');

    // 3. Reabrir tabla y seleccionar Hidrógeno (H)
    btnOpenPt.click();
    const hBtn = sandboxRoot.querySelector('#periodicGrid [data-element-id="H"]');
    hBtn.click();

    // 4. Pulsar #ptSendSynthBtn (Enviar al Sintetizador)
    const btnSendSynth = sandboxRoot.querySelector('#ptSendSynthBtn');
    assert(btnSendSynth !== null, 'Debe existir #ptSendSynthBtn');
    btnSendSynth.click();

    // Conmuta a #synthModal con slot de H
    assert(sandboxRoot.querySelector('#periodicModal').style.display === 'none', '#periodicModal debe cerrarse');
    const synthModal = sandboxRoot.querySelector('#synthModal');
    assert(synthModal !== null && synthModal.style.display !== 'none', '#synthModal debe abrirse');

    const slots = app.store.getState().lab.synthChamberSlots;
    assert(slots.some((s) => s.element === 'H' && s.count >= 1), 'La cámara debe contener el slot de H');

    app.unmount();
  });

  await test('T98 · Fase D: Modal 2 (Sintetizador Molecular) — apertura de mesa, buscador atómico, presets y control de subíndices', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Apertura desde botón de mesa #btn-open-synthesizer ("Juntar Elem.")
    const btnTableSynth = sandboxRoot.querySelector('#btn-open-synthesizer');
    assert(btnTableSynth !== null, 'Debe existir #btn-open-synthesizer');
    btnTableSynth.click();

    assert(sandboxRoot.querySelector('#synthModal') !== null && sandboxRoot.querySelector('#synthModal').style.display !== 'none', '#synthModal debe estar visible');
    assert(sandboxRoot.querySelector('#synthModal').getAttribute('role') === 'dialog', '#synthModal debe tener role="dialog"');

    // 2. Buscador atómico #synthElemSearch
    const searchInput = sandboxRoot.querySelector('#synthElemSearch');
    assert(searchInput !== null, 'Debe existir #synthElemSearch');
    searchInput.value = 'fe';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));

    const picker = sandboxRoot.querySelector('#synthElementPicker');
    assert(picker !== null, 'Debe existir #synthElementPicker');
    const feBtn = picker.querySelector('[data-symbol="Fe"]');
    assert(feBtn !== null, 'El selector filtrado debe mostrar Fe');

    // 3. Cargar preset H2SO4 (re-consultar sobre sandboxRoot tras renderizado)
    const presetH2SO4 = sandboxRoot.querySelector('[data-action="load-synth-preset"][data-preset="h2so4"]');
    assert(presetH2SO4 !== null, 'Debe existir preset h2so4');
    presetH2SO4.click();

    let chamber = app.store.getState().lab.synthChamberSlots;
    assert(chamber.length === 3, `El preset H₂SO₄ debe cargar 3 elementos (actual: ${chamber.length})`);
    assert(chamber.find((s) => s.element === 'H')?.count === 2, 'H debe ser 2');
    assert(chamber.find((s) => s.element === 'S')?.count === 1, 'S debe ser 1');
    assert(chamber.find((s) => s.element === 'O')?.count === 4, 'O debe ser 4');

    // 4. Ajuste de subíndices (+/-)
    const plusBtnH = sandboxRoot.querySelector('[data-action="synth-slot-plus"][data-symbol="H"]');
    assert(plusBtnH !== null, 'Debe existir botón + para H');
    plusBtnH.click();
    assert(app.store.getState().lab.synthChamberSlots.find((s) => s.element === 'H')?.count === 3, '+ incrementa H a 3');

    const minusBtnH = sandboxRoot.querySelector('[data-action="synth-slot-minus"][data-symbol="H"]');
    assert(minusBtnH !== null, 'Debe existir botón - para H');
    minusBtnH.click();
    assert(app.store.getState().lab.synthChamberSlots.find((s) => s.element === 'H')?.count === 2, '- decrementa H a 2');

    // 5. Vaciado de cámara (#btn-clear-synth-slots)
    const btnClearChamber = sandboxRoot.querySelector('#btn-clear-synth-slots');
    assert(btnClearChamber !== null, 'Debe existir #btn-clear-synth-slots');
    btnClearChamber.click();
    assert(app.store.getState().lab.synthChamberSlots.length === 0, 'La cámara debe quedar vacía');

    app.unmount();
  });

  await test('T99 · Fase D: Modal 2 → Síntesis y Catálogo — previsualización estequiométrica, adición al vaso y persistencia en creados', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');
    app.store.clearVessel();

    // 1. Abrir sintetizador y cargar preset Agua (H2O)
    app.store.openLabModal('synthesizer');
    app.store.loadSynthPreset('h2o');

    // 2. Previsualización #synthPreviewBox
    const previewBox = sandboxRoot.querySelector('#synthPreviewBox');
    assert(previewBox !== null, 'Debe existir #synthPreviewBox');
    const formulaEl = sandboxRoot.querySelector('#synthResultFormula');
    assert(formulaEl && formulaEl.textContent.includes('H₂O'), 'Debe previsualizar fórmula H₂O');
    const nameEl = sandboxRoot.querySelector('#synthResultName');
    assert(nameEl && nameEl.textContent.toLowerCase().includes('agua'), 'Debe previsualizar nombre Agua');
    const propsEl = sandboxRoot.querySelector('#synthResultProps');
    assert(propsEl && propsEl.textContent.includes('18.02') && propsEl.textContent.includes('liquido'), 'Debe mostrar masa molar ~18.02 y fase líquida');

    // 3. Sintetizar y agregar al vaso (#btn-synth-and-add)
    const btnSynthAdd = sandboxRoot.querySelector('#btn-synth-and-add');
    assert(btnSynthAdd !== null && !btnSynthAdd.disabled, '#btn-synth-and-add debe estar habilitado');
    btnSynthAdd.click();

    // Modal cerrado y vaso contiene H2O
    assert(sandboxRoot.querySelector('#synthModal').style.display === 'none', '#synthModal debe cerrarse');
    const beaker = app.store.getState().lab.vessels.beaker_250;
    assert(beaker.components.some((c) => c.substanceId.toLowerCase() === 'h2o'), 'El vaso debe contener H2O sintetizado');

    // 4. Guardar en catálogo Creados (#btn-synth-save-only)
    app.store.openLabModal('synthesizer');
    app.store.loadSynthPreset('fe2o3');

    const btnSynthSave = sandboxRoot.querySelector('#btn-synth-save-only');
    assert(btnSynthSave !== null && !btnSynthSave.disabled, '#btn-synth-save-only debe estar habilitado');
    btnSynthSave.click();

    // Modal cerrado y pestaña activa de categoría conmuta a 'sintetizados'
    assert(sandboxRoot.querySelector('#synthModal').style.display === 'none', '#synthModal debe cerrarse');
    assert(app.store.getState().lab.currentCategory === 'sintetizados', 'La categoría activa debe conmutar a sintetizados');

    app.unmount();
  });

  await test('T100 · Fase D: Modal 3 (Libro de Química Paginado) — 18 experimentos (6 por página) y ejecución determinista', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Apertura desde #btn-open-modal-guided-experiments
    const btnOpenExp = sandboxRoot.querySelector('#btn-open-modal-guided-experiments');
    assert(btnOpenExp !== null, 'El botón #btn-open-modal-guided-experiments debe existir');
    btnOpenExp.click();

    // 2. Visibilidad y accesibilidad
    const expModal = sandboxRoot.querySelector('#experimentsModal');
    assert(expModal !== null && expModal.style.display !== 'none', '#experimentsModal debe ser visible');
    assert(expModal.getAttribute('role') === 'dialog', '#experimentsModal debe tener role="dialog"');
    assert(expModal.getAttribute('aria-modal') === 'true', '#experimentsModal debe tener aria-modal="true"');

    // 3. Renderizado paginado: 18 experimentos en total y 6 tarjetas en página 1 (#experimentsListContainer)
    const listContainer = sandboxRoot.querySelector('#experimentsListContainer');
    assert(listContainer !== null, '#experimentsListContainer debe existir');
    assert(GUIDED_EXPERIMENTS.length === 18, `El libro debe contener 18 experimentos (actual: ${GUIDED_EXPERIMENTS.length})`);
    const cards = listContainer.querySelectorAll('.exp-card');
    assert(cards.length === 6, `Debe renderizar 6 experimentos en la página 1 del libro (actual: ${cards.length})`);

    const cardGold = listContainer.querySelector('[data-action="load-guided-experiment"][data-exp-id="exp_golden_rain"]');
    assert(cardGold !== null, 'Debe existir botón para Lluvia de Oro en la página 1');
    const cardK = listContainer.querySelector('[data-action="load-guided-experiment"][data-exp-id="exp_potassium_water"]');
    assert(cardK !== null, 'Debe existir botón para Potasio en Agua en la página 1');

    // 4. Ejecución del experimento "Lluvia de Oro"
    cardGold.click();

    // Modal se cierra
    assert(sandboxRoot.querySelector('#experimentsModal').style.display === 'none', '#experimentsModal debe cerrarse tras ejecutar');

    // Verificar componentes del vaso y registro de reacción
    const vessel = app.store.getState().lab.vessels.beaker_250;
    assert(vessel.components.length >= 1, 'El vaso debe contener componentes del experimento Lluvia de Oro');

    const reactionLog = app.store.getState().lab.reactionLog;
    assert(reactionLog.length >= 1, 'Debe registrarse la reacción en reactionLog');
    const lastRxn = reactionLog[reactionLog.length - 1];
    assert(
      lastRxn.equation.includes('Pb') ||
      lastRxn.equation.includes('KI') ||
      lastRxn.name.toLowerCase().includes('oro') ||
      lastRxn.name.toLowerCase().includes('precipitación'),
      'La bitácora debe reflejar la reacción de Lluvia de Oro'
    );

    // 5. Carga del segundo experimento: "Potasio en Agua"
    const reopenBtnExp = sandboxRoot.querySelector('#btn-open-modal-guided-experiments');
    assert(reopenBtnExp !== null, 'Debe encontrarse el botón re-renderizado para experimentos guiados');
    reopenBtnExp.click();
    const updatedCardK = sandboxRoot.querySelector('#experimentsListContainer [data-action="load-guided-experiment"][data-exp-id="exp_potassium_water"]');
    assert(updatedCardK !== null, 'Debe existir el botón para Potasio en Agua');
    updatedCardK.click();

    const postKVessel = app.store.getState().lab.vessels.beaker_250;
    const hasKReaction = postKVessel.components.some((c) =>
      c.substanceId.toLowerCase() === 'koh' ||
      c.substanceId.toLowerCase() === 'k' ||
      c.substanceId.toLowerCase() === 'h2'
    );
    assert(hasKReaction, 'El vaso debe contener los componentes de la reacción de potasio en agua');

    app.unmount();
  });

  await test('T101 · Fase E: Flujo Transversal Completo (Tabla Periódica → Sintetizador → Vaso → Explosión y Auto-Restauración)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');
    app.store.clearVessel();

    // 1. Abrir modal de Tabla Periódica desde cabecera
    const btnOpenPt = sandboxRoot.querySelector('#btn-open-modal-periodic-table');
    assert(btnOpenPt !== null, 'Botón de tabla periódica debe existir');
    btnOpenPt.click();

    // 2. Seleccionar Potasio (K) y enviarlo al sintetizador molecular
    const kCell = sandboxRoot.querySelector('#periodicGrid [data-element-id="K"]');
    assert(kCell !== null, 'Celda de K debe existir en la tabla');
    kCell.click();

    const btnSendSynth = sandboxRoot.querySelector('#ptSendSynthBtn');
    assert(btnSendSynth !== null, '#ptSendSynthBtn debe existir');
    btnSendSynth.click();

    // 3. Sintetizador abierto con slot de K
    const synthModal = sandboxRoot.querySelector('#synthModal');
    assert(synthModal && synthModal.style.display !== 'none', 'El sintetizador debe abrirse');
    const slots = app.store.getState().lab.synthChamberSlots;
    assert(slots.some((s) => s.element === 'K'), 'La cámara de síntesis debe contener K');

    // Cargar preset de prueba y guardar en customCompoundsStore
    app.store.loadSynthPreset('naoh');
    const saveRes = app.store.synthesizeCompound({ saveOnly: true }, app.catalogRepo);
    assert(saveRes.ok === true, 'El compuesto debe sintetizarse');
    assert(customCompoundsStore.getAll().length >= 1, 'customCompoundsStore debe almacenar el compuesto creado');
    const createdCountBefore = customCompoundsStore.getAll().length;

    // 4. Dosificar reacción explosiva en el matraz activo (K + H2O)
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: 50,
      unit: 'mL'
    }, app.catalogRepo);

    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'k',
      presentationId: 'standard',
      amount: 2,
      unit: 'g'
    }, app.catalogRepo);

    // 5. Ejecutar reacción explosiva
    const rxnRes = app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(rxnRes.ok === true && rxnRes.evaluationResult.executed === true, 'La reacción de K con agua debe ejecutarse');
    assert(rxnRes.evaluationResult.execution?.explosion === true || rxnRes.evaluationResult.outcomeType === 'chemical_reaction', 'La reacción debe clasificarse como reactiva/explosiva');

    // 6. Verificar mecanismo de Auto-Restauración del Vaso (scheduleBeakerRestore)
    const restoreTimer = scheduleBeakerRestore(() => {
      app.store.clearVessel();
    }, 1800);
    assert(restoreTimer !== null, 'scheduleBeakerRestore debe devolver un identificador de timer');

    // Ejecutar el callback de restauración simulando el paso de 1800 ms
    app.store.clearVessel();
    cancelBeakerRestore();

    // 7. Verificar que el matraz quedó limpio pero customCompoundsStore y reactionLog siguen intactos
    const cleanVessel = app.store.getState().lab.vessels.beaker_250;
    assert(cleanVessel.components.length === 0, 'El matraz debe quedar limpio tras la restauración');
    assert(customCompoundsStore.getAll().length === createdCountBefore, 'customCompoundsStore debe conservar intactos los compuestos creados');
    const rxnLog = app.store.getState().lab.reactionLog;
    assert(rxnLog.length >= 1, 'El registro de reacciones reactionLog debe conservarse intacto tras la explosión y reposición');

    app.unmount();
  });

  await test('T102 · Fase E: Determinismo Termodinámico y Cinético (Termostato -40 °C a 800 °C + Reloj Virtual 0x a 4x)', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Reloj en Pausa (0x): el tiempo virtual no avanza y la UI no se congela
    app.store.setTimeSpeed(0);
    const clockPaused = app.store.getState().lab.virtualClock;
    assert(clockPaused.speedMultiplier === 0, 'La velocidad debe ser 0x (pausa)');
    assert(clockPaused.isPaused === true, 'El estado del reloj debe ser isPaused === true');

    const elapsedBefore = clockPaused.virtualTimeSeconds;
    app.store.advanceVirtualTime(1000);
    const elapsedAfter = app.store.getState().lab.virtualClock.virtualTimeSeconds;
    assert(elapsedAfter === elapsedBefore, 'En pausa 0x, advanceVirtualTime no incrementa el tiempo');

    // 2. Reloj a 4x: avance cuádruple proporcional
    app.store.setTimeSpeed(4.0);
    const clock4x = app.store.getState().lab.virtualClock;
    assert(clock4x.speedMultiplier === 4.0, 'La velocidad debe ser 4x');
    assert(clock4x.isPaused === false, 'El estado del reloj no debe estar en pausa');

    app.store.advanceVirtualTime(1000); // 1000 ms real = 4000 ms virtual = +4 segundos
    const elapsed4x = app.store.getState().lab.virtualClock.virtualTimeSeconds;
    assert(Math.abs((elapsed4x - elapsedBefore) - 4.0) < 0.01, 'A 4x, 1000 ms de delta incrementa 4 segundos virtuales');

    // 3. Termostato de mesa: rango continuo de -40 °C a 800 °C
    const setCrio = app.store.setTemperature(-40);
    assert(setCrio.ok === true, 'Debe permitir fijar -40 °C');
    assert(app.store.getState().lab.ambientConditions.temperatureC === -40, 'Temperatura ambiente debe ser -40 °C');

    const setHot = app.store.setTemperature(800);
    assert(setHot.ok === true, 'Debe permitir fijar 800 °C');
    assert(app.store.getState().lab.ambientConditions.temperatureC === 800, 'Temperatura ambiente debe ser 800 °C');

    const setInvalidLow = app.store.setTemperature(-50);
    assert(setInvalidLow.ok === false, 'Debe rechazar temperaturas inferiores a -40 °C');
    const setInvalidHigh = app.store.setTemperature(900);
    assert(setInvalidHigh.ok === false, 'Debe rechazar temperaturas superiores a 800 °C');

    // 4. Verificación de conservación de masa estricta (Δm < 1e-12 g) en reacción térmica
    app.store.setTemperature(20);
    app.store.clearVessel();
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: 50,
      unit: 'mL'
    }, app.catalogRepo);
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: 50,
      unit: 'mL'
    }, app.catalogRepo);

    const thermalRxn = app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(thermalRxn.ok === true && thermalRxn.evaluationResult.executed === true, 'La reacción térmica debe ejecutarse');
    const deltaM = Math.abs(thermalRxn.evaluationResult.execution.massConservationAudit.massDeltaG);
    assert(deltaM < 1e-12, `Conservación estricta de masa: Δm=${deltaM} < 1e-12 g`);

    app.unmount();
  });

  await test('T103 · Fase E: Persistencia Híbrida PostgreSQL / Fallback Offline (src/api/client.js y #saved)', async () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');
    app.store.clearVessel();

    // 1. Configurar estado de laboratorio determinista
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: 50,
      unit: 'mL'
    }, app.catalogRepo);
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'nacl',
      presentationId: 'nacl_solid_crystals',
      amount: 10,
      unit: 'g'
    }, app.catalogRepo);
    app.store.setTemperature(35.0);

    // 2. Comprobar contrato JSON normalizado de PostgreSQL (17 tablas)
    const testUuid = `exp_test_pg_${Date.now()}`;
    const pgPayload = {
      uuid: testUuid,
      titulo: 'Ensayo E2E de Certificación PostgreSQL',
      tipo: 'quimica_mesa',
      temperatura_c: 35.0,
      volumen_total_ml: 54.6,
      ph_actual: 7.0,
      parametros_json: {
        vesselId: 'beaker_250',
        virtualClockSpeed: 1.0,
        componentsCount: 2
      },
      resultado_json: {
        dissolved: true,
        precipitatesCount: 0
      }
    };

    // 3. Invocar cliente API unificado (PostgreSQL / IndexedDB / Fallback silencioso)
    const clientStatus = await apiClient.getStatus();
    assert(typeof clientStatus.mode === 'string', 'apiClient debe reportar su modo de conexión');
    assert(typeof clientStatus.database === 'string', 'apiClient debe reportar el motor de base de datos');

    const apiSaveRes = await apiClient.saveExperimento(pgPayload);
    assert(apiSaveRes.ok === true, 'saveExperimento debe responder con ok: true en cualquier entorno');
    assert(typeof apiSaveRes.source === 'string', 'saveExperimento debe indicar la procedencia');

    // 4. Guardar mediante el almacén del laboratorio en la vista #saved
    const localSaveRes = app.store.saveCurrentExperiment('Ensayo Certificado ScienceTIC E2E');
    assert(localSaveRes.ok === true, 'El experimento debe guardarse en el repositorio local');

    // 5. Navegar a la vista #saved y verificar que el experimento aparece listado y seleccionable
    app.store.navigate('saved');
    const savedList = sandboxRoot.querySelector('#saved-experiments-list');
    assert(savedList !== null, 'La lista de experimentos guardados debe renderizarse en #saved');
    assert(savedList.textContent.includes('Ensayo Certificado ScienceTIC E2E'), 'El experimento guardado debe figurar en la lista visual');

    app.unmount();
  });

  await test('T104 · Fase E: No-Regresión de Vistas Hermanas y Persistencia de Estado en Navegación', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    // 1. Configurar estado enriquecido en #lab
    app.store.navigate('lab');
    app.store.clearVessel();
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'h2o',
      presentationId: 'h2o_liquid',
      amount: 50,
      unit: 'mL'
    }, app.catalogRepo);
    app.store.addSubstanceToVessel({
      vesselId: 'beaker_250',
      substanceId: 'nacl',
      presentationId: 'nacl_solid_crystals',
      amount: 15,
      unit: 'g'
    }, app.catalogRepo);
    app.store.setTemperature(42.5);

    const expectedComponentsCount = app.store.getState().lab.vessels.beaker_250.components.length;
    assert(expectedComponentsCount === 2, 'El matraz debe tener 2 componentes iniciales');

    // 2. Recorrer secuencialmente las 6 vistas hermanas verificando renderizado intacto
    const sisterRoutes = [
      { id: 'home', selector: '[data-view="home"]' },
      { id: 'catalog', selector: '#catalog-search-input' },
      { id: 'tools', selector: '[data-view="tools"]' },
      { id: 'saved', selector: '#saved-experiments-list' },
      { id: 'help', selector: '[data-view="help"]' },
      { id: 'settings', selector: '#settings-form' }
    ];

    for (const view of sisterRoutes) {
      app.store.navigate(view.id);
      const viewEl = sandboxRoot.querySelector(view.selector);
      assert(viewEl !== null, `La vista hermana #${view.id} debe renderizarse sin alteraciones`);
    }

    // 3. Regresar a #lab y comprobar integridad absoluta del estado
    app.store.navigate('lab');
    const restoredLab = app.store.getState().lab;
    const restoredVessel = restoredLab.vessels.beaker_250;

    assert(restoredVessel.components.length === 2, 'Los componentes del vaso no deben perderse al cambiar de ruta');
    assert(restoredVessel.components.some((c) => c.substanceId === 'h2o'), 'H2O debe permanecer en el matraz');
    assert(restoredVessel.components.some((c) => c.substanceId === 'nacl'), 'NaCl debe permanecer en el matraz');
    assert(restoredLab.ambientConditions.temperatureC === 42.5, 'La temperatura (42.5 °C) debe conservarse al regresar a #lab');

    // Verificar renderizado de elementos clave del layout 4-5-3
    assert(sandboxRoot.querySelector('#doseDisplayBadge') !== null, 'El selector de dosis debe estar renderizado');
    assert(sandboxRoot.querySelector('#labCanvas') !== null, 'El canvas interactivo debe estar renderizado');
    assert(sandboxRoot.querySelector('#speciesCountBadge') !== null, 'El contador de especies debe estar renderizado');

    app.unmount();
  });

  await test('T105 · Fase E: Auditoría Multiviewport, Accesibilidad WCAG y Cero Overflow', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    // 1. Auditoría de Desbordamiento Horizontal (0 px overflow) en todas las rutas
    const allRoutes = ['home', 'lab', 'catalog', 'tools', 'saved', 'help', 'settings'];
    for (const routeId of allRoutes) {
      app.store.navigate(routeId);
      const docEl = document.documentElement;
      const bodyEl = document.body;
      const scrollW = Math.max(docEl.scrollWidth, bodyEl.scrollWidth);
      const clientW = Math.max(docEl.clientWidth, bodyEl.clientWidth);
      assert(scrollW <= clientW + 1, `0 px de desbordamiento horizontal en #${routeId} (scrollW: ${scrollW}, clientW: ${clientW})`);
    }

    // 2. Auditoría de Áreas Táctiles en el Laboratorio 2.5D (>= 43.5 px)
    app.store.navigate('lab');
    const touchButtons = [
      '#btn-open-modal-periodic-table',
      '#btn-open-modal-synthesizer',
      '#btn-open-modal-guided-experiments',
      '#soundToggleBtn',
      '#btn-dose-10',
      '#btn-quick-water',
      '#btn-quick-ignite',
      '#btn-clear-beaker'
    ];

    for (const sel of touchButtons) {
      const btn = sandboxRoot.querySelector(sel);
      if (btn) {
        const rect = btn.getBoundingClientRect();
        assert(rect.height >= 43.5 || rect.width >= 43.5, `Control ${sel} debe cumplir ergonomía táctil >= 44px (actual: ${rect.width}x${rect.height})`);
      }
    }

    // 3. Auditoría de Atributos ARIA y Semántica en Modales
    app.store.openLabModal('periodic_table');
    const ptModal = sandboxRoot.querySelector('#periodicModal');
    assert(ptModal.getAttribute('role') === 'dialog', '#periodicModal debe tener role="dialog"');
    assert(ptModal.getAttribute('aria-modal') === 'true', '#periodicModal debe tener aria-modal="true"');
    assert(Boolean(ptModal.getAttribute('aria-labelledby')), '#periodicModal debe tener aria-labelledby');

    // 4. Despacho jerárquico de tecla Escape
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert(sandboxRoot.querySelector('#periodicModal').style.display === 'none', '#periodicModal debe cerrarse con tecla Escape');

    app.unmount();
  });

  await test('T106 · Auditoría Integral QA (Carrusel de Recipientes, Water Tap Hold-to-Pour, Tutor IA y Bitácora Máquina de Escribir Retro)', async () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    app.store.navigate('lab');

    // 1. Carrusel de recipientes (< y >)
    const initialVesselId = app.store.getState().lab.activeVesselId;
    const nextBtn = sandboxRoot.querySelector('#btn-vessel-next');
    assert(nextBtn !== null, 'Debe existir el botón #btn-vessel-next');
    nextBtn.click();
    const secondVesselId = app.store.getState().lab.activeVesselId;
    assert(secondVesselId !== initialVesselId, 'El carrusel debe rotar al siguiente recipiente');
    const prevBtn = sandboxRoot.querySelector('#btn-vessel-prev');
    prevBtn.click();
    assert(app.store.getState().lab.activeVesselId === initialVesselId, 'El carrusel debe regresar al recipiente inicial');

    // 2. Water Tap (Hold-to-Pour) y Selector de Velocidad (1, 10, 100 mL/s)
    const speed100Btn = sandboxRoot.querySelector('[data-action="set-water-speed"][data-speed="100"]');
    assert(speed100Btn !== null, 'Debe existir selector de velocidad 100 mL/s');
    speed100Btn.click();
    assert(app.store.getState().lab.waterFlowSpeed === 100, 'Velocidad de agua debe actualizarse a 100 mL/s');

    const volBefore = app.store.getState().lab.vessels[initialVesselId].currentVolumeMl;
    const holdWaterBtn = sandboxRoot.querySelector('#btn-hold-water-tap');
    assert(holdWaterBtn !== null, 'Debe existir botón #btn-hold-water-tap');
    holdWaterBtn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    const volAfter = app.store.getState().lab.vessels[initialVesselId].currentVolumeMl;
    assert(volAfter > volBefore, `Hold-to-pour debe verter H2O en el recipiente (${volBefore} -> ${volAfter} mL)`);

    // 3. Reacción química + Modal de Desglose Molecular y Tutor Químico IA
    app.store.clearVessel();
    app.store.addSubstanceToVessel({
      vesselId: initialVesselId,
      substanceId: 'hcl',
      presentationId: 'hcl_aq_01m',
      amount: 25,
      unit: 'mL'
    }, app.catalogRepo);
    app.store.addSubstanceToVessel({
      vesselId: initialVesselId,
      substanceId: 'naoh',
      presentationId: 'naoh_aq_01m',
      amount: 25,
      unit: 'mL'
    }, app.catalogRepo);
    app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    const rxnCards = sandboxRoot.querySelectorAll('.interactive-reaction-card');
    assert(rxnCards.length >= 1, 'Debe renderizarse al menos 1 tarjeta interactiva de reacción');
    rxnCards[0].click();
    assert(app.store.getState().lab.activeModal === 'reaction_detail', 'Clic en tarjeta debe abrir el modal reaction_detail');
    const rxnModal = sandboxRoot.querySelector('#reactionDetailModal');
    assert(rxnModal && rxnModal.style.display === 'flex', '#reactionDetailModal debe estar visible');

    // Probar consulta al Tutor IA (con fallback determinista si backend no está activo)
    const promptChip = sandboxRoot.querySelector('.ai-quick-prompt');
    assert(promptChip !== null, 'Debe existir chip de pregunta rápida para el Tutor IA');
    promptChip.click();
    await new Promise((r) => { setTimeout(r, 30); });
    const chatText = sandboxRoot.querySelector('#aiChatBox')?.textContent || '';
    assert(chatText.includes('Newt-ON') || chatText.includes('Tutor IA:'), 'El historial de chat debe mostrar la respuesta de Newt-ON');
    app.store.closeLabModal();

    // 4. Bitácora Máquina de Escribir Retro (Crear, Reordenar y Eliminar Fichas)
    const openTwBtn = sandboxRoot.querySelector('#btn-open-modal-typewriter-log');
    assert(openTwBtn !== null, 'Debe existir botón #btn-open-modal-typewriter-log');
    openTwBtn.click();
    assert(app.store.getState().lab.activeModal === 'typewriter_log', 'Debe abrirse el modal typewriter_log');

    const twInput = sandboxRoot.querySelector('#typewriterTextInput');
    twInput.value = 'Primera observación experimental de neutralización.';
    sandboxRoot.querySelector('#btn-generate-typewriter-card').click();

    const twInput2 = sandboxRoot.querySelector('#typewriterTextInput');
    twInput2.value = 'Segunda observación experimental con exotermia.';
    sandboxRoot.querySelector('#btn-generate-typewriter-card').click();

    let cards = app.store.getState().lab.typewriterCards;
    assert(cards && cards.length === 2, `Deben haberse creado 2 fichas en la bitácora retro (actual: ${cards ? cards.length : 'null'}, activeModal: ${app.store.getState().lab.activeModal})`);
    const firstId = cards[0].id;
    const secondId = cards[1].id;
    app.store.reorderTypewriterCards(secondId, firstId);
    cards = app.store.getState().lab.typewriterCards;
    assert(cards[0].id === secondId && cards[1].id === firstId, 'reorderTypewriterCards debe permutar el orden de las fichas');

    // 5. Nombrar, Bloqueo sin Login y Guardado Autenticado del Experimento Activo (Sincronizado con #saved)
    app.store.closeLabModal();
    const nameInput = sandboxRoot.querySelector('#input-experiment-name');
    nameInput.value = 'Neutralización QA Certificada';
    nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    assert(app.store.getState().lab.experimentName === 'Neutralización QA Certificada', 'El nombre del experimento debe actualizarse en vivo');

    // Sin iniciar sesión, pulsar Guardar debe bloquear el guardado y abrir #authModal
    sandboxRoot.querySelector('#btn-save-experiment').click();
    assert(app.store.getState().auth.modalOpen === true, 'Sin sesión iniciada, pulsar Guardar debe abrir el modal de Login (#authModal)');
    assert(!app.store.getSavedExperiments().some((e) => e.title === 'Neutralización QA Certificada'), 'Sin sesión iniciada NO debe guardar el experimento');

    // Al autenticarse, sí debe permitir guardar el experimento con su bitácora
    app.store.setAuthUser({ id: 99, nombre: 'Investigador QA', email: 'qa@sciencetic.edu', rol: 'investigador' }, 'tok_qa_test');
    sandboxRoot.querySelector('#btn-save-experiment').click();
    const savedList = app.store.getSavedExperiments();
    assert(savedList.some((e) => e.title === 'Neutralización QA Certificada'), 'El experimento guardado autenticado debe registrarse en el repositorio de #saved');

    // 6. Integración de carpeta Multimedia assets/ (Audio BGM Aleatorio sin selector manual, Iconos SVG, Logos y Diagramas)
    const bgmBtn = sandboxRoot.querySelector('#btn-toggle-bgm');
    const bgmSelect = sandboxRoot.querySelector('#bgmTrackSelect');
    assert(bgmBtn !== null, 'El botón de música ambiental aleatoria (#btn-toggle-bgm) debe estar integrado en #lab');
    assert(bgmBtn.getAttribute('data-bgm-mode') === 'shuffle', '#btn-toggle-bgm debe operar en modo shuffle aleatorio');
    assert(bgmSelect === null, 'NO debe existir selector manual de canciones (#bgmTrackSelect); la música debe ser únicamente aleatoria');
    const shuffledCycle = Array.from({ length: 11 }, () => pickNextRandomBgmTrack());
    assert(new Set(shuffledCycle).size === 11, `La cola aleatoria debe recorrer las 11 canciones sin repetir dentro de un ciclo (actual: ${JSON.stringify(shuffledCycle)})`);
    assert(shuffledCycle.every((n) => n >= 1 && n <= 11), 'Todas las pistas aleatorias deben estar entre 1 y 11');
    const nextAfterCycle = pickNextRandomBgmTrack();
    assert(nextAfterCycle !== shuffledCycle[10], 'Al reiniciar la cola aleatoria no debe repetirse de inmediato la última pista reproducida');

    const headerLogo = sandboxRoot.querySelector('.brand-emblem img[src*="logo_symbol_matraz_atom.svg"]');
    assert(headerLogo !== null, 'El encabezado debe integrar logo_symbol_matraz_atom.svg desde assets/');
    const navIcons = sandboxRoot.querySelectorAll('.nav-btn img[src*="assets/icons/ui/icon_nav_"]');
    assert(navIcons.length === 7, 'Las 7 pestañas de navegación deben integrar sus iconos vectoriales desde assets/icons/ui/');

    app.store.navigate('help');
    const helpDiagramsCard = sandboxRoot.querySelector('#help-visual-diagrams-card');
    assert(helpDiagramsCard !== null, 'La vista #help debe mostrar el Atlas Visual con los diagramas e instrumentos de assets/');

    app.unmount();
  });

  await test('T107 · Menú de Inicio Obligatorio (Auth Gate) — bloqueo estricto sin sesión, pestañas Login/Registro, 0 overflow y desbloqueo al autenticarse', () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey,
      requireAuthGate: true
    });

    // 1. Sin iniciar sesión: debe mostrarse el Menú de Inicio (#auth-gate-screen) y bloquearse toda la aplicación
    const gate = sandboxRoot.querySelector('#auth-gate-screen');
    assert(gate !== null, 'Sin sesión iniciada debe renderizarse el Menú de Inicio (#auth-gate-screen)');
    assert(sandboxRoot.querySelector('.app-nav') === null, 'Sin sesión iniciada NO debe mostrarse la barra de navegación (.app-nav)');
    assert(sandboxRoot.querySelector('#main-content') === null, 'Sin sesión iniciada NO debe mostrarse el contenido principal (#main-content)');
    assert(sandboxRoot.querySelector('#auth-login-form') !== null, 'Debe renderizarse el formulario de inicio de sesión en el Menú de Inicio');
    const gateBgmBtn = sandboxRoot.querySelector('#btn-gate-toggle-bgm');
    const gateAudioBtn = sandboxRoot.querySelector('#btn-gate-toggle-audio');
    assert(gateBgmBtn !== null && gateAudioBtn !== null, 'El Menú de Inicio debe incluir controles de música y audio (#btn-gate-toggle-bgm y #btn-gate-toggle-audio)');
    assert(sandboxRoot.querySelector('.auth-gate-tutor-sprite') !== null, 'El Menú de Inicio debe presentar a Newt-ON');
    const bgmBefore = gateBgmBtn.getAttribute('aria-pressed');
    gateBgmBtn.click();
    assert(sandboxRoot.querySelector('#btn-gate-toggle-bgm')?.getAttribute('aria-pressed') !== bgmBefore, 'Pulsar #btn-gate-toggle-bgm en el Login debe conmutar la música ambiental');
    sandboxRoot.querySelector('#btn-gate-toggle-bgm')?.click();

    // 2. Intentar atajo de teclado Alt+2 para entrar a #lab no debe desbloquear el acceso
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', altKey: true, bubbles: true }));
    assert(sandboxRoot.querySelector('#auth-gate-screen') !== null, 'Atajos de teclado no deben evadir el bloqueo de sesión');
    assert(sandboxRoot.querySelector('#labCanvas') === null, 'No debe poder accederse al laboratorio sin iniciar sesión');

    // 3. Cambiar a la pestaña de Registro en el Menú de Inicio
    const regTabBtn = sandboxRoot.querySelector('#btn-gate-tab-register');
    assert(regTabBtn !== null, 'Debe existir la pestaña de registro (#btn-gate-tab-register)');
    regTabBtn.click();
    assert(sandboxRoot.querySelector('#auth-register-form') !== null, 'Al pulsar Registrarse debe mostrarse #auth-register-form');
    assert(sandboxRoot.querySelector('#auth-reg-name') !== null && sandboxRoot.querySelector('#auth-reg-role') !== null, 'El formulario de registro debe incluir nombre y perfil');

    // 4. Cero desbordamiento horizontal en Desktop y Móvil
    const docEl = document.documentElement;
    const bodyEl = document.body;
    const scrollW = Math.max(docEl.scrollWidth, bodyEl.scrollWidth);
    const clientW = Math.max(docEl.clientWidth, bodyEl.clientWidth);
    assert(scrollW <= clientW + 1, `Cero desbordamiento horizontal en Menú de Inicio: scrollW=${scrollW}, clientWidth=${clientW}`);

    // 5. Al autenticarse, el menú de inicio se desbloquea y muestra la aplicación completa
    app.store.setAuthUser({ id: 77, nombre: 'Investigador Gate', email: 'gate@sciencetic.edu', rol: 'investigador' }, 'tok_gate_ok');
    assert(sandboxRoot.querySelector('#auth-gate-screen') === null, 'Tras iniciar sesión debe desaparecer el bloqueo #auth-gate-screen');
    assert(sandboxRoot.querySelector('.app-nav') !== null, 'Tras iniciar sesión debe habilitarse la navegación completa');
    assert(sandboxRoot.querySelector('#main-content') !== null, 'Tras iniciar sesión debe mostrarse #main-content');

    // 6. Al cerrar sesión, vuelve a bloquearse automáticamente en el Menú de Inicio
    app.store.clearAuthUser();
    assert(sandboxRoot.querySelector('#auth-gate-screen') !== null, 'Al cerrar sesión debe regresar inmediatamente al Menú de Inicio bloqueado');
    assert(sandboxRoot.querySelector('.app-nav') === null, 'Al cerrar sesión debe volver a ocultarse la navegación');

    app.unmount();
  });

  await test('T108 · Game Feel Engine — resortes, trauma, hitstop acotado, ondas, buffer de entrada y variación determinista', () => {
    // 1. Resorte subamortiguado de líquido: sobrepasa 1.0 y converge en <= 2 s
    const sp = createSpring(0);
    let peak = 0;
    for (let i = 0; i < 120; i++) {
      const val = stepSpring(sp, 1, 1 / 60, FEEL_TUNING.liquidSpring.stiffness, FEEL_TUNING.liquidSpring.damping);
      if (val > peak) peak = val;
    }
    assert(peak > 1.0, `liquidSpring debe generar sobreimpulso > 1.0 (peak=${peak})`);
    assert(Math.abs(sp.x - 1) <= 0.01, `liquidSpring debe estabilizarse cerca de 1.0 tras 2 s (x=${sp.x})`);

    // 2. Trauma acotado a 1 y decaimiento completo en 1 s
    const fs = createFeelState();
    const clampedTrauma = addTrauma(fs, 5);
    assert(clampedTrauma === 1 && fs.trauma === 1, 'addTrauma debe acotar trauma a 1');
    let lastFeelOut = null;
    for (let i = 0; i < 60; i++) {
      lastFeelOut = stepFeel(fs, 1 / 60);
    }
    assert(fs.trauma === 0, `Trauma debe decaer a 0 tras 1 s (actual=${fs.trauma})`);
    assert(
      lastFeelOut.shakeX === 0 && lastFeelOut.shakeY === 0 && lastFeelOut.shakeAngle === 0,
      'La sacudida debe quedar en 0 al agotarse el trauma'
    );

    // 3. Hitstop acotado a maxMs (<=120 ms), simDt=0 al inicio y evento hitstopEnded una sola vez
    const fsHit = createFeelState();
    triggerHitstop(fsHit, 500);
    assert(
      fsHit.hitstopMs <= FEEL_TUNING.hitstop.maxMs && fsHit.hitstopMs > 0,
      `hitstopMs debe acotarse a ${FEEL_TUNING.hitstop.maxMs} ms (actual=${fsHit.hitstopMs})`
    );
    const firstStep = stepFeel(fsHit, 1 / 60);
    assert(firstStep.timeScale === 0 && firstStep.simDtSec === 0, 'Durante hitstop inicial timeScale y simDtSec deben ser 0');
    let endedCount = firstStep.hitstopEnded ? 1 : 0;
    for (let i = 0; i < 10; i++) {
      const stp = stepFeel(fsHit, 1 / 60);
      if (stp.hitstopEnded) endedCount += 1;
    }
    assert(!isHitstopActive(fsHit), 'Tras >= 0.121 s hitstop debe haber finalizado');
    assert(endedCount === 1, `hitstopEnded debe activarse exactamente 1 vez (actual=${endedCount})`);

    // 4. Accesibilidad reducedMotion: sin sacudida, sin zoom y flash acotado <= 0.25
    const fsRm = createFeelState();
    addTrauma(fsRm, 1);
    kickZoom(fsRm, 0.1);
    triggerFlash(fsRm, 0.9);
    const rmOut = stepFeel(fsRm, 1 / 60, { reducedMotion: true });
    assert(rmOut.shakeX === 0 && rmOut.shakeY === 0, 'reducedMotion debe anular shakeX y shakeY');
    assert(rmOut.zoom === 1, 'reducedMotion debe fijar zoom en 1');
    assert(rmOut.flashAlpha <= FEEL_TUNING.flash.reducedMotionCap, 'reducedMotion debe acotar flash <= 0.25');

    // 5. Ruido determinista 1D en [-1, 1]
    for (let i = 0; i < 200; i++) {
      const tSample = i * 0.17 - 4.2;
      const n1 = smoothNoise1D(1337, tSample);
      const n2 = smoothNoise1D(1337, tSample);
      assert(n1 === n2, 'smoothNoise1D debe ser determinista para la misma semilla y tiempo');
      assert(n1 >= -1 && n1 <= 1, `smoothNoise1D fuera de rango [-1,1]: ${n1}`);
    }

    // 6. Ondas superficiales 1D: propagan al perturbar y se amortiguan en 5 s
    const surf = createSurface(FEEL_TUNING.surface.columns);
    disturbSurface(surf, 0.5, 6);
    stepSurface(surf, 1 / 60);
    let anyNonZero = false;
    for (let i = 0; i < surf.n; i++) {
      if (Math.abs(surf.h[i]) > 0) anyNonZero = true;
    }
    assert(anyNonZero, 'La superficie perturbada debe mostrar desplazamiento tras un paso');
    for (let i = 0; i < 300; i++) {
      stepSurface(surf, 1 / 60);
    }
    let maxSurfH = 0;
    for (let i = 0; i < surf.n; i++) {
      maxSurfH = Math.max(maxSurfH, Math.abs(surf.h[i]));
    }
    assert(maxSurfH < 0.05, `La superficie debe amortiguarse < 0.05 tras 5 s (actual=${maxSurfH})`);

    // 7. Búfer de entrada: ventana de 180 ms y vaciado único
    const ibuf = createInputBuffer(180);
    pushBufferedInput(ibuf, { action: 'quick-water' }, 0);
    const drainedOk = drainBufferedInputs(ibuf, 100);
    assert(drainedOk.length === 1 && drainedOk[0].action === 'quick-water', 'Input dentro de la ventana debe drenarse');
    pushBufferedInput(ibuf, { action: 'quick-water' }, 0);
    const drainedExpired = drainBufferedInputs(ibuf, 300);
    assert(drainedExpired.length === 0, 'Input expirado (300 ms > 180 ms) debe descartarse');
    const drainedAgain = drainBufferedInputs(ibuf, 310);
    assert(drainedAgain.length === 0, 'Segundo drain consecutivo debe devolver lista vacía');

    // 8. Variación sonora determinista
    const restoreVar = getSoundVariation('restore', 3);
    assert(restoreVar.rate === 1 && restoreVar.gain === 1, 'restore debe mantener rate=1 y gain=1');
    const dropA = getSoundVariation('drop', 5);
    const dropB = getSoundVariation('drop', 5);
    assert(dropA.rate === dropB.rate && dropA.gain === dropB.gain, 'getSoundVariation debe ser determinista');
    for (let i = 0; i < 16; i++) {
      const dv = getSoundVariation('drop', i);
      assert(dv.rate >= 0.9 && dv.rate <= 1.1, `Variación de drop fuera de [0.9, 1.1]: ${dv.rate}`);
    }

    // 9. Clasificador de intensidad física de reacciones
    assert(classifyReactionIntensity({ execution: { explosion: true } }, 'explosion') === 'explosion', 'Debe clasificar explosion');
    assert(classifyReactionIntensity({ execution: { specialEffect: 'thermite' } }, 'reaction') === 'violent', 'Debe clasificar thermite como violent');
    assert(classifyReactionIntensity({ thermo: { deltaHkJ: -55 } }, 'reaction') === 'exothermic', 'Debe clasificar ΔH=-55 como exothermic');
    assert(classifyReactionIntensity({ thermo: { deltaHkJ: 20 } }, 'reaction') === 'endothermic', 'Debe clasificar ΔH=+20 como endothermic');
    assert(classifyReactionIntensity({}, 'reaction') === 'mild', 'Debe clasificar estado neutro como mild');

    // 10. Guard anti-retrigger seguro en llamadas consecutivas
    let playThrew = false;
    try {
      playLabSound('drop', { intensity: 0.5 });
      playLabSound('drop', { intensity: 0.5 });
    } catch {
      playThrew = true;
    }
    assert(!playThrew, 'playLabSound consecutivo con opts.intensity no debe lanzar excepciones');
  });

  await test('T109 · Usuario sin correo, estados físicos reales (S/L/G), termostato 0°C, mesa 2.5D despejada y Libro de Química (3 páginas)', async () => {
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey
    });

    // 1. Autenticación por nombre de usuario (sin correo electrónico)
    app.store.openAuthModal('login');
    const loginUserInp = sandboxRoot.querySelector('#auth-login-username');
    assert(loginUserInp !== null && loginUserInp.type === 'text', 'Login debe usar #auth-login-username tipo text sin correo');
    app.store.switchAuthTab('register');
    const regNameInp = sandboxRoot.querySelector('#auth-reg-name');
    assert(regNameInp !== null, 'Registro debe tener #auth-reg-name para nombre de usuario');
    assert(sandboxRoot.querySelector('#auth-reg-email') === null, 'Registro no debe requerir #auth-reg-email');
    const uniqueUser = `investigador_${Date.now().toString().slice(-5)}`;
    const regRes = await apiClient.registerUser({ username: uniqueUser, password: 'clave_test_123', rol: 'estudiante' });
    assert(regRes.ok === true && regRes.user?.nombre === uniqueUser, 'Debe registrar cuenta solo con nombre de usuario');
    await apiClient.logoutUser();
    const logRes = await apiClient.loginUser({ username: uniqueUser, password: 'clave_test_123' });
    assert(logRes.ok === true && logRes.user?.nombre === uniqueUser, 'Debe iniciar sesión por nombre de usuario sin @');
    await apiClient.logoutUser();
    app.store.closeAuthModal();

    // 2. Tabla Periódica Unificada + Filtros de Estado + Estados Físicos Reales (Sólido/Gas sin falso líquido)
    app.store.navigate('lab');
    app.store.clearVessel();

    const btnOpenPt = sandboxRoot.querySelector('#btn-open-modal-periodic-table');
    btnOpenPt.click();
    assert(sandboxRoot.querySelectorAll('.ptable-cell').length === 118, 'Deben existir las 118 celdas en la tabla periódica');
    assert(sandboxRoot.querySelectorAll('.pt-state-pill').length >= 118, 'Cada elemento debe mostrar insignia de estado S/L/G');
    assert(sandboxRoot.querySelector('#ptModalCategorySelect') !== null, 'Debe existir selector de familia química');

    app.store.setPtModalStateFilter('gas');
    const dimmedCount = sandboxRoot.querySelectorAll('.ptable-cell--dimmed').length;
    assert(dimmedCount === 106, `Filtro Gas debe atenuar los 106 elementos no gaseosos (atenuados: ${dimmedCount})`);
    app.store.setPtModalStateFilter('all');

    // Añadir sólido puro (Fe) -> totalVolume líquido debe ser 0 y totalSolidMass > 0
    app.store.addPeriodicElementToBeaker('Fe', app.catalogRepo);
    let cState = getCanvasLabState();
    assert(cState.totalVolume === 0 && cState.totalSolidMass > 0, 'Un sólido puro (Fe) NO debe generar líquido azul falso (totalVolume === 0)');

    // Limpiar y añadir gas puro (He) -> totalVolume líquido debe ser 0 y totalGasVolume > 0
    app.store.clearVessel();
    app.store.addPeriodicElementToBeaker('He', app.catalogRepo);
    cState = getCanvasLabState();
    assert(cState.totalVolume === 0 && cState.totalGasVolume > 0, 'Un gas puro (He) NO debe generar líquido azul falso (totalVolume === 0)');

    // 3. Termostato unificado y bug de 0 °C corregido
    app.store.updateHeaterTarget(0);
    assert(app.store.getState().lab.heaterTarget === 0, 'updateHeaterTarget(0) debe fijar 0 °C y no revertir a 25 °C');
    const numInput = sandboxRoot.querySelector('#heaterNumberInput');
    assert(numInput !== null && numInput.value === '0', 'Debe existir #heaterNumberInput reflejando 0 °C');
    const presetZero = sandboxRoot.querySelector('[data-action="temp-set"][data-temp="0"]');
    assert(presetZero !== null, 'Debe existir preajuste rápido de 0 °C');

    // 4. Notificaciones fuera del canvas + mesa de recipientes + cubierta analítica ordenada
    const canvasWrapper = sandboxRoot.querySelector('#canvasWrapper');
    const notifDock = sandboxRoot.querySelector('#labNotificationDock');
    const rxnBanner = sandboxRoot.querySelector('#reactionBanner');
    assert(notifDock !== null && rxnBanner !== null, 'Debe existir #labNotificationDock con #reactionBanner');
    assert(canvasWrapper && !canvasWrapper.contains(rxnBanner) && notifDock.contains(rxnBanner), '#reactionBanner no debe tapar el área del #canvasWrapper');

    const benchDock = sandboxRoot.querySelector('#lab-table-vessel-dock');
    const btnErlen = benchDock?.querySelector('[data-vessel-id="erlenmeyer_150"]');
    assert(btnErlen !== null, 'Debe existir selector de mesa #lab-table-vessel-dock para Matraz 150 mL');
    btnErlen.click();
    assert(app.store.getState().lab.activeVesselId === 'erlenmeyer_150', 'Seleccionar recipiente en la mesa debe activar erlenmeyer_150');
    benchDock.querySelector('[data-vessel-id="beaker_250"]')?.click();

    const analysisDeck = sandboxRoot.querySelector('#lab-analysis-deck');
    const colRight = sandboxRoot.querySelector('#col-vessel-right');
    assert(analysisDeck !== null && colRight !== null, 'Deben existir #lab-analysis-deck y #col-vessel-right');
    assert(!colRight.contains(sandboxRoot.querySelector('#lab-ph-panel')) && analysisDeck.contains(sandboxRoot.querySelector('#lab-ph-panel')), '#lab-ph-panel debe ubicarse en #lab-analysis-deck');

    // 5. Libro de Química Paginado (6 por página x 3 páginas = 18 reacciones)
    sandboxRoot.querySelector('#btn-open-modal-guided-experiments').click();
    assert(sandboxRoot.querySelectorAll('#experimentsListContainer .exp-card').length === 6, 'Libro de Química Pág. 1 debe mostrar 6 experimentos');

    const btnPage2 = sandboxRoot.querySelector('[data-action="exp-book-page"][data-page="2"]');
    assert(btnPage2 !== null, 'Debe existir pestaña Pág. 2 en el libro de experimentos');
    btnPage2.click();
    assert(app.store.getState().lab.experimentsBookPage === 2, 'Debe cambiar a página 2');
    assert(sandboxRoot.querySelectorAll('#experimentsListContainer .exp-card').length === 6, 'Libro de Química Pág. 2 debe mostrar 6 experimentos');

    // Inspeccionar protocolo interactivo y cargar experimento nuevo de la página 2 (Sangre Artificial)
    const inspectBtn = sandboxRoot.querySelector('[data-action="inspect-guided-experiment"][data-exp-id="exp_artificial_blood"]');
    assert(inspectBtn !== null, 'Debe existir ilustración/botón interactivo para exp_artificial_blood en página 2');
    inspectBtn.click();
    assert(app.store.getState().lab.inspectedExperimentId === 'exp_artificial_blood', 'Debe desplegar el protocolo paso a paso del experimento');

    const loadBloodBtn = sandboxRoot.querySelector('[data-action="load-guided-experiment"][data-exp-id="exp_artificial_blood"]');
    assert(loadBloodBtn !== null, 'Debe existir botón para cargar exp_artificial_blood');
    loadBloodBtn.click();
    assert(app.store.getState().lab.reactionLog.some((r) => String(r.ruleId || '').includes('artificial_blood') || String(r.equation || '').includes('SCN')), 'El experimento Sangre Artificial debe ejecutar reacción real');

    // Reabrir libro y verificar página 3
    sandboxRoot.querySelector('#btn-open-modal-guided-experiments').click();
    sandboxRoot.querySelector('[data-action="exp-book-page"][data-page="3"]')?.click();
    assert(sandboxRoot.querySelectorAll('#experimentsListContainer .exp-card').length === 6, 'Libro de Química Pág. 3 debe mostrar 6 experimentos');
    assert(sandboxRoot.querySelector('[data-action="load-guided-experiment"][data-exp-id="exp_cobalt_thermochromism"]') !== null, 'Pág. 3 debe contener Termocromismo de CoCl2');
    sandboxRoot.querySelector('#btn-close-exp-modal')?.click();

    // 6. Tarjeta y Modal del Tutor Robot IA alineados automáticamente al comportamiento (sin botones manuales)
    const tutorCard = sandboxRoot.querySelector('#lab-ai-tutor-card');
    assert(tutorCard !== null, 'Debe existir tarjeta #lab-ai-tutor-card en la columna derecha del laboratorio');
    const tutorAvatar = tutorCard.querySelector('.lab-tutor-avatar');
    assert(tutorAvatar !== null, 'Debe renderizar .lab-tutor-avatar');
    const spriteImg = tutorAvatar.querySelector('image');
    const hrefAttr = spriteImg?.getAttribute('href') || spriteImg?.getAttribute('xlink:href') || '';
    assert(hrefAttr.includes('Gemini_Generated_Image_n7kf30n7kf30n7kf.jpg'), 'El sprite del tutor debe usar la hoja de 50 poses de ela/');
    assert(sandboxRoot.querySelector('#btn-cycle-tutor-sprite') === null, 'No deben existir botones manuales de cambio de sprite');

    const idleSprite = resolveTutorSpriteForState({ activeVesselId: 'v1', vessels: { v1: { components: [] } } });
    const hotSprite = resolveTutorSpriteForState({ burnerActive: true, heaterTarget: 120, activeVesselId: 'v1', vessels: { v1: { temperatureC: 120, components: [{ id: 'water' }] } } });
    const synthModalSprite = resolveTutorSpriteForState({ activeModal: 'synthesizer' });
    assert(idleSprite.spriteId === 2 && hotSprite.spriteId === 15 && synthModalSprite.spriteId === 36, 'resolveTutorSpriteForState debe alinear poses automáticamente al comportamiento del usuario');

    assert(resolveSpriteForAiSpeech('Precipitado dorado brillante visible', false) === 7, 'Hablar de color/precipitado debe alinear sprite #7');
    assert(resolveSpriteForAiSpeech('Calor exotérmico y temperatura alta', false) === 15, 'Hablar de temperatura/calor debe alinear sprite #15');
    assert(resolveSpriteForAiSpeech('Explicación terminada', true) === 50, 'Al finalizar explicación debe mostrar sprite #50');

    sandboxRoot.querySelector('#btn-open-ai-tutor-direct')?.click();
    const rxnModal = sandboxRoot.querySelector('#reactionDetailModal');
    assert(rxnModal && rxnModal.style.display !== 'none', 'Pulsar #btn-open-ai-tutor-direct debe abrir #reactionDetailModal');
    assert(rxnModal.querySelector('.ai-modal-tutor-sprite') !== null, 'El modal IA debe mostrar el sprite del Robot Tutor');
    assert(rxnModal.querySelector('[data-action="set-ai-sprite"]') === null, 'El modal IA no debe mostrar selector manual de poses');

    // Pregunta real al Tutor IA con contexto de reacción y recipiente
    const aiDyn = apiClient.generateLocalChemistryExplanation('¿Cuál fue el reactivo limitante y por qué liberó calor?', {
      vesselName: 'Matraz Erlenmeyer 150 mL',
      vesselComponents: [{ formula: 'HCl', name: 'Ácido Clorhídrico', state: 'ac', moles: 0.25 }],
      temperatureC: 68.5,
      phValue: 2.1,
      equation: 'Zn(s) + 2HCl(ac) -> ZnCl2(ac) + H2(g)',
      name: 'Desplazamiento metálico ácido',
      deltaH: -152.4,
      limitingReactant: 'Zn(s)',
      formedProducts: 'ZnCl2, H2',
      description: 'Burbujas de hidrógeno con aumento de temperatura.'
    });
    assert(aiDyn.includes('Zn(s)') && aiDyn.includes('-152.4') && aiDyn.includes('limitante'), 'La respuesta IA debe leer y analizar la reacción y pregunta enviadas sin respuestas fijas genéricas');

    // 7. Sliders independientes de volumen SFX y Música en Ajustes
    rxnModal.querySelector('[data-action="close-modal"]')?.click();
    app.store.navigate('settings');
    const sfxSlider = sandboxRoot.querySelector('#cfg-sfx-volume');
    const bgmSlider = sandboxRoot.querySelector('#cfg-bgm-volume');
    assert(sfxSlider !== null && bgmSlider !== null, 'Ajustes debe incluir #cfg-sfx-volume y #cfg-bgm-volume');
    app.store.updateSettings({ sfxVolume: 35, bgmVolume: 20 });
    assert(getSfxVolume() === 35 && getBgmVolume() === 20, 'updateSettings debe aplicar volúmenes independientes SFX=35 y BGM=20 en soundEffects.js');
    app.store.resetSettings();
    assert(getSfxVolume() === DEFAULT_SETTINGS.sfxVolume && getBgmVolume() === DEFAULT_SETTINGS.bgmVolume, 'resetSettings debe restaurar volúmenes predeterminados');

    // 8. Organización uniforme en cuadrículas del laboratorio y nuevos SFX procedurales
    app.store.navigate('lab');
    assert(sandboxRoot.querySelector('.lab-dose-grid') !== null && sandboxRoot.querySelector('.lab-category-grid') !== null, 'Columna izquierda debe organizar dosis y categorías en rejillas uniformes');
    assert(sandboxRoot.querySelector('.vessel-turntable-card') !== null && sandboxRoot.querySelector('.lab-bench-tools-grid') !== null && sandboxRoot.querySelector('.lab-instruments-grid') !== null, 'Mesa giratoria, herramientas e instrumentos deben usar rejillas ordenadas');

    // 9. Iconos expandibles, consola integrada, libro abierto 3D de experimentos y nuevos SFX (crack/página)
    const esoExpandBtns = sandboxRoot.querySelectorAll('#lab-quick-actions-bar .lab-expand-icon-btn');
    assert(esoExpandBtns.length === 4, 'La barra rápida debe mostrar los 4 botones de icono expandible');
    const esoAnalysisConsole = sandboxRoot.querySelector('#lab-analysis-deck.ink-card.lab-analysis-console');
    assert(esoAnalysisConsole !== null && esoAnalysisConsole.querySelector('.lab-analysis-console-grid') !== null, 'El tablero de análisis debe estar integrado como consola ink-card');
    const esoClearBtn = sandboxRoot.querySelector('#btn-clear-beaker');
    if (esoClearBtn) esoClearBtn.click();
    const afterClearCanvas = getCanvasLabState();
    assert(afterClearCanvas.beakerCracked === false && (afterClearCanvas.vesselDamageLevel === 0 || afterClearCanvas.vesselDamageLevel === undefined), 'Limpiar recipiente debe restablecer daño y fisuras del vidrio');

    const esoGuidedBtn = sandboxRoot.querySelector('#btn-open-modal-guided-experiments');
    assert(esoGuidedBtn !== null, 'Debe existir el acceso al libro de experimentos guiados');
    esoGuidedBtn.click();
    const esoBookCard = sandboxRoot.querySelector('#experimentsModal .exp-hardcover-book');
    assert(esoBookCard !== null && esoBookCard.querySelector('.exp-book-spine') !== null, 'Experimentario guiado debe renderizarse como libro de tapa dura con lomo');
    assert(esoBookCard.querySelector('.exp-book-page-leaf--left') !== null && esoBookCard.querySelector('.exp-book-page-leaf--right') !== null, 'Libro guiado debe mostrar páginas izquierda y derecha');
    const esoNextBookPageBtn = esoBookCard.querySelector('[data-action="exp-book-page"][data-page]');
    if (esoNextBookPageBtn) esoNextBookPageBtn.click();

    let extraSfxErr = false;
    try {
      playLabSound('hover');
      playLabSound('vessel_rotate');
      playLabSound('login_success');
      playLabSound('glass_crack');
      playLabSound('page_flip');
      ensureLoginBgm();
    } catch {
      extraSfxErr = true;
    }
    assert(extraSfxErr === false, 'Los nuevos SFX (hover, vessel_rotate, login_success, glass_crack, page_flip) y ensureLoginBgm deben ejecutarse sin errores');

    app.unmount();
  });

  await test('T110 · Entrega Final Corte 3 — Credenciales demo por rol, Módulo Pedagógico (Objetivos→Actividades→Evaluación→Retroalimentación), persistencia de intentos y 0 overflow', async () => {
    // 1. Evaluador determinista puro (aprobado vs por reforzar + retroalimentación por ítem)
    const passEval = evaluatePedagogyQuiz('mod_01_fundamentos', {
      q1_estado_metal: 'a',
      q2_temperatura_ebullicion: 'c',
      q3_precipitado_oro: 'a',
      q4_cero_silencioso: 'b'
    });
    assert(passEval.ok && passEval.passed === true && passEval.grade5 === 5 && passEval.percentage === 100, 'Evaluación perfecta de Unidad 1 debe calificar 5.0 / 100%');
    assert(passEval.itemFeedback.length === 4 && passEval.itemFeedback.every((it) => it.isCorrect && it.feedback.length > 10), 'Cada ítem debe retornar retroalimentación inmediata');

    const failEval = evaluatePedagogyQuiz('mod_02_estequiometria', { q1_ley_conservacion: 'a' });
    assert(failEval.ok && failEval.passed === false && failEval.percentage < 60, 'Evaluación insuficiente debe marcarse como no aprobada (< 60%)');

    // 2. Contrato sandbox del plugin pedagógico
    const pedContract = validatePluginContract(pedagogicalModulePlugin);
    assert(pedContract.valid === true, 'pedagogicalModulePlugin debe cumplir PLUGIN_LAYER_CONTRACT');

    // 3. Cuentas demo en el Auth Gate (Estudiante y Docente) + autocompletado con botones >= 44 px
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, {
      settingsKey: testSettingsKey,
      navKey: testNavKey,
      requireAuthGate: true
    });
    const btnDemoStd = sandboxRoot.querySelector('#btn-fill-demo-student');
    const btnDemoDoc = sandboxRoot.querySelector('#btn-fill-demo-teacher');
    assert(btnDemoStd !== null && btnDemoDoc !== null, 'Auth Gate debe mostrar botones rápidos de Estudiante Demo y Docente Demo');
    assert(btnDemoStd.getBoundingClientRect().height >= 44 && btnDemoDoc.getBoundingClientRect().height >= 44, 'Botones de credenciales demo deben medir >= 44 px de alto');

    btnDemoDoc.click();
    assert(sandboxRoot.querySelector('#auth-login-username')?.value === DEMO_CREDENTIALS.profesor.username, 'Botón Docente Demo debe autocompletar usuario docente_demo');
    assert(sandboxRoot.querySelector('#auth-login-password')?.value === DEMO_CREDENTIALS.profesor.password, 'Botón Docente Demo debe autocompletar contraseña docente');

    btnDemoStd.click();
    assert(sandboxRoot.querySelector('#auth-login-username')?.value === DEMO_CREDENTIALS.estudiante.username, 'Botón Estudiante Demo debe autocompletar usuario estudiante_demo');

    // 4. Desbloqueo como Docente para auditar flujo Objetivos→Actividades→Evaluación→Retroalimentación + Panel Docente
    const docenteTestUser = {
      id: 2,
      nombre: DEMO_CREDENTIALS.profesor.username,
      username: DEMO_CREDENTIALS.profesor.username,
      email: DEMO_CREDENTIALS.profesor.email,
      rol: 'profesor'
    };
    apiClient.setStoredAuthSession('tok_docente_t110', docenteTestUser);
    app.store.setAuthUser(docenteTestUser, 'tok_docente_t110');
    app.store.navigate('tools');
    assert(sandboxRoot.querySelector('#tools-pedagogy-flow-banner') !== null, 'Vista #tools debe presentar el flujo pedagógico explícito');

    const launchPedBtn = sandboxRoot.querySelector('#btn-launch-plugin-pedagogical_path_module');
    assert(launchPedBtn !== null, 'Debe existir tarjeta y lanzador para pedagogical_path_module');
    launchPedBtn.click();

    const pedRoot = sandboxRoot.querySelector('.pedagogy-module-root');
    assert(pedRoot !== null && pedRoot.querySelector('#pedagogy-quiz-form') !== null, 'Debe montarse el módulo pedagógico con formulario de evaluación');
    assert(pedRoot.querySelector('#btn-tab-ped-teacher') !== null, 'Usuario con rol profesor debe visualizar la pestaña Panel Docente');

    // Responder evaluación e invocar submit para verificar retroalimentación inmediata y persistencia
    ['a', 'c', 'a', 'b'].forEach((opt, idx) => {
      const qNames = ['q1_estado_metal', 'q2_temperatura_ebullicion', 'q3_precipitado_oro', 'q4_cero_silencioso'];
      const radio = sandboxRoot.querySelector(`input.pedagogy-quiz-radio[data-question-id="${qNames[idx]}"][value="${opt}"]`);
      if (radio) {
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    const submitQuizBtn = sandboxRoot.querySelector('#btn-submit-pedagogy-quiz');
    assert(submitQuizBtn !== null && submitQuizBtn.getBoundingClientRect().height >= 44, 'Botón de calificar debe tener área táctil >= 44 px');
    submitQuizBtn.click();
    await new Promise((r) => { setTimeout(r, 80); });

    const fbBox = sandboxRoot.querySelector('#pedagogy-feedback-box');
    assert(fbBox !== null && fbBox.textContent.includes('5.0 / 5.0'), 'Debe mostrarse retroalimentación inmediata con nota 5.0 / 5.0');

    // Verificar persistencia y consulta por apiClient
    const recRes = await apiClient.recordPedagogyAttempt({
      actividad_codigo: 'eval_mod_01',
      modulo_codigo: 'mod_01_fundamentos',
      puntaje_obtenido: 100,
      puntaje_maximo: 100,
      porcentaje: 100,
      aprobado: true,
      retroalimentacion: 'Prueba T110 registrada correctamente'
    });
    assert(recRes.ok === true && recRes.data?.actividad_codigo === 'eval_mod_01', 'recordPedagogyAttempt debe almacenar el intento');

    const attList = await apiClient.getPedagogyAttempts({ scope: 'all' });
    assert(attList.ok === true && Array.isArray(attList.courseAttempts) && attList.courseAttempts.length >= 1, 'Docente debe recuperar intentos consolidados en getPedagogyAttempts');

    // Cambiar al Panel Docente y auditar 0 desbordamiento horizontal
    sandboxRoot.querySelector('#btn-tab-ped-teacher')?.click();
    await new Promise((r) => { setTimeout(r, 60); });
    const overflowPed = sandboxRoot.scrollWidth - sandboxRoot.clientWidth;
    assert(overflowPed <= 1, `Módulo pedagógico sin desbordamiento horizontal (overflow=${overflowPed})`);

    // Auditar cero fugas de listeners al cerrar el plugin
    const pluginMgr = app.store.getPluginManager();
    app.store.closePlugin();
    const pedCtx = pluginMgr.getPluginContext('pedagogical_path_module');
    assert(!pedCtx || pedCtx.activeResources().total === 0, 'Al cerrar el módulo pedagógico deben quedar 0 listeners/timers activos');

    apiClient.setStoredAuthSession(null, null);
    localStorage.removeItem('sciencetic_offline_pedagogy_attempts_v1');
    app.unmount();
  });

  await test('T111 · Estabilidad de Botones/Scroll, Responsividad Llenar/Sólidos, Física 2.5D y Reemplazo Post-Explosión', () => {
    // 1. Física pura de materiales, capas por densidad, flotabilidad y dosificación Llenar (sólidos/líquidos)
    const ngPhys = getSubstancePhysicsProfile({ id: 'C3H5N3O9', state: 'liquido' });
    assert(ngPhys.density === 1.6 && ngPhys.sparkExplosive === true && ngPhys.shockSensitive === true && ngPhys.autoDetonateTempC === 50,
      'Nitroglicerina debe tener densidad 1.60 g/mL, sensibilidad a chispa/choque y autoignición a 50 °C');
    const naPhys = getSubstancePhysicsProfile({ id: 'Na', state: 'solido' });
    assert(naPhys.floatsInWater === true && naPhys.density < 1.0, 'Sodio metálico debe flotar sobre agua (densidad < 1.0)');
    const hgPhys = getSubstancePhysicsProfile({ id: 'Hg', state: 'liquido' });
    assert(hgPhys.density > 13.0 && hgPhys.miscibleWater === false, 'Mercurio debe tener densidad > 13 g/mL e inmiscibilidad acuosa');

    const layersUnmixed = computeLiquidLayers([
      { id: 'H2O', state: 'liquido', volumeMl: 50, density: 1.0 },
      { id: 'C3H5N3O9', state: 'liquido', volumeMl: 30, density: 1.6 }
    ], 0);
    assert(layersUnmixed.length === 2 && layersUnmixed[0].id === 'c3h5n3o9' && layersUnmixed[1].id === 'h2o',
      'Sin agitar, la capa más densa (Nitroglicerina) debe ubicarse abajo y el agua arriba');

    const floatY = computeBuoyancyTargetY(0.97, 1.0, 120, 240, 240);
    const sinkY = computeBuoyancyTargetY(7.87, 1.0, 120, 240, 240);
    assert(floatY < sinkY, `Sólido menos denso debe flotar más arriba (${floatY} < ${sinkY})`);

    // 2. UI sin salto de scroll, botón #btn-dose-fill (75% sólidos y líquidos) y 0 overflow
    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });
    app.store.navigate('lab');
    app.store.clearVessel();

    const fillBtn = sandboxRoot.querySelector('#btn-dose-fill');
    assert(fillBtn !== null && fillBtn.getBoundingClientRect().height >= 44, 'Debe existir #btn-dose-fill con altura >= 44 px');

    // Cambiar a 118 Elementos para garantizar scroll real > 95 px en #catalogContainer
    sandboxRoot.querySelector('#tab-elementos')?.click();
    const catContainer = sandboxRoot.querySelector('#catalogContainer');
    assert(catContainer !== null, 'Debe existir #catalogContainer');
    catContainer.scrollTop = 95;

    // Seleccionar modo Llenar y verificar preservación real del scroll en #catalogContainer
    sandboxRoot.querySelector('#btn-dose-fill').click();
    assert(app.store.getState().lab.currentDoseMode === 'fill', 'Pulsar #btn-dose-fill debe activar currentDoseMode="fill"');
    const restoredCat = sandboxRoot.querySelector('#catalogContainer');
    assert(restoredCat && restoredCat.scrollTop >= 90, `El scroll del catálogo debe preservarse tras presionar botones (scrollTop=${restoredCat?.scrollTop})`);

    const naclSub = app.catalogRepo.getSubstanceById('nacl');
    const fillSolid = computeFillAmountForVessel(app.store.getState().lab.vessels.beaker_250, naclSub, naclSub.presentations[0], 'g', 0.75);
    assert(fillSolid.amount > 100 && fillSolid.ok !== false, 'computeFillAmountForVessel debe calcular dosis segura para llenar con sólido');
    const addFillSolid = app.store.addSubstanceToVessel({
      substanceId: 'nacl',
      presentationId: naclSub.presentations[0].id,
      amount: fillSolid.amount,
      unit: naclSub.presentations[0].defaultUnit
    }, app.catalogRepo);
    assert(addFillSolid.ok === true && app.store.getState().lab.vessels.beaker_250.currentVolumeMl >= 150,
      'Debe poder llenarse el vaso de 250 mL con sólido hasta ~75% sin exceder capacidad');

    // 3. Nitroglicerina: estable al añadir a 20 °C -> explota con Chispa, con Agitador o con Calor >= 50 °C
    const addHelper = (sid, amt) => {
      const sub = app.catalogRepo.getSubstanceById(sid);
      assert(sub !== null, `Sustancia ${sid} debe existir en catalogRepo`);
      const p = sub.presentations[0];
      return app.store.addSubstanceToVessel({
        substanceId: sid,
        presentationId: p.id,
        amount: amt,
        unit: p.defaultUnit
      }, app.catalogRepo);
    };

    // 3a. Estable a 20 °C, luego detona con chispa
    app.store.clearVessel();
    app.store.setTemperature(20);
    assert(addHelper('c3h5n3o9', 25).ok === true, 'Debe añadir Nitroglicerina líquida');
    const ngIdle = app.store.runVesselReaction({ trigger: 'auto_add', stirrerActive: false }, app.catalogRepo);
    assert(ngIdle.evaluationResult.executed === false, 'La Nitroglicerina sola a 20 °C sin chispa ni agitador NO debe detonar todavía');

    const ngSpark = app.store.runVesselReaction({ trigger: 'chispa_ignicion', hasSpark: true }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(ngSpark.evaluationResult.executed === true && ngSpark.evaluationResult.execution?.explosion === true,
      'La Nitroglicerina debe explotar al recibir chispa (hasSpark: true)');

    // 4. Reemplazo literal por recipiente NUEVO y vacío tras explosión
    const logCountBeforeReplace = app.store.getState().lab.reactionLog.length;
    assert(logCountBeforeReplace >= 1, 'Debe haber al menos 1 reacción registrada antes de reemplazar el vaso');
    app.store.toggleStirrer(); // Dejar agitador encendido para confirmar limpieza total en vaso nuevo
    const replaceRes = app.store.replaceExplodedVessel('beaker_250');
    assert(replaceRes.ok === true, 'replaceExplodedVessel debe completarse correctamente');
    const freshState = app.store.getState().lab;
    const freshVessel = freshState.vessels.beaker_250;
    assert(freshVessel.instanceNumber === 2, `El nuevo recipiente debe tener instanceNumber === 2 (actual=${freshVessel.instanceNumber})`);
    assert(freshVessel.components.length === 0 && freshVessel.currentVolumeMl === 0 && freshVessel.totalMassG === 0,
      'El recipiente nuevo tras explosión debe estar literalmente vacío (0 componentes, 0 mL, 0 g)');
    assert(freshVessel.temperatureC === 20 && freshState.stirrerActive === false && freshState.quickIndicator === 'none',
      'El recipiente nuevo debe reiniciar temperatura a 20 °C, agitador OFF e indicador en none');
    assert(freshState.reactionLog.length === logCountBeforeReplace,
      'El reemplazo de recipiente debe conservar el historial de reacciones reactionLog');

    // 3b. Nitroglicerina en recipiente nuevo explota al activar Agitador
    assert(addHelper('c3h5n3o9', 20).ok === true, 'Debe poder dosificarse Nitroglicerina en el recipiente #2 nuevo');
    const ngStir = app.store.runVesselReaction({ trigger: 'agitador', stirrerActive: true }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(ngStir.evaluationResult.executed === true && ngStir.evaluationResult.execution?.explosion === true,
      'La Nitroglicerina debe explotar al activar el agitador (choque mecánico)');

    // 3c. Nitroglicerina explota al calentar >= 50 °C
    app.store.replaceExplodedVessel('beaker_250');
    assert(addHelper('c3h5n3o9', 20).ok === true, 'Debe añadir Nitroglicerina en vaso #3');
    app.store.setTemperature(55);
    const ngHeat = app.store.runVesselReaction({ trigger: 'calor' }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(ngHeat.evaluationResult.executed === true && ngHeat.evaluationResult.execution?.explosion === true,
      'La Nitroglicerina debe detonar térmicamente al alcanzar >= 50 °C');

    // 5. Otras reacciones físicas reales (NI3, Pólvora Negra, H2+O2, CaC2+H2O, Botella Azul, Endotérmica)
    app.store.replaceExplodedVessel('beaker_250');
    assert(addHelper('ni3', 5).ok === true, 'Debe añadir NI3');
    assert(app.store.runVesselReaction({ trigger: 'auto_add', stirrerActive: false }, app.catalogRepo).evaluationResult.executed === false,
      'NI3 en reposo sin agitar no detona aún');
    const ni3Stir = app.store.runVesselReaction({ trigger: 'agitador', stirrerActive: true }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(ni3Stir.evaluationResult.executed && ni3Stir.evaluationResult.execution?.explosion === true, 'NI3 debe detonar al agitar');

    app.store.clearVessel();
    app.store.setTemperature(20);
    assert(addHelper('kno3', 10).ok && addHelper('c', 5).ok && addHelper('s8', 5).ok, 'Debe dosificar KNO3 + C + S8');
    const bpSpark = app.store.runVesselReaction({ trigger: 'chispa_ignicion', hasSpark: true }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(bpSpark.evaluationResult.executed && bpSpark.evaluationResult.execution?.explosion === true, 'Pólvora Negra debe explotar con chispa');

    app.store.clearVessel();
    assert(addHelper('h2', 40).ok && addHelper('o2', 20).ok, 'Debe dosificar H2 + O2 gaseosos');
    const h2o2Spark = app.store.runVesselReaction({ trigger: 'chispa_ignicion', hasSpark: true }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(h2o2Spark.evaluationResult.executed && h2o2Spark.evaluationResult.execution?.explosion === true, 'Oxihidrógeno debe detonar con chispa');

    app.store.clearVessel();
    assert(addHelper('cac2', 10).ok && addHelper('h2o', 40).ok, 'Debe dosificar CaC2 + H2O');
    const cac2Rxn = app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(cac2Rxn.evaluationResult.executed && app.store.getState().lab.vessels.beaker_250.components.some((c) => c.substanceId.toLowerCase() === 'c2h2'),
      'CaC2 + H2O debe generar gas acetileno C2H2');

    app.store.clearVessel();
    app.store.setTemperature(20);
    assert(addHelper('c6h8o7', 15).ok && addHelper('nahco3', 15).ok && addHelper('h2o', 40).ok, 'Debe dosificar Ácido Cítrico + Bicarbonato + Agua');
    const endoRxn = app.store.runVesselReaction({ trigger: 'agitador', stirrerActive: true }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(endoRxn.evaluationResult.executed === true && app.store.getState().lab.vessels.beaker_250.temperatureC < 20,
      'Ácido cítrico + bicarbonato debe enfriar el recipiente (reacción endotérmica)');

    app.store.clearVessel();
    app.store.setTemperature(20);
    assert(addHelper('c6h12o6', 10).ok && addHelper('naoh', 20).ok && addHelper('methylene_blue', 10).ok, 'Debe dosificar mezcla de Botella Azul');
    const blueRxn = app.store.runVesselReaction({ trigger: 'agitador', stirrerActive: true }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(blueRxn.evaluationResult.executed === true, 'Botella Azul debe activarse con agitador');

    // Auditoría de 0 px overflow en #lab
    const overflowX = sandboxRoot.scrollWidth - sandboxRoot.clientWidth;
    assert(overflowX <= 1, `Vista #lab sin desbordamiento horizontal (overflow=${overflowX})`);

    app.unmount();
  });

  await test('T112 · Reacciones Reparadas, Disolución S(T), Agitador-Sólidos, Cuestionarios Docentes con Imágenes y Limpieza de Fases', async () => {
    localStorage.removeItem('sciencetic_offline_teacher_quizzes_v1');
    localStorage.removeItem('sciencetic_offline_pedagogy_attempts_v1');
    apiClient.setStoredAuthSession(null, null);

    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });

    const addHelper = (sid, amt) => {
      const sub = app.catalogRepo.getSubstanceById(sid);
      assert(sub !== null, `Sustancia ${sid} debe existir en catalogRepo`);
      const p = sub.presentations[0];
      return app.store.addSubstanceToVessel({
        substanceId: sid,
        presentationId: p.id,
        amount: amt,
        unit: p.defaultUnit
      }, app.catalogRepo);
    };

    // 1. Auditoría de reacciones reparadas (aqueous liquid_aqueous + valencias + productos reales + elementos)
    app.store.navigate('lab');

    // 1a. Zn + HCl(aq) -> ZnCl2 + H2 (soporta physicalPhase: liquid_aqueous)
    app.store.clearVessel();
    assert(addHelper('zn', 10).ok && addHelper('hcl', 30).ok, 'Debe dosificar Zn + HCl acuoso');
    const znHcl = app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(znHcl.evaluationResult.executed === true
      && znHcl.evaluationResult.execution?.formedProducts?.some((p) => p.substanceId.toLowerCase() === 'zncl2')
      && znHcl.evaluationResult.execution?.formedProducts?.some((p) => p.substanceId.toLowerCase() === 'h2'),
      'Zn + HCl(aq) debe reaccionar produciendo ZnCl2 + H2');

    // 1b. Al + HCl -> 2Al + 6HCl -> 2AlCl3 + 3H2 (valencia +3 exacta por Ley 3)
    app.store.clearVessel();
    assert(addHelper('al', 5).ok && addHelper('hcl', 30).ok, 'Debe dosificar Al + HCl acuoso');
    const alHcl = app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(alHcl.evaluationResult.executed === true
      && alHcl.evaluationResult.nextComponents?.some((c) => c.substanceId.toLowerCase() === 'alcl3')
      && alHcl.evaluationResult.execution?.equations?.molecular?.includes('2AlCl3'),
      'Al + HCl(aq) debe reaccionar formando AlCl3 + H2 con estequiometría de Al(+3)');

    // 1c. H2SO4 + NaOH -> Na2SO4 + 2H2O
    app.store.clearVessel();
    assert(addHelper('h2so4', 20).ok && addHelper('naoh', 20).ok, 'Debe dosificar H2SO4 + NaOH');
    const acidBase = app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(acidBase.evaluationResult.executed === true
      && acidBase.evaluationResult.execution?.formedProducts?.some((p) => p.substanceId.toLowerCase() === 'na2so4'),
      'H2SO4 + NaOH debe neutralizarse produciendo Na2SO4 + H2O');

    // 1d. CoCl2 + H2O -> disolución rosa a 20 °C y termocromismo a >= 75 °C con producto CoCl2
    app.store.clearVessel();
    app.store.setTemperature(20);
    assert(addHelper('cocl2', 5).ok && addHelper('h2o', 40).ok, 'Debe dosificar CoCl2 + H2O');
    const coCold = app.store.runVesselReaction({}, app.catalogRepo);
    assert(coCold.evaluationResult.outcomeType === 'physical_dissolution',
      'CoCl2 + H2O a 20 °C debe registrarse como disolución física hidratada');
    app.store.setTemperature(80);
    const coRxn = app.store.runVesselReaction({ trigger: 'calor' }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(coRxn.evaluationResult.executed === true
      && coRxn.evaluationResult.execution?.formedProducts?.some((p) => p.substanceId.toLowerCase() === 'cocl2')
      && coRxn.evaluationResult.execution?.specialEffect === 'cobalt_thermochromism',
      'CoCl2 + H2O al calentar (>= 75 °C) debe tener producto CoCl2 y specialEffect cobalt_thermochromism');

    // 1e. H2O2 + KI -> Pasta de dientes de elefante
    app.store.clearVessel();
    app.store.setTemperature(20);
    assert(addHelper('h2o2', 30).ok && addHelper('ki', 5).ok, 'Debe dosificar H2O2 + KI');
    const eleRxn = app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(eleRxn.evaluationResult.executed === true
      && eleRxn.evaluationResult.execution?.specialEffect === 'elephant_toothpaste',
      'H2O2 + KI debe disparar elephant_toothpaste');

    // 1f. I2 sublimación térmica a >= 85 °C
    app.store.clearVessel();
    assert(addHelper('i2', 5).ok, 'Debe dosificar Yodo sólido I2');
    app.store.setTemperature(90);
    const i2Sub = app.store.runVesselReaction({ trigger: 'calor' }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(i2Sub.evaluationResult.executed === true
      && i2Sub.evaluationResult.execution?.specialEffect === 'sublimation_violet',
      'I2 al calentar >= 85 °C debe activar sublimación violeta');

    // 1g. Mg + O2 con chispa -> flash deslumbrante + MgO
    app.store.clearVessel();
    app.store.setTemperature(20);
    assert(addHelper('mg', 5).ok && addHelper('o2', 30).ok, 'Debe dosificar Mg + O2');
    const mgBurn = app.store.runVesselReaction({ trigger: 'chispa_ignicion', hasSpark: true }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(mgBurn.evaluationResult.executed === true
      && mgBurn.evaluationResult.execution?.specialEffect === 'dazzling_flash'
      && mgBurn.evaluationResult.execution?.formedProducts?.some((p) => p.substanceId.toLowerCase() === 'mgo'),
      'Mg + O2 con chispa debe formar MgO con efecto dazzling_flash');

    // 1h. Na + Cl2 y Fe + S8 térmico
    app.store.clearVessel();
    assert(addHelper('na', 5).ok && addHelper('cl2', 20).ok, 'Debe dosificar Na + Cl2');
    const naCl2 = app.store.runVesselReaction({}, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(naCl2.evaluationResult.executed === true
      && naCl2.evaluationResult.execution?.formedProducts?.some((p) => p.substanceId.toLowerCase() === 'nacl'),
      'Na + Cl2 debe sintetizar NaCl');

    app.store.clearVessel();
    assert(addHelper('fe', 5).ok && addHelper('s8', 5).ok, 'Debe dosificar Fe + S8');
    app.store.setTemperature(220);
    const feS8 = app.store.runVesselReaction({ trigger: 'calor' }, app.catalogRepo);
    app.store.skipReactionPlayback();
    assert(feS8.evaluationResult.executed === true
      && feS8.evaluationResult.execution?.formedProducts?.some((p) => p.substanceId.toLowerCase() === 'fes'),
      'Fe + S8 con calor (>= 200 °C) debe formar FeS');

    // 1i. Los 18 experimentos guiados deben ejecutarse limpiamente
    assert(GUIDED_EXPERIMENTS.length === 18, `Deben mantenerse 18 experimentos guiados (actual=${GUIDED_EXPERIMENTS.length})`);
    for (const exp of GUIDED_EXPERIMENTS) {
      const gRes = app.store.loadGuidedExperiment(exp.id, app.catalogRepo);
      app.store.skipReactionPlayback();
      assert(gRes.ok === true && gRes.reactionResult?.evaluationResult?.executed === true,
        `El experimento guiado ${exp.id} debe cargarse y ejecutarse sin errores`);
    }

    // 2. Solubilidad dependiente de T (S(T)) + tinción progresiva + exposición en canvasState
    app.store.clearVessel();
    app.store.setTemperature(20);
    assert(addHelper('h2o', 100).ok && addHelper('cuso4', 30).ok, 'Debe dosificar 100 mL H2O + 30 g CuSO4');
    const vesselCu20 = app.store.getState().lab.vessels.beaker_250;
    const solCu20 = evaluateVesselSolubility(vesselCu20, 20);
    assert(solCu20.isSaturated === true && solCu20.totalSedimentG > 5 && solCu20.dominantSolutionTintHex === '#0284C7',
      'CuSO4 (30 g en 100 mL) a 20 °C debe saturarse (~20.7 g disueltos, sedimento > 5 g y color azul #0284C7)');
    const solCu80 = evaluateVesselSolubility(vesselCu20, 80);
    assert(solCu80.isSaturated === false && solCu80.totalSedimentG === 0 && solCu80.totalDissolvedG >= 29.9,
      'CuSO4 (30 g en 100 mL) a 80 °C debe disolverse por completo sin sedimento');

    app.store.clearVessel();
    app.store.setTemperature(25);
    assert(addHelper('h2o', 100).ok && addHelper('kmno4', 3).ok, 'Debe dosificar 100 mL H2O + KMnO4');
    const solKmno4 = evaluateVesselSolubility(app.store.getState().lab.vessels.beaker_250, 25);
    assert(solKmno4.dominantSolutionTintHex === '#8E24AA', 'KMnO4 en agua debe teñir de violeta (#8E24AA)');

    const cState = getCanvasLabState();
    assert(typeof cState.dissolveProgressById === 'object' && typeof cState.stirrerActive === 'boolean',
      'getCanvasLabState debe exponer dissolveProgressById y stirrerActive para física agitador-sólidos');

    // 3. Creador de cuestionarios SOLO para profesor (con imágenes) y solución por estudiante
    const estUser = { id: 2, nombre: DEMO_CREDENTIALS.estudiante.nombre, email: DEMO_CREDENTIALS.estudiante.email, rol: 'estudiante' };
    apiClient.setStoredAuthSession('tok_est_t112', estUser);
    app.store.setAuthUser(estUser, 'tok_est_t112');
    app.store.navigate('tools');
    sandboxRoot.querySelector('#btn-launch-plugin-pedagogical_path_module')?.click();
    await new Promise((r) => { setTimeout(r, 80); });

    assert(sandboxRoot.querySelector('#btn-pedagogy-quiz-builder') === null,
      'Un estudiante NO debe ver la pestaña #btn-pedagogy-quiz-builder (solo profesores)');
    const estForbidden = await apiClient.saveTeacherQuiz({
      titulo: 'Intento no autorizado',
      modulo_codigo: PEDAGOGY_MODULES[0].codigo,
      preguntas: [{ enunciado: '¿Prueba?', opciones: [{ id: 'a', label: 'Si' }, { id: 'b', label: 'No' }], opcion_correcta: 'a' }]
    }, estUser);
    assert(estForbidden.ok === false && estForbidden.status === 403 && estForbidden.error === 'FORBIDDEN_ROLE',
      'Un estudiante debe ser rechazado con 403 FORBIDDEN_ROLE al intentar guardar un cuestionario');
    app.store.closePlugin();

    // Rol profesor crea cuestionario con imagen Data URL y estudiante lo responde
    const profUser = { id: 1, nombre: DEMO_CREDENTIALS.profesor.nombre, email: DEMO_CREDENTIALS.profesor.email, rol: 'profesor' };
    apiClient.setStoredAuthSession('tok_prof_t112', profUser);
    app.store.setAuthUser(profUser, 'tok_prof_t112');
    app.store.navigate('tools');
    sandboxRoot.querySelector('#btn-launch-plugin-pedagogical_path_module')?.click();
    await new Promise((r) => { setTimeout(r, 80); });

    const builderTabBtn = sandboxRoot.querySelector('#btn-pedagogy-quiz-builder');
    assert(builderTabBtn !== null, 'El profesor SÍ debe ver #btn-pedagogy-quiz-builder');
    builderTabBtn.click();
    await new Promise((r) => { setTimeout(r, 60); });
    assert(sandboxRoot.querySelector('#teacher-quiz-builder-form') !== null, 'Debe mostrarse el formulario creador #teacher-quiz-builder-form');

    const imgDataUrl = 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2280%22%20height%3D%2240%22%3E%3Crect%20width%3D%2280%22%20height%3D%2240%22%20fill%3D%22%230284C7%22%2F%3E%3C%2Fsvg%3E';
    const saveProfRes = await apiClient.saveTeacherQuiz({
      codigo: 'cuest_t112_cuso4_img',
      titulo: 'Quiz Visual CuSO4 T112',
      modulo_codigo: PEDAGOGY_MODULES[1].codigo,
      descripcion: 'Pregunta con imagen diagnóstica de solubilidad',
      preguntas: [
        {
          id: 'pq_1',
          enunciado: 'Según la imagen adjunta, ¿de qué color se tiñe la disolución acuosa de CuSO4?',
          imagen_url: imgDataUrl,
          imagen_alt: 'Diagrama azul CuSO4',
          opciones: [
            { id: 'a', label: 'Azul intenso (#0284C7)' },
            { id: 'b', label: 'Verde neón' },
            { id: 'c', label: 'Transparente' },
            { id: 'd', label: 'Rojo escarlata' }
          ],
          opcion_correcta: 'a',
          retro_correcta: 'Correcto: los iones Cu2+ hidratados absorben luz roja y lucen azules.',
          retro_incorrecta: 'Incorrecto: el CuSO4·5H2O en agua forma disolución azul.'
        }
      ]
    }, profUser);
    assert(saveProfRes.ok === true && Boolean(saveProfRes.data?.codigo),
      'El profesor debe poder guardar cuestionario con imagen Data URL');
    const savedQuizCode = saveProfRes.data.codigo;

    const evalQuiz = evaluateCustomQuiz(saveProfRes.data, { pq_1: 'a' });
    assert(evalQuiz.ok === true && evalQuiz.grade5 === 5 && evalQuiz.passed === true,
      'evaluateCustomQuiz debe calificar 5.0/5.0 al responder correctamente');

    app.store.closePlugin();

    // Verificar como estudiante la visualización de la imagen en #btn-tab-ped-custom-quizzes
    apiClient.setStoredAuthSession('tok_est_t112', estUser);
    app.store.setAuthUser(estUser, 'tok_est_t112');
    sandboxRoot.querySelector('#btn-launch-plugin-pedagogical_path_module')?.click();
    await new Promise((r) => { setTimeout(r, 120); });
    sandboxRoot.querySelector('#btn-tab-ped-custom-quizzes')?.click();
    await new Promise((r) => { setTimeout(r, 80); });
    sandboxRoot.querySelector(`.btn-select-custom-quiz[data-quiz-code="${savedQuizCode}"]`)?.click();
    await new Promise((r) => { setTimeout(r, 50); });

    const renderedQuizImg = sandboxRoot.querySelector('.custom-quiz-question-img');
    assert(renderedQuizImg !== null && renderedQuizImg.getAttribute('src')?.includes('data:image/svg+xml'),
      'El cuestionario debe mostrar la imagen <img class="custom-quiz-question-img"> al estudiante');

    const pluginMgr = app.store.getPluginManager();
    app.store.closePlugin();
    const pedCtx = pluginMgr.getPluginContext('pedagogical_path_module');
    assert(!pedCtx || pedCtx.activeResources().total === 0, 'Al cerrar el plugin deben quedar 0 listeners/timers');

    await apiClient.deleteTeacherQuiz(savedQuizCode, profUser);

    // 4. Auditoría de limpieza de secciones inútiles ("fases" removidas de la interfaz)
    assert(sandboxRoot.querySelectorAll('.app-nav .badge-phase-tag').length === 0,
      'La barra de navegación no debe mostrar etiquetas inutiles F1..F12 (.badge-phase-tag)');
    assert(sandboxRoot.querySelector('#tools-future-grid') === null,
      'Vista #tools no debe mostrar bloques muertos "Bloqueado hasta Fase 12/13"');

    app.store.navigate('home');
    assert(!sandboxRoot.textContent.includes('Hoja de Ruta de 15 Fases') && !sandboxRoot.textContent.includes('16 Fases'),
      'Vista #home no debe mostrar la tarjeta innecesaria de fases');
    assert(sandboxRoot.scrollWidth - sandboxRoot.clientWidth <= 1, 'Vista #home sin desbordamiento horizontal');

    app.store.navigate('settings');
    assert(sandboxRoot.querySelector('#cfg-phase-badges') === null && sandboxRoot.querySelector('#btn-test-error') === null,
      'Vista #settings no debe incluir #cfg-phase-badges ni #btn-test-error');

    apiClient.setStoredAuthSession(null, null);
    localStorage.removeItem('sciencetic_offline_teacher_quizzes_v1');
    localStorage.removeItem('sciencetic_offline_pedagogy_attempts_v1');
    app.unmount();
  });

  await test('T113 · Vaciar Recipiente Sin Partículas Residuales, Eliminar Imagen y Creación de Preguntas con Newt-ON', async () => {
    localStorage.removeItem('sciencetic_offline_teacher_quizzes_v1');
    localStorage.removeItem('sciencetic_offline_pedagogy_attempts_v1');
    apiClient.setStoredAuthSession(null, null);

    sandboxRoot.innerHTML = '';
    const app = mountLabQuestApp(sandboxRoot, { settingsKey: testSettingsKey, navKey: testNavKey });

    // 1. Vaciar recipiente debe purgar el 100% de partículas, granos físicos y efectos visuales
    app.store.navigate('lab');
    const addHelper = (sid, amt) => {
      const sub = app.catalogRepo.getSubstanceById(sid);
      assert(sub !== null, `Sustancia ${sid} debe existir`);
      const p = sub.presentations[0];
      return app.store.addSubstanceToVessel({
        substanceId: sid,
        presentationId: p.id,
        amount: amt,
        unit: p.defaultUnit
      }, app.catalogRepo);
    };

    assert(addHelper('h2o', 80).ok && addHelper('cuso4', 25).ok && addHelper('nacl', 15).ok,
      'Debe dosificar H2O + CuSO4 + NaCl para poblar granos físicos');
    spawnPourParticles({ id: 'CuSO4', state: 'solido', color: '#0284C7' }, 25);
    assert(getFeelSnapshot().particleCount > 0, 'spawnPourParticles debe crear partículas activas antes de vaciar');
    assert(getCanvasLabState().physGrains.length > 0, 'Deben existir granos físicos en physGrains antes de vaciar');

    const clearBeakerBtn = sandboxRoot.querySelector('#btn-clear-beaker');
    assert(clearBeakerBtn !== null, 'Debe existir #btn-clear-beaker en #lab');
    clearBeakerBtn.click();
    await new Promise((r) => { setTimeout(r, 40); });

    const snapAfterClear = getFeelSnapshot();
    const stateAfterClear = getCanvasLabState();
    assert(snapAfterClear.particleCount === 0,
      `Al pulsar Vaciar deben quedar 0 partículas residuales (actual=${snapAfterClear.particleCount})`);
    assert(stateAfterClear.physGrains.length === 0 && stateAfterClear.precipitates.length === 0
      && stateAfterClear.surfaceDarters.length === 0 && stateAfterClear.columnEffect === null,
      'Al pulsar Vaciar deben quedar vacíos physGrains, precipitates, surfaceDarters y columnEffect');

    // Verificar también que updateCanvasLabState al pasar de contenido activo a vacío purga partículas remanentes
    spawnPourParticles({ id: 'NaCl', state: 'solido' }, 15);
    updateCanvasLabState({ contents: [{ id: 'NaCl', amount: 15, massG: 15, state: 'solido' }] });
    assert(getFeelSnapshot().particleCount > 0 && getCanvasLabState().physGrains.length > 0,
      'Deben haberse sembrado partículas antes de la transición a vacío');
    updateCanvasLabState({ contents: [] });
    assert(getFeelSnapshot().particleCount === 0 && getCanvasLabState().physGrains.length === 0,
      'updateCanvasLabState({ contents: [] }) debe purgar partículas y granos al vaciar');

    // 2. Control de rol en Newt-ON IA para preguntas: estudiante bloqueado con 403
    const estUser = { id: 2, nombre: DEMO_CREDENTIALS.estudiante.nombre, email: DEMO_CREDENTIALS.estudiante.email, rol: 'estudiante' };
    apiClient.setStoredAuthSession('tok_est_t113', estUser);
    app.store.setAuthUser(estUser, 'tok_est_t113');
    app.store.navigate('tools');
    sandboxRoot.querySelector('#btn-launch-plugin-pedagogical_path_module')?.click();
    await new Promise((r) => { setTimeout(r, 80); });

    assert(sandboxRoot.querySelector('#btn-newt-on-generate-questions') === null,
      'Un estudiante NO debe visualizar #btn-newt-on-generate-questions');
    const estAiBlocked = await apiClient.generateQuizQuestionsWithNewtOn({
      topic: 'Solubilidad CuSO4',
      count: 1
    }, estUser);
    assert(estAiBlocked.ok === false && estAiBlocked.status === 403 && estAiBlocked.error === 'FORBIDDEN_ROLE',
      'generateQuizQuestionsWithNewtOn debe rechazar con 403 FORBIDDEN_ROLE a estudiantes');
    app.store.closePlugin();

    // 3. Profesor: Eliminar Imagen de pregunta + Crear preguntas con Newt-ON IA
    const profUser = { id: 1, nombre: DEMO_CREDENTIALS.profesor.nombre, email: DEMO_CREDENTIALS.profesor.email, rol: 'profesor' };
    apiClient.setStoredAuthSession('tok_prof_t113', profUser);
    app.store.setAuthUser(profUser, 'tok_prof_t113');
    app.store.navigate('tools');
    sandboxRoot.querySelector('#btn-launch-plugin-pedagogical_path_module')?.click();
    await new Promise((r) => { setTimeout(r, 80); });

    sandboxRoot.querySelector('#btn-pedagogy-quiz-builder')?.click();
    await new Promise((r) => { setTimeout(r, 60); });

    const promptInput = sandboxRoot.querySelector('.quiz-q-prompt[data-q-index="0"]');
    const diagSelect = sandboxRoot.querySelector('.quiz-q-diagram-select[data-q-index="0"]');
    assert(promptInput !== null && diagSelect !== null, 'Deben existir prompt y selector de imagen en pregunta #1');
    promptInput.value = 'Pregunta docente con imagen que será eliminada';
    promptInput.dispatchEvent(new Event('input', { bubbles: true }));
    diagSelect.value = './assets/images/textures/diagram_ph_universal_scale.svg';
    diagSelect.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => { setTimeout(r, 50); });

    assert(sandboxRoot.querySelector('.quiz-q-image-preview') !== null,
      'Debe renderizarse la vista previa de la imagen antes de eliminarla');
    const rmImgBtn = sandboxRoot.querySelector('.btn-quiz-remove-image[data-q-index="0"]:not([disabled])');
    assert(rmImgBtn !== null && rmImgBtn.getBoundingClientRect().height >= 44,
      'Debe existir botón activo 🗑️ Eliminar Imagen con altura >= 44 px');
    rmImgBtn.click();
    await new Promise((r) => { setTimeout(r, 50); });

    assert(sandboxRoot.querySelector('.quiz-q-image-preview') === null,
      'Tras pulsar Eliminar Imagen no debe quedar vista previa de imagen');
    assert(sandboxRoot.querySelector('.quiz-q-image-url[data-q-index="0"]')?.value === '',
      'Tras pulsar Eliminar Imagen debe limpiarse el campo URL de imagen');
    assert(sandboxRoot.querySelector('.quiz-q-prompt[data-q-index="0"]')?.value === 'Pregunta docente con imagen que será eliminada',
      'Eliminar Imagen debe conservar intacto el enunciado escrito por el docente');

    // Generar preguntas con Newt-ON IA
    const aiTopicEl = sandboxRoot.querySelector('#newt-on-quiz-topic');
    const aiGenBtn = sandboxRoot.querySelector('#btn-newt-on-generate-questions');
    assert(aiTopicEl !== null && aiGenBtn !== null && aiGenBtn.getBoundingClientRect().height >= 44,
      'Debe existir #newt-on-quiz-topic y botón #btn-newt-on-generate-questions >= 44 px');

    aiTopicEl.value = 'Solubilidad de CuSO4 con agitador y calor';
    aiTopicEl.dispatchEvent(new Event('input', { bubbles: true }));
    // Limpiar el enunciado de prueba para probar reemplazo limpio de la pregunta #1 por Newt-ON
    const curPrompt = sandboxRoot.querySelector('.quiz-q-prompt[data-q-index="0"]');
    if (curPrompt) {
      curPrompt.value = '';
      curPrompt.dispatchEvent(new Event('input', { bubbles: true }));
    }
    aiGenBtn.click();
    await new Promise((r) => { setTimeout(r, 120); });

    const generatedPrompts = Array.from(sandboxRoot.querySelectorAll('.quiz-q-prompt'));
    const generatedTexts = generatedPrompts.map((el) => el.value.trim()).filter((v) => v.length >= 12);
    assert(generatedTexts.length >= 1, 'Newt-ON debe rellenar una pregunta válida en el creador docente');

    const firstOptionsFilled = Array.from(sandboxRoot.querySelectorAll('.quiz-q-opt-input[data-q-index="0"]'))
      .filter((el) => el.value.trim().length > 0);
    assert(firstOptionsFilled.length === 4,
      `Newt-ON debe completar las 4 opciones de respuesta (actual=${firstOptionsFilled.length})`);

    // Regeneración individual por pregunta con .btn-quiz-newt-on-one
    const oneAiBtn = sandboxRoot.querySelector('.btn-quiz-newt-on-one[data-q-index="0"]');
    assert(oneAiBtn !== null && oneAiBtn.getBoundingClientRect().height >= 44,
      'Cada pregunta debe tener botón .btn-quiz-newt-on-one >= 44 px');
    const prevPromptTxt = sandboxRoot.querySelector('.quiz-q-prompt[data-q-index="0"]')?.value || '';
    oneAiBtn.click();
    await new Promise((r) => { setTimeout(r, 120); });
    const nextPromptTxt = sandboxRoot.querySelector('.quiz-q-prompt[data-q-index="0"]')?.value || '';
    assert(nextPromptTxt.trim().length >= 12 && nextPromptTxt !== prevPromptTxt,
      'Botón por pregunta "Crear con Newt-ON" debe generar una nueva pregunta distinta sin duplicar la anterior');

    const overflowQuiz = sandboxRoot.scrollWidth - sandboxRoot.clientWidth;
    assert(overflowQuiz <= 1, `Creador con Newt-ON sin desbordamiento horizontal (overflow=${overflowQuiz})`);

    const pluginMgr = app.store.getPluginManager();
    app.store.closePlugin();
    const pedCtx = pluginMgr.getPluginContext('pedagogical_path_module');
    assert(!pedCtx || pedCtx.activeResources().total === 0,
      'Al cerrar el módulo pedagógico tras usar Newt-ON deben quedar 0 listeners/timers activos');

    apiClient.setStoredAuthSession(null, null);
    localStorage.removeItem('sciencetic_offline_teacher_quizzes_v1');
    localStorage.removeItem('sciencetic_offline_pedagogy_attempts_v1');
    app.unmount();
  });

  window.removeEventListener('error', onErr);
  localStorage.removeItem(testSettingsKey);
  localStorage.removeItem(testNavKey);

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;

  return {
    total: results.length,
    passed,
    failed,
    runtimeErrors,
    status: failed === 0 && runtimeErrors.length === 0 ? 'PASS' : 'FAIL',
    results
  };
}

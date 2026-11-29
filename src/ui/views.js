import {
  renderPeriodicModalHtml,
  renderSynthModalHtml,
  renderExperimentsModalHtml,
  renderTypewriterLogModalHtml,
  renderReactionDetailAiModalHtml,
  renderRobotSpriteHtml,
  resolveTutorSpriteForState
} from './modals.js';
/**
 * LAB QUEST 2.5D — Route View Renderers
 * Capa: Vistas de Interfaz (Fases 1–4 Activas · Neo-Vintage Arcade Ink)
 */

import { CANONICAL_PALETTE } from '../config/defaults.js';
import {
  VALID_DOSING_UNITS,
  getCompatibleUnitsForPresentation
} from '../state/labModel.js';
import {
  formatQuantityForDisplay,
  buildQuantitativeBreakdown
} from '../chemistry/unitSystem.js';
import { getPhScaleGradientCss } from '../chemistry/index.js';
import { getInstrumentDefinition } from '../lab/index.js';
import { formatVirtualTime } from '../state/virtualClock.js';
import { renderStage25DMarkup } from '../visuals/stage25d.js';
import {
  renderHomeEmblemArt,
  renderCatalogEmptyShelfArt,
  renderToolIconArt,
  renderSavedLogbookArt,
  renderSubstanceVialArt
} from '../visuals/inkArt.js';
import { escapeHtml, renderBadge } from './components.js';
import {
  CURRENT_RULESET_VERSION,
  CURRENT_CATALOG_VERSION
} from '../storage/index.js';
import { MASTER_SUBSTANCES_200 } from '../chemistry/masterCatalogData.js';
import { ELEMENTS_LIST } from '../chemistry/elementsData.js';
import { customCompoundsStore } from '../chemistry/synthesizerEngine.js';
import { isAudioEnabled, isLabBgmPlaying } from '../lab/soundEffects.js';
import { getCanvasLabState } from '../visuals/labCanvasRenderer.js';

/**
 * Despacha el renderizado de la vista activa según `state.currentRoute`.
 */
export function renderActiveView(state, dict, catalogRepo = null, pluginManager = null) {
  switch (state.currentRoute) {
    case 'home':
      return renderHomeView(state, dict);
    case 'lab':
      return renderLabView(state, dict, catalogRepo);
    case 'catalog':
      return renderCatalogView(state, dict, catalogRepo);
    case 'tools':
      return renderToolsView(state, dict, pluginManager);
    case 'saved':
      return renderSavedView(state, dict);
    case 'help':
      return renderHelpView(state, dict);
    case 'settings':
      return renderSettingsView(state, dict);
    default:
      return renderHomeView(state, dict);
  }
}

function renderHomeView(state, dict) {
  const authUser = state.auth?.user || null;
  const roleLabel = authUser
    ? `${escapeHtml(authUser.nombre)} · ${escapeHtml(String(authUser.rol || 'estudiante').toUpperCase())}`
    : 'Sesión local activa';

  return `
    <section class="grid-2col" data-view="home">
      <article class="ink-card">
        <h2>${escapeHtml(dict.home.welcomeTitle)}</h2>
        <p style="margin-bottom:0.85rem;">${escapeHtml(dict.home.welcomeDesc)}</p>

        <div class="ink-illustration-box">
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:0.75rem; width:100%; margin-bottom:0.4rem;">
            <img src="./assets/images/branding/logo_sciencetic_primary.svg" alt="Logotipo Principal ScienceTIC" style="max-width:210px; width:100%; height:auto;" />
            <img src="./assets/images/branding/banner_arcade_retro_screen.png" alt="Pantalla Retro Arcade ScienceTIC" style="max-width:170px; width:100%; height:auto; border:2px solid var(--ink-black); border-radius:4px;" />
          </div>
          ${renderHomeEmblemArt()}
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:0.75rem; margin-bottom:1.25rem;">
          <button type="button" class="btn btn-primary" data-nav-route="lab">
            ${escapeHtml(dict.home.ctaOpenLab)}
          </button>
          <button type="button" class="btn btn-arcade" data-nav-route="catalog">
            ${escapeHtml(dict.nav.catalog)}
          </button>
          <button type="button" class="btn btn-arcade" data-nav-route="settings">
            ${escapeHtml(dict.home.ctaOpenSettings)}
          </button>
          <button type="button" class="btn btn-arcade" data-nav-route="help">
            ${escapeHtml(dict.home.ctaOpenHelp)}
          </button>
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="session-note-input">${escapeHtml(dict.home.scratchpadLabel)}</label>
          <input
            id="session-note-input"
            type="text"
            class="form-input"
            maxlength="280"
            value="${escapeHtml(state.session.researcherNote)}"
            placeholder="${escapeHtml(dict.home.scratchpadPlaceholder)}"
          />
          <span class="form-hint">${escapeHtml(dict.home.sessionNoticeDesc)}</span>
        </div>
      </article>

      <article class="arcade-card">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.45rem; margin-bottom:0.5rem;">
          <h2 class="arcade-glitch-title" style="margin:0;">🚀 Accesos Rápidos del Laboratorio</h2>
          <span class="badge badge-confirmed">${roleLabel}</span>
        </div>
        <p style="margin-bottom:0.85rem;">Explora las reacciones químicas 2.5D, consulta las propiedades del catálogo, resuelve los cuestionarios evaluativos y guarda tus prácticas en la bitácora.</p>
        <div style="display:flex; flex-direction:column; gap:0.55rem;">
          <button type="button" class="btn btn-primary" data-nav-route="lab" style="min-height:46px; width:100%; justify-content:flex-start; text-align:left; font-weight:800;">
            🧪 Mesa de Laboratorio 2.5D · 18 Experimentos Guiados y Agitador S(T)
          </button>
          <button type="button" class="btn btn-arcade" data-nav-route="tools" style="min-height:46px; width:100%; justify-content:flex-start; text-align:left; font-weight:800;">
            🎓 Ruta Pedagógica, Cuestionarios y Minijuegos Interactivos
          </button>
          <button type="button" class="btn btn-arcade" data-nav-route="catalog" style="min-height:46px; width:100%; justify-content:flex-start; text-align:left; font-weight:800;">
            📚 Catálogo Químico · ${MASTER_SUBSTANCES_200.length} Sustancias y ${ELEMENTS_LIST.length} Elementos
          </button>
          <button type="button" class="btn btn-arcade" data-nav-route="saved" style="min-height:46px; width:100%; justify-content:flex-start; text-align:left; font-weight:800;">
            💾 Bitácora y Experimentos Guardados (${(state.savedExperiments?.list || []).length})
          </button>
        </div>
      </article>
    </section>
  `;
}

function renderLabView(state, dict, catalogRepo) {
  const lang = state.settings.language === 'en' ? 'en' : 'es';
  const lab = state.lab;
  const activeInstrumentId = lab.activeInstrumentId || null;
  const vesselsList = Object.values(lab.vessels);
  const activeVessel = lab.vessels[lab.activeVesselId] || vesselsList[0];

  const allSubstances = catalogRepo ? catalogRepo.getAllSubstances() : [];
  const selectedSubstance = catalogRepo
    ? (catalogRepo.getSubstanceById(lab.dosingDraft.substanceId) || allSubstances[0] || null)
    : null;
  const presentations = selectedSubstance ? selectedSubstance.presentations : [];
  const selectedPresentation = presentations.find((p) => p.id === lab.dosingDraft.presentationId)
    || presentations[0]
    || null;
  const compatibleUnits = getCompatibleUnitsForPresentation(selectedPresentation, selectedSubstance);

  const stageMarkup = renderStage25DMarkup({
    parallaxOffset: state.labPreview.parallaxOffset,
    rimLight: state.labPreview.rimLight,
    lab,
    dict,
    settings: state.settings
  });

  // Botones de selección de recipiente activo
  const vesselSelectorButtonsHtml = vesselsList.map((v) => {
    const isActive = v.id === activeVessel.id;
    const shortName = lang === 'en' ? v.shortEn : v.shortEs;
    return `
      <button
        type="button"
        class="btn ${isActive ? 'btn-primary' : 'btn-arcade'}"
        id="btn-select-vessel-${escapeHtml(v.id)}"
        data-select-vessel="${escapeHtml(v.id)}"
        aria-pressed="${isActive ? 'true' : 'false'}"
        style="flex:1; min-width:110px; justify-content:space-between;"
      >
        <span>${escapeHtml(shortName)}</span>
        <span class="formula-pill">${v.currentVolumeMl}/${v.maxCapacityMl}mL</span>
      </button>
    `;
  }).join('');

  // Opciones de sustancias del catálogo
  const substanceOptionsHtml = allSubstances.map((rec) => {
    const isSelected = selectedSubstance && selectedSubstance.id === rec.id;
    const localName = rec.names[lang] || rec.names.es;
    const formulaTag = rec.formula || (lang === 'en' ? 'Mixture' : 'Mezcla');
    return `
      <option value="${escapeHtml(rec.id)}" ${isSelected ? 'selected' : ''}>
        ${escapeHtml(localName)} (${escapeHtml(formulaTag)})
      </option>
    `;
  }).join('');

  // Opciones de presentaciones físicas para la sustancia elegida
  const presentationOptionsHtml = presentations.map((pres) => {
    const isSelected = selectedPresentation && selectedPresentation.id === pres.id;
    const presLabel = lang === 'en' ? pres.labelEn : pres.labelEs;
    return `
      <option value="${escapeHtml(pres.id)}" ${isSelected ? 'selected' : ''}>
        ${escapeHtml(presLabel)} [${escapeHtml(pres.defaultUnit)}]
      </option>
    `;
  }).join('');

  // Opciones de unidades físicas
  const unitOptionsHtml = VALID_DOSING_UNITS.map((unitKey) => {
    const isSelected = lab.dosingDraft.unit === unitKey;
    const unitDesc = dict.lab.unitNames[unitKey] || unitKey;
    return `
      <option value="${escapeHtml(unitKey)}" ${isSelected ? 'selected' : ''}>
        ${escapeHtml(unitDesc)}
      </option>
    `;
  }).join('');

  // Lista de componentes actuales en el recipiente activo
  const componentsHtml = activeVessel.components.length > 0
    ? activeVessel.components.map((comp) => {
        const compName = lang === 'en' ? comp.nameEn : comp.nameEs;
        const presLabel = lang === 'en' ? comp.presentationLabelEn : comp.presentationLabelEs;
        const phaseLabel = dict.lab.phaseStates[comp.physicalPhase] || comp.physicalPhase;
        const hasConc = comp.concentration && comp.concentration.value !== null && comp.concentration.value !== undefined;
        const concBadge = hasConc
          ? `<span class="formula-pill">${escapeHtml(String(comp.concentration.value))} ${escapeHtml(comp.concentration.unit || '')}</span>`
          : '';
        const compMoles = typeof comp.moles === 'number'
          ? formatQuantityForDisplay(comp.moles, 'mol')
          : null;
        const provenanceLabel = dict.lab.provenanceLabels?.[comp.provenance || 'calculated'] || comp.provenance || 'CALCULADO';
        const provenanceBadgeClass = comp.provenance === 'approximated'
          ? 'badge-verify'
          : (comp.provenance === 'input' ? 'badge-phase-active' : 'badge-confirmed');

        return `
          <li
            class="feature-item"
            data-vessel-component="${escapeHtml(comp.substanceId)}"
            data-component-presentation="${escapeHtml(comp.presentationId)}"
            data-component-volume="${comp.occupiedVolumeMl}"
            data-component-mass="${comp.addedMassG}"
            data-component-moles="${comp.moles ?? ''}"
            data-provenance="${escapeHtml(comp.provenance || 'calculated')}"
            data-component-proportion="${comp.proportionPercent}"
          >
            <div style="min-width:0; flex:1;">
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.35rem;">
                <strong>${escapeHtml(compName)}</strong>
                <span class="formula-pill">${escapeHtml(comp.formula)}</span>
                ${concBadge}
                <span class="badge ${provenanceBadgeClass}" data-provenance="${escapeHtml(comp.provenance || 'calculated')}" style="font-size:0.68rem; padding:0.1rem 0.35rem;">
                  ${escapeHtml(provenanceLabel)}
                </span>
              </div>
              <div style="font-size:var(--text-xs); color:var(--text-muted-on-paper);">
                ${escapeHtml(presLabel)} · ${escapeHtml(phaseLabel)}
              </div>
            </div>
            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.35rem;">
              <span class="formula-pill">${formatQuantityForDisplay(comp.occupiedVolumeMl, 'mL')} · ${formatQuantityForDisplay(comp.addedMassG, 'g')}${compMoles ? ` · ${compMoles}` : ''}</span>
              <span class="badge badge-phase-active">${comp.proportionPercent}%</span>
            </div>
          </li>
        `;
      }).join('')
    : `
      <li class="feature-item" id="lab-vessel-empty-state">
        <span>${escapeHtml(dict.lab.componentsEmpty)}</span>
      </li>
    `;

  // Historial cronológico de adiciones
  const additionsHistoryHtml = lab.additions.length > 0
    ? [...lab.additions].reverse().map((item) => {
        const subName = lang === 'en' ? item.nameEn : item.nameEs;
        const vesselShort = lang === 'en' ? item.vesselLabelEn : item.vesselLabelEs;
        const provenanceLabel = dict.lab.provenanceLabels?.[item.provenance || 'calculated'] || item.provenance || 'CALCULADO';
        const provenanceBadgeClass = item.provenance === 'approximated'
          ? 'badge-verify'
          : (item.provenance === 'input' ? 'badge-phase-active' : 'badge-confirmed');
        return `
          <li
            class="feature-item"
            data-addition-step="${item.stepNumber}"
            data-addition-substance="${escapeHtml(item.substanceId)}"
            data-addition-vessel="${escapeHtml(item.vesselId)}"
            data-provenance="${escapeHtml(item.provenance || 'calculated')}"
          >
            <div style="min-width:0; flex:1;">
              <strong>#${item.stepNumber} · [${escapeHtml(vesselShort)}]</strong>
              <span> + ${formatQuantityForDisplay(item.amount, item.unit)} ${escapeHtml(subName)}</span>
              <span class="formula-pill">${escapeHtml(item.formula)}</span>
              ${item.moles !== null && item.moles !== undefined ? `<span class="formula-pill">${formatQuantityForDisplay(item.moles, 'mol')}</span>` : ''}
              <span class="badge ${provenanceBadgeClass}" data-provenance="${escapeHtml(item.provenance || 'calculated')}" style="font-size:0.65rem; padding:0.05rem 0.3rem;">
                ${escapeHtml(provenanceLabel)}
              </span>
            </div>
            <span class="formula-pill">→ ${formatQuantityForDisplay(item.resultingVesselVolumeMl, 'mL')}</span>
          </li>
        `;
      }).join('')
    : `
      <li class="feature-item" id="lab-history-empty-state">
        <span>${escapeHtml(dict.lab.historyEmpty)}</span>
      </li>
    `;

  // Bitácora reciente de acciones (últimas 5)
  const actionLogHtml = [...lab.actionHistory]
    .slice(-5)
    .reverse()
    .map((act) => {
      const msg = lang === 'en' ? act.summaryEn : act.summaryEs;
      return `
        <li class="feature-item" data-action-type="${escapeHtml(act.actionType)}" style="font-size:var(--text-xs);">
          <span>${escapeHtml(msg)}</span>
        </li>
      `;
    })
    .join('');

  const resultSummaryText = lang === 'en' ? lab.result.summaryEn : lab.result.summaryEs;

  const tempTarget = activeVessel.temperatureC ?? activeVessel.temperature?.targetCelsius ?? 20.0;
  const tempMeasured = activeVessel.measuredTempC ?? activeVessel.temperature?.measuredCelsius ?? 20.0;
  const isBoiling = activeVessel.thermalState?.isBoiling ?? activeVessel.temperature?.isBoiling ?? false;
  const isFreezing = activeVessel.thermalState?.isFrozen ?? activeVessel.temperature?.isFreezing ?? false;
  const phState = activeVessel.ph || activeVessel.phState || { status: 'not_applicable', value: null, hIonMolarity: null, ohIonMolarity: null };
  const phVal = phState.value ?? phState.ph ?? null;
  const phHPlus = phState.hIonMolarity ?? phState.hPlusMolar ?? null;
  const phOHMinus = phState.ohIonMolarity ?? phState.ohMinusMolar ?? null;
  const solubilityState = activeVessel.solubilityState || { totalDissolvedG: 0, totalSedimentG: 0, isSaturated: false, solutes: [] };
  const indicatorAppearance = activeVessel.indicatorAppearance || { activeIndicator: null, colorHex: '#FFFFFF' };
  const activeInd = indicatorAppearance.activeIndicator;
  const hasInd = Boolean(activeInd || indicatorAppearance.hasIndicator);
  const indId = activeInd?.id || indicatorAppearance.indicatorId || '';
  const indDesc = activeInd ? (lang === 'en' ? activeInd.nameEn : activeInd.nameEs) : (lang === 'en' ? indicatorAppearance.descriptionEn : indicatorAppearance.descriptionEs);
  const clockSpeed = lab.virtualClock?.speedMultiplier ?? 1.0;
  const clockFormatted = lab.virtualClock ? (lab.virtualClock.formattedTime || formatVirtualTime(lab.virtualClock.virtualTimeSeconds)) : '00:00.0 s';

  const playback = lab.reactionPlayback || {
    state: 'idle',
    progress: 1.0,
    visualEvents: null
  };
  const playbackState = playback.state;
  const progressPercent = Math.round((playback.progress ?? 1.0) * 100);
  const visualEvents = playback.visualEvents;

  const playbackBarHtml = playbackState !== 'idle'
    ? `
      <div class="reaction-playback-bar" id="lab-reaction-playback" data-playback-state="${escapeHtml(playbackState)}" aria-hidden="true" style="position:fixed; top:0; left:0; width:320px; opacity:0; pointer-events:none; z-index:-999; border:2px solid var(--ink-black); background:var(--arcade-night, #1F1147); color:var(--paper-cream, #F4EFE6); padding:0.65rem; margin-bottom:0.75rem; border-radius:4px; box-shadow:3px 3px 0 var(--ink-black);">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.35rem;">
          <strong style="font-size:var(--text-xs); text-transform:uppercase; color:var(--neon-cyan, #00F0FF); letter-spacing:0.04em;">
            ${escapeHtml(dict.lab.playbackTitle || 'Línea de Tiempo de Reproducción Visual:')}
          </strong>
          <span class="badge ${playbackState === 'completed' ? 'badge-confirmed' : (playbackState === 'running' ? 'badge-active' : 'badge-verify')}" id="playback-status-badge" data-playback-status="${escapeHtml(playbackState)}">
            ${escapeHtml(dict.lab.playbackStates?.[playbackState] || playbackState)}
          </span>
        </div>

        <div class="playback-track" style="height:14px; background:var(--arcade-void, #12092B); border:2px solid var(--ink-black); border-radius:3px; overflow:hidden; position:relative; margin-bottom:0.3rem;">
          <div class="playback-fill" id="playback-progress-fill" style="width:${progressPercent}%; height:100%; background:linear-gradient(90deg, var(--neon-cyan, #00F0FF), var(--neon-magenta, #FF1E8E)); transition: width 0.08s linear;"></div>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:var(--text-xs); margin-bottom:0.5rem; font-family:monospace;">
          <span>0%</span>
          <span id="playback-progress-text" style="font-weight:700; color:var(--neon-yellow, #FFEE00); font-size:var(--text-sm);">${progressPercent}%</span>
          <span>100%</span>
        </div>

        <!-- Controles de reproducción interactivos (Área táctil >= 44x44 px) -->
        <div class="playback-controls" style="display:flex; flex-wrap:wrap; gap:0.45rem;">
          <button
            type="button"
            class="btn ${playbackState === 'paused' ? 'btn-primary' : 'btn-arcade'}"
            id="btn-reaction-pause"
            data-action="reaction-pause"
            style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
            ${playbackState === 'completed' || playbackState === 'cancelled' ? 'disabled' : ''}
          >
            ${playbackState === 'paused' ? (dict.lab.btnResume || '▶ Reanudar') : (dict.lab.btnPause || '❚❚ Pausar')}
          </button>
          <button
            type="button"
            class="btn btn-arcade"
            id="btn-reaction-skip"
            data-action="reaction-skip"
            style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
            ${playbackState === 'completed' ? 'disabled' : ''}
          >
            ${escapeHtml(dict.lab.btnSkip || '⏭ Finalizar')}
          </button>
          <button
            type="button"
            class="btn btn-danger"
            id="btn-reaction-cancel"
            data-action="reaction-cancel"
            style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
            ${playbackState === 'cancelled' || playbackState === 'completed' ? 'disabled' : ''}
          >
            ${escapeHtml(dict.lab.btnCancel || '✕ Cancelar')}
          </button>
        </div>
      </div>
    `
    : '';

  const reactionSectionHtml = lab.result && lab.result.outcomeType
    ? `
      ${playbackBarHtml}
      <div
        class="reaction-result-box"
        id="lab-reaction-details"
        data-outcome-type="${escapeHtml(lab.result.outcomeType)}"
        data-playback-state="${escapeHtml(playbackState)}"
        style="border:2px solid var(--ink-black); background:var(--comic-cream, #FFFDF8); padding:0.7rem; margin-bottom:0.85rem; border-radius:3px; box-shadow:3px 3px 0 var(--ink-black);"
      >
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.4rem;">
          <strong style="font-size:var(--text-xs); text-transform:uppercase; letter-spacing:0.04em;">
            ${escapeHtml(dict.lab.reactionSectionTitle || 'Panel Educativo de Reacción:')}
          </strong>
          <span class="badge ${lab.result.executed ? 'badge-confirmed' : 'badge-verify'}" id="lab-reaction-outcome-badge">
            ${escapeHtml(lab.result.outcomeType)}
          </span>
        </div>

        ${lab.result.equations?.molecular ? `
          <div style="margin-bottom:0.35rem;">
            <span style="font-size:var(--text-xs); font-weight:700;">${escapeHtml(dict.lab.equationLabel || 'Ecuación Molecular:')}</span>
            <div class="formula-pill" id="lab-reaction-eq-molecular" style="font-size:var(--text-xs); margin-top:0.15rem; word-break:break-word;">
              ${escapeHtml(lab.result.equations.molecular)}
            </div>
          </div>
        ` : ''}

        ${lab.result.equations?.netIonic ? `
          <div style="margin-bottom:0.35rem;">
            <span style="font-size:var(--text-xs); font-weight:700;">${escapeHtml(dict.lab.netIonicLabel || 'Iónica Neta:')}</span>
            <div class="formula-pill" id="lab-reaction-eq-net-ionic" style="font-size:var(--text-xs); margin-top:0.15rem; word-break:break-word;">
              ${escapeHtml(lab.result.equations.netIonic)}
            </div>
          </div>
        ` : ''}

        ${lab.result.limitingReactant ? `
          <div style="font-size:var(--text-xs); margin-bottom:0.3rem;">
            <strong>${escapeHtml(dict.lab.limitingReactantLabel || 'Reactivo Limitante:')}</strong>
            <span id="lab-limiting-reactant-val" class="formula-pill">${escapeHtml(lab.result.limitingReactant.formula)} (${escapeHtml(lab.result.limitingReactant.substanceId)}) · ${lab.result.limitingReactant.initialMoles} mol</span>
          </div>
        ` : ''}

        ${Array.isArray(lab.result.formedProducts) && lab.result.formedProducts.length > 0 ? `
          <div style="font-size:var(--text-xs); margin-bottom:0.3rem;">
            <strong>${escapeHtml(dict.lab.productsLabel || 'Productos Formados:')}</strong>
            <div id="lab-formed-products-val" style="display:flex; flex-wrap:wrap; gap:0.25rem; margin-top:0.15rem;">
              ${lab.result.formedProducts.map((p) => `<span class="formula-pill">${escapeHtml(p.formula)} (${p.formedMassG} g · ${p.formedMoles} mol)</span>`).join('')}
            </div>
          </div>
        ` : ''}

        ${lab.result.massConservationAudit ? `
          <div style="font-size:var(--text-xs); margin-bottom:0.3rem; color: ${lab.result.massConservationAudit.massConserved ? 'var(--comic-green, green)' : 'var(--comic-red, red)'};">
            <strong>${escapeHtml(dict.lab.massConservationLabel || 'Balance de Masa:')}</strong>
            <span id="lab-mass-conservation-val">${lab.result.massConservationAudit.totalReactantsMassConsumedG} g → ${lab.result.massConservationAudit.totalProductsFormedMassG} g (Δ = ${lab.result.massConservationAudit.massDeltaG} g · ${lab.result.massConservationAudit.massConserved ? 'OK (CONSERVACIÓN ESTRICTA)' : 'ERROR'})</span>
          </div>
        ` : ''}

        <!-- Sensores y Observables Cualitativos -->
        <div style="margin-top:0.4rem; border-top:1px dashed var(--ink-black); padding-top:0.35rem;">
          <strong style="font-size:var(--text-xs);">${escapeHtml(dict.lab.observablesLabel || 'Señales Observables:')}</strong>
          <ul id="lab-observables-list" style="padding-left:1.1rem; margin:0.2rem 0; font-size:var(--text-xs);">
            ${Array.isArray(lab.result.observables) && lab.result.observables.length > 0
              ? lab.result.observables.map((obs) => `<li>${escapeHtml(lang === 'en' ? obs.descriptionEn : obs.descriptionEs)}</li>`).join('')
              : `<li>${escapeHtml(dict.lab.noChangeExplanation || 'Sin señales macroscópicas detectables en el líquido.')}</li>`
            }
          </ul>
        </div>

        <!-- Indicadores de Sensores HUD (Térmico, pH, Precipitado, Gas o Sin Cambio) -->
        <div class="reaction-sensors-hud" style="display:flex; flex-wrap:wrap; gap:0.3rem; margin-top:0.35rem;">
          ${visualEvents?.thermal?.active ? `
            <span class="formula-pill" id="lab-sensor-thermal-note" style="border:1.5px solid #FF6B00; background:#FFF3E8;">
              ♨ ${escapeHtml(visualEvents.thermal.labelEs)}
            </span>
          ` : ''}
          ${visualEvents?.phShift?.active ? `
            <span class="formula-pill" id="lab-sensor-ph-note" style="border:1.5px solid #FF1E8E; background:#FDEAF4;">
              🧪 ${escapeHtml(visualEvents.phShift.labelEs)}
            </span>
          ` : ''}
          ${visualEvents?.precipitate?.active ? `
            <span class="formula-pill" id="lab-sensor-precipitate-note" style="border:1.5px solid #00F0FF; background:#EAFBFF;">
              ❄ ${escapeHtml(visualEvents.precipitate.description)}
            </span>
          ` : ''}
          ${visualEvents?.effervescence?.active ? `
            <span class="formula-pill" id="lab-sensor-gas-note" style="border:1.5px solid #00F0FF; background:#EAFBFF;">
              🫧 ${escapeHtml(visualEvents.effervescence.description)}
            </span>
          ` : ''}
          ${visualEvents && !visualEvents.hasVisibleChange ? `
            <span class="formula-pill" id="lab-no-visible-change-note" style="border:1.5px solid #F5D033; background:#FFFBE6;">
              👁 ${escapeHtml(visualEvents.noChangeReasonEs)}
            </span>
          ` : ''}
        </div>

        <!-- Descargo de responsabilidad honesto / educativo -->
        <div id="lab-reaction-disclaimer" style="font-size:0.68rem; color:var(--text-muted-on-paper); margin-top:0.45rem; border-top:1px dotted var(--ink-black); padding-top:0.3rem; font-style:italic;">
          ${escapeHtml(dict.lab.visualDisclaimer || 'Nota didáctica: Las partículas, turbidez y burbujas son representaciones visuales cualitativas, no mediciones analíticas.')}
        </div>
      </div>
    `
    : '';

  const breakdown = buildQuantitativeBreakdown(activeVessel, lab.result, catalogRepo);
  const breakdownHtml = `
    <section
      class="breakdown-panel"
      id="lab-quantitative-breakdown"
      data-has-data="${breakdown.hasData}"
      style="border:2px solid var(--ink-black); background:var(--paper-cream, #F4EFE6); padding:0.65rem; margin-bottom:0.85rem; border-radius:3px; box-shadow:3px 3px 0 var(--ink-black);"
    >
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.4rem;">
        <strong style="font-size:var(--text-xs); text-transform:uppercase; letter-spacing:0.04em;">
          📊 ${escapeHtml(dict.lab.breakdownTitle || 'Desglose Cuantitativo y Trazabilidad:')}
        </strong>
        <span class="badge badge-confirmed" id="lab-quantitative-active-badge">
          ESTEQUIOMETRÍA
        </span>
      </div>

      ${breakdown.hasData ? `
        <!-- Desglose paso a paso de adiciones dosificadas -->
        <div style="display:flex; flex-direction:column; gap:0.45rem; margin-bottom:0.45rem;">
          ${breakdown.additionsBreakdown.map((item) => `
            <div
              class="breakdown-step-box"
              data-step="${item.step}"
              data-provenance="${escapeHtml(item.provenance)}"
              style="border:1px solid var(--ink-black); background:var(--comic-cream, #FFFDF8); padding:0.4rem 0.5rem; border-radius:2px;"
            >
              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.35rem; margin-bottom:0.2rem;">
                <strong style="font-size:var(--text-xs);">#${item.step} · ${escapeHtml(item.name)} (${item.inputQuantity})</strong>
                <span class="badge ${item.provenance === 'approximated' ? 'badge-verify' : (item.provenance === 'input' ? 'badge-phase-active' : 'badge-confirmed')}" data-provenance="${escapeHtml(item.provenance)}" style="font-size:0.65rem;">
                  ${escapeHtml(dict.lab.provenanceLabels?.[item.provenance] || item.provenance)}
                </span>
              </div>
              <div style="font-size:var(--text-xs); margin-bottom:0.2rem; color:var(--text-muted-on-paper);">
                <strong>Magnitudes base:</strong> ${escapeHtml(item.baseQuantity)} · <strong>Cantidad de sustancia:</strong> ${escapeHtml(item.molesInfo)}
              </div>
              <ul style="margin:0; padding-left:1.1rem; font-size:0.75rem; font-family:monospace; line-height:1.35;">
                ${item.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}
              </ul>
            </div>
          `).join('')}
        </div>

        ${breakdown.stoichiometryBreakdown ? `
          <!-- Desglose de estequiometría de reacción evaluada -->
          <div
            class="breakdown-stoichiometry-box"
            id="lab-stoichiometry-breakdown-details"
            style="border:1.5px solid var(--neon-magenta, #FF1E8E); background:#FFF5FA; padding:0.45rem; border-radius:2px; font-size:var(--text-xs);"
          >
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.35rem; margin-bottom:0.25rem;">
              <strong style="color:var(--ink-black); text-transform:uppercase;">
                ⚖ ${escapeHtml(dict.lab.limitingReactantLabel || 'Deducción Estequiométrica:')}
              </strong>
              <span class="badge badge-confirmed" data-provenance="calculated" style="font-size:0.65rem;">
                ${escapeHtml(dict.lab.provenanceLabels?.calculated || 'CALCULADO')}
              </span>
            </div>
            <ul style="margin:0; padding-left:1.1rem; font-family:monospace; line-height:1.4;">
              ${breakdown.stoichiometryBreakdown.deductionSteps.map((ds) => `<li>${escapeHtml(ds)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
      ` : `
        <p style="margin:0; font-size:var(--text-xs); color:var(--text-muted-on-paper);" id="lab-breakdown-empty-hint">
          ${escapeHtml(dict.lab.breakdownEmpty || 'Dosifica reactivos para ver el desglose cuantitativo dimensional paso a paso.')}
        </p>
      `}
    </section>
  `;

  const heaterTarget = lab.heaterTarget ?? 25;
  const burnerActive = lab.burnerActive ?? false;
  const tempPresetValues = [-20, 0, 20, 37, 100, 360, 800];
  const tempPresetsHtml = tempPresetValues.map((pt) => {
    const isAct = Math.abs(Number(heaterTarget) - pt) < 0.5;
    return `
      <button
        type="button"
        class="thermostat-preset-pill ${isAct ? 'is-active' : ''}"
        data-action="temp-set"
        data-temp="${pt}"
        title="Ajustar a ${pt} °C"
      >
        ${pt}°C
      </button>
    `;
  }).join('');

  const temperatureControlsHtml = `
    <div class="thermal-control-section" id="lab-temperature-controls" style="display:flex; flex-direction:column; gap:0.5rem;">
      <div class="lab-subpanel-head" style="margin-bottom:0; flex-wrap:wrap; row-gap:0.4rem;">
        <div style="display:flex; align-items:center; gap:0.45rem; flex-shrink:0;">
          <button
            type="button"
            class="btn ${burnerActive ? 'btn-primary' : 'btn-arcade'}"
            id="burnerToggleBtn"
            data-action="toggle-burner"
            style="height:44px; min-height:44px; padding:0 0.75rem; font-weight:800; white-space:nowrap;"
          >
            🔥 <span id="burnerBtnText">Mechero: ${burnerActive ? 'ON' : 'OFF'}</span>
          </button>
          <span class="badge badge-confirmed" id="lab-temp-phase-badge" style="white-space:nowrap; flex-shrink:0;">PT100 ACTIVO</span>
        </div>
        <div style="display:inline-flex; flex-wrap:wrap; align-items:center; gap:0.45rem; font-size:var(--text-xs); background:var(--paper-cream); border:2px solid var(--ink-black); border-radius:4px; padding:0.25rem 0.55rem; color:var(--ink-black);">
          <span id="targetTempLabel" class="formula-pill font-bold" style="font-size:var(--text-xs); white-space:nowrap;">Meta: ${Math.round(heaterTarget * 10) / 10}°C</span>
          <span style="white-space:nowrap;">${escapeHtml(dict.lab.targetTempLabel || 'Objetivo:')} <strong id="lab-temp-target-val">${tempTarget.toFixed(1)} °C</strong></span>
          <span style="white-space:nowrap;">${escapeHtml(dict.lab.measuredTempLabel || 'Sensor PT100:')} <strong id="lab-temp-measured-val">${tempMeasured.toFixed(1)} °C</strong></span>
        </div>
      </div>

      <!-- Barra Deslizante + Entrada Numérica Directa -->
      <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.45rem;">
        <span style="font-size:0.75rem; color:#0E4F7D; font-weight:900;" title="Enfriar (-40 °C)">❄️ -40°</span>
        <input
          id="heaterSlider"
          type="range"
          min="-40"
          max="800"
          step="1"
          value="${heaterTarget}"
          class="heater-slider"
          style="flex:1; min-width:140px; cursor:pointer;"
          aria-label="Termostato continuo de mesa (-40 °C a 800 °C)"
        />
        <span style="font-size:0.75rem; color:#B44700; font-weight:900;" title="Calentar (800 °C)">♨️ 800°</span>
        <div style="display:flex; align-items:center; gap:0.25rem;">
          <input
            id="heaterNumberInput"
            type="number"
            min="-40"
            max="800"
            step="1"
            value="${Math.round(heaterTarget * 10) / 10}"
            class="form-input"
            aria-label="Temperatura exacta en grados Celsius"
            style="width:76px; min-height:44px; text-align:center; font-weight:900; padding:0.2rem 0.3rem;"
          />
          <span style="font-size:0.75rem; font-weight:900;">°C</span>
        </div>
      </div>

      <!-- Botones de paso fino/grueso uniformes (5 columnas) -->
      <div class="thermostat-step-grid">
        <button type="button" class="btn btn-arcade" id="btn-temp-minus-10" data-action="temp-step" data-step="-10" style="width:100%; min-height:44px; min-width:44px; padding:0.2rem; font-weight:800; font-size:0.74rem;" title="-10 °C">–10 °C</button>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-temp-minus"
          data-action="temp-step"
          data-step="-5"
          style="width:100%; min-height:44px; min-width:44px; padding:0.2rem; font-weight:800; font-size:0.74rem;"
          title="-5 °C"
        >
          ${escapeHtml(dict.lab.btnTempMinus || '–5 °C')}
        </button>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-temp-reset"
          data-action="temp-set"
          data-temp="20"
          style="width:100%; min-height:44px; min-width:44px; padding:0.2rem; font-weight:900; font-size:0.74rem;"
          title="Restablecer a 20 °C (Ambiente)"
        >
          ${escapeHtml(dict.lab.btnTempReset || '20 °C')}
        </button>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-temp-plus"
          data-action="temp-step"
          data-step="5"
          style="width:100%; min-height:44px; min-width:44px; padding:0.2rem; font-weight:800; font-size:0.74rem;"
          title="+5 °C"
        >
          ${escapeHtml(dict.lab.btnTempPlus || '+5 °C')}
        </button>
        <button type="button" class="btn btn-arcade" id="btn-temp-plus-10" data-action="temp-step" data-step="10" style="width:100%; min-height:44px; min-width:44px; padding:0.2rem; font-weight:800; font-size:0.74rem;" title="+10 °C">+10 °C</button>
      </div>

      <!-- Presets Térmicos Rápidos -->
      <div class="thermostat-preset-row" aria-label="Preajustes rápidos de temperatura">
        ${tempPresetsHtml}
      </div>

      ${isBoiling ? `<div class="badge badge-verify" id="lab-temp-boiling-badge" style="display:block; text-align:center;">${escapeHtml(dict.lab.tempBoilingWarning || '⚠️ Ebullición detectada (T ≥ 100 °C)')}</div>` : ''}
      ${isFreezing ? `<div class="badge badge-verify" id="lab-temp-freezing-badge" style="display:block; text-align:center;">${escapeHtml(dict.lab.tempFreezingWarning || '❄️ Congelación detectada (T ≤ 0 °C)')}</div>` : ''}
    </div>
  `;

  const virtualClockControlsHtml = `
    <div class="virtual-clock-section" id="lab-virtual-clock-controls" aria-hidden="true" style="position:fixed; top:0; left:0; width:320px; opacity:0; pointer-events:none; z-index:-999; border-top:2px dashed var(--ink-black); padding-top:0.75rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.35rem;">
        <strong style="font-size:var(--text-xs); text-transform:uppercase; letter-spacing:0.04em;">
          ⏱️ ${escapeHtml(dict.lab.clockSectionTitle || 'Reloj Virtual:')}
        </strong>
        <span class="badge ${clockSpeed === 0 ? 'badge-verify' : 'badge-confirmed'}" id="lab-clock-status-badge">
          ${clockSpeed === 0 ? (dict.lab.clockStatusPaused || 'En Pausa') : `${clockSpeed}×`}
        </span>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:var(--text-xs); margin-bottom:0.4rem; font-family:monospace;">
        <span>${escapeHtml(dict.lab.virtualTimeLabel || 'Tiempo:')} <strong id="lab-virtual-time-display">${escapeHtml(clockFormatted)}</strong></span>
        <span>${escapeHtml(dict.lab.timeSpeedLabel || 'Velocidad:')} <strong id="lab-virtual-speed-display">${clockSpeed}×</strong></span>
      </div>
      <!-- Botones de velocidad de simulación (Área táctil >= 44x44px) -->
      <div style="display:flex; flex-wrap:wrap; gap:0.35rem;">
        ${[0, 0.5, 1, 2, 4].map((spd) => `
          <button
            type="button"
            class="btn ${clockSpeed === spd ? 'btn-primary' : 'btn-arcade'}"
            id="btn-support-clock-${String(spd).replace('.', '')}x"
            data-action="clock-speed"
            data-speed="${spd}"
            style="flex:1; min-height:44px; min-width:44px; font-weight:700; font-family:monospace; padding:0.2rem 0.4rem;"
          >
            ${spd}×
          </button>
        `).join('')}
      </div>
    </div>
  `;

  const phPanelHtml = `
    <section
      class="ph-panel"
      id="lab-ph-panel"
      data-ph="${phVal !== null ? phVal : ''}"
      data-ph-status="${escapeHtml(phState.status)}"
      style="border:2px solid var(--ink-black); background:var(--paper-cream, #F4EFE6); padding:0.65rem; margin-bottom:0.85rem; border-radius:3px; box-shadow:3px 3px 0 var(--ink-black);"
    >
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.4rem;">
        <strong style="font-size:var(--text-xs); text-transform:uppercase; letter-spacing:0.04em;">
          🧪 ${escapeHtml(dict.lab.phPanelTitle || 'Sensor de pH e Indicadores:')}
        </strong>
        <span class="badge ${phVal !== null ? 'badge-confirmed' : 'badge-verify'}" id="lab-ph-badge">
          ${phVal !== null ? `pH ${phVal.toFixed(2)}` : escapeHtml(dict.lab.phNotApplicable || 'N/A')}
        </span>
      </div>

      <!-- Escala espectral continua 0-14 con aguja indicadora -->
      <div class="ph-scale-container" style="position:relative; margin:0.6rem 0 0.35rem 0;">
        <div
          class="ph-scale-track"
          id="lab-ph-scale-track"
          style="height:16px; border:2px solid var(--ink-black); border-radius:3px; background:${getPhScaleGradientCss()}; position:relative;"
        >
          ${phVal !== null ? `
            <div
              class="ph-scale-needle"
              id="lab-ph-scale-needle"
              data-ph-needle="${phVal}"
              style="position:absolute; left:${Math.min(100, Math.max(0, (phVal / 14) * 100))}%; top:-5px; bottom:-5px; width:6px; background:var(--ink-black); border:1px solid #FFF; border-radius:2px; transform:translateX(-50%); box-shadow:0 0 4px rgba(0,0,0,0.6);"
              title="pH ${phVal.toFixed(2)}"
            ></div>
          ` : ''}
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.65rem; font-family:monospace; margin-top:0.25rem; font-weight:700;">
          <span>0</span><span>2</span><span>4</span><span>6</span><span style="color:var(--comic-green, green);">7</span><span>8</span><span>10</span><span>12</span><span>14</span>
        </div>
      </div>

      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:0.4rem; font-size:var(--text-xs); margin-bottom:0.35rem;">
        <div><strong>${escapeHtml(dict.lab.hConcentrationLabel || '[H⁺]:')}</strong> <span id="lab-h-plus-conc">${phHPlus ? phHPlus.toExponential(2) + ' M' : '---'}</span></div>
        <div><strong>${escapeHtml(dict.lab.ohConcentrationLabel || '[OH⁻]:')}</strong> <span id="lab-oh-minus-conc">${phOHMinus ? phOHMinus.toExponential(2) + ' M' : '---'}</span></div>
      </div>

      <!-- Indicador activo y viraje cromático -->
      <div style="display:flex; align-items:center; gap:0.4rem; font-size:var(--text-xs); border-top:1px dashed var(--ink-black); padding-top:0.35rem; margin-top:0.35rem;">
        <strong>${escapeHtml(dict.lab.activeIndicatorLabel || 'Indicador:')}</strong>
        ${hasInd ? `
          <span class="formula-pill" id="lab-active-indicator-pill" style="border:1.5px solid var(--ink-black); background:${escapeHtml(indicatorAppearance.colorHex)}; color:${indicatorAppearance.colorHex === '#FFFFFF' || indicatorAppearance.colorHex === '#FFF200' ? '#1C1B18' : '#FFF'}; font-weight:700;">
            ${escapeHtml(indId)}
          </span>
          <span id="lab-indicator-desc" style="color:var(--text-muted-on-paper); font-size:0.7rem;">(${escapeHtml(indDesc)})</span>
        ` : `
          <span id="lab-no-indicator-label" style="color:var(--text-muted-on-paper); font-style:italic;">${escapeHtml(dict.lab.indicatorNone || 'Ninguno')}</span>
        `}
      </div>

      <!-- Historial de transiciones antes/después -->
      ${(() => {
        const phTransitions = Array.isArray(activeVessel.phTransitions)
          ? activeVessel.phTransitions
          : (Array.isArray(lab.phHistory) ? lab.phHistory : []);
        return phTransitions.length > 0 ? `
        <div style="margin-top:0.35rem; font-size:0.7rem; border-top:1px dotted var(--ink-black); padding-top:0.25rem;">
          <strong style="font-size:0.68rem; text-transform:uppercase;">${escapeHtml(dict.lab.phTransitionHistoryTitle || 'Transición de pH:')}</strong>
          <ul id="lab-ph-transitions-list" style="margin:0.15rem 0 0 1rem; padding:0;">
            ${phTransitions.slice(-3).map((tr) => `
              <li>
                ${escapeHtml(tr.substanceName || tr.trigger || (lang === 'en' ? tr.causeEn : tr.causeEs) || '')}:
                <span class="formula-pill" style="padding:0.05rem 0.3rem;">
                  pH ${tr.beforePh !== null && tr.beforePh !== undefined ? Number(tr.beforePh).toFixed(2) : 'N/A'} → pH ${tr.afterPh !== null && tr.afterPh !== undefined ? Number(tr.afterPh).toFixed(2) : 'N/A'}
                </span>
              </li>
            `).join('')}
          </ul>
        </div>
      ` : '';
      })()}
    </section>
  `;

  const totalDissolvedG = solubilityState.totalDissolvedG ?? solubilityState.totalDissolvedMassG ?? 0;
  const totalSedimentG = solubilityState.totalSedimentG ?? solubilityState.totalPrecipitatedMassG ?? 0;

  const solubilityPanelHtml = `
    <section
      class="solubility-panel"
      id="lab-solubility-panel"
      data-is-saturated="${solubilityState.isSaturated}"
      data-precipitation="${totalSedimentG > 0}"
      style="border:2px solid var(--ink-black); background:var(--comic-cream, #FFFDF8); padding:0.65rem; margin-bottom:0.85rem; border-radius:3px; box-shadow:3px 3px 0 var(--ink-black);"
    >
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.35rem;">
        <strong style="font-size:var(--text-xs); text-transform:uppercase; letter-spacing:0.04em;">
          🧂 ${escapeHtml(dict.lab.solubilityPanelTitle || 'Dinámica de Solubilidad S(T):')}
        </strong>
        <span class="badge ${solubilityState.isSaturated ? 'badge-verify' : 'badge-confirmed'}" id="lab-solubility-badge">
          ${solubilityState.isSaturated ? escapeHtml(dict.lab.solubilitySaturated || 'Saturado') : escapeHtml(dict.lab.solubilityUnsaturated || 'Insaturado')}
        </span>
      </div>

      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:0.35rem; font-size:var(--text-xs); margin-bottom:0.35rem;">
        <div><strong>${escapeHtml(dict.lab.dissolvedMassLabel || 'Disuelto:')}</strong> <span id="lab-solubility-dissolved-mass" class="formula-pill">${formatQuantityForDisplay(totalDissolvedG, 'g')}</span></div>
        <div><strong>${escapeHtml(dict.lab.precipitatedMassLabel || 'Sedimento fondo:')}</strong> <span id="lab-solubility-sediment-mass" class="formula-pill" style="${totalSedimentG > 0 ? 'background:#FFEAEF; border:1px solid #FF1E8E;' : ''}">${formatQuantityForDisplay(totalSedimentG, 'g')}</span></div>
      </div>

      ${solubilityState.solutes && solubilityState.solutes.length > 0 ? `
        <div style="font-size:var(--text-xs); margin-top:0.25rem;">
          <ul id="lab-solutes-list" style="margin:0; padding-left:1.1rem; line-height:1.35;">
            ${solubilityState.solutes.map((s) => {
              const sLimit = s.solubilityLimitGPer100Ml ?? s.solubilityLimitPer100gH2O ?? null;
              const sDiss = s.dissolvedG ?? s.dissolvedMassG ?? 0;
              const sSed = s.sedimentG ?? s.precipitatedMassG ?? 0;
              return `
                <li>
                  <strong>${escapeHtml(s.formula || s.substanceId)}</strong>:
                  ${s.isSaturated ? '⚠️ Saturado' : '✓ Disuelto'}
                  (S(${tempTarget.toFixed(0)} °C) = ${sLimit !== null ? `${sLimit} g/100 mL` : 'Insoluble'}) ·
                  ${formatQuantityForDisplay(sDiss, 'g')} disuelto, ${formatQuantityForDisplay(sSed, 'g')} sedimento
                </li>
              `;
            }).join('')}
          </ul>
        </div>
      ` : `
        <div style="font-size:0.7rem; color:var(--text-muted-on-paper); font-style:italic;" id="lab-solubility-no-solute">
          ${escapeHtml(dict.lab.solubilityNoSolute || 'Sin solutos iónicos en el recipiente.')}
        </div>
      `}

      ${totalSedimentG > 0 ? `
        <div style="font-size:0.68rem; color:var(--text-muted-on-paper); margin-top:0.35rem; border-top:1px dotted var(--ink-black); padding-top:0.25rem; font-style:italic;">
          💡 ${escapeHtml(dict.lab.dissolutionThermalNote || 'Al calentar la disolución, la solubilidad aumenta y el sedimento se redisuelve.')}
        </div>
      ` : ''}
    </section>
  `;

  // === Elementos Interactivos FASE C (Layout 4-5-3 y Estética Neo-Vintage Arcade Ink) ===
  const audioActive = isAudioEnabled();
  const bgmPlaying = isLabBgmPlaying();
  const currentDose = lab.currentDose ?? 10;
  const currentDoseMode = lab.currentDoseMode || 'std';
  const doseDisplayBadgeText = currentDoseMode === 'fill'
    ? 'Llenar (75%)'
    : (currentDoseMode === 'gotas' ? '1 Gota (0.5 mL)' : `${currentDose} g / mL`);
  const currentCategory = lab.currentCategory || 'acidos';
  const chemSearchQuery = (lab.chemSearchQuery || '').trim().toLowerCase();
  const stirrerActive = lab.stirrerActive ?? false;
  const flameTestActive = lab.flameTestActive ?? false;

  // Filtrado reactivo de sustancias para la grilla del catálogo (Columna Izquierda 4 cols)
  let catalogItems = [];
  if (chemSearchQuery.length > 0) {
    const customList = customCompoundsStore && typeof customCompoundsStore.getAll === 'function' ? customCompoundsStore.getAll() : [];
    const allCompounds = [...MASTER_SUBSTANCES_200, ...customList];
    const matchedCompounds = allCompounds.filter((c) =>
      (c.name && c.name.toLowerCase().includes(chemSearchQuery)) ||
      (c.formula && c.formula.toLowerCase().includes(chemSearchQuery)) ||
      (c.id && c.id.toLowerCase().includes(chemSearchQuery))
    );
    const matchedElements = ELEMENTS_LIST.filter((e) =>
      (e.name && e.name.toLowerCase().includes(chemSearchQuery)) ||
      (e.id && e.id.toLowerCase().includes(chemSearchQuery)) ||
      String(e.z) === chemSearchQuery
    );
    catalogItems = [...matchedCompounds, ...matchedElements];
  } else if (currentCategory === 'elementos') {
    catalogItems = ELEMENTS_LIST;
  } else if (currentCategory === 'sintetizados') {
    catalogItems = customCompoundsStore && typeof customCompoundsStore.getAll === 'function' ? customCompoundsStore.getAll() : [];
  } else if (currentCategory === 'organicos') {
    catalogItems = MASTER_SUBSTANCES_200.filter((c) => c.group === 'organicos' || c.group === 'bioquimica');
  } else {
    catalogItems = MASTER_SUBSTANCES_200.filter((c) => c.group === currentCategory);
  }

  const catalogCardsHtml = catalogItems.length > 0
    ? catalogItems.map((chem) => {
        const dotColor = chem.aqColor || chem.color || (chem.state === 'liquido' ? '#8AB8CE' : '#F5D033');
        const stateLabel = chem.state === 'liquido' ? 'Líquido' : (chem.state === 'gas' ? 'Gas' : 'Sólido');
        const stateBadgeClass = chem.state === 'liquido' ? 'badge-primary' : (chem.state === 'gas' ? 'badge-confirmed' : 'badge-arcade');
        const subInfo = chem.isElement || chem.z
          ? `Z=${chem.z} · ${chem.mass ? chem.mass.toFixed(1) : ''} u · ${chem.category || 'Elemento'}`
          : (chem.desc ? (chem.desc.length > 58 ? chem.desc.slice(0, 56) + '...' : chem.desc) : `${Number(chem.mass || 1).toFixed(1)} g/mol`);
        const flameBadge = chem.flameColor
          ? `<span class="badge" style="font-size:0.62rem; background:#FF6B00; color:#1C1B18; font-weight:700;">🔥 Llama</span>`
          : `<span class="badge" style="font-size:0.62rem; background:var(--paper-cream); color:var(--ink-black); border:1px solid var(--ink-black);">🧪 Reactivo</span>`;

        return `
          <div
            class="chem-card"
            data-action="quick-add-chem"
            data-chem-id="${escapeHtml(chem.id)}"
            role="button"
            tabindex="0"
            title="Clic para dosificar · Mantén presionado para verter continuo"
            aria-label="Agregar ${escapeHtml(chem.name)} (${escapeHtml(chem.formula || chem.id)})"
          >
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.35rem;">
              <div style="display:flex; align-items:center; gap:0.4rem; min-width:0;">
                <div style="width:32px; height:32px; border-radius:4px; flex-shrink:0; background:${escapeHtml(dotColor)}; color:#FFF; display:flex; align-items:center; justify-content:center; font-weight:900; font-family:monospace; font-size:0.75rem; border:2px solid var(--ink-black); text-shadow:1px 1px 2px #000;">
                  ${escapeHtml(chem.formula && chem.formula.length <= 6 ? chem.formula : chem.id.slice(0, 4))}
                </div>
                <div style="min-width:0;">
                  <strong style="display:block; font-size:var(--text-xs); color:var(--ink-black); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(chem.name)}</strong>
                  <span class="formula-pill" style="font-size:0.68rem; padding:0.05rem 0.3rem;">${escapeHtml(chem.formula || chem.id)}</span>
                </div>
              </div>
              <span class="badge ${stateBadgeClass}" style="font-size:0.62rem; padding:0.05rem 0.25rem;">${escapeHtml(stateLabel)}</span>
            </div>
            <div style="font-size:0.68rem; color:var(--text-muted-on-paper); line-height:1.2; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">
              ${escapeHtml(subInfo)}
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px dashed var(--ink-black); padding-top:0.25rem; font-size:0.68rem;">
              ${flameBadge}
              <span
                class="btn btn-primary"
                aria-hidden="true"
                style="min-height:30px; min-width:auto; font-size:0.68rem; padding:0.1rem 0.45rem; font-weight:700; pointer-events:none;"
              >
                + Agregar
              </span>
            </div>
          </div>
        `;
      }).join('')
    : `
      <div style="grid-column: 1 / -1; padding: 2rem 1rem; text-align: center; color: var(--text-muted-on-paper); font-size: var(--text-xs);">
        <p>${currentCategory === 'sintetizados' ? 'Aún no has creado compuestos personalizados. ¡Usa el botón "Sintetizador" arriba!' : 'No se encontraron sustancias con ese criterio de búsqueda.'}</p>
      </div>
    `;

  // Lista interactiva de contenido del vaso (Columna Derecha)
  const beakerContentsListHtml = activeVessel.components.length > 0
    ? activeVessel.components.map((c) => {
        const cName = lang === 'en' ? c.nameEn : c.nameEs;
        const cMoles = typeof c.moles === 'number' ? `${formatQuantityForDisplay(c.moles, 'mol')}` : '';
        return `
          <div class="beaker-item" style="border:1.5px solid var(--ink-black); background:var(--comic-cream, #FFFDF8); padding:0.4rem 0.5rem; border-radius:3px; margin-bottom:0.35rem; display:flex; flex-direction:column; gap:0.25rem; font-size:var(--text-xs); box-shadow:1px 1px 0 var(--ink-black);">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.3rem; min-width:0;">
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.25rem; min-width:0; flex:1;">
                <strong style="color:var(--ink-black); overflow-wrap:anywhere;">${escapeHtml(cName)}</strong>
                <span class="formula-pill font-bold">${escapeHtml(c.formula)}</span>
              </div>
              <span class="badge badge-phase-active" style="font-size:0.65rem; flex-shrink:0;">${c.proportionPercent}%</span>
            </div>
            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.25rem;">
              <span class="formula-pill" style="font-size:0.68rem;">${formatQuantityForDisplay(c.occupiedVolumeMl, 'mL')} · ${formatQuantityForDisplay(c.addedMassG, 'g')}${cMoles ? ` · ${cMoles}` : ''}</span>
            </div>
          </div>
        `;
      }).join('')
    : `
      <div style="padding:1.5rem 1rem; text-align:center; color:var(--text-muted-on-paper); font-size:var(--text-xs); font-style:italic;">
        El vaso de precipitados está vacío. Selecciona un elemento o compuesto a la izquierda para agregarlo.
      </div>
    `;

  // Bitácora de reacciones en tiempo real (Columna Derecha, máx 10 interactivas)
  const reactionLogSlice = (Array.isArray(lab.reactionLog) ? lab.reactionLog : []).slice(0, 10);
  const reactionLogHtml = reactionLogSlice.length > 0
    ? reactionLogSlice.map((entry, idx) => {
        const deltaHText = entry.deltaH !== null && entry.deltaH !== undefined
          ? (entry.isExothermic ? `ΔH < 0 (${entry.deltaH})` : `ΔH > 0 (${entry.deltaH})`)
          : (entry.isExothermic ? 'ΔH < 0 (Exo)' : 'ΔH = 0');
        return `
          <div
            class="rxn-log-item interactive-reaction-card"
            data-action="open-reaction-detail"
            data-reaction-id="${escapeHtml(entry.id)}"
            data-reaction-index="${idx}"
            style="border:2px solid var(--ink-black); background:var(--comic-cream, #FFFDF8); padding:0.45rem 0.6rem; border-radius:4px; margin-bottom:0.45rem; box-shadow:2px 2px 0 var(--ink-black); cursor:pointer; transition:transform 0.1s ease;"
            title="Haz clic para ver el desglose a nivel molecular y preguntar al Asistente IA"
          >
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.3rem; margin-bottom:0.25rem;">
              <span class="badge ${entry.isExothermic ? 'badge-primary' : 'badge-confirmed'}" style="font-size:0.65rem; font-weight:700;">
                ${escapeHtml(deltaHText)}
              </span>
              <span style="font-size:0.62rem; color:var(--text-muted-on-paper); font-family:monospace;">${new Date(entry.timestamp).toLocaleTimeString()}</span>
            </div>
            <div class="formula-pill font-bold" style="font-size:var(--text-xs); word-break:break-word; margin-bottom:0.2rem; background:var(--paper-cream);">
              ${escapeHtml(entry.equation)}
            </div>
            ${entry.netIonic ? `<div style="font-size:0.68rem; font-family:monospace; color:var(--text-muted-on-paper); margin-bottom:0.2rem;">Iónica: ${escapeHtml(entry.netIonic)}</div>` : ''}
            <div style="font-size:0.68rem; color:var(--text-muted-on-paper); line-height:1.25; margin-bottom:0.25rem;">
              ${escapeHtml(entry.description)}
            </div>
            <div style="display:flex; justify-content:flex-end; align-items:center;">
              <span style="font-size:0.62rem; font-weight:700; color:#00F0FF; background:#12092B; padding:0.1rem 0.35rem; border-radius:3px;">
                🔍 Detalle &amp; IA 🤖
              </span>
            </div>
          </div>
        `;
      }).join('')
    : `
      <div style="padding:1.5rem 1rem; text-align:center; color:var(--text-muted-on-paper); font-size:var(--text-xs); font-style:italic;">
        Las ecuaciones químicas balanceadas, cambios de entalpía (ΔH), precipitados y gases aparecerán aquí en tiempo real al evaluar reacciones.
      </div>
    `;

  return `
    <section class="stage-25d-wrapper" data-view="lab" data-experiment-id="${escapeHtml(lab.experimentId)}">
      <!-- 1. Barra Superior de Acciones Rápidas (Iconos expandibles al pasar el cursor) -->
      <div class="lab-quick-actions-bar" id="lab-quick-actions-bar">
        <div class="lab-top-cmd-group">
          <button
            type="button"
            class="btn btn-arcade lab-expand-icon-btn"
            id="btn-open-modal-periodic-table"
            data-action="open-modal-periodic-table"
            title="Tabla Periódica Interactiva (118 Elementos)"
            aria-label="Tabla Periódica 118 Elementos"
          >
            <img src="./assets/icons/ui/icon_periodic_modal.svg" alt="" width="20" height="20" style="flex-shrink:0;" />
            <span class="lab-expand-label">Tabla Periódica (118)</span>
          </button>
          <button
            type="button"
            class="btn btn-arcade lab-expand-icon-btn"
            id="btn-open-modal-synthesizer"
            data-action="open-modal-synthesizer"
            title="Sintetizador Molecular de Compuestos"
            aria-label="Sintetizador Molecular"
          >
            <img src="./assets/icons/ui/icon_synthesizer_modal.svg" alt="" width="20" height="20" style="flex-shrink:0;" />
            <span class="lab-expand-label">Sintetizador</span>
          </button>
          <button
            type="button"
            class="btn btn-arcade lab-expand-icon-btn"
            id="btn-open-modal-guided-experiments"
            data-action="open-modal-guided"
            title="Libro de Experimentos Guiados"
            aria-label="Libro de Experimentos Guiados"
          >
            <img src="./assets/icons/ui/icon_guided_modal.svg" alt="" width="20" height="20" style="flex-shrink:0;" />
            <span class="lab-expand-label">Libro Guiado (18)</span>
          </button>
          <button
            type="button"
            class="btn btn-arcade lab-expand-icon-btn"
            id="btn-open-modal-typewriter-log"
            data-action="open-modal-typewriter-log"
            title="Bitácora de Laboratorio Retro"
            aria-label="Bitácora de Laboratorio"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="flex-shrink:0; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round;">
              <rect x="4" y="3" width="16" height="18" rx="2" fill="#F4EFE6" stroke="#1C1B18" />
              <line x1="8" y1="8" x2="16" y2="8" stroke="#1C1B18" />
              <line x1="8" y1="12" x2="16" y2="12" stroke="#1C1B18" />
              <line x1="8" y1="16" x2="13" y2="16" stroke="#E03C31" />
            </svg>
            <span class="lab-expand-label">Bitácora</span>
          </button>
        </div>

        <div class="lab-top-cmd-group">
          <button
            type="button"
            class="btn ${audioActive ? 'btn-primary' : 'btn-arcade'} lab-top-cmd-btn"
            id="soundToggleBtn"
            data-action="toggle-audio"
            aria-pressed="${audioActive ? 'true' : 'false'}"
            title="Sonidos de Laboratorio (ON/OFF)"
          >
            <img src="./assets/icons/ui/${audioActive ? 'icon_audio_active.svg' : 'icon_audio_muted.svg'}" alt="" width="16" height="16" />
            <span id="soundText">Sonido: ${audioActive ? 'ON' : 'OFF'}</span>
            ${audioActive ? '<span class="arcade-eq-indicator" aria-hidden="true"><span class="arcade-eq-bar"></span><span class="arcade-eq-bar"></span><span class="arcade-eq-bar"></span></span>' : ''}
          </button>
          <button
            type="button"
            class="btn ${bgmPlaying ? 'btn-primary' : 'btn-arcade'} lab-top-cmd-btn"
            id="btn-toggle-bgm"
            data-action="toggle-bgm"
            data-bgm-mode="shuffle"
            aria-pressed="${bgmPlaying ? 'true' : 'false'}"
            title="Música Ambiental Aleatoria (ON/OFF)"
          >
            <span>🔀 Música: ${bgmPlaying ? 'ON' : 'OFF'}</span>
            ${bgmPlaying ? '<span class="arcade-eq-indicator" aria-hidden="true"><span class="arcade-eq-bar"></span><span class="arcade-eq-bar"></span><span class="arcade-eq-bar"></span></span>' : ''}
          </button>
          <span class="badge badge-confirmed" id="lab-experiment-id-badge" style="min-height:32px;">${escapeHtml(lab.experimentId)}</span>
        </div>
      </div>

      <!-- ESTRUCTURA DE 3 COLUMNAS: LAYOUT 4-5-3 EN ESCRITORIO -->
      <div class="lab-workbench-grid" id="lab-workbench">

        <!-- COLUMNA IZQUIERDA (4 cols): Catálogo Químico y Dosificador -->
        <aside class="ink-card lab-col-catalog" id="col-catalog-left" style="display:flex; flex-direction:column; gap:0.65rem;">
          <!-- Control de Experimento Activo -->
          <div class="lab-subpanel">
            <label for="input-experiment-name" style="font-size:var(--text-xs); font-weight:800; color:var(--ink-black); display:block; margin-bottom:0.3rem; text-transform:uppercase;">
              📝 Experimento Activo:
            </label>
            <div style="display:flex; align-items:center; gap:0.35rem;">
              <input
                type="text"
                id="input-experiment-name"
                class="form-input"
                style="flex:1; font-size:var(--text-xs); min-height:44px;"
                value="${escapeHtml(lab.experimentName || 'Experimento Químico 1')}"
                placeholder="Nombre del ensayo..."
              />
              <button
                type="button"
                id="btn-save-experiment"
                class="btn btn-primary"
                data-action="save-active-experiment"
                style="min-height:44px; padding:0 0.75rem; font-size:var(--text-xs); font-weight:800; white-space:nowrap;"
                title="${state.auth?.user ? 'Guardar experimento y bitácora en la base de datos' : 'Inicia sesión para guardar tu experimento y bitácora en la base de datos'}"
              >
                ${state.auth?.user ? '💾 Guardar' : '🔒 Guardar'}
              </button>
            </div>
            <span id="experimentSaveNotice" style="font-size:0.65rem; color:#74B743; display:none; margin-top:0.25rem; font-weight:700;">¡Experimento y bitácora guardados en la base de datos!</span>
            ${!state.auth?.user ? `
              <div style="font-size:0.66rem; color:#E03C31; margin-top:0.25rem; font-weight:700;">
                🔒 <button type="button" data-action="open-auth-modal" data-tab="login" style="background:none; border:none; padding:0; color:#1C1B18; text-decoration:underline; cursor:pointer; font-weight:900; font-size:0.66rem;">Inicia sesión o regístrate</button> para guardar experimentos y bitácora.
              </div>
            ` : `
              <div style="font-size:0.66rem; color:#74B743; margin-top:0.25rem; font-weight:700;">
                ✅ Conectado como ${escapeHtml(state.auth.user.nombre)} (BD activa)
              </div>
            `}
          </div>

          <!-- Selector de Dosis al Agregar (Grilla uniforme) -->
          <div class="lab-subpanel">
            <div class="lab-subpanel-head">
              <strong class="lab-subpanel-title">💧 Dosis al Agregar:</strong>
              <span id="doseDisplayBadge" class="formula-pill font-bold" style="font-size:var(--text-xs);">${escapeHtml(doseDisplayBadgeText)}</span>
            </div>
            <div class="lab-dose-grid">
              <button type="button" class="btn dose-btn ${currentDoseMode === 'gotas' ? 'btn-primary' : 'btn-arcade'}" id="btn-dose-gotas" data-action="set-dose" data-val="1" data-mode="gotas">1 Gota</button>
              <button type="button" class="btn dose-btn ${currentDose === 5 && currentDoseMode === 'std' ? 'btn-primary' : 'btn-arcade'}" id="btn-dose-5" data-action="set-dose" data-val="5" data-mode="std">5 g/mL</button>
              <button type="button" class="btn dose-btn ${currentDose === 10 && currentDoseMode === 'std' ? 'btn-primary' : 'btn-arcade'}" id="btn-dose-10" data-action="set-dose" data-val="10" data-mode="std">10 g/mL</button>
              <button type="button" class="btn dose-btn ${currentDose === 25 && currentDoseMode === 'std' ? 'btn-primary' : 'btn-arcade'}" id="btn-dose-25" data-action="set-dose" data-val="25" data-mode="std">25 g/mL</button>
              <button type="button" class="btn dose-btn ${currentDose === 50 && currentDoseMode === 'std' ? 'btn-primary' : 'btn-arcade'}" id="btn-dose-50" data-action="set-dose" data-val="50" data-mode="std">50 g/mL</button>
              <button type="button" class="btn dose-btn ${currentDoseMode === 'fill' ? 'btn-primary' : 'btn-arcade'}" id="btn-dose-fill" data-action="set-dose" data-val="fill" data-mode="fill" title="Llena el recipiente al 75% de forma segura con cualquier líquido o sólido">🪣 Llenar</button>
            </div>
          </div>

          <!-- Pestañas de Categorías (Grilla uniforme 2×4) -->
          <div class="lab-category-grid">
            <button type="button" class="btn cat-tab ${currentCategory === 'acidos' ? 'btn-primary' : 'btn-arcade'}" id="tab-acidos" data-action="switch-lab-category" data-cat="acidos">💧 Ácidos</button>
            <button type="button" class="btn cat-tab ${currentCategory === 'bases' ? 'btn-primary' : 'btn-arcade'}" id="tab-bases" data-action="switch-lab-category" data-cat="bases">🧪 Bases</button>
            <button type="button" class="btn cat-tab ${currentCategory === 'metales' ? 'btn-primary' : 'btn-arcade'}" id="tab-metales" data-action="switch-lab-category" data-cat="metales">🧱 Metales</button>
            <button type="button" class="btn cat-tab ${currentCategory === 'sales' ? 'btn-primary' : 'btn-arcade'}" id="tab-sales" data-action="switch-lab-category" data-cat="sales">💎 Sales</button>
            <button type="button" class="btn cat-tab ${currentCategory === 'otros' ? 'btn-primary' : 'btn-arcade'}" id="tab-otros" data-action="switch-lab-category" data-cat="otros">🔬 Óxidos/Ind.</button>
            <button type="button" class="btn cat-tab ${currentCategory === 'organicos' ? 'btn-primary' : 'btn-arcade'}" id="tab-organicos" data-action="switch-lab-category" data-cat="organicos">🌱 Orgánicos</button>
            <button type="button" class="btn cat-tab ${currentCategory === 'elementos' ? 'btn-primary' : 'btn-arcade'}" id="tab-elementos" data-action="switch-lab-category" data-cat="elementos">⚛️ 118 Elem.</button>
            <button type="button" class="btn cat-tab ${currentCategory === 'sintetizados' ? 'btn-primary' : 'btn-arcade'}" id="tab-sintetizados" data-action="switch-lab-category" data-cat="sintetizados">✨ Creados</button>
          </div>

          <!-- Buscador Instantáneo -->
          <div style="position:relative;">
            <input
              id="chemSearchInput"
              type="text"
              class="form-input"
              style="min-height:44px; padding-right:46px; font-size:var(--text-xs);"
              placeholder="Buscar por fórmula, nombre o Z..."
              value="${escapeHtml(lab.chemSearchQuery || '')}"
            />
            <button
              type="button"
              class="btn btn-arcade"
              id="btn-clear-chem-search"
              data-action="clear-chem-search"
              style="position:absolute; right:4px; top:4px; min-height:36px; min-width:36px; padding:0 0.4rem; font-size:0.75rem;"
              title="Limpiar búsqueda"
            >
              ✕
            </button>
          </div>

          <!-- Grilla de Tarjetas Químicas (2 columnas) -->
          <div id="catalogContainer" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(136px, 1fr)); align-content:start; gap:0.45rem; flex:1 1 360px; max-height:520px; overflow-y:auto; padding-right:0.2rem;">
            ${catalogCardsHtml}
          </div>

          <!-- Panel de Dosificación Manual y Recipientes (Compatibilidad Total F1–F15) -->
          <div id="lab-dosing-panel" style="border-top:2px dashed var(--ink-black); padding-top:0.5rem; margin-top:0.25rem;">
            <details id="lab-dosing-advanced-details">
              <summary class="form-label" style="cursor:pointer; font-weight:700; font-size:var(--text-xs); margin-bottom:0.4rem;">
                ⚙️ Gestión de Recipientes y Dosificación Precisa
              </summary>
              <div class="form-group" style="margin-bottom:0.4rem;">
                <label class="form-label" for="lab-experiment-name-input">${escapeHtml(dict.lab.experimentNameLabel)}</label>
                <input
                  id="lab-experiment-name-input"
                  type="text"
                  class="form-input"
                  maxlength="60"
                  value="${escapeHtml(lab.experimentName)}"
                  placeholder="${escapeHtml(dict.lab.experimentNamePlaceholder)}"
                />
              </div>
              <div class="form-group" style="margin-bottom:0.4rem;">
                <span class="form-label">${escapeHtml(dict.lab.selectVesselLabel)}</span>
                <div style="display:flex; flex-wrap:wrap; gap:0.35rem;" id="lab-vessel-selector-group">
                  ${vesselSelectorButtonsHtml}
                </div>
              </div>
              <div class="form-group" style="margin-bottom:0.4rem;">
                <label class="form-label" for="lab-substance-select">${escapeHtml(dict.lab.selectSubstanceLabel)}</label>
                <select id="lab-substance-select" class="form-select">
                  ${substanceOptionsHtml}
                </select>
              </div>
              <div class="form-group" style="margin-bottom:0.4rem;">
                <label class="form-label" for="lab-presentation-select">${escapeHtml(dict.lab.selectPresentationLabel)}</label>
                <select id="lab-presentation-select" class="form-select">
                  ${presentationOptionsHtml}
                </select>
              </div>
              <div class="form-group" style="margin-bottom:0.4rem;">
                <label class="form-label" for="lab-amount-input">${escapeHtml(dict.lab.amountInputLabel)}</label>
                <input
                  id="lab-amount-input"
                  type="text"
                  inputmode="decimal"
                  class="form-input"
                  value="${escapeHtml(lab.dosingDraft.amountInput)}"
                  autocomplete="off"
                />
              </div>
              <div class="form-group" style="margin-bottom:0.5rem;">
                <label class="form-label" for="lab-unit-select">${escapeHtml(dict.lab.unitSelectLabel)}</label>
                <select id="lab-unit-select" class="form-select">
                  ${unitOptionsHtml}
                </select>
                <span class="form-hint" id="lab-compatible-units-hint" data-compatible-units="${escapeHtml(compatibleUnits.join(','))}">
                  ${escapeHtml(dict.lab.compatibleUnitsHint)} <strong>${escapeHtml(compatibleUnits.join(', '))}</strong>
                </span>
              </div>
              <div style="display:flex; flex-direction:column; gap:0.35rem;">
                <button type="button" class="btn btn-primary" id="btn-add-to-vessel" data-action="add-to-vessel" style="min-height:44px; min-width:44px; font-weight:700;">
                  ${escapeHtml(dict.lab.btnAddSubstance)}
                </button>
                <div style="display:flex; flex-wrap:wrap; gap:0.35rem;">
                  <button type="button" class="btn btn-arcade" id="btn-partial-drain-vessel" data-action="partial-drain-vessel" style="flex:1; min-height:44px; min-width:44px;">
                    ${escapeHtml(dict.lab.btnPartialDrain)}
                  </button>
                  <button type="button" class="btn btn-arcade" id="btn-clear-vessel" data-action="clear-vessel" style="flex:1; min-height:44px; min-width:44px;">
                    ${escapeHtml(dict.lab.btnClearVessel)}
                  </button>
                </div>
                <button type="button" class="btn btn-danger" id="btn-reset-experiment" data-action="reset-experiment" style="min-height:44px; min-width:44px;">
                  ${escapeHtml(dict.lab.btnResetExperiment)}
                </button>
              </div>
            </details>
          </div>
        </aside>

        <!-- COLUMNA CENTRAL (5 cols): Telemetría HUD, Escenario 2.5D y Controles de Mesa -->
        <section class="ink-card lab-col-center" id="col-canvas-center" style="display:flex; flex-direction:column; gap:0.65rem;">
          <!-- HUD Superior de Telemetría (5 Tarjetas) -->
          <div class="hud-telemetry-grid" aria-label="HUD de telemetría de laboratorio">
            <!-- 1. Temp / PT100 -->
            <div id="tempCard" class="hud-telemetry-card ${tempMeasured >= 65 ? 'temp-alert-hot' : (tempMeasured <= 5 ? 'temp-alert-cold' : '')}">
              <div class="hud-card-icon" style="background:#FF6B00; color:#1C1B18;"><img src="./assets/icons/ui/icon_thermostat_dial.svg" alt="" width="18" height="18" /></div>
              <div style="min-width:0;">
                <div class="hud-card-label">TEMP. / PT100</div>
                <div id="tempReadout" class="hud-card-value">${tempMeasured.toFixed(1)} °C</div>
                <span id="telemetry-temp" data-temp-celsius="${tempMeasured}" style="display:none;">${tempMeasured.toFixed(1)} °C</span>
              </div>
            </div>

            <!-- 2. Acidez / pH -->
            <div id="phCard" class="hud-telemetry-card">
              <div id="phBadgeColor" class="hud-card-icon" style="background:${phVal !== null && phVal < 6 ? '#E03C31' : (phVal !== null && phVal > 8 ? '#8AB8CE' : '#74B743')}; color:#FFF;">pH</div>
              <div style="min-width:0;">
                <div class="hud-card-label">ACIDEZ / pH</div>
                <div id="phReadout" class="hud-card-value">${phVal !== null ? phVal.toFixed(2) : (phState.status === 'neutral_pure_water' ? '7.00' : '7.00')}</div>
                <span id="telemetry-ph" data-ph-value="${phVal !== null ? phVal : '7.00'}" style="display:none;">${phVal !== null ? phVal.toFixed(2) : '7.00'}</span>
              </div>
            </div>

            <!-- 3. Contenido -->
            <div id="volCard" class="hud-telemetry-card">
              <div class="hud-card-icon" style="background:#8AB8CE; color:#1C1B18;">🧪</div>
              <div style="min-width:0;">
                <div class="hud-card-label">CONTENIDO</div>
                <div id="volReadout" class="hud-card-value">${activeVessel.currentVolumeMl.toFixed(1)} mL / ${activeVessel.totalMassG.toFixed(1)} g</div>
                <span id="telemetry-volume" data-current-volume="${activeVessel.currentVolumeMl}" data-max-capacity="${activeVessel.maxCapacityMl}" data-fill-percent="${activeVessel.fillLevelPercent}" style="display:none;">${activeVessel.currentVolumeMl} mL</span>
                <span id="telemetry-mass" data-total-mass="${activeVessel.totalMassG}" style="display:none;">${activeVessel.totalMassG} g</span>
              </div>
            </div>

            <!-- 4. Reloj Virtual (Oculto visualmente por solicitud del usuario) -->
            <div id="clockCard" class="hud-telemetry-card" aria-hidden="true" style="position:fixed; top:0; left:0; width:140px; opacity:0; pointer-events:none; z-index:-999;">
              <div class="hud-card-icon" style="background:#FFEE00; color:#1C1B18;"><img src="./assets/icons/ui/icon_virtual_clock.svg" alt="" width="18" height="18" /></div>
              <div style="min-width:0;">
                <div class="hud-card-label">RELOJ VIRTUAL</div>
                <div id="clockReadout" class="hud-card-value">${clockSpeed}× [${clockFormatted}]</div>
                <span id="telemetry-time" data-clock-speed="${clockSpeed}" style="display:none;">${clockSpeed}× [${clockFormatted}]</span>
              </div>
            </div>

            <!-- 5. Indicador Rápido -->
            <div id="quickIndicatorCard" class="hud-telemetry-card" style="flex-direction:column; align-items:stretch; justify-content:center;">
              <label for="quickIndicatorSelect" class="hud-card-label" style="display:block; margin-bottom:0.15rem;">INDICADOR RÁPIDO</label>
              <select id="quickIndicatorSelect" data-action="quick-indicator-change" class="form-select" style="font-size:0.72rem; padding:0.15rem 0.35rem; min-height:28px;">
                <option value="none" ${lab.quickIndicator === 'none' ? 'selected' : ''}>Sin indicador</option>
                <option value="Fenolftaleína" ${lab.quickIndicator === 'Fenolftaleína' ? 'selected' : ''}>Fenolftaleína</option>
                <option value="Indicador Universal" ${lab.quickIndicator === 'Indicador Universal' ? 'selected' : ''}>Indicador Universal</option>
                <option value="Azul de Bromotimol" ${lab.quickIndicator === 'Azul de Bromotimol' ? 'selected' : ''}>Azul Bromotimol</option>
                <option value="Naranja de Metilo" ${lab.quickIndicator === 'Naranja de Metilo' ? 'selected' : ''}>Naranja Metilo</option>
                <option value="Azul de Metileno" ${lab.quickIndicator === 'Azul de Metileno' ? 'selected' : ''}>Azul Metileno</option>
              </select>
            </div>
          </div>

          <!-- Carrusel Rotativo de Recipientes + Selección Directa Unificada en Mesa -->
          <div class="vessel-turntable-card">
            <div class="vessel-carousel-bar" style="display:flex; align-items:center; justify-content:space-between; gap:0.4rem;">
              <button
                type="button"
                class="btn btn-arcade"
                id="btn-vessel-prev"
                data-action="vessel-prev"
                title="Recipiente Anterior (<)"
                style="min-width:44px; min-height:44px; font-size:1rem; font-weight:900; padding:0.25rem;"
              >
                ◀
              </button>
              <div style="text-align:center; flex:1; padding:0 0.35rem; min-width:0;">
                <div style="font-size:0.62rem; text-transform:uppercase; color:var(--text-muted-on-paper); font-weight:800; letter-spacing:0.03em;">MESA GIRATORIA DE CRISTALERÍA (&lt; &gt; o clic en mesa)</div>
                <div style="font-size:var(--text-xs); font-weight:900; color:var(--ink-black); display:flex; align-items:center; justify-content:center; gap:0.4rem; flex-wrap:wrap;">
                  <span id="vesselCarouselName">${activeVessel.type === 'erlenmeyer' ? '🔺 Matraz Erlenmeyer' : (activeVessel.type === 'test_tube' ? '🧫 Gradilla con Tubo' : '🧪 Vaso de Precipitados')}${(activeVessel.instanceNumber || 1) > 1 ? ` #${activeVessel.instanceNumber}` : ''}</span>
                  <span class="formula-pill font-bold" id="vesselCarouselCap">${activeVessel.currentVolumeMl.toFixed(1)} / ${activeVessel.maxCapacityMl} mL</span>
                </div>
              </div>
              <button
                type="button"
                class="btn btn-arcade"
                id="btn-vessel-next"
                data-action="vessel-next"
                title="Recipiente Siguiente (>)"
                style="min-width:44px; min-height:44px; font-size:1rem; font-weight:900; padding:0.25rem;"
              >
                ▶
              </button>
            </div>

            <!-- Selector directo de recipientes sobre la mesa (#lab-table-vessel-dock) -->
            <div id="lab-table-vessel-dock" class="lab-table-vessel-dock" role="group" aria-label="Selección directa de recipiente sobre la mesa">
              <button
                type="button"
                class="btn ${activeVessel.id === 'erlenmeyer_150' ? 'btn-primary' : 'btn-arcade'} bench-vessel-pill"
                data-action="select-vessel"
                data-vessel-id="erlenmeyer_150"
              >
                🔺 Matraz 150 mL
              </button>
              <button
                type="button"
                class="btn ${activeVessel.id === 'beaker_250' ? 'btn-primary' : 'btn-arcade'} bench-vessel-pill"
                data-action="select-vessel"
                data-vessel-id="beaker_250"
              >
                🧪 Vaso 250 mL
              </button>
              <button
                type="button"
                class="btn ${activeVessel.id === 'test_tube_1' ? 'btn-primary' : 'btn-arcade'} bench-vessel-pill"
                data-action="select-vessel"
                data-vessel-id="test_tube_1"
              >
                🧫 Tubo 50 mL
              </button>
            </div>
          </div>

          <!-- Wrapper de escenario 2.5D (Lienzo despejado sin notificaciones tapando el vaso) -->
          <div class="stage-25d-wrapper" style="overflow-x:hidden; max-width:100%;">
            <div id="canvasWrapper" class="canvas-wrapper" style="position:relative; width:100%; border:3px solid var(--ink-black); border-radius:4px; overflow:hidden; background:var(--arcade-void); box-shadow:4px 4px 0 var(--ink-black);">
              <canvas id="labCanvas" width="600" height="380" style="display:block; width:100%; height:auto; cursor:pointer;" title="Haz clic en un recipiente lateral de la mesa para rotar hacia él"></canvas>

              <!-- SVG Stage 2.5D encapsulado para preservación de compatibilidad con arnés -->
              <div id="lab-stage-container" style="display:none;" aria-hidden="true">
                ${stageMarkup}
                <input type="range" id="parallax-slider" min="-30" max="30" value="${state.labPreview.parallaxOffset}" />
              </div>

              <!-- Píldora compacta superior izquierda para Ensayo a la Llama -->
              <div id="flameTestHint" style="position:absolute; top:8px; left:8px; display:${flameTestActive ? 'flex' : 'none'}; align-items:center; gap:0.4rem; background:rgba(28, 27, 24, 0.86); border:2px solid #FF6B00; border-radius:4px; padding:0.2rem 0.55rem; color:#FFEE00; font-size:0.7rem; font-weight:700; z-index:10;">
                <span>🔥 Espectro de Llama Activo</span>
              </div>

              <!-- Botones rápidos en esquina superior derecha (+50 mL H2O y Encender / Chispa) -->
              <div class="canvas-quick-overlay">
                <button
                  type="button"
                  class="btn btn-arcade"
                  id="btn-quick-water"
                  data-action="quick-water"
                  title="Añadir 50 mL de Agua Destilada"
                  style="min-height:44px; min-width:44px; padding:0.25rem 0.65rem; font-size:0.72rem; font-weight:800; background:var(--paper-cream); border:2px solid var(--ink-black); box-shadow:2px 2px 0 var(--ink-black);"
                >
                  💧 +50 mL H₂O
                </button>
                <button
                  type="button"
                  class="btn btn-primary"
                  id="btn-quick-ignite"
                  data-action="quick-ignite"
                  title="Chispa / Encender mezcla"
                  style="min-height:44px; min-width:44px; padding:0.25rem 0.65rem; font-size:0.72rem; font-weight:800; background:#FF6B00; border:2px solid var(--ink-black); color:#1C1B18; box-shadow:2px 2px 0 var(--ink-black);"
                >
                  ⚡ Encender / Chispa
                </button>
              </div>
            </div>

            <!-- Dock de Notificaciones FUERA del lienzo (#labNotificationDock) para no obstruir la reacción -->
            <div id="labNotificationDock" class="lab-notification-dock" aria-live="polite">
              ${(() => {
                const bannerUntil = lab.result?.bannerVisibleUntil || 0;
                const showRxnBanner = Boolean(lab.result?.executed && (!bannerUntil || Date.now() < bannerUntil));
                const showReplace = getCanvasLabState().replaceBannerUntil > Date.now();
                const showIdle = !showRxnBanner && !showReplace;
                return `
              <div id="reactionBanner" class="reaction-banner" style="display:${showRxnBanner ? 'flex' : 'none'}; opacity:${showRxnBanner ? '1' : '0'}; justify-content:center; transition:opacity 0.35s ease;">
                <div style="background:var(--paper-cream); border:3px solid var(--ink-black); border-radius:4px; padding:0.45rem 0.85rem; width:100%; display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem;">
                  <span id="reactionBannerBadge" class="badge badge-active">¡Reacción!</span>
                  <div style="font-size:var(--text-xs); line-height:1.25; flex:1;">
                    <div id="reactionBannerEq" class="formula-pill font-bold" style="margin-bottom:0.15rem;">${escapeHtml(lab.result?.equations?.molecular || '')}</div>
                    <div id="reactionBannerDesc" style="color:var(--text-muted-on-paper);">${escapeHtml(resultSummaryText)}</div>
                  </div>
                </div>
              </div>

              <div id="beakerReplaceBanner" class="beaker-replace-banner" style="display:${showReplace ? 'flex' : 'none'}; opacity:${showReplace ? '1' : '0'}; justify-content:center; transition:opacity 0.3s ease;">
                <div style="background:#74B743; color:#1C1B18; border:3px solid var(--ink-black); border-radius:4px; padding:0.45rem 0.75rem; width:100%; font-size:var(--text-xs); font-weight:700; display:flex; align-items:center; gap:0.4rem;">
                  <img src="./assets/icons/ui/icon_restore_sparkle.svg" alt="" width="18" height="18" /><span>🔄 Recipiente destruido por la explosión. <strong>Se ha colocado un recipiente completamente nuevo y vacío (0 mL, 20 °C)</strong>.</span>
                </div>
              </div>

              ${showIdle ? `
                <div class="lab-notification-idle">
                  💡 Selecciona «Llenar» o mantén presionado un reactivo para llenar el recipiente · Usa Agitador o ⚡ Chispa para activar reacciones.
                </div>
              ` : ''}`;
              })()}
            </div>
          </div>

          <!-- Dispensador de Agua (Water Tap) con Comportamiento 'Hold to Pour' -->
          <div class="water-tap-container lab-subpanel">
            <div class="lab-subpanel-head">
              <strong class="lab-subpanel-title">🚰 Dispensador de Agua (Hold-to-Pour)</strong>
              <span id="waterTapStatusBadge" class="formula-pill" style="font-size:0.68rem;">Listo (H₂O Destilada)</span>
            </div>
            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.4rem;">
              <button
                type="button"
                class="btn btn-primary"
                id="btn-hold-water-tap"
                data-action="hold-water-tap"
                style="flex:1.4 1 170px; min-height:44px; font-weight:900; font-size:var(--text-xs); user-select:none;"
                title="Mantén presionado para verter agua de forma continua"
              >
                💧 Mantén para verter H₂O
              </button>
              <div class="water-speed-grid" id="waterFlowSpeedGroup">
                <button type="button" class="btn ${lab.waterFlowSpeed === 1 ? 'btn-primary' : 'btn-arcade'} water-speed-btn" data-action="set-water-speed" data-speed="1" title="1 mL por segundo" style="width:100%; min-height:44px; padding:0 0.25rem; font-size:0.7rem; font-weight:800;">Lento</button>
                <button type="button" class="btn ${!lab.waterFlowSpeed || lab.waterFlowSpeed === 10 ? 'btn-primary' : 'btn-arcade'} water-speed-btn" data-action="set-water-speed" data-speed="10" title="10 mL por segundo" style="width:100%; min-height:44px; padding:0 0.25rem; font-size:0.7rem; font-weight:800;">Normal</button>
                <button type="button" class="btn ${lab.waterFlowSpeed === 100 ? 'btn-primary' : 'btn-arcade'} water-speed-btn" data-action="set-water-speed" data-speed="100" title="100 mL por segundo" style="width:100%; min-height:44px; padding:0 0.25rem; font-size:0.7rem; font-weight:800;">Rápido</button>
              </div>
            </div>
          </div>

          <!-- Panel Inferior de Equipos y Termostato Unificado -->
          <div class="bottom-lab-controls lab-subpanel" style="display:flex; flex-direction:column; gap:0.6rem; box-shadow:3px 3px 0 var(--ink-black);">
            <!-- Control Térmico y Termostato Ergonómico Unificado (-40 °C a 800 °C) -->
            ${temperatureControlsHtml}

            <!-- Reloj Virtual y Escala de Tiempo (Oculto visualmente por solicitud del usuario) -->
            <div id="lab-phase8-support-panel" style="display:none;" aria-hidden="true">
              ${virtualClockControlsHtml}
            </div>
            <div aria-hidden="true" style="position:fixed; top:0; left:0; width:320px; opacity:0; pointer-events:none; z-index:-999; display:flex; flex-wrap:wrap; align-items:center; gap:0.35rem;">
              <span style="font-size:var(--text-xs); font-weight:700; margin-right:0.25rem;">⏱️ Reloj:</span>
              <button type="button" class="btn ${clockSpeed === 0 ? 'btn-primary' : 'btn-arcade'}" id="btn-clock-0x" data-action="clock-speed" data-speed="0" style="min-height:44px; min-width:44px; padding:0.2rem 0.4rem; font-weight:700;">0x (Pausa)</button>
              <button type="button" class="btn ${clockSpeed === 0.25 ? 'btn-primary' : 'btn-arcade'}" id="btn-clock-025x" data-action="clock-speed" data-speed="0.25" style="min-height:44px; min-width:44px; padding:0.2rem 0.4rem; font-weight:700;">0.25x</button>
              <button type="button" class="btn ${clockSpeed === 0.5 ? 'btn-primary' : 'btn-arcade'}" id="btn-clock-05x" data-action="clock-speed" data-speed="0.5" style="min-height:44px; min-width:44px; padding:0.2rem 0.4rem; font-weight:700;">0.5x</button>
              <button type="button" class="btn ${clockSpeed === 1 ? 'btn-primary' : 'btn-arcade'}" id="btn-clock-1x" data-action="clock-speed" data-speed="1" style="min-height:44px; min-width:44px; padding:0.2rem 0.4rem; font-weight:700;">1x</button>
              <button type="button" class="btn ${clockSpeed === 2 ? 'btn-primary' : 'btn-arcade'}" id="btn-clock-2x" data-action="clock-speed" data-speed="2" style="min-height:44px; min-width:44px; padding:0.2rem 0.4rem; font-weight:700;">2x</button>
              <button type="button" class="btn ${clockSpeed === 4 ? 'btn-primary' : 'btn-arcade'}" id="btn-clock-4x" data-action="clock-speed" data-speed="4" style="min-height:44px; min-width:44px; padding:0.2rem 0.4rem; font-weight:700;">4x</button>
              <button type="button" class="btn btn-arcade" id="btn-clock-reset" data-action="clock-reset" style="min-height:44px; padding:0.2rem 0.5rem; font-size:var(--text-xs);">🔄 Reset</button>
            </div>

            <!-- Fila de Herramientas Interactivas Uniforme (2×2) -->
            <div class="lab-bench-tools-grid">
              <button type="button" class="btn ${stirrerActive ? 'btn-primary' : 'btn-arcade'}" id="stirrerBtn" data-action="toggle-stirrer" style="width:100%; min-height:44px; font-weight:800; font-size:0.75rem;">
                🌀 <span id="stirrerBtnText">Agitador: ${stirrerActive ? 'ON' : 'OFF'}</span>
              </button>
              <button type="button" class="btn ${flameTestActive ? 'btn-primary' : 'btn-arcade'}" id="flameTestBtn" data-action="toggle-flame-test" style="width:100%; min-height:44px; font-weight:800; font-size:0.75rem;">
                ✨ <span>Prueba Llama</span>
              </button>
              <button type="button" class="btn btn-arcade" id="btn-hold-drain-tap" data-action="hold-drain-tap" title="Mantén presionado para drenar gradualmente" style="width:100%; min-height:44px; font-weight:800; font-size:0.75rem; user-select:none;">
                💧 <span>Vaciar Gradual</span>
              </button>
              <button type="button" class="btn btn-danger" id="btn-clear-beaker" data-action="clear-beaker" style="width:100%; min-height:44px; font-weight:800; font-size:0.75rem;">
                <img src="./assets/icons/ui/icon_trash_empty.svg" alt="" width="14" height="14" style="vertical-align:middle;" /> <span>Vaciar Todo</span>
              </button>
              <!-- Botón alias para compatibilidad de pruebas -->
              <button type="button" id="btn-open-synthesizer" data-action="open-modal-synthesizer" style="display:none;" aria-hidden="true"></button>
            </div>

            <!-- Botón Central de Evaluación de Reacción -->
            <button
              type="button"
              class="btn btn-primary"
              id="btn-run-reaction"
              data-action="run-reaction"
              style="width:100%; min-height:50px; font-weight:900; font-size:var(--text-sm); text-transform:uppercase; letter-spacing:0.05em; box-shadow:3px 3px 0 var(--ink-black);"
            >
              ${escapeHtml(dict.lab.btnMix || '⚡ Evaluar Reacción Química')}
            </button>
          </div>
        </section>

        <!-- COLUMNA DERECHA (3 cols): Newt-ON (Tutor Robot IA), Contenido, Instrumentos Modulares y Registro -->
        <aside class="ink-card lab-col-logs" id="col-vessel-right" style="display:flex; flex-direction:column; gap:0.65rem;">
          <!-- Bloque 0: Newt-ON (Tutor Robot IA) Context-Aware (alineado al experimento y diálogo) -->
          ${(() => {
            const tutorState = resolveTutorSpriteForState(lab);
            return `
          <div id="lab-ai-tutor-card" style="border:2.5px solid var(--ink-black); background:#EAE1CE; padding:0.55rem; border-radius:6px; box-shadow:3px 3px 0 var(--ink-black); display:flex; flex-direction:column; gap:0.45rem;">
            <div style="display:flex; align-items:flex-start; gap:0.55rem;">
              ${renderRobotSpriteHtml(tutorState.spriteId, 64, 'lab-tutor-avatar')}
              <div style="flex:1; min-width:0; background:#FFFDF8; border:2px solid #1C1B18; border-radius:6px; padding:0.38rem 0.5rem; position:relative;">
                <div style="font-size:0.64rem; font-weight:900; color:#1572B6; text-transform:uppercase; margin-bottom:0.15rem;">
                  🤖 ${escapeHtml(tutorState.moodLabel)}
                </div>
                <p style="margin:0; font-size:0.7rem; line-height:1.25; color:#1C1B18; font-weight:700;">
                  ${escapeHtml(tutorState.speechEs)}
                </p>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-primary"
              id="btn-open-ai-tutor-direct"
              data-action="open-ai-tutor-direct"
              style="width:100%; min-height:44px; font-size:0.74rem; font-weight:800;"
            >
              💬 Consultar a Newt-ON sobre este ensayo
            </button>
          </div>`;
          })()}

          <!-- Bloque 1: Contenido del Vaso -->
          <div class="lab-subpanel lab-subpanel--paper">
            <div class="lab-subpanel-head">
              <h3 class="lab-subpanel-title">🔬 Contenido del Vaso</h3>
              <span id="speciesCountBadge" class="formula-pill font-bold" style="font-size:0.7rem;">
                <span id="lab-component-count">${activeVessel.components.length}</span> sustancias
              </span>
            </div>

            <div id="beakerContentsList" style="max-height:175px; overflow-y:auto; padding-right:0.2rem;">
              ${beakerContentsListHtml}
            </div>

            <ul class="feature-list" id="lab-vessel-components-list" style="display:none;" aria-hidden="true">
              ${componentsHtml}
            </ul>
          </div>

          <!-- Bloque 2: Gabinete de Instrumentos Modulares (Grilla uniforme 2×3) -->
          <div class="lab-subpanel">
            <div class="lab-subpanel-head">
              <h3 class="lab-subpanel-title">🧰 Instrumentos de Diagnóstico</h3>
            </div>
            <div class="lab-instruments-grid">
              <button type="button" class="btn ${activeInstrumentId === 'bunsen_burner' ? 'btn-primary' : 'btn-arcade'}" id="btn-bunsen-burner" data-instrument-select="bunsen_burner" style="width:100%; min-height:44px; font-size:0.72rem; font-weight:800; padding:0.2rem 0.35rem;">🔥 Bunsen</button>
              <button type="button" class="btn ${activeInstrumentId === 'flame_tester' ? 'btn-primary' : 'btn-arcade'}" id="btn-flame-test" data-instrument-select="flame_tester" style="width:100%; min-height:44px; font-size:0.72rem; font-weight:800; padding:0.2rem 0.35rem;">✨ Llama</button>
              <button type="button" class="btn ${activeInstrumentId === 'ph_meter' ? 'btn-primary' : 'btn-arcade'}" id="btn-tool-ph-meter" data-instrument-select="ph_meter" style="width:100%; min-height:44px; font-size:0.72rem; font-weight:800; padding:0.2rem 0.35rem;">🧪 Peachímetro</button>
              <button type="button" class="btn ${activeInstrumentId === 'indicator_dropper' ? 'btn-primary' : 'btn-arcade'}" id="btn-tool-indicator-dropper" data-instrument-select="indicator_dropper" style="width:100%; min-height:44px; font-size:0.72rem; font-weight:800; padding:0.2rem 0.35rem;">💧 Gotero</button>
              <button type="button" class="btn ${activeInstrumentId === 'gas_collector_tester' ? 'btn-primary' : 'btn-arcade'}" id="btn-tool-gas-test" data-instrument-select="gas_collector_tester" style="width:100%; min-height:44px; font-size:0.72rem; font-weight:800; padding:0.2rem 0.35rem;">🫧 Gases</button>
              <button type="button" class="btn btn-arcade" id="btn-open-minigames" data-nav-route="tools" style="width:100%; min-height:44px; font-size:0.72rem; font-weight:800; padding:0.2rem 0.35rem;">🎮 Minijuegos</button>
              <button type="button" class="btn btn-phase-locked" id="btn-plugins-locked" disabled style="display:none;" aria-hidden="true">Plugins</button>
            </div>
            ${renderActiveInstrumentPanelHtml(lab, dict, lang)}
          </div>

          <!-- Bloque 3: Registro de Reacciones Químicas -->
          <div class="lab-subpanel lab-subpanel--paper" style="flex:1; display:flex; flex-direction:column;">
            <div class="lab-subpanel-head">
              <h3 class="lab-subpanel-title">📜 Registro de Reacciones</h3>
              <button
                type="button"
                class="btn btn-arcade"
                id="btn-clear-reaction-log"
                data-action="clear-reaction-log"
                style="font-size:0.68rem; padding:0.15rem 0.5rem; min-height:32px; min-width:56px;"
              >
                Limpiar
              </button>
            </div>

            <div id="reactionLogContainer" style="max-height:210px; overflow-y:auto; padding-right:0.2rem; flex:1;">
              ${reactionLogHtml}
            </div>

            <p id="lab-result-summary" role="status" aria-live="polite" style="font-size:var(--text-xs); font-weight:700; margin:0.45rem 0 0 0;">
              ${escapeHtml(resultSummaryText)}
            </p>

            <div style="display:none;" aria-hidden="true">
              <span id="lab-additions-count">${lab.additions.length}</span>
              <ul class="feature-list" id="lab-additions-history-list">${additionsHistoryHtml}</ul>
              <ul class="feature-list" id="lab-action-log-list">${actionLogHtml}</ul>
            </div>
          </div>
        </aside>

      </div>

      <!-- Consola Analítica Integrada Inferior (acoplada directamente a la estación de trabajo) -->
      <section id="lab-analysis-deck" class="ink-card lab-analysis-console" aria-label="Análisis de reacción, pH, solubilidad y estequiometría">
        <div class="lab-subpanel-head" style="margin-bottom:0;">
          <h2 class="lab-subpanel-title" style="font-size:var(--text-sm);">📊 Consola Analítica Integrada (Reacción · pH · Solubilidad · Estequiometría)</h2>
          <span class="badge badge-confirmed" style="white-space:nowrap;">${escapeHtml(activeVessel.nameEs || 'Vaso Activo')}</span>
        </div>
        <div class="lab-analysis-console-grid">
          ${reactionSectionHtml}
          ${phPanelHtml}
          ${solubilityPanelHtml}
          ${breakdownHtml}
        </div>
      </section>

      <!-- Modales Especializados Neo-Vintage (Fase D + Guía) -->
      ${renderPeriodicModalHtml(state, dict, lang)}
      ${renderSynthModalHtml(state, dict, lang)}
      ${renderExperimentsModalHtml(state, dict, lang)}
      ${renderTypewriterLogModalHtml(state, dict, lang)}
      ${renderReactionDetailAiModalHtml(state, dict, lang)}
    </section>
  `;
}

function renderActiveInstrumentPanelHtml(lab, dict, lang) {
  const activeInstrumentId = lab?.activeInstrumentId;
  if (!activeInstrumentId) return '';

  const def = getInstrumentDefinition(activeInstrumentId);
  if (!def) return '';

  const instName = lang === 'en' ? def.nameEn : def.nameEs;
  const instDesc = lang === 'en' ? def.descriptionEn : def.descriptionEs;
  const state = lab.instrumentsState?.[activeInstrumentId] || def.initialState;

  let instrumentControlsHtml = '';

  if (activeInstrumentId === 'bunsen_burner') {
    const isIgnited = Boolean(state.ignited);
    const mode = state.flameMode || 'off';
    const modeBadge = isIgnited
      ? (mode === 'non_luminous' ? 'Llama Azul (~950 °C)' : 'Llama Amarilla (~450 °C)')
      : 'Apagado';

    instrumentControlsHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.45rem;">
        <span style="font-size:var(--text-xs); font-weight:700;">${escapeHtml(dict.lab.instrumentStatusLabel || 'Estado:')}</span>
        <span class="badge ${isIgnited ? 'badge-confirmed' : 'badge-verify'}" id="lab-bunsen-status-badge">
          ${escapeHtml(modeBadge)}
        </span>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.45rem;">
        <button
          type="button"
          class="btn ${isIgnited && mode === 'non_luminous' ? 'btn-primary' : 'btn-arcade'}"
          id="btn-burner-ignite-blue"
          data-instrument-action="ignite"
          data-param-flame-mode="non_luminous"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          🔵 Llama Azul (Oxidante)
        </button>
        <button
          type="button"
          class="btn ${isIgnited && mode === 'luminous' ? 'btn-primary' : 'btn-arcade'}"
          id="btn-burner-ignite-yellow"
          data-instrument-action="ignite"
          data-param-flame-mode="luminous"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          🟡 Llama Amarilla
        </button>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.45rem;">
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-burner-heat"
          data-instrument-action="heat_vessel"
          data-param-step-celsius="15"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
          ${!isIgnited ? 'disabled' : ''}
        >
          ♨ Calentar Recipiente (+15 °C)
        </button>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-burner-extinguish"
          data-instrument-action="extinguish"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
          ${!isIgnited ? 'disabled' : ''}
        >
          ✕ Apagar Mechero
        </button>
      </div>
    `;
  } else if (activeInstrumentId === 'flame_tester') {
    const isLoaded = Boolean(state.loopLoaded);
    const emission = state.emissionResult;

    instrumentControlsHtml = `
      <div class="badge badge-verify" id="lab-flame-disclaimer" style="display:block; text-align:left; white-space:normal; margin-bottom:0.45rem; padding:0.45rem; font-size:0.72rem; line-height:1.35;">
        <strong>FÍSICA CUÁNTICA VS COMBUSTIÓN:</strong> ${escapeHtml(dict.lab.emissionVsCombustionNotice)}
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.45rem;">
        <span style="font-size:var(--text-xs); font-weight:700;">${escapeHtml(dict.lab.instrumentStatusLabel || 'Estado:')}</span>
        <span class="badge ${isLoaded ? 'badge-confirmed' : 'badge-verify'}" id="lab-flame-loop-status-badge">
          ${isLoaded ? 'Muestra impregnada en asa' : 'Asa limpia'}
        </span>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.45rem;">
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-flame-dip"
          data-instrument-action="dip_loop"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          🧪 Impregnar Asa con Muestra
        </button>
        <button
          type="button"
          class="btn btn-primary"
          id="btn-flame-burn"
          data-instrument-action="burn_sample"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
          ${!isLoaded ? 'disabled' : ''}
        >
          🔥 Introducir a la Llama
        </button>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-flame-clean"
          data-instrument-action="clean_loop"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          🧼 Calcinar / Limpiar Asa
        </button>
      </div>
      ${emission ? `
        <div id="lab-flame-emission-box" style="margin-top:0.45rem; padding:0.5rem; border:2px solid var(--ink-black); border-radius:3px; background:${emission.colorHex || '#FFEE00'}; color:${emission.colorHex === '#FFEE00' ? '#1C1B18' : '#FFF'}; font-weight:700; text-align:center;">
          <div style="font-size:0.85rem;">${escapeHtml(emission.diagnostic ? `${emission.spectrumLabelEs} (Catión ${emission.cationSymbol})` : 'Sin emisión diagnóstica en el visible')}</div>
          ${emission.wavelengthNm ? `<div style="font-size:0.75rem; font-family:monospace;">λ = ${emission.wavelengthNm} nm</div>` : ''}
        </div>
      ` : ''}
    `;
  } else if (activeInstrumentId === 'ph_meter') {
    const isImmersed = Boolean(state.immersed);
    const reading = state.lastReading;

    instrumentControlsHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.45rem;">
        <span style="font-size:var(--text-xs); font-weight:700;">${escapeHtml(dict.lab.instrumentStatusLabel || 'Estado:')}</span>
        <span class="badge ${isImmersed ? 'badge-confirmed' : 'badge-verify'}" id="lab-ph-probe-status-badge">
          ${isImmersed ? 'Sonda sumergida en solución' : 'Sonda fuera de solución'}
        </span>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.45rem;">
        <button
          type="button"
          class="btn ${isImmersed ? 'btn-primary' : 'btn-arcade'}"
          id="btn-ph-immerse"
          data-instrument-action="immerse"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          ⬇ Sumergir Electrodo
        </button>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-ph-read"
          data-instrument-action="read_telemetry"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
          ${!isImmersed ? 'disabled' : ''}
        >
          📊 Leer Telemetría
        </button>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-ph-remove"
          data-instrument-action="remove"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
          ${!isImmersed ? 'disabled' : ''}
        >
          ⬆ Retirar Electrodo
        </button>
      </div>
      ${reading ? `
        <div id="lab-ph-meter-reading-box" class="formula-pill" style="display:block; text-align:center; font-size:0.85rem; font-weight:700; margin-top:0.4rem; padding:0.4rem;">
          pH medido: ${reading.ph.toFixed(2)} · Temp: ${reading.temperatureC.toFixed(1)} °C · PT100 OK
        </div>
      ` : ''}
    `;
  } else if (activeInstrumentId === 'indicator_dropper') {
    const selectedInd = state.selectedIndicatorId || 'phenolphthalein';

    instrumentControlsHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.45rem;">
        <span style="font-size:var(--text-xs); font-weight:700;">Indicador en gotero:</span>
        <span class="badge badge-confirmed" id="lab-dropper-indicator-badge">
          ${selectedInd === 'universal_indicator' ? 'Indicador Universal' : 'Fenolftaleína'}
        </span>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.45rem;">
        <button
          type="button"
          class="btn ${selectedInd === 'phenolphthalein' ? 'btn-primary' : 'btn-arcade'}"
          id="btn-select-indicator-phen"
          data-instrument-action="select_indicator"
          data-param-indicator-id="phenolphthalein"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          Fenolftaleína
        </button>
        <button
          type="button"
          class="btn ${selectedInd === 'universal_indicator' ? 'btn-primary' : 'btn-arcade'}"
          id="btn-select-indicator-univ"
          data-instrument-action="select_indicator"
          data-param-indicator-id="universal_indicator"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          Universal
        </button>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.45rem;">
        <button
          type="button"
          class="btn btn-primary"
          id="btn-dropper-dose"
          data-instrument-action="dose_drops"
          data-param-drops="3"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          💧 Dosificar 3 Gotas (~0.15 mL)
        </button>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-dropper-rinse"
          data-instrument-action="rinse"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          🧼 Enjuagar Gotero
        </button>
      </div>
    `;
  } else if (activeInstrumentId === 'gas_collector_tester') {
    const trappedId = state.trappedGasId;
    const trappedFormula = state.trappedGasFormula;
    const splintRes = state.splintTestResult;

    instrumentControlsHtml = `
      <div class="badge badge-verify" id="lab-gas-safety-disclaimer" style="display:block; text-align:left; white-space:normal; margin-bottom:0.45rem; padding:0.45rem; font-size:0.72rem; line-height:1.35;">
        <strong>⚠️ AVISO DE SEGURIDAD DIDÁCTICA:</strong> Las pruebas con astilla e ignición son simulaciones educativas controladas. Nunca reproduzca mezclas reactivas peligrosas sin protocolos de seguridad homologados.
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.45rem;">
        <span style="font-size:var(--text-xs); font-weight:700;">${escapeHtml(dict.lab.instrumentStatusLabel || 'Estado:')}</span>
        <span class="badge ${trappedId ? 'badge-confirmed' : 'badge-verify'}" id="lab-gas-trap-status-badge">
          ${trappedId ? `Gas atrapado: ${trappedFormula}` : 'Campana vacía'}
        </span>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.45rem;">
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-gas-trap"
          data-instrument-action="trap_gas"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          🫧 Capturar Gas Desprendido
        </button>
        <button
          type="button"
          class="btn btn-primary"
          id="btn-gas-splint"
          data-instrument-action="virtual_splint_test"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
          ${!trappedId ? 'disabled' : ''}
        >
          🪵 Prueba con Astilla / Llama
        </button>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-gas-vent"
          data-instrument-action="vent_gas"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
          ${!trappedId ? 'disabled' : ''}
        >
          💨 Purgar / Evacuar Gas
        </button>
      </div>
      ${splintRes ? `
        <div id="lab-gas-splint-result-box" style="margin-top:0.45rem; padding:0.5rem; border:2px solid var(--ink-black); border-radius:3px; background:#FFF3E8;">
          <strong style="font-size:0.85rem; color:#1C1B18;">${escapeHtml(splintRes.titleEs)}</strong>
          <p style="margin:0.25rem 0 0 0; font-size:0.75rem; color:#1C1B18;">${escapeHtml(splintRes.observationEs)}</p>
        </div>
      ` : ''}
    `;
  }

  return `
    <div
      class="ink-card instrument-panel-box"
      id="lab-active-instrument-panel"
      role="region"
      aria-live="polite"
      aria-label="${escapeHtml(instName)}"
      data-active-instrument="${escapeHtml(activeInstrumentId)}"
      style="border:2.5px solid var(--ink-black); background:var(--comic-cream, #FFFDF8); padding:0.75rem; margin-top:0.75rem; border-radius:4px; box-shadow:3px 3px 0 var(--ink-black);"
    >
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.4rem;">
        <div>
          <strong style="font-size:var(--text-xs); text-transform:uppercase; letter-spacing:0.04em;">
            🛠️ ${escapeHtml(dict.lab.activeInstrumentTitle || 'Instrumento Activo:')}
          </strong>
          <div style="font-size:var(--text-sm); font-weight:700;">
            ${def.visualAssets?.icon || '⚙️'} ${escapeHtml(instName)}
          </div>
        </div>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-instrument-close-top"
          data-action="instrument-close"
          style="min-height:44px; min-width:44px; font-weight:700;"
          title="${escapeHtml(dict.lab.btnCloseInstrument || 'Cerrar')}"
          aria-label="${escapeHtml(dict.lab.btnCloseInstrument || 'Cerrar instrumento')}"
        >
          ✕
        </button>
      </div>

      <p style="font-size:var(--text-xs); color:var(--text-muted-on-paper); margin-bottom:0.6rem;">
        ${escapeHtml(instDesc)}
      </p>

      ${instrumentControlsHtml}

      <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-top:0.6rem; border-top:1px dashed var(--ink-black); padding-top:0.5rem;">
        <button
          type="button"
          class="btn btn-danger"
          id="btn-instrument-cancel"
          data-action="instrument-cancel"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          ${escapeHtml(dict.lab.btnCancelInstrument || '✕ Cancelar')}
        </button>
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-instrument-close"
          data-action="instrument-close"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          ${escapeHtml(dict.lab.btnCloseInstrument || 'Cerrar')}
        </button>
      </div>
    </div>
  `;
}

function renderCatalogView(state, dict, catalogRepo) {
  const lang = state.settings.language === 'en' ? 'en' : 'es';
  const ui = state.catalogUi;

  const allRecords = catalogRepo ? catalogRepo.getAllSubstances() : [];
  const filteredRecords = catalogRepo
    ? catalogRepo.querySubstances({
        search: ui.searchQuery,
        category: ui.categoryFilter,
        verificationStatus: ui.verificationFilter,
        entityKind: ui.entityKindFilter
      })
    : [];

  const validationReport = catalogRepo
    ? catalogRepo.getValidationReport()
    : { valid: true, validCount: 0, rejectedCount: 0 };

  // Selección activa: sustancia elegida si está entre los filtrados, o la primera coincidencia
  let selectedRecord = null;
  if (filteredRecords.length > 0) {
    selectedRecord = filteredRecords.find((r) => r.id === ui.selectedSubstanceId) || filteredRecords[0];
  }

  // Opciones dinámicas de categorías desde el diccionario
  const categoryOptionsHtml = Object.entries(dict.catalog.categories).map(([catKey, label]) => {
    const selectedAttr = ui.categoryFilter === catKey ? 'selected' : '';
    return `<option value="${escapeHtml(catKey)}" ${selectedAttr}>${escapeHtml(label)}</option>`;
  }).join('');

  // Opciones de estado de verificación desde el diccionario
  const verificationOptionsHtml = Object.entries(dict.catalog.verifications).map(([verKey, label]) => {
    const selectedAttr = ui.verificationFilter === verKey ? 'selected' : '';
    return `<option value="${escapeHtml(verKey)}" ${selectedAttr}>${escapeHtml(label)}</option>`;
  }).join('');

  const listItemsHtml = filteredRecords.length > 0
    ? filteredRecords.map((rec) => {
        const isSelected = selectedRecord && selectedRecord.id === rec.id;
        const localizedName = rec.names[lang] || rec.names.es;
        const categoryLabel = dict.catalog.categories[rec.category] || rec.category;
        const entityLabel = dict.catalog.entityKinds[rec.entityKind] || rec.entityKind;
        const formulaText = rec.formula || 'N/A';

        return `
          <button
            type="button"
            class="catalog-item-card ${isSelected ? 'is-selected' : ''}"
            data-select-substance="${escapeHtml(rec.id)}"
            data-substance-card="${escapeHtml(rec.id)}"
            aria-pressed="${isSelected ? 'true' : 'false'}"
          >
            <div class="catalog-item-header">
              <span class="catalog-item-title">${escapeHtml(localizedName)}</span>
              <span class="formula-pill">${escapeHtml(formulaText)}</span>
            </div>
            <div class="catalog-item-meta">
              <span class="badge badge-confirmed">${escapeHtml(categoryLabel)}</span>
              <span class="badge badge-phase-pending">${escapeHtml(entityLabel)}</span>
              ${renderBadge(rec.verificationStatus, dict)}
            </div>
          </button>
        `;
      }).join('')
    : `
      <div class="ink-illustration-box" id="catalog-empty-results">
        ${renderCatalogEmptyShelfArt()}
        <span class="working-asset-caption">${escapeHtml(dict.catalog.emptySearchTitle)}</span>
        <p style="font-size:var(--text-sm); margin-top:0.25rem;">${escapeHtml(dict.catalog.emptySearchDesc)}</p>
      </div>
    `;

  const detailHtml = selectedRecord
    ? renderSubstanceDetailPanel(selectedRecord, lang, dict)
    : `
      <div class="ink-card" id="catalog-detail-empty">
        <h3>${escapeHtml(dict.catalog.detailSheetTitle)}</h3>
        <p>${escapeHtml(dict.catalog.emptySearchDesc)}</p>
      </div>
    `;

  return `
    <section data-view="catalog" style="display:flex; flex-direction:column; gap:1.15rem;">
      <article class="ink-card">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.4rem;">
          <h2>${escapeHtml(dict.catalog.title)}</h2>
          <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
            <span class="badge badge-confirmed" id="catalog-schema-audit-badge" data-valid-count="${validationReport.validCount}">
              ${escapeHtml(dict.catalog.validatorBannerTitle)} ${validationReport.validCount} ${escapeHtml(dict.catalog.validatorBannerOk)}
            </span>
          </div>
        </div>
        <p style="margin-bottom:0.85rem;">${escapeHtml(dict.catalog.subtitle)}</p>

        <!-- Barra de búsqueda y filtros combinados -->
        <div class="catalog-controls-grid">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="catalog-search-input">${escapeHtml(dict.catalog.searchLabel)}</label>
            <input
              id="catalog-search-input"
              type="search"
              class="form-input"
              value="${escapeHtml(ui.searchQuery)}"
              placeholder="${escapeHtml(dict.catalog.searchPlaceholder)}"
              autocomplete="off"
            />
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="catalog-category-select">${escapeHtml(dict.catalog.categoryFilterLabel)}</label>
            <select id="catalog-category-select" class="form-select">
              ${categoryOptionsHtml}
            </select>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="catalog-verification-select">${escapeHtml(dict.catalog.verificationFilterLabel)}</label>
            <select id="catalog-verification-select" class="form-select">
              ${verificationOptionsHtml}
            </select>
          </div>

          <div style="display:flex; align-items:flex-end;">
            <button
              type="button"
              class="btn btn-arcade"
              id="btn-reset-catalog-filters"
              data-action="reset-catalog-filters"
              style="width:100%;"
            >
              ${escapeHtml(dict.catalog.resetFiltersBtn)}
            </button>
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.75rem;">
          <strong id="catalog-results-count" role="status" aria-live="polite" data-filtered-count="${filteredRecords.length}" data-total-count="${allRecords.length}">
            ${escapeHtml(dict.catalog.resultsCountLabel)} ${filteredRecords.length} / ${allRecords.length}
          </strong>
        </div>

        <div class="catalog-layout">
          <!-- Columna izquierda: Lista de sustancias -->
          <div class="catalog-list" id="catalog-substance-list" role="region" aria-label="Lista de sustancias del catálogo">
            ${listItemsHtml}
          </div>

          <!-- Columna derecha: Ficha técnica detallada -->
          <div id="catalog-detail-container">
            ${detailHtml}
          </div>
        </div>
      </article>
    </section>
  `;
}

function renderSubstanceDetailPanel(rec, lang, dict) {
  const localizedName = rec.names[lang] || rec.names.es;
  const secondaryLang = lang === 'es' ? 'en' : 'es';
  const secondaryName = rec.names[secondaryLang] || '';
  const formulaText = rec.formula || 'N/A';
  const categoryLabel = dict.catalog.categories[rec.category] || rec.category;
  const entityLabel = dict.catalog.entityKinds[rec.entityKind] || rec.entityKind;
  const stpStateLabel = dict.catalog.referenceStates[rec.referenceState] || rec.referenceState;
  const synonymsList = rec.synonyms[lang] && rec.synonyms[lang].length > 0
    ? rec.synonyms[lang].join(', ')
    : '—';

  const presentationsHtml = rec.presentations.map((pres) => {
    const label = lang === 'en' ? pres.labelEn : pres.labelEs;
    const conc = pres.concentration;
    const hasConc = conc && conc.value !== null && conc.value !== undefined;
    const concText = hasConc
      ? `${conc.value} ${conc.unit || ''}`.trim()
      : `${pres.defaultUnit}`;

    return `
      <li class="feature-item" data-presentation-id="${escapeHtml(pres.id)}">
        <div>
          <strong>${escapeHtml(label)}</strong>
          <div style="font-size:var(--text-xs); color:var(--text-muted-on-paper);">
            ${escapeHtml(pres.formType)} · ${escapeHtml(pres.defaultUnit)}
          </div>
        </div>
        <span class="formula-pill">${escapeHtml(concText)}</span>
      </li>
    `;
  }).join('');

  const propertiesEntries = Object.entries(rec.properties);
  const propertiesHtml = propertiesEntries.map(([propKey, propDesc]) => {
    const propLabel = dict.catalog.propertyNames[propKey] || propKey;
    const hasExplicitValue = propDesc.value !== null && propDesc.value !== undefined;

    let valueHtml = '';
    if (hasExplicitValue) {
      const formattedVal = `${propDesc.value}${propDesc.unit ? ` ${propDesc.unit}` : ''}`;
      valueHtml = `
        <span class="formula-pill" data-prop-value="${escapeHtml(String(propDesc.value))}" data-prop-unit="${escapeHtml(propDesc.unit || '')}">
          ${escapeHtml(formattedVal)}
        </span>
        ${renderBadge(propDesc.status, dict)}
      `;
    } else {
      valueHtml = `
        <span data-prop-null="true" data-prop-status="${escapeHtml(propDesc.status)}">
          ${renderBadge(propDesc.status, dict)}
        </span>
      `;
    }

    const noteText = lang === 'en' ? propDesc.noteEn : propDesc.noteEs;
    const noteHtml = noteText
      ? `<div style="font-size:var(--text-xs); color:var(--text-muted-on-paper); width:100%; margin-top:0.15rem;">${escapeHtml(noteText)}</div>`
      : '';

    const blockedCalcWarning = !propDesc.usableForCriticalCalculations && propDesc.status === 'pending_review'
      ? `<div style="font-size:var(--text-xs); font-weight:700; color:#8A2BE2; width:100%;">${escapeHtml(dict.catalog.criticalGuardNotice)}</div>`
      : '';

    return `
      <div class="detail-prop-row" data-prop-key="${escapeHtml(propKey)}" data-usable-critical="${propDesc.usableForCriticalCalculations ? 'true' : 'false'}">
        <span class="detail-prop-label">${escapeHtml(propLabel)}</span>
        <div class="detail-prop-value">
          ${valueHtml}
        </div>
        ${noteHtml}
        ${blockedCalcWarning}
      </div>
    `;
  }).join('');

  const sourceNotes = lang === 'en' ? rec.sourceRecord.notesEn : rec.sourceRecord.notesEs;

  return `
    <aside class="ink-card" id="substance-detail-panel" data-selected-substance-id="${escapeHtml(rec.id)}">
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-start; gap:0.75rem; margin-bottom:0.65rem;">
        <div style="display:flex; align-items:center; gap:0.75rem;">
          ${renderSubstanceVialArt(rec.category, rec.formulaAscii || rec.symbol || rec.id.toUpperCase())}
          <div>
            <span style="font-size:var(--text-xs); font-family:var(--font-mono); text-transform:uppercase; color:var(--text-muted-on-paper);">
              ${escapeHtml(dict.catalog.detailSheetTitle)} · ID: ${escapeHtml(rec.id)}
            </span>
            <h3 id="detail-substance-name" style="margin-bottom:0.1rem;">${escapeHtml(localizedName)}</h3>
            ${secondaryName ? `<span style="font-size:var(--text-xs); color:var(--text-muted-on-paper);">${escapeHtml(secondaryName)}</span>` : ''}
          </div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:0.35rem;">
          ${renderBadge(rec.verificationStatus, dict)}
        </div>
      </div>

      <!-- Identidad química pura -->
      <div style="display:flex; flex-wrap:wrap; gap:0.45rem; align-items:center; margin-bottom:0.85rem;">
        <span class="formula-pill" id="detail-substance-formula">${escapeHtml(formulaText)}</span>
        ${rec.symbol ? `<span class="formula-pill">Sym: ${escapeHtml(rec.symbol)}</span>` : ''}
        <span class="badge badge-confirmed">${escapeHtml(categoryLabel)}</span>
        <span class="badge badge-phase-pending">${escapeHtml(dict.catalog.entityKindLabel)} ${escapeHtml(entityLabel)}</span>
        <span class="badge badge-phase-active">${escapeHtml(dict.catalog.referenceStateLabel)} ${escapeHtml(stpStateLabel)}</span>
      </div>

      <div style="margin-bottom:0.85rem; font-size:var(--text-sm);">
        <strong>${escapeHtml(dict.catalog.synonymsLabel)}</strong>
        <span id="detail-substance-synonyms">${escapeHtml(synonymsList)}</span>
      </div>

      <!-- Separación de identidad química pura vs presentaciones / disoluciones de laboratorio -->
      <h4 style="font-size:var(--text-sm); margin-bottom:0.35rem;">${escapeHtml(dict.catalog.presentationsTitle)}</h4>
      <ul class="feature-list" id="detail-presentations-list" style="margin-bottom:0.95rem;">
        ${presentationsHtml}
      </ul>

      <!-- Propiedades fisicoquímicas con unidades y explícito null para desconocidos -->
      <h4 style="font-size:var(--text-sm); margin-bottom:0.35rem;">${escapeHtml(dict.catalog.propertiesTitle)}</h4>
      <div class="detail-prop-table" id="detail-properties-table" style="margin-bottom:0.95rem;">
        ${propertiesHtml}
      </div>

      <!-- Trazabilidad de Fuente Científica -->
      <div class="detail-source-box" id="detail-source-metadata" style="margin-bottom:0.95rem;">
        <h4 style="font-size:var(--text-xs); text-transform:uppercase; margin-bottom:0.25rem;">${escapeHtml(dict.catalog.sourceBoxTitle)}</h4>
        <div><strong>Fuente:</strong> <span id="detail-source-name">${escapeHtml(rec.sourceRecord.sourceName)}</span></div>
        <div><strong>Versión / Fecha:</strong> <span id="detail-source-version">${escapeHtml(rec.sourceRecord.versionOrDate)}</span></div>
        <div><strong>Ref:</strong> <span id="detail-source-ref">${escapeHtml(rec.sourceRecord.referenceId)}</span></div>
        ${sourceNotes ? `<div style="margin-top:0.35rem;">${escapeHtml(sourceNotes)}</div>` : ''}
        <div style="margin-top:0.35rem;"><strong>Tags:</strong> <code>${escapeHtml(rec.tags.join(', '))}</code></div>
      </div>

      <!-- Acción activa en Fase 4: Enviar sustancia a la estación de dosificación -->
      <button
        type="button"
        class="btn btn-primary"
        id="btn-detail-add-vessel"
        data-action="send-substance-to-lab"
        data-substance-id="${escapeHtml(rec.id)}"
        style="width:100%;"
      >
        ${escapeHtml(dict.catalog.btnSendToVessel)}
      </button>
    </aside>
  `;
}

function renderToolsView(state, dict, pluginManager = null) {
  const activePluginId = state.pluginsUi?.activePluginId || (pluginManager ? pluginManager.getActivePluginId() : null);

  // Si hay un plugin activo montado en este momento:
  if (activePluginId) {
    const activePlugin = pluginManager ? pluginManager.getPlugin(activePluginId) : null;
    const activeName = activePlugin
      ? (typeof activePlugin.name === 'object' ? activePlugin.name.es : activePlugin.name)
      : activePluginId;

    return `
      <section data-view="tools" style="display:flex; flex-direction:column; gap:1rem;">
        <div class="arcade-card">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem;">
            <div>
              <h2 class="arcade-glitch-title">🕹️ GABINETE ARCADE: ${escapeHtml(activeName)}</h2>
              <p>Módulo ejecutándose en Sandbox aislado con Error Boundary y Resource Tracker.</p>
            </div>
            <button
              type="button"
              class="btn btn-arcade"
              id="btn-tools-back-gallery"
              data-action="plugin-close"
              style="min-height:44px; min-width:44px; font-weight:700;"
            >
              ← Volver a la Galería
            </button>
          </div>
        </div>

        <div
          id="plugin-mount-container"
          data-mounted-plugin="${escapeHtml(activePluginId)}"
          style="min-height:300px;"
        >
          <!-- El pluginManager monta el contenedor arcade aquí -->
        </div>
      </section>
    `;
  }

  // Galería de Plugins instalados y herramientas
  const pluginList = pluginManager ? pluginManager.listPlugins() : (state.pluginList || []);

  const pluginCardsHtml = pluginList.map((p) => {
    const name = p.nameEs || p.name;
    const desc = p.descriptionEs || p.description;

    let statusBadge = '';
    let actionBtnHtml = '';
    let iconKind = 'periodic';

    if (p.id === 'pedagogical_path_module') {
      iconKind = 'periodic';
      statusBadge = '<span class="badge badge-phase-active">RUTA PEDAGÓGICA · BD</span>';
      actionBtnHtml = `
        <button
          type="button"
          class="btn btn-primary"
          id="btn-launch-plugin-${escapeHtml(p.id)}"
          data-action="plugin-launch"
          data-plugin-id="${escapeHtml(p.id)}"
          style="min-height:44px; min-width:44px; width:100%; font-weight:800;"
        >
          🎓 Abrir Ruta Pedagógica y Evaluación
        </button>
      `;
    } else if (p.id === 'arcade_equation_balancer') {
      iconKind = 'balancer';
      statusBadge = '<span class="badge badge-confirmed">ARCADE / JUGABLE</span>';
      actionBtnHtml = `
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-launch-plugin-${escapeHtml(p.id)}"
          data-action="plugin-launch"
          data-plugin-id="${escapeHtml(p.id)}"
          style="min-height:44px; min-width:44px; width:100%; font-weight:700;"
        >
          🎮 Iniciar Reto de Balanceo
        </button>
      `;
    } else if (p.id === 'periodic_table_explorer') {
      iconKind = 'periodic';
      statusBadge = '<span class="badge badge-confirmed">IUPAC 2021 / 118 ELEM</span>';
      actionBtnHtml = `
        <button
          type="button"
          class="btn btn-primary"
          id="btn-launch-plugin-${escapeHtml(p.id)}"
          data-action="plugin-launch"
          data-plugin-id="${escapeHtml(p.id)}"
          style="min-height:44px; min-width:44px; width:100%; font-weight:700;"
        >
          ⚛️ Abrir Tabla Periódica
        </button>
      `;
    } else if (p.id === 'analytical_equation_balancer') {
      iconKind = 'balancer';
      statusBadge = '<span class="badge badge-confirmed">ANALÍTICO / DETERMINISTA</span>';
      actionBtnHtml = `
        <button
          type="button"
          class="btn btn-primary"
          id="btn-launch-plugin-${escapeHtml(p.id)}"
          data-action="plugin-launch"
          data-plugin-id="${escapeHtml(p.id)}"
          style="min-height:44px; min-width:44px; width:100%; font-weight:700;"
        >
          ⚖️ Abrir Balanceador Analítico
        </button>
      `;
    } else if (p.id === 'acid_base_titration_simulator') {
      iconKind = 'titration';
      statusBadge = '<span class="badge badge-confirmed">ANALÍTICO / CURVA pH</span>';
      actionBtnHtml = `
        <button
          type="button"
          class="btn btn-primary"
          id="btn-launch-plugin-${escapeHtml(p.id)}"
          data-action="plugin-launch"
          data-plugin-id="${escapeHtml(p.id)}"
          style="min-height:44px; min-width:44px; width:100%; font-weight:700;"
        >
          💧 Abrir Titulación Ácido-Base
        </button>
      `;
    } else if (p.id === 'qualitative_salt_analyzer') {
      iconKind = 'salts';
      statusBadge = '<span class="badge badge-confirmed">MARCHA ANALÍTICA / SALES</span>';
      actionBtnHtml = `
        <button
          type="button"
          class="btn btn-primary"
          id="btn-launch-plugin-${escapeHtml(p.id)}"
          data-action="plugin-launch"
          data-plugin-id="${escapeHtml(p.id)}"
          style="min-height:44px; min-width:44px; width:100%; font-weight:700;"
        >
          🧪 Abrir Análisis de Sales
        </button>
      `;
    } else if (p.id === 'diagnostic_probe') {
      iconKind = 'balancer';
      statusBadge = '<span class="badge badge-phase-active">DIAGNÓSTICO</span>';
      actionBtnHtml = `
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-launch-plugin-${escapeHtml(p.id)}"
          data-action="plugin-launch"
          data-plugin-id="${escapeHtml(p.id)}"
          style="min-height:44px; min-width:44px; width:100%; font-weight:700;"
        >
          🔬 Probar Sandbox y Recursos
        </button>
      `;
    } else if (!p.dependenciesOk) {
      iconKind = 'balancer';
      statusBadge = '<span class="badge badge-verify">DEPENDENCIAS PENDIENTES</span>';
      actionBtnHtml = `
        <button
          type="button"
          class="btn btn-phase-locked"
          id="btn-plugin-disabled-${escapeHtml(p.id)}"
          disabled
          style="min-height:44px; min-width:44px; width:100%; font-size:var(--text-xs);"
        >
          Bloqueado (Faltan: ${escapeHtml(p.missingDependencies.join(', '))})
        </button>
      `;
    } else {
      iconKind = 'periodic';
      statusBadge = '<span class="badge badge-confirmed">ACTIVO</span>';
      actionBtnHtml = `
        <button
          type="button"
          class="btn btn-arcade"
          id="btn-launch-plugin-${escapeHtml(p.id)}"
          data-action="plugin-launch"
          data-plugin-id="${escapeHtml(p.id)}"
          style="min-height:44px; min-width:44px; width:100%; font-weight:700;"
        >
          Abrir Módulo
        </button>
      `;
    }

    return `
      <article class="ink-card plugin-card" id="plugin-card-${escapeHtml(p.id)}" data-plugin-id="${escapeHtml(p.id)}">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:0.4rem; margin-bottom:0.5rem;">
          ${statusBadge}
          <span class="badge badge-phase-active">v${escapeHtml(p.version)}</span>
        </div>
        <div class="ink-illustration-box" style="margin-bottom:0.65rem;">
          ${renderToolIconArt(iconKind)}
        </div>
        <h3 style="margin-bottom:0.35rem;">${escapeHtml(name)}</h3>
        <p style="margin-bottom:1rem; font-size:var(--text-sm); color:var(--text-muted-on-paper);">${escapeHtml(desc)}</p>
        ${actionBtnHtml}
      </article>
    `;
  }).join('');

  return `
    <section data-view="tools" style="display:flex; flex-direction:column; gap:1rem;">
      <div class="arcade-card">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem;">
          <div>
            <h2 class="arcade-glitch-title">🕹️ ${escapeHtml(dict.tools?.title || 'Herramientas Educativas y Minijuegos')}</h2>
            <p>${escapeHtml(dict.tools?.subtitle || 'Gabinete de módulos educativos interactivos y ruta evaluativa conectada a la base de datos.')}</p>
          </div>
          <span class="badge badge-phase-active" id="tools-plugin-count">${pluginList.length} módulos activos</span>
        </div>
      </div>

      <div id="tools-pedagogy-flow-banner" class="ink-card" style="padding:0.75rem 0.9rem; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.65rem; background:var(--paper-cream);">
        <div style="flex:1 1 320px;">
          <strong style="display:block; font-size:0.86rem; color:var(--ink-black);">🎓 Ruta Pedagógica y Cuestionarios en Base de Datos</strong>
          <span style="font-size:0.78rem; color:var(--text-muted-on-paper);">
            Flujo estructurado: <strong>Objetivos/Contenidos → Actividad Práctica → Evaluación / Cuestionarios del Docente → Retroalimentación Inmediata</strong>.
          </span>
        </div>
        <button
          type="button"
          id="btn-quick-open-pedagogy"
          class="btn btn-primary"
          data-action="plugin-launch"
          data-plugin-id="pedagogical_path_module"
          style="min-height:44px; min-width:44px; font-weight:800;"
        >
          🚀 Iniciar Módulo Pedagógico
        </button>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.25rem;">
        <h3 style="margin:0; font-size:var(--text-base); text-transform:uppercase; letter-spacing:0.04em;">
          🎮 Módulos, Cuestionarios y Minijuegos
        </h3>
      </div>

      <div class="grid-2col" id="tools-plugins-grid">
        ${pluginCardsHtml}
      </div>
    </section>
  `;
}

function renderSavedView(state, dict) {
  const savedState = state.savedExperiments || {
    list: [],
    quarantined: [],
    metrics: null,
    searchQuery: '',
    activeFilter: 'all',
    selectedExperimentId: null,
    traceabilityWarning: null,
    lastFeedback: null
  };

  const rawList = savedState.list || [];
  const rawQuarantined = savedState.quarantined || [];
  const searchQuery = (savedState.searchQuery || '').trim().toLowerCase();
  const activeFilter = savedState.activeFilter || 'all';

  // Filtrado de experimentos válidos
  let filteredList = rawList;
  if (searchQuery) {
    filteredList = filteredList.filter((e) => {
      const matchTitle = (e.title || '').toLowerCase().includes(searchQuery);
      const matchId = (e.id || '').toLowerCase().includes(searchQuery);
      const activeVessel = e.vesselState?.vessels?.[e.vesselState?.activeVesselId || 'flask_150'];
      const matchSubstance = (activeVessel?.components || []).some((c) =>
        (c.substanceId || '').toLowerCase().includes(searchQuery)
      );
      return matchTitle || matchId || matchSubstance;
    });
  }

  // Filtrado de elementos en cuarentena
  let filteredQuarantined = rawQuarantined;
  if (searchQuery) {
    filteredQuarantined = filteredQuarantined.filter((q) => {
      const matchTitle = (q.title || '').toLowerCase().includes(searchQuery);
      const matchId = (q.id || '').toLowerCase().includes(searchQuery);
      return matchTitle || matchId;
    });
  }

  const showValid = activeFilter === 'all' || activeFilter === 'valid';
  const showQuarantined = (activeFilter === 'all' || activeFilter === 'quarantined') && filteredQuarantined.length > 0;

  const metrics = savedState.metrics || {
    estimatedBytes: 0,
    experimentCount: rawList.length,
    quarantinedCount: rawQuarantined.length,
    maxRecommendedBytes: 5242880,
    isLocalStorage: true
  };

  const bytesFormatted = (metrics.estimatedBytes / 1024).toFixed(1);
  const maxMb = (metrics.maxRecommendedBytes / (1024 * 1024)).toFixed(0);

  return `
    <section class="ink-card" data-view="saved">
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.75rem;">
        <div>
          <h2>${escapeHtml(dict.saved.title)}</h2>
          <p style="margin-top:0.25rem; font-size:0.9rem; color:var(--ink-black);">${escapeHtml(dict.saved.subtitle)}</p>
        </div>
      </div>

      <!-- Banner de Sesión y Sincronización con Base de Datos -->
      ${state.auth?.user ? `
        <div id="saved-auth-status-banner" class="panel-section" style="margin-bottom:0.85rem; background:#74B743; color:#1C1B18; border:2px solid #1C1B18; border-radius:4px; padding:0.6rem 0.75rem; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; box-shadow:3px 3px 0 #1C1B18;">
          <div style="font-size:0.82rem; font-weight:700;">
            ✅ <strong>Cuenta conectada a Base de Datos:</strong> ${escapeHtml(state.auth.user.nombre)} (${escapeHtml(state.auth.user.email)}) · Rol: ${escapeHtml(state.auth.user.rol || 'estudiante')}
          </div>
          <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-arcade" id="btn-sync-db-experiments" data-action="sync-db-experiments" style="min-height:44px; font-size:0.78rem; font-weight:700;">
              🔄 Sincronizar BD
            </button>
            <button type="button" class="btn btn-arcade" data-action="auth-logout" style="min-height:44px; font-size:0.78rem; font-weight:700;">
              🚪 Cerrar Sesión
            </button>
          </div>
        </div>
      ` : `
        <div id="saved-auth-status-banner" class="panel-section" style="margin-bottom:0.85rem; background:#F5D033; color:#1C1B18; border:2px solid #1C1B18; border-radius:4px; padding:0.65rem 0.75rem; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; box-shadow:3px 3px 0 #1C1B18;">
          <div style="font-size:0.82rem; font-weight:700;">
            🔒 <strong>Inicio de sesión obligatorio para guardar:</strong> Regístrate o inicia sesión para almacenar tus experimentos, reacciones y bitácora en la base de datos.
          </div>
          <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btn-saved-open-login" data-action="open-auth-modal" data-tab="login" style="min-height:44px; font-size:0.8rem; font-weight:900;">
              🔐 Iniciar Sesión
            </button>
            <button type="button" class="btn btn-arcade" id="btn-saved-open-register" data-action="open-auth-modal" data-tab="register" style="min-height:44px; font-size:0.8rem; font-weight:900;">
              ✨ Crear Cuenta
            </button>
          </div>
        </div>
      `}

      <!-- Barra de Acciones Principales -->
      <div class="panel-section" style="margin-bottom:1rem; display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center; justify-content:space-between;">
        <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center;">
          <button type="button" class="btn btn-primary" id="btn-save-current-lab" data-action="save-current-lab" style="min-height:44px; min-width:44px;">
            💾 ${escapeHtml(dict.saved.btnSaveCurrent)}
          </button>
          <button type="button" class="btn" id="btn-export-all-saved" data-action="export-all-saved" style="min-height:44px; min-width:44px;">
            📤 ${escapeHtml(dict.saved.btnExportAll)}
          </button>
          <button type="button" class="btn" id="btn-import-saved-file" data-action="trigger-import-file" style="min-height:44px; min-width:44px;">
            📥 ${escapeHtml(dict.saved.btnImportJson)}
          </button>
          <input type="file" id="saved-file-input" accept=".json,application/json" style="display:none;" />
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center;">
          <input
            type="search"
            id="saved-search-input"
            data-action="saved-search"
            value="${escapeHtml(savedState.searchQuery || '')}"
            placeholder="${escapeHtml(dict.saved.searchPlaceholder)}"
            style="min-height:44px; padding:0.5rem 0.75rem; border:2px solid var(--ink-black); border-radius:4px; font-family:var(--font-mono); font-size:0.85rem; background:var(--paper-cream);"
          />
        </div>
      </div>

      <!-- Filtros Rápidos -->
      <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center; margin-bottom:1rem;">
        <span style="font-size:0.85rem; font-weight:bold;">Filtrar:</span>
        <button
          type="button"
          class="btn ${activeFilter === 'all' ? 'btn-arcade-active' : ''}"
          id="btn-filter-all"
          data-action="set-saved-filter"
          data-filter="all"
          style="min-height:44px; padding:0.35rem 0.75rem;"
        >
          ${escapeHtml(dict.saved.filterAll)} (${rawList.length + rawQuarantined.length})
        </button>
        <button
          type="button"
          class="btn ${activeFilter === 'valid' ? 'btn-arcade-active' : ''}"
          id="btn-filter-valid"
          data-action="set-saved-filter"
          data-filter="valid"
          style="min-height:44px; padding:0.35rem 0.75rem;"
        >
          ${escapeHtml(dict.saved.filterValid)} (${rawList.length})
        </button>
        <button
          type="button"
          class="btn ${activeFilter === 'quarantined' ? 'btn-arcade-active' : ''}"
          id="btn-filter-quarantined"
          data-action="set-saved-filter"
          data-filter="quarantined"
          style="min-height:44px; padding:0.35rem 0.75rem;"
        >
          ${escapeHtml(dict.saved.filterQuarantined)} (${rawQuarantined.length})
        </button>
      </div>

      <!-- Notificación de Feedback -->
      ${savedState.lastFeedback ? `
        <div class="feature-item" id="saved-feedback-notice" style="margin-bottom:1rem; background:${savedState.lastFeedback.type === 'error' ? 'var(--comic-red)' : (savedState.lastFeedback.type === 'info' ? 'var(--comic-blue)' : 'var(--comic-green)')}; color:var(--paper-cream); display:flex; justify-content:space-between; align-items:center;">
          <span><strong>${escapeHtml(savedState.lastFeedback.messageEs)}</strong></span>
          <button type="button" class="btn" data-action="dismiss-saved-feedback" aria-label="Cerrar notificación" style="min-height:44px; min-width:44px; padding:0.25rem 0.5rem; background:var(--ink-black); color:var(--paper-cream);">✕</button>
        </div>
      ` : ''}

      <!-- Trazabilidad del Experimento Seleccionado -->
      ${savedState.traceabilityWarning ? `
        <div class="feature-item" id="saved-traceability-warning" style="margin-bottom:1rem; background:var(--comic-yellow); color:var(--ink-black);">
          <strong>⚠️ Advertencia de Trazabilidad Científica:</strong>
          <p style="margin:0.25rem 0 0 0; font-size:0.85rem;">
            El ensayo cargado fue creado con versiones de reglas (v${escapeHtml(savedState.traceabilityWarning.savedRulesetVersion)}) o catálogo (v${escapeHtml(savedState.traceabilityWarning.savedCatalogVersion)}) distintas a las actuales del motor (reglas v${escapeHtml(savedState.traceabilityWarning.currentRulesetVersion)}, catálogo v${escapeHtml(savedState.traceabilityWarning.currentCatalogVersion)}). Los resultados de reacción son históricos y reproducen el comportamiento de su versión de origen.
          </p>
        </div>
      ` : ''}

      <!-- Contenedor de Cuarentena (Si aplica) -->
      ${showQuarantined ? `
        <div id="saved-quarantine-container" role="region" aria-live="polite" aria-labelledby="quarantine-heading" class="panel-section" style="margin-bottom:1.25rem; border:2px dashed var(--comic-red); background:rgba(224, 60, 49, 0.08); padding:0.75rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
            <h3 id="quarantine-heading" style="color:var(--comic-red); margin:0; font-size:1rem;">⚠️ ${escapeHtml(dict.saved.quarantineTitle)}</h3>
            <span class="badge badge-verify">${rawQuarantined.length} en cuarentena</span>
          </div>
          <p style="font-size:0.85rem; margin-bottom:0.75rem;">${escapeHtml(dict.saved.quarantineDesc)}</p>

          <div style="display:flex; flex-direction:column; gap:0.5rem;">
            ${filteredQuarantined.map((q) => `
              <div class="quarantine-card" id="quarantine-card-${escapeHtml(q.id)}" style="background:var(--paper-cream); border:1px solid var(--comic-red); border-radius:4px; padding:0.5rem 0.75rem;">
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.25rem;">
                  <strong style="color:var(--comic-red);">${escapeHtml(q.title || q.id)}</strong>
                  <span style="font-family:var(--font-mono); font-size:0.75rem;">ID: ${escapeHtml(q.id)}</span>
                </div>
                <ul style="margin:0.25rem 0 0.5rem 1.25rem; font-size:0.8rem; color:var(--comic-red);">
                  ${(q.errors || []).map((err) => `<li>${escapeHtml(err)}</li>`).join('')}
                </ul>
                <div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-top:0.5rem;">
                  <button type="button" class="btn" id="btn-repair-quarantined-${escapeHtml(q.id)}" data-action="repair-quarantined" data-id="${escapeHtml(q.id)}" style="min-height:44px; min-width:44px; font-size:0.8rem;">
                    🔧 ${escapeHtml(dict.saved.btnRepair)}
                  </button>
                  <button type="button" class="btn btn-danger" id="btn-delete-quarantined-${escapeHtml(q.id)}" data-action="delete-quarantined" data-id="${escapeHtml(q.id)}" style="min-height:44px; min-width:44px; font-size:0.8rem;">
                    🗑️ ${escapeHtml(dict.saved.btnDelete)}
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Lista de Experimentos Válidos -->
      ${showValid ? `
        <div id="saved-experiments-list">
          ${filteredList.length === 0 ? `
            <div class="ink-illustration-box">
              ${renderSavedLogbookArt()}
              <span class="working-asset-caption">${escapeHtml(dict.saved.emptyStateTitle)}</span>
              <p style="font-size:0.85rem; color:var(--ink-black); max-width:460px; margin:0.5rem auto 1rem auto;">${escapeHtml(dict.saved.emptyStateDesc)}</p>
              <button type="button" class="btn btn-primary" id="btn-save-current-lab-empty" data-action="save-current-lab" style="min-height:44px;">
                💾 ${escapeHtml(dict.saved.btnSaveCurrent)}
              </button>
            </div>
          ` : `
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap:0.75rem;">
              ${filteredList.map((exp) => {
                const activeVid = exp.vesselState?.activeVesselId || Object.keys(exp.vesselState?.vessels || {})[0] || 'erlenmeyer_150';
                const activeVessel = exp.vesselState?.vessels?.[activeVid] || {};
                const components = activeVessel.components || [];
                const isSelected = savedState.selectedExperimentId === exp.id;
                const rulesetMismatch = exp.rulesetVersion !== CURRENT_RULESET_VERSION;
                const catalogMismatch = exp.catalogVersion !== CURRENT_CATALOG_VERSION;
                const hasTraceabilityWarning = rulesetMismatch || catalogMismatch;

                return `
                  <article
                    class="saved-experiment-card feature-item ${isSelected ? 'selected' : ''}"
                    id="experiment-card-${escapeHtml(exp.id)}"
                    data-id="${escapeHtml(exp.id)}"
                    style="display:flex; flex-direction:column; justify-content:space-between; background:var(--paper-cream); border:2px solid ${isSelected ? 'var(--neon-cyan)' : 'var(--ink-black)'}; border-radius:4px; padding:0.75rem;"
                  >
                    <div>
                      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem; margin-bottom:0.25rem;">
                        <h3 style="margin:0; font-size:1.05rem; color:var(--ink-black);">${escapeHtml(exp.title)}</h3>
                        <span class="badge badge-phase-tag" style="font-size:0.7rem;">v${escapeHtml(String(exp.schemaVersion))}</span>
                      </div>
                      
                      <div style="display:flex; flex-wrap:wrap; gap:0.25rem; font-family:var(--font-mono); font-size:0.75rem; color:var(--ink-black); opacity:0.8; margin-bottom:0.5rem;">
                        <span>📅 ${escapeHtml(exp.createdAt ? exp.createdAt.slice(0, 10) : '—')}</span>
                        <span>•</span>
                        <span>ID: ${escapeHtml(exp.id)}</span>
                      </div>

                      <!-- Badges de Trazabilidad y Estado -->
                      <div style="display:flex; flex-wrap:wrap; gap:0.25rem; margin-bottom:0.5rem;">
                        <span class="badge badge-confirmed" style="font-size:0.7rem;">Reglas v${escapeHtml(exp.rulesetVersion || '1.0.0')}</span>
                        ${hasTraceabilityWarning ? `
                          <span class="badge badge-verify" id="badge-traceability-warning-${escapeHtml(exp.id)}" style="font-size:0.7rem;" title="${escapeHtml(dict.saved.traceabilityMismatch)}">
                            ⚠️ Versión previa
                          </span>
                        ` : ''}
                        ${exp.traceability?.isMigrated ? `
                          <span class="badge badge-proposed" style="font-size:0.7rem;">Migrado (v${escapeHtml(String(exp.traceability.originalSchemaVersion))})</span>
                        ` : ''}
                      </div>

                      <!-- Resumen de Cristalería y Condiciones -->
                      <div style="background:rgba(28,27,24,0.04); border-radius:3px; padding:0.4rem 0.5rem; margin-bottom:0.5rem; font-size:0.8rem;">
                        <div><strong>Recipiente:</strong> ${escapeHtml(activeVessel.nameEs || activeVessel.labelEs || activeVid)}</div>
                        <div><strong>Masa:</strong> ${(activeVessel.totalMassG ?? activeVessel.currentMassG ?? 0).toFixed(3)} g • <strong>Vol:</strong> ${(activeVessel.currentVolumeMl || 0).toFixed(1)} mL</div>
                        <div><strong>Temp:</strong> ${escapeHtml(String(exp.conditions?.temperatureC ?? 20))} °C • <strong>pH:</strong> ${exp.conditions?.currentPh !== null && exp.conditions?.currentPh !== undefined ? Number(exp.conditions.currentPh).toFixed(2) : 'No medido'}</div>
                      </div>

                      <!-- Sustancias dosificadas -->
                      <div style="margin-bottom:0.5rem; font-size:0.8rem;">
                        <strong>Sustancias (${components.length}):</strong>
                        ${components.length > 0 ? `
                          <div style="display:flex; flex-wrap:wrap; gap:0.25rem; margin-top:0.25rem;">
                            ${components.map((c) => `
                              <span class="badge badge-phase-tag" style="font-size:0.7rem;">
                                ${escapeHtml(c.substanceId)}: ${escapeHtml(String(c.amount))} ${escapeHtml(c.unit)}
                              </span>
                            `).join('')}
                          </div>
                        ` : '<div style="color:var(--ink-black); opacity:0.6; font-style:italic;">Recipiente vacío</div>'}
                      </div>

                      <!-- Resultado de Reacción si existe -->
                      ${exp.result ? `
                        <div style="background:rgba(116,183,67,0.1); border-left:3px solid var(--comic-green); padding:0.35rem 0.5rem; font-size:0.75rem; margin-bottom:0.5rem;">
                          <strong>Resultado:</strong> ${escapeHtml(exp.result.equationFormatted || exp.result.type || 'Completada')}
                        </div>
                      ` : ''}

                      <!-- Resumen de Bitácora y Reacciones Guardadas en Base de Datos -->
                      ${((Array.isArray(exp.typewriterCards) && exp.typewriterCards.length > 0) || (Array.isArray(exp.reactionLog) && exp.reactionLog.length > 0)) ? `
                        <div style="background:rgba(138,184,206,0.18); border:1px solid var(--ink-black); border-radius:3px; padding:0.4rem 0.5rem; font-size:0.75rem; margin-bottom:0.5rem;">
                          <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:${Array.isArray(exp.typewriterCards) && exp.typewriterCards.length > 0 ? '0.3rem' : '0'};">
                            <span class="badge badge-confirmed" style="font-size:0.68rem;">📟 Bitácora: ${(exp.typewriterCards || []).length} fichas</span>
                            <span class="badge badge-phase-tag" style="font-size:0.68rem;">⚗️ Reacciones: ${(exp.reactionLog || []).length}</span>
                          </div>
                          ${Array.isArray(exp.typewriterCards) && exp.typewriterCards.length > 0 ? `
                            <div style="font-family:var(--font-mono); font-size:0.72rem; color:var(--ink-black); white-space:pre-line;">
                              ${exp.typewriterCards.slice(0, 2).map((c) => `• ${escapeHtml(c.title || 'Ficha')}: ${escapeHtml(String(c.text || '').slice(0, 90))}`).join('\n')}
                            </div>
                          ` : ''}
                        </div>
                      ` : ''}
                    </div>

                    <!-- Botones de Acción de Tarjeta -->
                    <div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-top:0.5rem; border-top:1px solid rgba(28,27,24,0.15); padding-top:0.5rem;">
                      <button
                        type="button"
                        class="btn btn-primary"
                        id="btn-open-experiment-${escapeHtml(exp.id)}"
                        data-action="open-experiment"
                        data-id="${escapeHtml(exp.id)}"
                        style="min-height:44px; min-width:44px; flex:1; font-size:0.8rem;"
                      >
                        🧪 ${escapeHtml(dict.saved.btnOpenInLab)}
                      </button>
                      <button
                        type="button"
                        class="btn"
                        id="btn-duplicate-experiment-${escapeHtml(exp.id)}"
                        data-action="duplicate-experiment"
                        data-id="${escapeHtml(exp.id)}"
                        style="min-height:44px; min-width:44px; font-size:0.8rem;"
                        title="${escapeHtml(dict.saved.btnDuplicate)}"
                      >
                        📋
                      </button>
                      <button
                        type="button"
                        class="btn"
                        id="btn-export-single-${escapeHtml(exp.id)}"
                        data-action="export-single-experiment"
                        data-id="${escapeHtml(exp.id)}"
                        style="min-height:44px; min-width:44px; font-size:0.8rem;"
                        title="${escapeHtml(dict.saved.btnExportSingle)}"
                      >
                        📤
                      </button>
                      <button
                        type="button"
                        class="btn btn-danger"
                        id="btn-delete-experiment-${escapeHtml(exp.id)}"
                        data-action="delete-experiment"
                        data-id="${escapeHtml(exp.id)}"
                        style="min-height:44px; min-width:44px; font-size:0.8rem;"
                        title="${escapeHtml(dict.saved.btnDelete)}"
                      >
                        🗑️
                      </button>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `}
        </div>
      ` : ''}

      <!-- Métricas de Almacenamiento Local -->
      <div id="saved-storage-metrics" class="feature-item" style="margin-top:1.25rem; font-size:0.8rem; background:var(--paper-cream);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <div>
            <strong>${escapeHtml(dict.saved.storageMetricsTitle)}:</strong>
            <span>${bytesFormatted} KB consumidos (${rawList.length} válidos, ${rawQuarantined.length} en cuarentena)</span>
          </div>
          <div>
            <span class="badge badge-confirmed">Límite seguro: ~${maxMb} MB</span>
          </div>
        </div>
        <p style="margin:0.35rem 0 0 0; opacity:0.8; font-size:0.75rem;">
          ${escapeHtml(dict.saved.storageLimitNotice)}
        </p>
      </div>
    </section>
  `;
}

function renderHelpView(state, dict) {
  const isEn = state.settings.language === 'en';
  const controlsHtml = dict.help.controlsList.map((item) => `
    <li class="feature-item"><span>${escapeHtml(item)}</span></li>
  `).join('');

  const evidenceHtml = dict.help.evidenceList.map((item) => `
    <li class="feature-item"><span>${escapeHtml(item)}</span></li>
  `).join('');

  const allColors = [...CANONICAL_PALETTE.comicPaper, ...CANONICAL_PALETTE.arcadeCabinet];
  const paletteHtml = allColors.map((item) => {
    const roleLabel = isEn ? item.roleEn : item.roleEs;
    return `
      <div class="palette-swatch" data-color-hex="${escapeHtml(item.hex)}">
        <span class="palette-swatch-chip" style="background-color:${escapeHtml(item.hex)};"></span>
        <div class="palette-swatch-meta">
          <span class="palette-swatch-hex">${escapeHtml(item.hex)}</span>
          <span class="palette-swatch-role" title="${escapeHtml(roleLabel)}">${escapeHtml(roleLabel)}</span>
        </div>
      </div>
    `;
  }).join('');

  return `
    <section class="grid-2col" data-view="help">
      <div style="display:flex; flex-direction:column; gap:1rem;">
        <article class="ink-card">
          <h2>${escapeHtml(dict.help.title)}</h2>
          <p style="margin-bottom:0.85rem;">${escapeHtml(dict.help.subtitle)}</p>
          <h3>${escapeHtml(dict.help.controlsTitle)}</h3>
          <ul class="feature-list" style="margin-bottom:1rem;">
            ${controlsHtml}
          </ul>
          <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
            <kbd>Alt+1</kbd> <kbd>Alt+2</kbd> <kbd>Alt+3</kbd> <kbd>Alt+4</kbd> <kbd>Alt+5</kbd> <kbd>Alt+6</kbd> <kbd>Alt+7</kbd>
          </div>
        </article>

        <article class="arcade-card arcade-card--magenta">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem; margin-bottom:0.4rem;">
            <h3 class="arcade-glitch-title" style="margin:0;">${escapeHtml(dict.help.safetyTitle)}</h3>
            <div style="display:flex; gap:0.35rem;">
              <img src="./assets/images/textures/hazard_ghs_explosive.svg" alt="GHS Explosivo" width="34" height="34" />
              <img src="./assets/images/textures/hazard_ghs_corrosive.svg" alt="GHS Corrosivo" width="34" height="34" />
            </div>
          </div>
          <p>${escapeHtml(dict.help.safetyBody)}</p>
        </article>

        <article class="ink-card" id="help-visual-diagrams-card">
          <h3>Atlas Visual de Espectros, pH e Instrumental 2.5D</h3>
          <div style="display:flex; flex-direction:column; gap:0.65rem; margin-top:0.5rem;">
            <img src="./assets/images/textures/diagram_ph_universal_scale.svg" alt="Escala Universal de pH 0 a 14" style="width:100%; height:auto; border:2px solid var(--ink-black); border-radius:4px;" />
            <img src="./assets/images/textures/diagram_flame_spectra_guide.svg" alt="Guía Espectral de Ensayos a la Llama" style="width:100%; height:auto; border:2px solid var(--ink-black); border-radius:4px;" />
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(68px, 1fr)); gap:0.4rem; padding-top:0.25rem;">
              <img src="./assets/images/instruments/inst_beaker_250ml_empty.svg" alt="Vaso 250 mL" title="Vaso de Precipitados 250 mL" style="width:100%; height:56px; object-fit:contain; border:1.5px solid var(--ink-black); border-radius:4px; background:var(--paper-cream); padding:4px;" />
              <img src="./assets/images/instruments/inst_erlenmeyer_flask_250ml.svg" alt="Erlenmeyer 150 mL" title="Matraz Erlenmeyer 150 mL" style="width:100%; height:56px; object-fit:contain; border:1.5px solid var(--ink-black); border-radius:4px; background:var(--paper-cream); padding:4px;" />
              <img src="./assets/images/instruments/inst_test_tubes_wooden_rack.svg" alt="Tubo 50 mL" title="Gradilla con Tubos de Ensayo 50 mL" style="width:100%; height:56px; object-fit:contain; border:1.5px solid var(--ink-black); border-radius:4px; background:var(--paper-cream); padding:4px;" />
              <img src="./assets/images/instruments/inst_bunsen_burner_base.svg" alt="Mechero Bunsen" title="Mechero Bunsen" style="width:100%; height:56px; object-fit:contain; border:1.5px solid var(--ink-black); border-radius:4px; background:var(--paper-cream); padding:4px;" />
              <img src="./assets/images/instruments/inst_magnetic_stirrer_plate.svg" alt="Agitador Magnético" title="Agitador Magnético" style="width:100%; height:56px; object-fit:contain; border:1.5px solid var(--ink-black); border-radius:4px; background:var(--paper-cream); padding:4px;" />
              <img src="./assets/images/instruments/inst_burette_titration_stand.svg" alt="Bureta y Soporte" title="Bureta y Dispensador" style="width:100%; height:56px; object-fit:contain; border:1.5px solid var(--ink-black); border-radius:4px; background:var(--paper-cream); padding:4px;" />
            </div>
          </div>
        </article>
      </div>

      <div style="display:flex; flex-direction:column; gap:1rem;">
        <article class="ink-card" id="palette-audit-card">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.35rem;">
            <h3 style="margin-bottom:0;">${escapeHtml(dict.help.paletteTitle)}</h3>
          </div>
          <p style="font-size:var(--text-sm); margin-bottom:0.5rem;">${escapeHtml(dict.help.palettePaperSubtitle)} · ${escapeHtml(dict.help.paletteArcadeSubtitle)}</p>
          <div class="palette-swatch-grid">
            ${paletteHtml}
          </div>

          <h4 style="margin-top:0.85rem; margin-bottom:0.45rem;">${escapeHtml(dict.help.statesDemoTitle)}</h4>
          <div style="display:flex; flex-wrap:wrap; gap:0.5rem;" id="state-showcase-row">
            <button type="button" class="btn btn-primary" data-state-demo="default">${escapeHtml(dict.help.stateNormal)}</button>
            <button type="button" class="btn btn-primary btn-state-hover" data-state-demo="hover">Hover</button>
            <button type="button" class="btn btn-primary btn-state-focus" data-state-demo="focus">Focus (:focus-visible)</button>
            <button type="button" class="btn btn-primary btn-state-active" data-state-demo="active">Active (:active)</button>
            <button type="button" class="btn btn-phase-locked" data-state-demo="disabled" disabled>${escapeHtml(dict.help.stateDisabled)}</button>
          </div>
        </article>

        <article class="ink-card">
          <h3>${escapeHtml(dict.help.evidenceTitle)}</h3>
          <ul class="feature-list">
            ${evidenceHtml}
          </ul>
          <div style="margin-top:0.75rem; display:flex; flex-wrap:wrap; gap:0.4rem;">
            <span class="formula-pill">H₂SO₄ (aq) + 2 NaOH (aq) → Na₂SO₄ (aq) + 2 H₂O (l)</span>
            <span class="formula-pill">25.0 °C · 1.00 atm · 0.10 mol/L</span>
          </div>
        </article>
      </div>
    </section>
  `;
}

function renderSettingsView(state, dict) {
  const s = state.settings;
  return `
    <section class="ink-card" data-view="settings">
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.5rem;">
        <h2>${escapeHtml(dict.settings.title)}</h2>
      </div>
      <p style="margin-bottom:1rem;">${escapeHtml(dict.settings.subtitle)}</p>

      ${state.session.lastSavedFeedback ? `
        <div class="feature-item" id="settings-saved-notice" style="background:var(--comic-green); margin-bottom:1rem;">
          <strong>${escapeHtml(dict.settings.savedConfirm)}</strong>
        </div>
      ` : ''}

      <form id="settings-form" novalidate>
        <div class="grid-2col">
          <div>
            <div class="form-group">
              <label class="form-label" for="cfg-game-title">${escapeHtml(dict.settings.gameTitleLabel)}</label>
              <input
                id="cfg-game-title"
                name="gameTitle"
                type="text"
                class="form-input"
                value="${escapeHtml(s.gameTitle)}"
                minlength="3"
                maxlength="40"
                required
              />
              <span class="form-hint">${escapeHtml(dict.settings.gameTitleHint)}</span>
            </div>

            <div class="form-group">
              <label class="form-label" for="cfg-language">${escapeHtml(dict.settings.languageLabel)}</label>
              <select id="cfg-language" name="language" class="form-select">
                <option value="es" ${s.language === 'es' ? 'selected' : ''}>${escapeHtml(dict.settings.langEs)}</option>
                <option value="en" ${s.language === 'en' ? 'selected' : ''}>${escapeHtml(dict.settings.langEn)}</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="cfg-quality">${escapeHtml(dict.settings.qualityLabel)}</label>
              <select id="cfg-quality" name="visualQuality" class="form-select">
                <option value="high" ${s.visualQuality === 'high' ? 'selected' : ''}>${escapeHtml(dict.settings.qualityHigh)}</option>
                <option value="medium" ${s.visualQuality === 'medium' ? 'selected' : ''}>${escapeHtml(dict.settings.qualityMedium)}</option>
                <option value="low" ${s.visualQuality === 'low' ? 'selected' : ''}>${escapeHtml(dict.settings.qualityLow)}</option>
              </select>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:0.65rem;">
            <label class="toggle-row" for="cfg-crt">
              <span>${escapeHtml(dict.settings.crtToggleLabel)}</span>
              <input id="cfg-crt" name="crtScanlines" type="checkbox" ${s.crtScanlines ? 'checked' : ''} />
            </label>

            <label class="toggle-row" for="cfg-aberration">
              <span>${escapeHtml(dict.settings.aberrationToggleLabel)}</span>
              <input id="cfg-aberration" name="chromaticAberration" type="checkbox" ${s.chromaticAberration ? 'checked' : ''} />
            </label>

            <label class="toggle-row" for="cfg-halftone">
              <span>${escapeHtml(dict.settings.halftoneToggleLabel)}</span>
              <input id="cfg-halftone" name="halftoneTexture" type="checkbox" ${s.halftoneTexture ? 'checked' : ''} />
            </label>

            <label class="toggle-row" for="cfg-reduced-motion">
              <span>${escapeHtml(dict.settings.reducedMotionLabel)}</span>
              <input id="cfg-reduced-motion" name="reducedMotion" type="checkbox" ${s.reducedMotion ? 'checked' : ''} />
            </label>

            <div class="form-group" style="margin-top:0.25rem; margin-bottom:0; border:2px solid var(--ink-black); background:var(--paper-cream); padding:0.55rem 0.7rem; border-radius:4px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.25rem;">
                <label class="form-label" for="cfg-sfx-volume" style="margin:0;">🔊 ${escapeHtml(dict.settings.sfxVolumeLabel || 'Volumen de Efectos de Sonido (SFX):')}</label>
                <span id="cfg-sfx-volume-val" class="formula-pill font-bold" style="font-size:0.75rem;">${s.sfxVolume ?? 80}%</span>
              </div>
              <input
                id="cfg-sfx-volume"
                name="sfxVolume"
                type="range"
                min="0"
                max="100"
                step="1"
                value="${s.sfxVolume ?? 80}"
                class="heater-slider"
                style="width:100%; min-height:44px; cursor:pointer;"
              />
            </div>

            <div class="form-group" style="margin-bottom:0; border:2px solid var(--ink-black); background:var(--paper-cream); padding:0.55rem 0.7rem; border-radius:4px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.25rem;">
                <label class="form-label" for="cfg-bgm-volume" style="margin:0;">🎵 ${escapeHtml(dict.settings.bgmVolumeLabel || 'Volumen de Música Ambiental (BGM):')}</label>
                <span id="cfg-bgm-volume-val" class="formula-pill font-bold" style="font-size:0.75rem;">${s.bgmVolume ?? 50}%</span>
              </div>
              <input
                id="cfg-bgm-volume"
                name="bgmVolume"
                type="range"
                min="0"
                max="100"
                step="1"
                value="${s.bgmVolume ?? 50}"
                class="heater-slider"
                style="width:100%; min-height:44px; cursor:pointer;"
              />
            </div>
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:0.75rem; margin-top:1rem;">
          <button type="submit" class="btn btn-primary" id="btn-save-settings">
            ${escapeHtml(dict.settings.saveBtn)}
          </button>
          <button type="button" class="btn btn-arcade" data-action="reset-settings" id="btn-reset-settings">
            ${escapeHtml(dict.settings.resetBtn)}
          </button>
        </div>
      </form>
    </section>
  `;
}

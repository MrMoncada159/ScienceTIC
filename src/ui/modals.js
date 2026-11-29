/**
 * ScienceTIC 2.5D — Modales Especializados Neo-Vintage (Fase D)
 * - Modal 1: Tabla Periódica Interactiva de los 118 Elementos (#periodicModal)
 * - Modal 2: Sintetizador Molecular y Creador de Compuestos (#synthModal)
 * - Modal 3: Experimentos Químicos Guiados (#experimentsModal)
 *
 * Cumplimiento estricto de la paleta canónica de 12 colores Neo-Vintage Arcade Ink,
 * accesibilidad WCAG AA/AAA (role="dialog", aria-modal="true", foco y áreas >= 44x44 px).
 */

import { ELEMENTS_LIST, findElementBySymbol } from '../chemistry/elementsData.js';
import { PERIODIC_ELEMENTS, ELEMENT_CATEGORIES } from '../tools/periodicTableData.js';
import { evaluateSynthesizedCompound } from '../chemistry/synthesizerEngine.js';
import { GUIDED_EXPERIMENTS } from '../chemistry/guidedExperimentsData.js';
import { SYNTH_PRESETS } from '../state/store.js';
import { getCanvasLabState } from '../visuals/labCanvasRenderer.js';
import { isAudioEnabled, isLabBgmPlaying } from '../lab/soundEffects.js';
import { escapeHtml } from './components.js';
import { DEMO_CREDENTIALS } from '../pedagogy/pedagogyData.js';

const ROBOT_COL_STARTS = [48, 325, 602, 878, 1152];
const ROBOT_ROW_STARTS = [268, 558, 845, 1105, 1358, 1605, 1855, 2105, 2350, 2602];

export function renderRobotSpriteHtml(spriteNumber = 2, sizePx = 68, extraClass = '') {
  const num = Math.min(50, Math.max(1, Math.round(Number(spriteNumber) || 2)));
  const col = (num - 1) % 5;
  const row = Math.floor((num - 1) / 5);
  const cropX = ROBOT_COL_STARTS[col] ?? 48;
  const cropY = ROBOT_ROW_STARTS[row] ?? 268;
  const sz = Math.max(28, Number(sizePx) || 68);

  return `
    <span class="ai-robot-sprite-frame ${extraClass}" data-sprite-id="${num}" style="display:inline-block; width:${sz}px; height:${sz}px; border:2.5px solid #1C1B18; border-radius:8px; overflow:hidden; background:#F4EFE6; box-shadow:2px 2px 0 #1C1B18; flex-shrink:0; vertical-align:middle;">
      <svg viewBox="0 0 252 252" width="100%" height="100%" role="img" aria-label="Newt-ON pose #${num}" style="display:block;">
        <image href="./ela/Gemini_Generated_Image_n7kf30n7kf30n7kf.jpg" x="-${cropX}" y="-${cropY}" width="1440" height="2912" preserveAspectRatio="none" />
      </svg>
    </span>
  `;
}

export function resolveTutorSpriteForState(lab = {}, overrideSpriteId = null) {
  const vessels = lab.vessels || {};
  const activeVessel = vessels[lab.activeVesselId] || Object.values(vessels)[0];
  const comps = activeVessel?.components || [];
  const compCount = comps.length;
  let canvasCracked = false;
  try {
    canvasCracked = Boolean(getCanvasLabState()?.beakerCracked);
  } catch {
    canvasCracked = false;
  }

  let base = {
    spriteId: 2,
    moodLabel: 'NEWT-ON // EN LÍNEA',
    speechEs: '¡Hola! Soy Newt-ON, tu tutor IA. Selecciona un recipiente en la mesa o dosifica un reactivo para empezar.'
  };

  if (canvasCracked || lab.result?.outcomeType === 'explosion' || lab.result?.execution?.explosion) {
    base = {
      spriteId: 27,
      moodLabel: '¡GLITCH / DEFLAGRACIÓN!',
      speechEs: '¡BEEP! Reacción explosiva detectada. He reemplazado el vaso automáticamente.'
    };
  } else if (lab.activeModal === 'guided_experiments') {
    base = {
      spriteId: 35,
      moodLabel: 'COMPENDIO EXPERIMENTAL',
      speechEs: 'Revisando protocolos guiados. Carga cualquier reacción en el vaso para estudiarla.'
    };
  } else if (lab.activeModal === 'synthesizer') {
    base = {
      spriteId: 36,
      moodLabel: 'SINTETIZANDO MOLÉCULAS',
      speechEs: 'Calculando proporciones atómicas y orden de Hill en la cámara de síntesis.'
    };
  } else if (lab.activeModal === 'periodic_table') {
    base = {
      spriteId: 43,
      moodLabel: 'ESCANEANDO ELEMENTOS',
      speechEs: 'Analizando propiedades periódicas, estados S/L/G y masas molares IUPAC.'
    };
  } else if (lab.activeModal === 'typewriter_log') {
    base = {
      spriteId: 23,
      moodLabel: 'REGISTRO DE BITÁCORA',
      speechEs: 'Listo para documentar observaciones experimentales y ecuaciones vinculadas.'
    };
  } else if (lab.result?.executed) {
    const obs = Array.isArray(lab.result?.observables) ? lab.result.observables.join(' ').toLowerCase() : '';
    const eqSummary = String(lab.result?.summaryEs || '').toLowerCase();
    const deltaH = Number(lab.result?.execution?.enthalpyKj ?? lab.result?.execution?.deltaHkJ ?? 0);
    if (obs.includes('precipit') || eqSummary.includes('precipit') || eqSummary.includes('cristal') || eqSummary.includes('oro')) {
      base = {
        spriteId: 7,
        moodLabel: '¡EUREKA CRISTALINO!',
        speechEs: '¡Precipitación detectada! Pregúntame cómo influye la solubilidad (Kps) o el color.'
      };
    } else if (obs.includes('gas') || obs.includes('eferves') || eqSummary.includes('gas') || eqSummary.includes('espuma')) {
      base = {
        spriteId: 11,
        moodLabel: '¡DESPRENDIMIENTO DE GAS!',
        speechEs: '¡Ah! Se libera fase gaseosa. Puedes consultarme en Newt-ON para ver la reacción completa.'
      };
    } else if (deltaH <= -150) {
      base = {
        spriteId: 39,
        moodLabel: '¡IMPACTO EXOTÉRMICO!',
        speechEs: '¡Gran liberación de energía térmica! Consulta el detalle molecular cuando gustes.'
      };
    } else {
      base = {
        spriteId: 29,
        moodLabel: '¡REACCIÓN VERIFICADA!',
        speechEs: 'Transformación química completada. Abre mi panel en Newt-ON para analizar mecanismo y balance.'
      };
    }
  } else if (lab.flameTestActive) {
    base = {
      spriteId: 41,
      moodLabel: 'ESPECTRO A LA LLAMA',
      speechEs: 'Observando emisión fotónica de cationes excitados térmicamente.'
    };
  } else if (lab.stirrerActive) {
    base = {
      spriteId: 19,
      moodLabel: 'AGITACIÓN MAGNÉTICA',
      speechEs: 'Homogeneizando la mezcla para favorecer choques moleculares efectivos.'
    };
  } else if ((lab.burnerActive && Number(lab.heaterTarget) >= 100) || Number(activeVessel?.temperatureC ?? 25) >= 85) {
    base = {
      spriteId: 15,
      moodLabel: '¡BEEP! ALERTA TÉRMICA',
      speechEs: '¡BEEP! Temperatura alta activa. Controlando evaporación y energía de activación.'
    };
  } else if (lab.burnerActive && Number(lab.heaterTarget) > 25) {
    base = {
      spriteId: 33,
      moodLabel: 'CALENTAMIENTO EN CURSO',
      speechEs: 'Suministrando energía térmica al recipiente. Observa la cinética y solubilidad.'
    };
  } else if (lab.burnerActive && Number(lab.heaterTarget) < 10) {
    base = {
      spriteId: 25,
      moodLabel: 'CRIO-ENFRIAMIENTO',
      speechEs: 'Baño frío activo bajo 10 °C. Vigilando cristalización y cambio de fase.'
    };
  } else if (compCount === 1) {
    base = {
      spriteId: 6,
      moodLabel: 'MUESTRA REGISTRADA',
      speechEs: `Tienes ${comps[0].formula || comps[0].nameEs} en el recipiente. Añade otro reactivo o agua para reaccionar.`
    };
  } else if (compCount >= 2) {
    base = {
      spriteId: 4,
      moodLabel: 'LISTO PARA REACCIONAR',
      speechEs: `${compCount} sustancias cargadas. Pulsa "Evaluar Reacción Química" o ajusta la temperatura.`
    };
  }

  if (Number.isFinite(Number(overrideSpriteId)) && Number(overrideSpriteId) >= 1 && Number(overrideSpriteId) <= 50) {
    return { ...base, spriteId: Math.round(Number(overrideSpriteId)) };
  }
  return base;
}

export function resolveSpriteForAiSpeech(textSegment = '', isFinal = false) {
  if (isFinal) return 50; // "¡Listo!" al concluir explicación
  const lower = String(textSegment || '').toLowerCase();
  if (/explos|peligr|tóxic|corrosiv|seguridad|precauc|quemad|guante/.test(lower)) return 40;
  if (/precipit|cristal|color|espectro|luz|azul|dorad|rojo|verde|fucsia|lumin/.test(lower)) return 7;
  if (/calor|temp|exot|endot|entalp|arrhenius|energía|activación|ebf|ebullic|frío/.test(lower)) return 15;
  if (/gas|burbuj|eferves|hidrógen|oxígen|dióxido|vapor|espuma/.test(lower)) return 11;
  if (/limitante|mol|molar|coefic|estequio|balance|masa|conservación/.test(lower)) return 23;
  if (/ph|ácid|base|alcalin|neutral|h\+|oh-|indicador|fenolftaleína/.test(lower)) return 19;
  if (/molecul|ión|enlace|catión|anión|electrón|oxid|redox/.test(lower)) return 36;
  return 3; // "CHARLA!" explicando activamente
}

const PT_META_BY_Z = new Map(PERIODIC_ELEMENTS.map((item) => [item.atomicNumber, item]));

function getStateMetaInfo(stateKey) {
  if (stateKey === 'gas') {
    return {
      key: 'gas',
      shortCode: 'G',
      labelEs: 'Gas (20 °C)',
      badgeBg: '#D8F3E5',
      badgeBorder: '#1E824C',
      badgeText: '#145A32',
      addLabel: '+ Inyectar Gas al Vaso'
    };
  }
  if (stateKey === 'liquido') {
    return {
      key: 'liquido',
      shortCode: 'L',
      labelEs: 'Líquido (20 °C)',
      badgeBg: '#D6ECFA',
      badgeBorder: '#1572B6',
      badgeText: '#0E4F7D',
      addLabel: '+ Verter Líquido al Vaso'
    };
  }
  return {
    key: 'solido',
    shortCode: 'S',
    labelEs: 'Sólido (20 °C)',
    badgeBg: '#F4EAD2',
    badgeBorder: '#8D5B14',
    badgeText: '#5C3A08',
    addLabel: '+ Agregar Sólido al Vaso'
  };
}

export { SYNTH_PRESETS };

/**
 * Renderiza el Modal 1: Tabla Periódica Interactiva de los 118 Elementos (#periodicModal)
 */
export function renderPeriodicModalHtml(state, dict, lang) {
  const lab = state.lab || {};
  const isOpen = lab.activeModal === 'periodic_table';
  const selectedSymbol = lab.selectedPeriodicElement || 'H';
  const selectedEl = findElementBySymbol(selectedSymbol) || ELEMENTS_LIST[0];
  const stateFilter = lab.ptModalStateFilter || 'all';
  const categoryFilter = lab.ptModalCategoryFilter || 'all';

  const selMeta = PT_META_BY_Z.get(selectedEl.z) || {};
  const selCatObj = ELEMENT_CATEGORIES[selMeta.category] || null;
  const selCatColor = selCatObj?.colorHex || '#C9B896';
  const selCatLabel = selCatObj?.labelEs || selectedEl.category;
  const selStateInfo = getStateMetaInfo(selectedEl.state);

  const flameDesc = selectedEl.flameName ? ` · Llama: ${selectedEl.flameName}` : '';
  const descText = `Reactividad ${selectedEl.reactivity}/5 · Masa molar ${selectedEl.mass} g/mol${flameDesc}`;

  const solidCount = ELEMENTS_LIST.filter((e) => e.state === 'solido').length;
  const liquidCount = ELEMENTS_LIST.filter((e) => e.state === 'liquido').length;
  const gasCount = ELEMENTS_LIST.filter((e) => e.state === 'gas').length;

  const formatMetric = (val, unit = '') => (val === null || val === undefined || Number.isNaN(val) ? 'N/D' : `${val}${unit}`);
  const oxStates = Array.isArray(selMeta.commonOxidationStates) && selMeta.commonOxidationStates.length > 0
    ? selMeta.commonOxidationStates.join(', ')
    : 'N/D';

  const stateBtns = [
    { id: 'all', label: `Todos (${ELEMENTS_LIST.length})` },
    { id: 'solido', label: `S · Sólidos (${solidCount})` },
    { id: 'liquido', label: `L · Líquidos (${liquidCount})` },
    { id: 'gas', label: `G · Gases (${gasCount})` }
  ].map((btn) => {
    const active = stateFilter === btn.id;
    return `
      <button
        type="button"
        class="btn ${active ? 'btn-primary' : 'btn-arcade'}"
        data-action="set-pt-modal-state-filter"
        data-state="${btn.id}"
        style="min-height:36px; padding:0.25rem 0.55rem; font-size:0.72rem; font-weight:800;"
      >
        ${btn.label}
      </button>
    `;
  }).join('');

  const categoryOptionsHtml = Object.values(ELEMENT_CATEGORIES).map((cat) => `
    <option value="${escapeHtml(cat.id)}" ${categoryFilter === cat.id ? 'selected' : ''}>
      ${escapeHtml(cat.labelEs)}
    </option>
  `).join('');

  const legendChipsHtml = Object.values(ELEMENT_CATEGORIES).map((cat) => `
    <span style="display:inline-flex; align-items:center; gap:0.25rem; padding:0.12rem 0.4rem; background:#FFFDF8; border:1px solid #1C1B18; border-radius:3px; font-size:0.65rem; font-weight:700;">
      <span style="width:9px; height:9px; border-radius:2px; background:${cat.colorHex}; border:1px solid #1C1B18; display:inline-block;"></span>
      <span>${escapeHtml(cat.labelEs)}</span>
    </span>
  `).join('');

  // Grilla de 18 columnas y 10 filas (diseño unificado con Herramienta Tabla Periódica)
  const cellsHtml = ELEMENTS_LIST.map((el) => {
    const isSelected = el.id === selectedEl.id;
    const hasFlame = Boolean(el.flameColor);
    const meta = PT_META_BY_Z.get(el.z) || {};
    const catObj = ELEMENT_CATEGORIES[meta.category] || null;
    const catColor = catObj?.colorHex || '#C9B896';
    const elState = getStateMetaInfo(el.state);
    const matchesState = stateFilter === 'all' || el.state === stateFilter;
    const matchesCat = categoryFilter === 'all' || meta.category === categoryFilter;
    const isMatch = matchesState && matchesCat;

    const borderColor = isSelected ? '#1C1B18' : '#3C352B';
    const borderWidth = isSelected ? '2.5px' : '1.5px';
    const cellBg = isSelected ? '#FFF1B8' : '#FFFDF8';
    const cellShadow = isSelected ? '0 0 0 2px #E03C31, 2px 2px 0 #1C1B18' : '1px 1px 0 rgba(28,27,24,0.22)';
    const dimStyle = isMatch ? 'opacity:1;' : 'opacity:0.22; filter:grayscale(0.8);';

    return `
      <button
        type="button"
        class="ptable-cell ${isSelected ? 'ptable-cell--selected' : ''} ${isMatch ? '' : 'ptable-cell--dimmed'}"
        data-action="select-pt-element"
        data-element-id="${escapeHtml(el.id)}"
        style="grid-column:${el.col}; grid-row:${el.row}; border:${borderWidth} solid ${borderColor}; border-top:5px solid ${catColor}; border-radius:4px; background:${cellBg}; color:#1C1B18; position:relative; min-width:34px; min-height:46px; padding:2px 3px; font-weight:700; cursor:pointer; display:flex; flex-direction:column; justify-content:space-between; text-align:left; box-shadow:${cellShadow}; ${dimStyle}"
        title="${escapeHtml(el.name)} (${escapeHtml(el.id)}): Z=${el.z}, ${elState.labelEs}, ${el.mass} g/mol"
      >
        <div style="display:flex; justify-content:space-between; align-items:center; width:100%; line-height:1;">
          <span style="font-size:0.54rem; opacity:0.82;">${el.z}</span>
          <span class="pt-state-pill" style="font-size:0.5rem; font-weight:900; padding:0 2px; border-radius:2px; background:${elState.badgeBg}; color:${elState.badgeText}; border:1px solid ${elState.badgeBorder};">${elState.shortCode}</span>
        </div>
        <div style="display:flex; align-items:center; justify-content:center; gap:2px; line-height:1.05;">
          <span style="font-size:0.84rem; font-weight:900; font-family:var(--font-mono, monospace);">${escapeHtml(el.id)}</span>
          ${hasFlame ? `<span style="font-size:0.55rem;" title="Emisión a la llama: ${escapeHtml(el.flameName || '')}">🔥</span>` : ''}
        </div>
        <span style="font-size:0.48rem; text-align:center; width:100%; opacity:0.78; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; display:block; line-height:1;">${el.mass.toFixed(1)}</span>
      </button>
    `;
  }).join('');

  return `
    <div
      id="periodicModal"
      class="sciencetic-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ptModalTitle"
      style="display:${isOpen ? 'flex' : 'none'};"
    >
      <div class="sciencetic-modal-card" style="width:97%; max-width:1160px; max-height:93vh;">
        <!-- Cabecera Neo-Vintage -->
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #1C1B18; padding:0.55rem 0.85rem; background:#EAE1CE;">
          <h2 id="ptModalTitle" style="margin:0; font-size:var(--text-sm); display:flex; align-items:center; gap:0.4rem; color:#1C1B18; text-transform:uppercase;">
            <span>🔬</span> <span>Tabla Periódica Interactiva (IUPAC · Estados Físicos y Propiedades)</span>
          </h2>
          <button
            type="button"
            class="btn btn-arcade"
            id="btn-close-periodic-modal"
            data-action="close-modal"
            aria-label="Cerrar modal"
            style="min-height:44px; min-width:44px; font-weight:900;"
          >
            ✕
          </button>
        </div>

        <!-- Barra de Filtros por Estado y Categoría -->
        <div style="padding:0.45rem 0.85rem; background:#F4EFE6; border-bottom:2px solid #1C1B18; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.5rem;">
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.35rem;">
            <span style="font-size:0.72rem; font-weight:900; color:#1C1B18; margin-right:0.2rem;">ESTADO (20 °C):</span>
            ${stateBtns}
          </div>
          <div style="display:flex; align-items:center; gap:0.4rem;">
            <label for="ptModalCategorySelect" style="font-size:0.72rem; font-weight:900; color:#1C1B18;">FAMILIA:</label>
            <select
              id="ptModalCategorySelect"
              class="input-vintage"
              style="min-height:36px; padding:0.2rem 0.5rem; font-size:0.75rem; font-weight:700; background:#FFFDF8; color:#1C1B18; border:2px solid #1C1B18; border-radius:4px;"
            >
              <option value="all" ${categoryFilter === 'all' ? 'selected' : ''}>Todas las familias químicas</option>
              ${categoryOptionsHtml}
            </select>
          </div>
        </div>

        <!-- Barra Inspectora del Elemento Seleccionado (#ptInspectorBar) -->
        <div id="ptInspectorBar" style="padding:0.6rem 0.85rem; background:#FFFDF8; border-bottom:2px solid #1C1B18; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.6rem;">
          <div style="display:flex; align-items:center; gap:0.75rem; flex:1; min-width:260px;">
            <!-- Recuadro Insignia (#ptInspectBox) -->
            <div id="ptInspectBox" style="border:2.5px solid #1C1B18; border-top:6px solid ${selCatColor}; background:#FFFDF8; padding:0.35rem 0.6rem; border-radius:5px; box-shadow:3px 3px 0 #1C1B18; text-align:center; min-width:74px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.2rem;">
                <span id="ptInspectNum" style="font-size:0.68rem; font-weight:800; line-height:1;">${selectedEl.z}</span>
                <span style="font-size:0.6rem; font-weight:900; padding:0 3px; border-radius:3px; background:${selStateInfo.badgeBg}; color:${selStateInfo.badgeText}; border:1px solid ${selStateInfo.badgeBorder};">${selStateInfo.shortCode}</span>
              </div>
              <span id="ptInspectSym" style="font-size:1.45rem; font-weight:900; font-family:var(--font-mono, monospace); display:block; line-height:1.12;">${escapeHtml(selectedEl.id)}</span>
              <span id="ptInspectMass" style="font-size:0.65rem; font-weight:700; display:block; line-height:1;">${selectedEl.mass.toFixed(2)}</span>
            </div>

            <!-- Detalle de Datos Técnicos -->
            <div style="flex:1;">
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.35rem; margin-bottom:0.22rem;">
                <h3 id="ptInspectName" style="margin:0; font-size:var(--text-sm); font-weight:900; color:#1C1B18;">${escapeHtml(selectedEl.name)}</h3>
                <span id="ptInspectCat" class="badge" style="font-size:0.68rem; background:${selCatColor}; color:#1C1B18; border:1.5px solid #1C1B18; font-weight:800;">${escapeHtml(selCatLabel)}</span>
                <span id="ptInspectState" class="formula-pill" style="font-size:0.68rem; background:${selStateInfo.badgeBg}; color:${selStateInfo.badgeText}; border:1.5px solid ${selStateInfo.badgeBorder}; font-weight:900;">${escapeHtml(selStateInfo.labelEs)}</span>
              </div>
              <p id="ptInspectDesc" style="margin:0 0 0.25rem 0; font-size:var(--text-xs); color:#1C1B18;">
                ${escapeHtml(descText)}
              </p>
              <div style="display:flex; flex-wrap:wrap; gap:0.35rem; font-size:0.67rem; font-family:var(--font-mono, monospace); color:#1C1B18;">
                <span style="background:#F4EFE6; border:1px solid #C9B896; padding:1px 5px; border-radius:3px;"><strong>e⁻:</strong> ${escapeHtml(selMeta.electronConfiguration?.value || 'N/D')}</span>
                <span style="background:#F4EFE6; border:1px solid #C9B896; padding:1px 5px; border-radius:3px;"><strong>EN:</strong> ${formatMetric(selMeta.electronegativityPauling?.value)}</span>
                <span style="background:#F4EFE6; border:1px solid #C9B896; padding:1px 5px; border-radius:3px;"><strong>P.F.:</strong> ${formatMetric(selMeta.meltingPointC?.value, ' °C')}</span>
                <span style="background:#F4EFE6; border:1px solid #C9B896; padding:1px 5px; border-radius:3px;"><strong>P.Eb.:</strong> ${formatMetric(selMeta.boilingPointC?.value, ' °C')}</span>
                <span style="background:#F4EFE6; border:1px solid #C9B896; padding:1px 5px; border-radius:3px;"><strong>ρ:</strong> ${formatMetric(selMeta.density?.value, ' g/cm³')}</span>
                <span style="background:#F4EFE6; border:1px solid #C9B896; padding:1px 5px; border-radius:3px;"><strong>Ox.:</strong> ${escapeHtml(oxStates)}</span>
              </div>
            </div>
          </div>

          <!-- Botones de Acción Directa -->
          <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
            <button
              type="button"
              class="btn btn-primary"
              id="ptAddBeakerBtn"
              data-action="pt-add-beaker"
              data-element-id="${escapeHtml(selectedEl.id)}"
              style="min-height:44px; min-width:168px; font-weight:800; font-size:var(--text-xs);"
            >
              ${escapeHtml(selStateInfo.addLabel)}
            </button>
            <button
              type="button"
              class="btn btn-arcade"
              id="ptSendSynthBtn"
              data-action="pt-send-synth"
              data-element-id="${escapeHtml(selectedEl.id)}"
              style="min-height:44px; min-width:160px; font-weight:700; font-size:var(--text-xs);"
            >
              Enviar al Sintetizador ⚛️
            </button>
          </div>
        </div>

        <!-- Grilla de 18 Columnas (#periodicGrid / .ptable-grid) con fondo Papel Pergamino como en Herramientas -->
        <div class="ptable-scroll-wrap">
          <div id="periodicGrid" class="ptable-grid" style="display:grid; grid-template-columns:repeat(18, minmax(40px, 1fr)); grid-template-rows:repeat(10, minmax(46px, auto)); gap:4px; min-width:780px;">
            ${cellsHtml}
          </div>
        </div>

        <!-- Leyenda Inferior de Estados y Familias -->
        <div style="padding:0.45rem 0.85rem; background:#EAE1CE; border-top:2px solid #1C1B18; font-size:0.68rem; display:flex; flex-direction:column; gap:0.35rem;">
          <div style="display:flex; flex-wrap:wrap; gap:0.25rem; align-items:center;">
            ${legendChipsHtml}
          </div>
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.4rem; color:#1C1B18; font-weight:700;">
            <span>S = Sólido · L = Líquido · G = Gas (20 °C, 1 atm) · Filas 9–10: Lantánidos y Actínidos</span>
            <span>🔥 = Firma diagnóstica en Ensayo a la Llama</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Renderiza el Modal 2: Sintetizador Molecular (#synthModal)
 */
export function renderSynthModalHtml(state, dict, lang) {
  const lab = state.lab || {};
  const isOpen = lab.activeModal === 'synthesizer';
  const slots = lab.synthChamberSlots || [];
  const searchQuery = (lab.synthSearchQuery || '').trim().toLowerCase();

  // Elementos filtrados para el selector izquierdo
  const filteredElements = searchQuery.length > 0
    ? ELEMENTS_LIST.filter((e) =>
        e.name.toLowerCase().includes(searchQuery) ||
        e.id.toLowerCase().includes(searchQuery) ||
        String(e.z) === searchQuery
      )
    : ELEMENTS_LIST.slice(0, 36);

  // Evaluación del compuesto actual en cámara
  const synthEval = evaluateSynthesizedCompound(slots) || {};
  const resultFormula = synthEval.substance?.formula || (slots.length > 0 ? slots.map((s) => `${s.element}${s.count > 1 ? s.count : ''}`).join('') : '---');
  const resultName = synthEval.substance?.name || (slots.length > 0 ? 'Compuesto en ensamble...' : 'Cámara vacía');
  const resultMass = synthEval.substance?.mass ? `${synthEval.substance.mass.toFixed(2)} g/mol` : '';
  const resultState = synthEval.substance?.state || '';
  const resultPh = typeof synthEval.substance?.pH === 'number' ? `pH ~ ${synthEval.substance.pH.toFixed(1)}` : '';
  const sourceLabel = synthEval.source === 'catalog' ? 'Catálogo Maestro (203)' : (slots.length > 0 ? 'Síntesis Procedural' : '');

  // Render de slots atómicos en cámara
  const slotsHtml = slots.length > 0
    ? slots.map((s) => {
        const el = findElementBySymbol(s.element) || { name: s.element, mass: 0 };
        return `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:0.35rem 0.5rem; background:#FFFDF8; border:2px solid #1C1B18; border-radius:4px; margin-bottom:0.35rem; box-shadow:2px 2px 0 #1C1B18;">
            <div style="display:flex; align-items:center; gap:0.4rem;">
              <span class="formula-pill font-bold" style="font-size:0.85rem; min-width:32px; text-align:center;">${escapeHtml(s.element)}</span>
              <span style="font-size:var(--text-xs); font-weight:700;">${escapeHtml(el.name)}</span>
            </div>
            <div style="display:flex; align-items:center; gap:0.25rem;">
              <button
                type="button"
                class="btn btn-arcade"
                data-action="synth-slot-minus"
                data-symbol="${escapeHtml(s.element)}"
                style="min-height:36px; min-width:36px; padding:0; font-weight:900;"
                title="Reducir átomos (-1)"
              >
                -
              </button>
              <span class="badge badge-primary font-bold" style="min-width:28px; text-align:center; font-size:0.8rem;">${s.count}</span>
              <button
                type="button"
                class="btn btn-arcade"
                data-action="synth-slot-plus"
                data-symbol="${escapeHtml(s.element)}"
                style="min-height:36px; min-width:36px; padding:0; font-weight:900;"
                title="Aumentar átomos (+1)"
              >
                +
              </button>
              <button
                type="button"
                class="btn btn-danger"
                data-action="remove-synth-slot"
                data-symbol="${escapeHtml(s.element)}"
                style="min-height:36px; min-width:36px; padding:0; margin-left:0.25rem;"
                title="Quitar elemento"
              >
                ✕
              </button>
            </div>
          </div>
        `;
      }).join('')
    : `
      <div style="padding:1.5rem 0.5rem; text-align:center; color:var(--text-muted-on-paper); font-size:var(--text-xs);">
        <p>Cámara de síntesis vacía.</p>
        <p style="margin:0;">Selecciona átomos de la columna izquierda o carga una fórmula rápida de ejemplo.</p>
      </div>
    `;

  // Render presets
  const presetsHtml = Object.values(SYNTH_PRESETS).map((p) => `
    <button
      type="button"
      class="btn btn-arcade"
      data-action="load-synth-preset"
      data-preset="${p.id}"
      style="min-height:38px; padding:0.2rem 0.45rem; font-size:var(--text-xs); font-weight:700;"
      title="Cargar ${escapeHtml(p.name)}"
    >
      ${escapeHtml(p.formula)}
    </button>
  `).join('');

  return `
    <div
      id="synthModal"
      class="sciencetic-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="synthModalTitle"
      style="display:${isOpen ? 'flex' : 'none'};"
    >
      <div class="sciencetic-modal-card" style="width:96%; max-width:960px; max-height:92vh;">
        <!-- Cabecera -->
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #1C1B18; padding:0.6rem 0.85rem; background:#F4EFE6;">
          <h2 id="synthModalTitle" style="margin:0; font-size:var(--text-sm); display:flex; align-items:center; gap:0.4rem; color:#1C1B18; text-transform:uppercase;">
            <span>⚛️</span> <span>Sintetizador Molecular y Creador de Compuestos</span>
          </h2>
          <button
            type="button"
            class="btn btn-arcade"
            id="btn-close-synth-modal"
            data-action="close-modal"
            aria-label="Cerrar modal"
            style="min-height:44px; min-width:44px; font-weight:900;"
          >
            ✕
          </button>
        </div>

        <!-- Cuerpo de 2 Columnas -->
        <div class="synth-modal-grid">
          <!-- Columna Izquierda: Selector Atómico y Fórmulas Rápidas -->
          <div style="display:flex; flex-direction:column; gap:0.6rem; border:2px solid #1C1B18; padding:0.65rem; background:#F4EFE6; border-radius:4px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-size:var(--text-xs); text-transform:uppercase;">1. Selector de Átomos:</strong>
              <button
                type="button"
                class="btn btn-arcade"
                id="btn-synth-open-ptable"
                data-action="open-modal-periodic-table"
                style="min-height:36px; font-size:0.7rem; font-weight:700; padding:0.2rem 0.5rem;"
              >
                📊 Abrir Tabla 118
              </button>
            </div>

            <!-- Buscador -->
            <input
              type="text"
              id="synthElemSearch"
              class="form-input"
              placeholder="Buscar símbolo, nombre o Z..."
              value="${escapeHtml(searchQuery)}"
              style="font-size:var(--text-xs);"
            />

            <!-- Grilla de elementos interactiva (#synthElementPicker) -->
            <div id="synthElementPicker" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(44px, 1fr)); gap:4px; max-height:160px; overflow-y:auto; padding:2px;">
              ${filteredElements.map((el) => `
                <button
                  type="button"
                  class="btn btn-arcade"
                  data-action="add-synth-element"
                  data-symbol="${escapeHtml(el.id)}"
                  style="min-height:40px; padding:2px; font-size:0.72rem; font-weight:900;"
                  title="Agregar ${escapeHtml(el.name)} (${el.id})"
                >
                  <span style="font-size:0.55rem; display:block; opacity:0.8;">${el.z}</span>
                  <span>${escapeHtml(el.id)}</span>
                </button>
              `).join('')}
            </div>

            <!-- Fórmulas Rápidas de Ejemplo -->
            <div>
              <strong style="font-size:0.7rem; text-transform:uppercase; display:block; margin-bottom:0.3rem;">Fórmulas Rápidas de Ejemplo:</strong>
              <div style="display:flex; flex-wrap:wrap; gap:0.3rem;">
                ${presetsHtml}
              </div>
            </div>
          </div>

          <!-- Columna Derecha: Cámara de Síntesis y Previsualización (#synthPreviewBox) -->
          <div style="display:flex; flex-direction:column; gap:0.6rem; border:2px solid #1C1B18; padding:0.65rem; background:#FFFDF8; border-radius:4px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-size:var(--text-xs); text-transform:uppercase;">2. Cámara de Ensamble:</strong>
              <button
                type="button"
                class="btn btn-arcade"
                id="btn-clear-synth-slots"
                data-action="clear-synth-slots"
                style="min-height:36px; font-size:0.7rem; font-weight:700; padding:0.2rem 0.5rem;"
              >
                Vaciar Cámara
              </button>
            </div>

            <!-- Slots en cámara (#synthSlotsContainer) -->
            <div id="synthSlotsContainer" style="max-height:160px; overflow-y:auto; padding-right:0.2rem;">
              ${slotsHtml}
            </div>

            <!-- Tarjeta de Compuesto Resultante (#synthPreviewBox) -->
            <div id="synthPreviewBox" style="border:3px solid #1C1B18; background:#F4EFE6; padding:0.65rem; border-radius:4px; box-shadow:3px 3px 0 #1C1B18;">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.25rem;">
                <div>
                  <div id="synthResultFormula" class="formula-pill font-bold" style="font-size:1.1rem; display:inline-block; margin-bottom:0.2rem;">
                    ${escapeHtml(resultFormula)}
                  </div>
                  <h4 id="synthResultName" style="margin:0; font-size:var(--text-sm); font-weight:900; color:#1C1B18;">
                    ${escapeHtml(resultName)}
                  </h4>
                </div>
                ${sourceLabel ? `<span class="badge badge-primary" style="font-size:0.68rem;">${escapeHtml(sourceLabel)}</span>` : ''}
              </div>

              <div id="synthResultProps" style="font-size:var(--text-xs); color:#1C1B18; display:flex; flex-wrap:wrap; gap:0.6rem; border-top:1px dashed #1C1B18; padding-top:0.35rem; margin-top:0.35rem;">
                ${resultMass ? `<span><strong>Masa:</strong> ${escapeHtml(resultMass)}</span>` : ''}
                ${resultState ? `<span><strong>Fase:</strong> ${escapeHtml(resultState)}</span>` : ''}
                ${resultPh ? `<span><strong>${escapeHtml(resultPh)}</strong></span>` : ''}
              </div>
            </div>

            <!-- Botones de Síntesis -->
            <div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-top:auto;">
              <button
                type="button"
                class="btn btn-primary"
                id="btn-synth-and-add"
                data-action="synth-and-add"
                ${slots.length === 0 ? 'disabled' : ''}
                style="flex:1; min-height:44px; font-weight:700; font-size:var(--text-xs);"
              >
                ✨ Sintetizar y Agregar al Vaso
              </button>
              <button
                type="button"
                class="btn btn-arcade"
                id="btn-synth-save-only"
                data-action="synth-save-only"
                ${slots.length === 0 ? 'disabled' : ''}
                style="flex:1; min-height:44px; font-weight:700; font-size:var(--text-xs);"
              >
                💾 Guardar en Catálogo "Creados"
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderExperimentSvgArt(exp) {
  const tint = exp.vesselTint || exp.categoryColor || '#8AB8CE';
  const fx = exp.effectType || 'bubbles';
  const temp = Number.isFinite(exp.thermalTarget) ? exp.thermalTarget : 20;

  let motifSvg = '';
  if (fx === 'crystals') {
    motifSvg = `
      <polygon points="44,62 50,55 56,62 50,68" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.4" />
      <polygon points="60,57 67,50 74,57 67,64" fill="${tint}" stroke="#1C1B18" stroke-width="1.4" />
      <polygon points="52,69 58,64 64,69 58,74" fill="#F5D033" stroke="#1C1B18" stroke-width="1.2" />
    `;
  } else if (fx === 'sparks' || fx === 'explosion') {
    motifSvg = `
      <path d="M58 28 L63 14 L67 26 L80 18 L70 30 L82 36 L67 36 Z" fill="#FF6B00" stroke="#1C1B18" stroke-width="1.4" />
      <circle cx="42" cy="22" r="2.6" fill="#F5D033" stroke="#1C1B18" stroke-width="1" />
      <circle cx="80" cy="28" r="2.2" fill="#E03C31" stroke="#1C1B18" stroke-width="1" />
    `;
  } else if (fx === 'snake') {
    motifSvg = `
      <path d="M56 68 C52 54, 68 48, 58 34 C53 26, 65 20, 62 12" fill="none" stroke="#1C1B18" stroke-width="7.5" stroke-linecap="round" />
      <path d="M56 68 C52 54, 68 48, 58 34 C53 26, 65 20, 62 12" fill="none" stroke="#475569" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 4" />
    `;
  } else if (fx === 'foam') {
    motifSvg = `
      <circle cx="52" cy="28" r="6" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.5" />
      <circle cx="62" cy="25" r="7.5" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.5" />
      <circle cx="71" cy="29" r="5.5" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.5" />
      <circle cx="57" cy="44" r="3" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.2" />
      <circle cx="66" cy="52" r="2.4" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.2" />
    `;
  } else if (fx === 'glow') {
    motifSvg = `
      <circle cx="60" cy="55" r="14" fill="${tint}" opacity="0.32" />
      <path d="M60 39 L62.5 46.5 L70 49 L62.5 51.5 L60 59 L57.5 51.5 L50 49 L57.5 46.5 Z" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.3" />
    `;
  } else {
    motifSvg = `
      <circle cx="52" cy="58" r="3" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.2" />
      <circle cx="64" cy="50" r="3.6" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.2" />
      <circle cx="58" cy="40" r="2.5" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.2" />
      <path d="M53 24 Q58 18 55 12" fill="none" stroke="#1C1B18" stroke-width="1.6" stroke-dasharray="2.5 2.5" />
      <path d="M66 24 Q71 17 67 10" fill="none" stroke="#1C1B18" stroke-width="1.6" stroke-dasharray="2.5 2.5" />
    `;
  }

  return `
    <svg viewBox="0 0 120 84" width="100%" height="78" role="img" aria-label="Ilustración técnica de ${escapeHtml(exp.title)}" style="display:block; background:#F4EFE6; border:1.5px solid #1C1B18; border-radius:4px;">
      <defs>
        <pattern id="grid_${escapeHtml(exp.id)}" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M 12 0 L 0 0 0 12" fill="none" stroke="#C9B896" stroke-width="0.5" />
        </pattern>
      </defs>
      <rect width="120" height="84" fill="url(#grid_${escapeHtml(exp.id)})" />
      <!-- Mesa de laboratorio -->
      <rect x="8" y="72" width="104" height="7" rx="2" fill="#D4C4A8" stroke="#1C1B18" stroke-width="1.4" />
      <!-- Cuerpo de vaso / matraz -->
      <path d="M40 28 L40 69 Q40 72 44 72 L76 72 Q80 72 80 69 L80 28" fill="#FFFDF8" fill-opacity="0.88" stroke="#1C1B18" stroke-width="2" />
      <!-- Líquido / contenido -->
      <path d="M41.5 45 Q60 41 78.5 45 L78.5 68.5 Q78.5 70.5 76 70.5 L44 70.5 Q41.5 70.5 41.5 68.5 Z" fill="${tint}" fill-opacity="0.72" stroke="#1C1B18" stroke-width="1.2" />
      <!-- Marcas volumétricas -->
      <line x1="42" y1="40" x2="48" y2="40" stroke="#1C1B18" stroke-width="1.2" />
      <line x1="42" y1="50" x2="47" y2="50" stroke="#1C1B18" stroke-width="1.2" />
      <line x1="42" y1="60" x2="48" y2="60" stroke="#1C1B18" stroke-width="1.2" />
      <!-- Boca del vaso -->
      <rect x="37" y="25" width="46" height="4" rx="1.5" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.8" />
      ${motifSvg}
      <!-- Etiqueta térmica -->
      <rect x="83" y="6" width="32" height="15" rx="3" fill="#FFFDF8" stroke="#1C1B18" stroke-width="1.3" />
      <text x="99" y="16.5" text-anchor="middle" font-size="8" font-weight="900" font-family="monospace" fill="#1C1B18">${Math.round(temp)}°C</text>
    </svg>
  `;
}

let lastBookModalOpen = false;
let lastBookPageSeen = 1;
let lastBookFlipClass = '';

/**
 * Renderiza el Modal 3: Libro Físico Abierto 2.5D de Experimentos Químicos Guiados (#experimentsModal)
 * 6 experimentos por doble página (3 en página izquierda + 3 en página derecha) con animación 3D de paso de hoja.
 */
export function renderExperimentsModalHtml(state, dict, lang) {
  const lab = state.lab || {};
  const isOpen = lab.activeModal === 'guided_experiments';
  const PAGE_SIZE = 6;
  const totalPages = Math.max(1, Math.ceil(GUIDED_EXPERIMENTS.length / PAGE_SIZE));
  const currentPage = Math.min(totalPages, Math.max(1, Number(lab.experimentsBookPage) || 1));
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageItems = GUIDED_EXPERIMENTS.slice(startIdx, startIdx + PAGE_SIZE);
  const inspectedId = lab.inspectedExperimentId || null;

  if (isOpen && (!lastBookModalOpen || currentPage !== lastBookPageSeen)) {
    if (!lastBookModalOpen) {
      lastBookFlipClass = 'is-turning-next';
    } else if (currentPage > lastBookPageSeen) {
      lastBookFlipClass = 'is-turning-next';
    } else if (currentPage < lastBookPageSeen) {
      lastBookFlipClass = 'is-turning-prev';
    }
    lastBookPageSeen = currentPage;
  }
  lastBookModalOpen = isOpen;

  const renderCardHtml = (exp, localIdx) => {
    const globalNum = startIdx + localIdx + 1;
    const isInspected = inspectedId === exp.id;
    const stepsHtml = (exp.steps || []).map((st, sIdx) => `
      <span style="display:inline-flex; align-items:center; gap:0.2rem; padding:2px 6px; background:#F4EFE6; border:1px solid #1C1B18; border-radius:3px; font-size:0.65rem; font-weight:700; color:#1C1B18;">
        <span>${sIdx + 1}.</span> <span>${escapeHtml(st.label || st.substanceId || st.indicator || '')}</span>
      </span>
    `).join('');

    return `
      <article
        class="exp-card"
        style="border:2px solid #1C1B18; border-left:5px solid ${exp.categoryColor}; background:#FFFDF8; padding:0.55rem 0.65rem; border-radius:6px; box-shadow:3px 3px 0 #1C1B18; display:flex; flex-direction:column; justify-content:space-between; gap:0.4rem;"
      >
        <div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.4rem; margin-bottom:0.32rem;">
            <h3 style="margin:0; font-size:0.82rem; font-weight:900; color:#1C1B18; display:flex; align-items:center; gap:0.3rem; line-height:1.2;">
              <span>${exp.icon}</span> <span>Cap. ${globalNum}. ${escapeHtml(exp.title)}</span>
            </h3>
            <span class="badge font-bold" style="background:${exp.categoryColor}; color:#1C1B18; font-size:0.62rem; border:1.5px solid #1C1B18; white-space:nowrap;">
              ${escapeHtml(exp.category)}
            </span>
          </div>

          <div class="exp-card-body-grid">
            <button
              type="button"
              data-action="inspect-guided-experiment"
              data-exp-id="${escapeHtml(exp.id)}"
              title="Clic para inspeccionar reactivos y pasos del experimento"
              style="width:100%; padding:0; border:none; background:transparent; cursor:pointer; text-align:left;"
            >
              ${renderExperimentSvgArt(exp)}
              <span style="display:block; margin-top:0.2rem; font-size:0.62rem; font-weight:900; color:#1572B6;">
                🔎 ${isInspected ? 'Ocultar pasos' : `Ver ${exp.steps.length} pasos · ${Math.round(exp.thermalTarget ?? 20)}°C`}
              </span>
            </button>

            <div style="min-width:0;">
              <div class="formula-pill font-bold" style="font-size:0.7rem; display:block; margin-bottom:0.28rem; background:#F4EFE6; border:1px solid #C9B896; padding:3px 6px; word-break:break-word;">
                ${escapeHtml(exp.equation)}
              </div>
              <p style="margin:0 0 0.25rem 0; font-size:0.7rem; color:#1C1B18; line-height:1.3;">
                ${escapeHtml(exp.description)}
              </p>
              <p style="margin:0; font-size:0.64rem; color:#B91C1C; font-weight:700;">
                ⚠️ ${escapeHtml(exp.safetyNote)}
              </p>
            </div>
          </div>

          ${isInspected ? `
            <div style="margin:0.35rem 0 0 0; padding:0.42rem; background:#EAE1CE; border:1.5px solid #1C1B18; border-radius:4px;">
              <div style="font-size:0.66rem; font-weight:900; color:#1C1B18; margin-bottom:0.2rem;">
                👁️ Fenómeno esperado: <span style="font-weight:700;">${escapeHtml(exp.phenomenon || exp.category)}</span>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:0.25rem;">
                ${stepsHtml}
              </div>
            </div>
          ` : ''}
        </div>

        <div style="border-top:1.5px dashed #1C1B18; padding-top:0.38rem; margin-top:0.1rem;">
          <button
            type="button"
            class="btn btn-primary"
            data-action="load-guided-experiment"
            data-exp-id="${escapeHtml(exp.id)}"
            style="width:100%; height:44px; min-height:44px; font-weight:900; font-size:var(--text-xs); text-transform:uppercase; letter-spacing:0.03em;"
          >
            🚀 Cargar Experimento en el Vaso
          </button>
        </div>
      </article>
    `;
  };

  const leftCardsHtml = pageItems.slice(0, 3).map((exp, idx) => renderCardHtml(exp, idx)).join('');
  const rightCardsHtml = pageItems.slice(3, 6).map((exp, idx) => renderCardHtml(exp, idx + 3)).join('');

  const pageTabsHtml = Array.from({ length: totalPages }, (_, idx) => {
    const pageNum = idx + 1;
    const active = pageNum === currentPage;
    return `
      <button
        type="button"
        class="btn ${active ? 'btn-primary' : 'btn-arcade'}"
        data-action="exp-book-page"
        data-page="${pageNum}"
        style="height:44px; min-height:44px; min-width:68px; font-weight:900; font-size:0.75rem;"
      >
        Pág. ${pageNum}
      </button>
    `;
  }).join('');

  return `
    <div
      id="experimentsModal"
      class="sciencetic-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expModalTitle"
      style="display:${isOpen ? 'flex' : 'none'};"
    >
      <div class="sciencetic-modal-card exp-book-modal exp-hardcover-book" style="width:98%; max-width:1180px; max-height:94vh;">
        <div class="exp-book-bookmark-ribbon" aria-hidden="true"></div>

        <!-- Cabecera Encuadernada del Libro de Química -->
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; border:2.5px solid #1C1B18; border-bottom:none; border-radius:6px 6px 0 0; padding:0.5rem 0.85rem; background:#EAE1CE;">
          <div style="min-width:0;">
            <h2 id="expModalTitle" style="margin:0; font-size:var(--text-sm); display:flex; align-items:center; gap:0.4rem; color:#1C1B18; text-transform:uppercase;">
              <span>📖</span> <span>Libro Ilustrado de Química 2.5D — Compendio Experimental</span>
            </h2>
            <p style="margin:0.12rem 0 0 0; font-size:0.68rem; color:#3C352B; font-weight:700;">
              Doble página abierta · Toca cualquier ilustración para inspeccionar pasos o carga el ensayo directo en tu recipiente.
            </p>
          </div>
          <button
            type="button"
            class="btn btn-arcade"
            id="btn-close-exp-modal"
            data-action="close-modal"
            aria-label="Cerrar modal"
            style="height:44px; min-height:44px; min-width:44px; font-weight:900; flex-shrink:0;"
          >
            ✕
          </button>
        </div>

        <!-- Doble Página Física del Libro con Lomo Central (#experimentsListContainer) -->
        <div id="experimentsListContainer" class="exp-book-spread ${escapeHtml(lastBookFlipClass)}" data-book-page="${currentPage}">
          <div class="exp-book-page-leaf exp-book-page-leaf--left">
            <div class="exp-book-folio-head">
              <span>📄 Folio ${currentPage * 2 - 1} (Izquierda)</span>
              <span>Cap. ${startIdx + 1}–${Math.min(startIdx + 3, startIdx + pageItems.length)}</span>
            </div>
            ${leftCardsHtml}
          </div>

          <div class="exp-book-spine" aria-hidden="true">
            <span class="exp-book-spine-stitch"></span>
            <span class="exp-book-spine-stitch"></span>
            <span class="exp-book-spine-stitch"></span>
            <span class="exp-book-spine-stitch"></span>
            <span class="exp-book-spine-stitch"></span>
          </div>

          <div class="exp-book-page-leaf exp-book-page-leaf--right">
            <div class="exp-book-folio-head">
              <span>Cap. ${Math.min(startIdx + 4, startIdx + pageItems.length)}–${startIdx + pageItems.length}</span>
              <span>Folio ${currentPage * 2} (Derecha) 🔖</span>
            </div>
            ${rightCardsHtml}
          </div>
        </div>

        <!-- Pie Encuadernado de Paginación del Libro -->
        <div style="border:2.5px solid #1C1B18; border-top:none; border-radius:0 0 6px 6px; padding:0.48rem 0.85rem; background:#EAE1CE; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.5rem;">
          <button
            type="button"
            id="btn-exp-book-prev"
            class="btn btn-arcade"
            data-action="exp-book-page"
            data-page="${Math.max(1, currentPage - 1)}"
            ${currentPage <= 1 ? 'disabled' : ''}
            style="height:44px; min-height:44px; font-weight:800; font-size:0.75rem; white-space:nowrap;"
          >
            ◀ Pasar Atrás
          </button>

          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.35rem;">
            ${pageTabsHtml}
            <span id="expBookPageLabel" style="font-size:0.72rem; font-weight:900; color:#1C1B18; padding:0 0.4rem; white-space:nowrap;">
              Pliego ${currentPage} de ${totalPages} · ${GUIDED_EXPERIMENTS.length} Reacciones
            </span>
          </div>

          <button
            type="button"
            id="btn-exp-book-next"
            class="btn btn-arcade"
            data-action="exp-book-page"
            data-page="${Math.min(totalPages, currentPage + 1)}"
            ${currentPage >= totalPages ? 'disabled' : ''}
            style="height:44px; min-height:44px; font-weight:800; font-size:0.75rem; white-space:nowrap;"
          >
            Pasar Página ▶
          </button>
        </div>
      </div>
    </div>
  `;
}


/**
 * Renderiza el Modal 4: Bitácora Retro (Typewriter / Motorola Fix Beeper) (#typewriterLogModal)
 */
export function renderTypewriterLogModalHtml(state, dict, lang) {
  const lab = state.lab || {};
  const isOpen = lab.activeModal === 'typewriter_log';
  const reactionLog = Array.isArray(lab.reactionLog) ? lab.reactionLog : [];
  const cards = Array.isArray(lab.typewriterCards) ? lab.typewriterCards : [];
  const expName = lab.experimentName || 'Experimento Químico 1';

  // Opciones de reacciones vinculables con checkbox
  const rxnCheckboxesHtml = reactionLog.length > 0
    ? reactionLog.map((r, idx) => `
        <label style="display:flex; align-items:center; gap:0.4rem; background:#FFFDF8; border:1px solid #1C1B18; padding:0.35rem 0.5rem; border-radius:3px; font-size:0.75rem; cursor:pointer;">
          <input type="checkbox" class="tw-rxn-check" value="${escapeHtml(r.id)}" data-eq="${escapeHtml(r.equation)}" style="cursor:pointer;" />
          <span style="font-weight:700; color:#1C1B18;">#${idx + 1}</span>
          <span class="formula-pill" style="font-size:0.7rem;">${escapeHtml(r.equation)}</span>
          <span style="color:#74B743; font-weight:700;">${escapeHtml(r.deltaH || '')}</span>
        </label>
      `).join('')
    : '<div style="font-size:0.75rem; color:#1C1B18; opacity:0.7; font-style:italic;">No hay reacciones registradas aún en este ensayo. Realiza una mezcla en el laboratorio para vincularla.</div>';

  // Tarjetas generadas en la bitácora
  const cardsHtml = cards.length > 0
    ? cards.map((c) => `
        <div
          class="retro-typewriter-card"
          draggable="true"
          data-card-id="${escapeHtml(c.id)}"
          style="border:2.5px solid #1C1B18; background:#FFFDF8; border-radius:4px; padding:0.6rem; box-shadow:3px 3px 0 #1C1B18; position:relative; cursor:grab; margin-bottom:0.6rem;"
        >
          <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1.5px dashed #1C1B18; padding-bottom:0.3rem; margin-bottom:0.4rem;">
            <div style="display:flex; align-items:center; gap:0.35rem;">
              <span style="font-size:0.8rem;">📎</span>
              <strong style="font-size:0.8rem; font-family:'Courier New', monospace; color:#1C1B18;">${escapeHtml(c.title)}</strong>
            </div>
            <span class="badge badge-confirmed" style="font-size:0.65rem;">VERIFICADO</span>
          </div>
          ${c.reactionEquations && c.reactionEquations.length > 0 ? `
            <div style="display:flex; flex-wrap:wrap; gap:0.25rem; margin-bottom:0.4rem;">
              ${c.reactionEquations.map(eq => `<span class="formula-pill" style="font-size:0.68rem;">${escapeHtml(eq)}</span>`).join('')}
            </div>
          ` : ''}
          <div style="font-family:'Courier New', monospace; font-size:0.78rem; color:#1C1B18; line-height:1.35; white-space:pre-wrap; background:#F4EFE6; padding:0.4rem; border:1px solid #1C1B18; border-radius:2px;">
            ${escapeHtml(c.text)}
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.4rem;">
            <span style="font-size:0.65rem; color:#1C1B18; opacity:0.7;">${new Date(c.timestamp).toLocaleTimeString()}</span>
            <button
              type="button"
              class="btn btn-danger"
              data-action="delete-typewriter-card"
              data-card-id="${escapeHtml(c.id)}"
              style="font-size:0.65rem; padding:0.15rem 0.4rem; min-height:26px;"
              title="Eliminar ficha"
            >
              🗑️ Borrar
            </button>
          </div>
        </div>
      `).join('')
    : '<div style="text-align:center; padding:1.5rem 0.5rem; color:#1C1B18; opacity:0.6; font-size:0.78rem; font-style:italic;">El tablero de reporte está vacío. Redacta tu conclusión abajo y pulsa "Generar Ficha" para arrastrarla aquí.</div>';

  return `
    <div
      id="typewriterLogModal"
      class="sciencetic-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="twModalTitle"
      style="display:${isOpen ? 'flex' : 'none'};"
    >
      <div class="sciencetic-modal-card" style="width:96%; max-width:980px; max-height:92vh; display:flex; flex-direction:column; background:#1C1B18; border:3px solid #00F0FF; box-shadow:6px 6px 0 #00F0FF;">
        <!-- Cabecera estilo Beeper Motorola Fix -->
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2.5px solid #00F0FF; padding:0.6rem 0.85rem; background:#12092B;">
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <span style="font-size:1.1rem;">📟</span>
            <div>
              <h2 id="twModalTitle" style="margin:0; font-size:var(--text-sm); color:#00F0FF; text-transform:uppercase; font-family:'Courier New', monospace; letter-spacing:0.04em;">
                MOTOROLA FIX BEEPER // BITÁCORA VINTAGE
              </h2>
              <span style="font-size:0.65rem; color:#FFEE00; font-family:'Courier New', monospace;">CANAL CIENTÍFICO ACTIVO • EXPERIMENTO: [${escapeHtml(expName)}]</span>
            </div>
          </div>
          <button
            type="button"
            class="btn btn-arcade"
            data-action="close-modal"
            aria-label="Cerrar bitácora"
            style="min-height:44px; min-width:44px; font-weight:900; border-color:#00F0FF; color:#00F0FF;"
          >
            ✕
          </button>
        </div>

        <!-- Cuerpo del Modal Dividido en 2 Secciones -->
        <div class="typewriter-modal-grid">
          
          <!-- LADO IZQUIERDO: Máquina de Escribir y Selector de Reacciones -->
          <div style="display:flex; flex-direction:column; gap:0.6rem; border:2px solid #1C1B18; background:#FFFDF8; padding:0.7rem; border-radius:4px; box-shadow:3px 3px 0 #1C1B18;">
            <div style="border-bottom:2px solid #1C1B18; padding-bottom:0.35rem; display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-size:0.82rem; color:#1C1B18; text-transform:uppercase;">1. Vincular Reacciones al Reporte</strong>
              <span style="font-size:0.68rem; color:#E03C31; font-weight:700;">(Selecciona 1 o más)</span>
            </div>
            <div style="display:flex; flex-direction:column; gap:0.35rem; max-height:140px; overflow-y:auto; padding-right:0.2rem;">
              ${rxnCheckboxesHtml}
            </div>

            <!-- Carro y Rodillo de Máquina de Escribir -->
            <div style="border-top:2px dashed #1C1B18; padding-top:0.5rem; margin-top:0.2rem;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;">
                <strong style="font-size:0.82rem; color:#1C1B18; text-transform:uppercase;">2. Máquina de Escribir Mecánica</strong>
                <span id="twTypingStatus" style="font-size:0.68rem; font-family:'Courier New', monospace; color:#74B743; font-weight:700;">● LISTA</span>
              </div>
              <textarea
                id="typewriterTextInput"
                class="form-input"
                rows="4"
                style="width:100%; font-family:'Courier New', monospace; font-size:0.82rem; line-height:1.4; resize:vertical; background:#F4EFE6; border:2px solid #1C1B18; padding:0.5rem;"
                placeholder="Escribe aquí tu conclusión, observación pedagógica o hipótesis experimental..."
              ></textarea>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.4rem; gap:0.4rem;">
                <button
                  type="button"
                  class="btn btn-arcade"
                  id="btn-tw-test-sound"
                  data-action="test-typewriter-sound"
                  style="min-height:40px; font-size:0.75rem; font-family:'Courier New', monospace;"
                >
                  🔊 Sonido Tecla
                </button>
                <button
                  type="button"
                  class="btn btn-primary"
                  id="btn-generate-typewriter-card"
                  data-action="generate-typewriter-card"
                  style="min-height:44px; font-weight:900; font-size:0.82rem; flex:1;"
                >
                  🖨️ Generar Ficha
                </button>
              </div>
            </div>
          </div>

          <!-- LADO DERECHO: Tablero de Fichas Drag & Drop -->
          <div style="display:flex; flex-direction:column; gap:0.5rem; border:2px solid #1C1B18; background:#FFFDF8; padding:0.7rem; border-radius:4px; box-shadow:3px 3px 0 #1C1B18;">
            <div style="border-bottom:2px solid #1C1B18; padding-bottom:0.35rem; display:flex; justify-content:space-between; align-items:center;">
              <strong style="font-size:0.82rem; color:#1C1B18; text-transform:uppercase;">3. Tablero de Reporte (Drag & Drop)</strong>
              <span class="formula-pill" style="font-size:0.68rem;">${cards.length} Fichas</span>
            </div>
            <div
              id="typewriterDropZone"
              data-action="drop-zone"
              style="flex:1; min-height:220px; max-height:360px; overflow-y:auto; border:2px dashed #1C1B18; border-radius:4px; padding:0.5rem; background:#F4EFE6;"
            >
              ${cardsHtml}
            </div>
          </div>

        </div>

        <!-- Pie de Acción -->
        <div style="display:flex; justify-content:space-between; align-items:center; border-top:2.5px solid #00F0FF; padding:0.6rem 0.85rem; background:#12092B; gap:0.5rem;">
          <button
            type="button"
            class="btn btn-arcade"
            id="btn-save-typewriter-log"
            data-action="save-typewriter-log"
            style="min-height:44px; font-weight:700; color:#FFEE00; border-color:#FFEE00;"
          >
            ${state.auth?.user ? '💾 Guardar Bitácora en BD' : '🔒 Guardar Bitácora (Inicia Sesión)'}
          </button>
          <span id="twSaveNotification" style="font-size:0.75rem; color:#74B743; font-weight:700; display:none;">¡Bitácora guardada en base de datos!</span>
          <button
            type="button"
            class="btn btn-primary"
            data-action="close-modal"
            style="min-height:44px; font-weight:900;"
          >
            Continuar Experimentando →
          </button>
        </div>
      </div>
    </div>
  `;
}

/**
 * Renderiza el Modal 5: Desglose Molecular & Asistente Científico IA (#reactionDetailModal)
 */
export function renderReactionDetailAiModalHtml(state, dict, lang) {
  const lab = state.lab || {};
  const isOpen = lab.activeModal === 'reaction_detail';
  const rxn = lab.activeReactionDetail || {
    equation: '2H₂O₂(aq) → 2H₂O(l) + O₂(g)↑',
    name: 'Descomposición Catalítica Exotérmica',
    deltaH: 'ΔH = -196.1 kJ/mol · Exotérmica',
    isExothermic: true,
    description: 'Desprendimiento enérgico de oxígeno con formación de espuma densa y vapor caliente.',
    netIonic: '2H₂O₂(aq) → 2H₂O(l) + O₂(g)↑'
  };
  const tutorState = resolveTutorSpriteForState(lab);

  return `
    <div
      id="reactionDetailModal"
      class="sciencetic-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rxnDetailModalTitle"
      style="display:${isOpen ? 'flex' : 'none'};"
    >
      <div class="sciencetic-modal-card" style="width:96%; max-width:920px; max-height:92vh; display:flex; flex-direction:column; border:3px solid #1C1B18; box-shadow:6px 6px 0 #1C1B18;">
        <!-- Cabecera -->
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #1C1B18; padding:0.6rem 0.85rem; background:#F4EFE6;">
          <div style="display:flex; align-items:center; gap:0.4rem;">
            <span style="font-size:1.2rem;">🔬</span>
            <h2 id="rxnDetailModalTitle" style="margin:0; font-size:var(--text-sm); color:#1C1B18; text-transform:uppercase;">
              Desglose Molecular &amp; Asistente Científico IA
            </h2>
          </div>
          <button
            type="button"
            class="btn btn-arcade"
            data-action="close-modal"
            aria-label="Cerrar modal"
            style="min-height:44px; min-width:44px; font-weight:900;"
          >
            ✕
          </button>
        </div>

        <!-- Contenido Dividido: Detalle Molecular Arriba / IA Abajo -->
        <div style="display:flex; flex-direction:column; gap:0.75rem; padding:0.8rem; overflow-y:auto; flex:1; background:#F4EFE6;">
          
          <!-- Tarjeta de Desglose Químico -->
          <div style="border:2px solid #1C1B18; background:#FFFDF8; border-radius:4px; padding:0.75rem; box-shadow:3px 3px 0 #1C1B18;">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.45rem;">
              <span class="badge ${rxn.isExothermic ? 'badge-primary' : 'badge-confirmed'}" style="font-size:0.72rem; font-weight:700;">
                ${escapeHtml(rxn.deltaH || 'ΔH Exotérmico')}
              </span>
              <strong style="font-size:0.85rem; color:#1C1B18;">${escapeHtml(rxn.name || 'Reacción Química')}</strong>
            </div>
            
            <div class="formula-pill font-bold" style="font-size:var(--text-base); padding:0.5rem 0.75rem; margin-bottom:0.45rem; background:#F4EFE6; border:2px solid #1C1B18; text-align:center;">
              ${escapeHtml(rxn.equation)}
            </div>

            ${rxn.netIonic ? `
              <div style="font-size:0.78rem; font-family:'Courier New', monospace; color:#1C1B18; margin-bottom:0.4rem;">
                <strong>Ecuación Iónica Neta:</strong> ${escapeHtml(rxn.netIonic)}
              </div>
            ` : ''}

            <div style="font-size:0.8rem; color:#1C1B18; line-height:1.35; background:#F4EFE6; border:1px solid #1C1B18; padding:0.5rem; border-radius:3px;">
              <strong>Observación Fenomenológica:</strong> ${escapeHtml(rxn.description)}
            </div>
          </div>

          <!-- Módulo de Asistente IA (Gemini API) con Sprite Animado Alineado al Contexto -->
          <div style="border:2.5px solid #1C1B18; background:#12092B; border-radius:4px; padding:0.75rem; box-shadow:3px 3px 0 #1C1B18; color:#F4EFE6; display:flex; flex-direction:column; gap:0.55rem;">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; border-bottom:1.5px solid #00F0FF; padding-bottom:0.45rem;">
              <div style="display:flex; align-items:center; gap:0.65rem;">
                ${renderRobotSpriteHtml(tutorState.spriteId, 76, 'ai-modal-tutor-sprite')}
                <div>
                  <strong style="font-size:0.84rem; color:#00F0FF; font-family:'Courier New', monospace; letter-spacing:0.03em; display:block;">
                    🤖 NEWT-ON // ASISTENTE CIENTÍFICO IA
                  </strong>
                  <span id="aiModalMoodPill" style="display:inline-block; margin-top:0.2rem; background:#FFFDF8; color:#1C1B18; border:1.5px solid #1C1B18; border-radius:4px; padding:0.15rem 0.45rem; font-size:0.7rem; font-weight:800;">
                    💬 ${escapeHtml(tutorState.moodLabel)}
                  </span>
                </div>
              </div>
              <span id="aiTutorSourceBadge" class="badge badge-confirmed" style="font-size:0.65rem;">ANALIZADOR ACTIVO</span>
            </div>

            <!-- Píldoras de Preguntas Rápidas -->
            <div style="display:flex; flex-wrap:wrap; gap:0.3rem;">
              <button type="button" class="btn btn-arcade ai-quick-prompt" data-action="ask-ai-prompt" data-prompt="¿Por qué ocurrió el cambio de color o precipitado en esta reacción?" style="font-size:0.68rem; padding:0.2rem 0.45rem;">
                🎨 ¿Por qué el color/precipitado?
              </button>
              <button type="button" class="btn btn-arcade ai-quick-prompt" data-action="ask-ai-prompt" data-prompt="¿Cuál fue el reactivo limitante y cómo se calculó el balance?" style="font-size:0.68rem; padding:0.2rem 0.45rem;">
                ⚖️ ¿Reactivo limitante?
              </button>
              <button type="button" class="btn btn-arcade ai-quick-prompt" data-action="ask-ai-prompt" data-prompt="¿Cómo afecta la temperatura y la energía de activación a esta reacción?" style="font-size:0.68rem; padding:0.2rem 0.45rem;">
                🌡️ ¿Efecto de la temperatura?
              </button>
              <button type="button" class="btn btn-arcade ai-quick-prompt" data-action="ask-ai-prompt" data-prompt="¿Cuáles son las medidas de seguridad y aplicaciones reales de estos productos?" style="font-size:0.68rem; padding:0.2rem 0.45rem;">
                🛡️ Seguridad y aplicaciones
              </button>
            </div>

            <!-- Ventana de Chat IA -->
            <div
              id="aiChatBox"
              style="background:#1F1147; border:1.5px solid #00F0FF; border-radius:3px; padding:0.65rem; min-height:120px; max-height:220px; overflow-y:auto; font-family:'Courier New', monospace; font-size:0.8rem; line-height:1.4; color:#F4EFE6; display:flex; flex-direction:column; gap:0.45rem;"
            >
              <div style="display:flex; align-items:flex-start; gap:0.55rem; color:#00F0FF;">
                ${renderRobotSpriteHtml(2, 40)}
                <div>
                  <strong>[Newt-ON]:</strong> ¡Hola! Soy Newt-ON, tu tutor IA. He analizado la reacción <code style="color:#FFEE00;">${escapeHtml(rxn.equation)}</code>. Puedes preguntarme cualquier duda sobre su estequiometría, entalpía o mecanismo molecular.
                </div>
              </div>
            </div>

            <!-- Formulario de Pregunta -->
            <div class="ai-question-row">
              <input
                type="text"
                id="aiQuestionInput"
                class="form-input"
                style="flex:1; font-size:0.8rem; background:#F4EFE6; color:#1C1B18; border:2px solid #1C1B18;"
                placeholder="Pregunta al Asistente IA sobre esta reacción..."
              />
              <button
                type="button"
                class="btn btn-primary"
                id="btn-ask-ai"
                data-action="send-ai-question"
                style="min-height:44px; font-weight:900; font-size:0.8rem; padding:0 0.85rem;"
              >
                Preguntar 🚀
              </button>
            </div>
          </div>

        </div>

        <!-- Pie -->
        <div style="display:flex; justify-content:flex-end; border-top:3px solid #1C1B18; padding:0.6rem 0.85rem; background:#F4EFE6;">
          <button
            type="button"
            class="btn btn-primary"
            data-action="close-modal"
            style="min-height:44px; font-weight:900;"
          >
            Cerrar Detalle
          </button>
        </div>
      </div>
    </div>
  `;
}

/**
 * Renderiza el Modal 6: Autenticación y Registro de Investigadores (#authModal)
 * Requerido para guardar experimentos, reacciones y fichas de bitácora en la base de datos.
 */
export function renderAuthModalHtml(state, dict) {
  const auth = state.auth || {};
  const isOpen = Boolean(auth.modalOpen);
  const activeTab = auth.modalTab === 'register' ? 'register' : 'login';

  return `
    <div
      id="authModal"
      class="sciencetic-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="authModalTitle"
      style="display:${isOpen ? 'flex' : 'none'};"
    >
      <div class="sciencetic-modal-card" style="width:94%; max-width:480px; max-height:92vh; display:flex; flex-direction:column; border:3px solid #1C1B18; background:#F4EFE6; box-shadow:6px 6px 0 #1C1B18;">
        <!-- Cabecera Arcade -->
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #1C1B18; padding:0.7rem 0.9rem; background:#12092B; color:#F4EFE6;">
          <div style="display:flex; align-items:center; gap:0.45rem;">
            <span style="font-size:1.2rem;">🔐</span>
            <h2 id="authModalTitle" style="margin:0; font-size:var(--text-sm); color:#00F0FF; text-transform:uppercase; letter-spacing:0.04em;">
              Cuenta de Laboratorio · ScienceTIC
            </h2>
          </div>
          <button
            type="button"
            class="btn btn-arcade"
            id="btn-close-auth-modal"
            data-action="close-auth-modal"
            aria-label="Cerrar ventana de acceso"
            style="min-height:44px; min-width:44px; font-weight:900;"
          >
            ✕
          </button>
        </div>

        <div style="padding:0.9rem; overflow-y:auto; display:flex; flex-direction:column; gap:0.75rem;">
          ${auth.notice ? `
            <div id="auth-modal-notice" role="status" style="background:#FFEE00; color:#1C1B18; border:2px solid #1C1B18; border-radius:4px; padding:0.55rem 0.7rem; font-size:0.8rem; font-weight:700; box-shadow:2px 2px 0 #1C1B18;">
              ⚠️ ${escapeHtml(auth.notice)}
            </div>
          ` : ''}

          ${auth.error ? `
            <div id="auth-modal-error" role="alert" style="background:#E03C31; color:#FFFFFF; border:2px solid #1C1B18; border-radius:4px; padding:0.55rem 0.7rem; font-size:0.8rem; font-weight:700; box-shadow:2px 2px 0 #1C1B18;">
              ❌ ${escapeHtml(auth.error)}
            </div>
          ` : ''}

          <!-- Pestañas Iniciar Sesión / Crear Cuenta -->
          <div style="display:flex; gap:0.4rem;">
            <button
              type="button"
              class="btn ${activeTab === 'login' ? 'btn-primary' : 'btn-arcade'}"
              id="btn-auth-tab-login"
              data-action="switch-auth-tab"
              data-tab="login"
              style="flex:1; min-height:44px; font-weight:900;"
            >
              🔑 Iniciar Sesión
            </button>
            <button
              type="button"
              class="btn ${activeTab === 'register' ? 'btn-primary' : 'btn-arcade'}"
              id="btn-auth-tab-register"
              data-action="switch-auth-tab"
              data-tab="register"
              style="flex:1; min-height:44px; font-weight:900;"
            >
              ✨ Registrarse
            </button>
          </div>

          ${activeTab === 'login' ? `
            <form id="auth-login-form" style="display:flex; flex-direction:column; gap:0.7rem;">
              <div style="display:flex; flex-direction:column; gap:0.25rem;">
                <label for="auth-login-username" style="font-size:0.8rem; font-weight:700; color:#1C1B18;">Nombre de Usuario</label>
                <input
                  type="text"
                  id="auth-login-username"
                  name="username"
                  required
                  minlength="2"
                  maxlength="60"
                  autocomplete="username"
                  class="form-input"
                  placeholder="Ej. marie_curie"
                  style="min-height:44px; border:2px solid #1C1B18; background:#FFFFFF; color:#1C1B18; padding:0.45rem 0.65rem;"
                />
              </div>
              <div style="display:flex; flex-direction:column; gap:0.25rem;">
                <label for="auth-login-password" style="font-size:0.8rem; font-weight:700; color:#1C1B18;">Contraseña</label>
                <input
                  type="password"
                  id="auth-login-password"
                  name="password"
                  required
                  minlength="6"
                  autocomplete="current-password"
                  class="form-input"
                  placeholder="••••••••"
                  style="min-height:44px; border:2px solid #1C1B18; background:#FFFFFF; color:#1C1B18; padding:0.45rem 0.65rem;"
                />
              </div>
              <button
                type="submit"
                id="btn-auth-login-submit"
                class="btn btn-primary"
                style="min-height:44px; width:100%; font-weight:900; font-size:0.88rem; margin-top:0.2rem;"
              >
                🚀 Iniciar Sesión en ScienceTIC
              </button>
              <button
                type="button"
                class="btn btn-arcade"
                data-action="switch-auth-tab"
                data-tab="register"
                style="min-height:40px; width:100%; font-size:0.78rem;"
              >
                ¿No tienes cuenta? Crea una cuenta nueva aquí →
              </button>
            </form>
          ` : `
            <form id="auth-register-form" style="display:flex; flex-direction:column; gap:0.65rem;">
              <div style="display:flex; flex-direction:column; gap:0.25rem;">
                <label for="auth-reg-name" style="font-size:0.8rem; font-weight:700; color:#1C1B18;">Nombre de Usuario</label>
                <input
                  type="text"
                  id="auth-reg-name"
                  name="username"
                  required
                  minlength="2"
                  maxlength="60"
                  autocomplete="username"
                  class="form-input"
                  placeholder="Ej. marie_curie"
                  style="min-height:44px; border:2px solid #1C1B18; background:#FFFFFF; color:#1C1B18; padding:0.45rem 0.65rem;"
                />
              </div>
              <div style="display:flex; flex-direction:column; gap:0.25rem;">
                <label for="auth-reg-password" style="font-size:0.8rem; font-weight:700; color:#1C1B18;">Contraseña (mínimo 6 caracteres)</label>
                <input
                  type="password"
                  id="auth-reg-password"
                  name="password"
                  required
                  minlength="6"
                  autocomplete="new-password"
                  class="form-input"
                  placeholder="Crea una contraseña segura"
                  style="min-height:44px; border:2px solid #1C1B18; background:#FFFFFF; color:#1C1B18; padding:0.45rem 0.65rem;"
                />
              </div>
              <div style="display:flex; flex-direction:column; gap:0.25rem;">
                <label for="auth-reg-role" style="font-size:0.8rem; font-weight:700; color:#1C1B18;">Perfil de Usuario</label>
                <select
                  id="auth-reg-role"
                  name="rol"
                  class="form-select"
                  style="min-height:44px; border:2px solid #1C1B18; background:#FFFFFF; color:#1C1B18; padding:0.45rem 0.65rem;"
                >
                  <option value="estudiante">🎓 Estudiante</option>
                  <option value="profesor">👩‍🏫 Profesor / Docente</option>
                  <option value="investigador">🔬 Investigador</option>
                </select>
              </div>
              <button
                type="submit"
                id="btn-auth-register-submit"
                class="btn btn-primary"
                style="min-height:44px; width:100%; font-weight:900; font-size:0.88rem; margin-top:0.2rem;"
              >
                ✨ Registrarse y Guardar Experimentos
              </button>
              <button
                type="button"
                class="btn btn-arcade"
                data-action="switch-auth-tab"
                data-tab="login"
                style="min-height:40px; width:100%; font-size:0.78rem;"
              >
                ¿Ya tienes cuenta? Inicia sesión aquí →
              </button>
            </form>
          `}

          <div style="border-top:2px dashed #1C1B18; padding-top:0.55rem; font-size:0.72rem; color:#1C1B18; line-height:1.35;">
            💾 <strong>Persistencia en Base de Datos:</strong> Una vez autenticado, tus experimentos, recipientes, reacciones y fichas de la bitácora quedan respaldados en tu cuenta dentro de la base de datos SQLite/PostgreSQL.
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Renderiza el Menú de Inicio Obligatorio (Pantalla de Acceso / Registro #auth-gate-screen).
 * Si el usuario no ha iniciado sesión, bloquea por completo el ingreso al simulador y exige
 * autenticarse o registrarse para acceder a la web.
 */
export function renderAuthGateScreen(state, dict) {
  const auth = state.auth || {};
  const activeTab = auth.modalTab === 'register' ? 'register' : 'login';
  const appTitle = state.settings?.gameTitle || 'ScienceTIC';
  const audioActive = isAudioEnabled();
  const bgmPlaying = isLabBgmPlaying();

  return `
    <section
      id="auth-gate-screen"
      class="auth-gate-screen"
      role="main"
      aria-labelledby="authGateTitle"
      style="min-height:100vh; width:100%; max-width:100%; overflow-x:hidden; background:radial-gradient(circle at 18% 18%, rgba(255,30,142,0.18) 0%, transparent 45%), radial-gradient(circle at 82% 24%, rgba(0,240,255,0.16) 0%, transparent 42%), #12092B; color:#F4EFE6; display:flex; align-items:center; justify-content:center; padding:1rem; box-sizing:border-box;"
    >
      <div
        class="auth-gate-container"
        style="width:100%; max-width:1040px; display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap:1.25rem; align-items:stretch;"
      >
        <!-- Panel Izquierdo: Escaparate Arcade 2.5D, Newt-ON y Música Ambiental -->
        <div
          class="auth-gate-hero"
          style="background:#1F1147; border:3px solid #00F0FF; border-radius:8px; padding:1.25rem; box-shadow:6px 6px 0 #1C1B18; display:flex; flex-direction:column; justify-content:space-between; gap:0.9rem; min-width:0;"
        >
          <div style="display:flex; flex-direction:column; gap:0.85rem;">
            <!-- Barra superior de acceso + controles de música y efectos en el Login -->
            <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.5rem; border-bottom:2px dashed rgba(0,240,255,0.45); padding-bottom:0.65rem;">
              <span style="display:inline-flex; align-items:center; gap:0.3rem; font-size:0.68rem; font-weight:900; letter-spacing:0.06em; color:#FFEE00; background:#12092B; border:2px solid #FFEE00; border-radius:4px; padding:0.2rem 0.5rem;">
                🔒 MENÚ DE INICIO · PASE DE LABORATORIO
              </span>
              <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
                <button
                  type="button"
                  class="btn ${bgmPlaying ? 'btn-primary' : 'btn-arcade'}"
                  id="btn-gate-toggle-bgm"
                  data-action="toggle-bgm"
                  aria-pressed="${bgmPlaying ? 'true' : 'false'}"
                  style="min-height:44px; padding:0.25rem 0.65rem; font-size:0.72rem; font-weight:900;"
                  title="Activar o pausar música ambiental de bienvenida"
                >
                  <span>🎵 Música: ${bgmPlaying ? 'ON' : 'OFF'}</span>
                  ${bgmPlaying ? '<span class="arcade-eq-indicator" aria-hidden="true"><span class="arcade-eq-bar"></span><span class="arcade-eq-bar"></span><span class="arcade-eq-bar"></span></span>' : ''}
                </button>
                <button
                  type="button"
                  class="btn ${audioActive ? 'btn-primary' : 'btn-arcade'}"
                  id="btn-gate-toggle-audio"
                  data-action="toggle-audio"
                  aria-pressed="${audioActive ? 'true' : 'false'}"
                  style="min-height:44px; padding:0.25rem 0.6rem; font-size:0.72rem; font-weight:900;"
                  title="Activar o silenciar efectos de sonido"
                >
                  <span>${audioActive ? '🔊' : '🔇'} SFX</span>
                </button>
              </div>
            </div>

            <!-- Cabecera de Marca Comic-Ink -->
            <div style="display:flex; align-items:center; gap:0.85rem;">
              <div class="brand-emblem" style="width:68px; height:68px; background:#F4EFE6; border:3px solid #1C1B18; border-radius:10px; padding:4px; box-shadow:4px 4px 0 #00F0FF; flex-shrink:0;">
                <img src="./assets/images/branding/logo_symbol_matraz_atom.svg" alt="Emblema ScienceTIC" width="56" height="56" style="display:block; width:100%; height:100%; object-fit:contain;" />
              </div>
              <div style="min-width:0;">
                <h1 id="authGateTitle" class="arcade-glitch-title" style="margin:0; font-size:1.75rem; color:#FFEE00; line-height:1.08;">
                  ${escapeHtml(appTitle)}
                </h1>
                <p style="margin:0.25rem 0 0 0; font-size:0.84rem; line-height:1.35; color:#F4EFE6; opacity:0.95;">
                  ${escapeHtml(dict.appSubtitle || 'Laboratorio Químico Interactivo 2.5D con Bitácora, Motor Estequiométrico y Newt-ON IA.')}
                </p>
              </div>
            </div>

            <!-- Tarjeta de Bienvenida de Newt-ON -->
            <div style="display:flex; align-items:center; gap:0.7rem; background:#F4EFE6; color:#1C1B18; border:3px solid #1C1B18; border-radius:8px; padding:0.65rem 0.75rem; box-shadow:4px 4px 0 #FF1E8E;">
              ${renderRobotSpriteHtml(2, 62, 'auth-gate-tutor-sprite')}
              <div style="min-width:0; flex:1;">
                <div style="font-size:0.68rem; font-weight:900; color:#E03C31; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:0.15rem;">
                  🤖 NEWT-ON // ANFITRIÓN DE MESA 2.5D
                </div>
                <p style="margin:0; font-size:0.78rem; line-height:1.32; font-weight:700; color:#1C1B18;">
                  ¡Bienvenido al laboratorio! Sube el audio, inicia sesión con tu nombre de usuario y experimenta con 118 elementos y 203 sustancias reales.
                </p>
              </div>
            </div>

            <!-- Rejilla 2x2 de Capacidades Desbloqueadas -->
            <div class="auth-feature-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 160px), 1fr)); gap:0.55rem;">
              <div style="background:#12092B; border:2px solid #00F0FF; border-radius:6px; padding:0.55rem 0.65rem; font-size:0.76rem; line-height:1.3;">
                <strong style="color:#00F0FF; display:block; margin-bottom:0.15rem;">🧪 Mesa Giratoria 2.5D</strong>
                Cristalería rotativa, sólidos/líquidos/gases y termostato continuo.
              </div>
              <div style="background:#12092B; border:2px solid #FF1E8E; border-radius:6px; padding:0.55rem 0.65rem; font-size:0.76rem; line-height:1.3;">
                <strong style="color:#FF1E8E; display:block; margin-bottom:0.15rem;">🤖 Newt-ON IA en Vivo</strong>
                Analiza tus reacciones y responde preguntas con sprites animados.
              </div>
              <div style="background:#12092B; border:2px solid #F5D033; border-radius:6px; padding:0.55rem 0.65rem; font-size:0.76rem; line-height:1.3;">
                <strong style="color:#F5D033; display:block; margin-bottom:0.15rem;">📖 Libro Ilustrado 3 Pág.</strong>
                18 experimentos guiados paso a paso con carga instantánea.
              </div>
              <div style="background:#12092B; border:2px solid #74B743; border-radius:6px; padding:0.55rem 0.65rem; font-size:0.76rem; line-height:1.3;">
                <strong style="color:#74B743; display:block; margin-bottom:0.15rem;">📟 Bitácora &amp; Audio</strong>
                Guarda reportes en SQLite y disfruta 11 pistas ambientales.
              </div>
            </div>
          </div>

          <div style="border-top:2px dashed #00F0FF; padding-top:0.55rem; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; font-size:0.72rem; color:#8AB8CE;">
            <span>💾 Base de Datos SQLite / PostgreSQL Activa</span>
            <span style="color:#FFEE00; font-weight:800;">Inicia sesión para entrar al laboratorio →</span>
          </div>
        </div>

        <!-- Panel Derecho: Credencial de Investigador (Login / Registro) -->
        <div
          class="auth-gate-card"
          style="background:#F4EFE6; color:#1C1B18; border:3px solid #1C1B18; border-radius:8px; padding:1.35rem; box-shadow:6px 6px 0 #FF1E8E; display:flex; flex-direction:column; justify-content:center; gap:0.85rem; min-width:0;"
        >
          <div style="border-bottom:3px solid #1C1B18; padding-bottom:0.65rem; display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
            <div>
              <span style="display:inline-block; font-size:0.65rem; font-weight:900; text-transform:uppercase; letter-spacing:0.06em; background:#F5D033; color:#1C1B18; border:2px solid #1C1B18; border-radius:4px; padding:0.1rem 0.4rem; margin-bottom:0.35rem;">
                CREDENCIAL DE INVESTIGADOR
              </span>
              <h2 style="margin:0; font-size:1.15rem; color:#1C1B18; text-transform:uppercase; display:flex; align-items:center; gap:0.4rem;">
                <span>🔐</span>
                <span>${activeTab === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta Nueva'}</span>
              </h2>
            </div>
            <img src="./assets/images/branding/logo_sciencetic_primary.svg" alt="" height="36" style="height:36px; width:auto; border-radius:4px; flex-shrink:0;" />
          </div>

          <p style="margin:0; font-size:0.78rem; color:#1C1B18; font-weight:600;">
            Ingresa solo tu <strong>nombre de usuario</strong> y contraseña para sincronizar experimentos y acceder al laboratorio.
          </p>

          ${auth.notice ? `
            <div id="auth-gate-notice" role="status" style="background:#FFEE00; color:#1C1B18; border:2px solid #1C1B18; border-radius:4px; padding:0.55rem 0.7rem; font-size:0.8rem; font-weight:700; box-shadow:2px 2px 0 #1C1B18;">
              ⚠️ ${escapeHtml(auth.notice)}
            </div>
          ` : ''}

          ${auth.error ? `
            <div id="auth-gate-error" role="alert" style="background:#E03C31; color:#FFFFFF; border:2px solid #1C1B18; border-radius:4px; padding:0.55rem 0.7rem; font-size:0.8rem; font-weight:700; box-shadow:2px 2px 0 #1C1B18;">
              ❌ ${escapeHtml(auth.error)}
            </div>
          ` : ''}

          <!-- Pestañas Iniciar Sesión / Registrarse -->
          <div style="display:flex; gap:0.45rem;">
            <button
              type="button"
              class="btn ${activeTab === 'login' ? 'btn-primary' : 'btn-arcade'}"
              id="btn-gate-tab-login"
              data-action="switch-auth-tab"
              data-tab="login"
              style="flex:1; min-height:44px; font-weight:900;"
            >
              🔑 Iniciar Sesión
            </button>
            <button
              type="button"
              class="btn ${activeTab === 'register' ? 'btn-primary' : 'btn-arcade'}"
              id="btn-gate-tab-register"
              data-action="switch-auth-tab"
              data-tab="register"
              style="flex:1; min-height:44px; font-weight:900;"
            >
              ✨ Registrarse
            </button>
          </div>

          ${activeTab === 'login' ? `
            <form id="auth-login-form" style="display:flex; flex-direction:column; gap:0.7rem;">
              <div style="display:flex; flex-direction:column; gap:0.25rem;">
                <label for="auth-login-username" style="font-size:0.8rem; font-weight:700; color:#1C1B18;">Nombre de Usuario</label>
                <input
                  type="text"
                  id="auth-login-username"
                  name="username"
                  required
                  minlength="2"
                  maxlength="60"
                  autocomplete="username"
                  class="form-input"
                  placeholder="Ej. marie_curie"
                  style="min-height:44px; border:2px solid #1C1B18; background:#FFFFFF; color:#1C1B18; padding:0.45rem 0.65rem;"
                />
              </div>
              <div style="display:flex; flex-direction:column; gap:0.25rem;">
                <label for="auth-login-password" style="font-size:0.8rem; font-weight:700; color:#1C1B18;">Contraseña</label>
                <input
                  type="password"
                  id="auth-login-password"
                  name="password"
                  required
                  minlength="6"
                  autocomplete="current-password"
                  class="form-input"
                  placeholder="••••••••"
                  style="min-height:44px; border:2px solid #1C1B18; background:#FFFFFF; color:#1C1B18; padding:0.45rem 0.65rem;"
                />
              </div>
              <button
                type="submit"
                id="btn-auth-login-submit"
                class="btn btn-primary"
                style="min-height:46px; width:100%; font-weight:900; font-size:0.9rem; margin-top:0.2rem;"
              >
                🚀 Iniciar Sesión y Entrar
              </button>
              <button
                type="button"
                class="btn btn-arcade"
                data-action="switch-auth-tab"
                data-tab="register"
                style="min-height:44px; width:100%; font-size:0.78rem; font-weight:700;"
              >
                ¿Primera vez aquí? Crea tu cuenta gratis →
              </button>
            </form>

            <!-- Accesos rápidos de sustentación (Cuentas de prueba con roles) -->
            <div
              id="auth-demo-credentials-box"
              style="margin-top:0.25rem; border:2px dashed #1C1B18; border-radius:6px; background:#FFFDF8; padding:0.55rem 0.65rem; display:flex; flex-direction:column; gap:0.4rem;"
            >
              <div style="font-size:0.72rem; font-weight:900; color:#1C1B18; text-transform:uppercase;">
                🔑 Cuentas de Prueba Listas (Sustentación)
              </div>
              <div style="font-size:0.72rem; color:#1C1B18; line-height:1.35;">
                <div><strong>Estudiante:</strong> <code>${escapeHtml(DEMO_CREDENTIALS.estudiante.username)}</code> / <code>${escapeHtml(DEMO_CREDENTIALS.estudiante.password)}</code></div>
                <div><strong>Docente:</strong> <code>${escapeHtml(DEMO_CREDENTIALS.profesor.username)}</code> / <code>${escapeHtml(DEMO_CREDENTIALS.profesor.password)}</code></div>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
                <button
                  type="button"
                  id="btn-fill-demo-student"
                  class="btn btn-arcade"
                  data-action="fill-demo-credentials"
                  data-demo-role="estudiante"
                  style="flex:1 1 130px; min-height:44px; min-width:44px; font-size:0.74rem; font-weight:800;"
                >
                  🎓 Usar Estudiante Demo
                </button>
                <button
                  type="button"
                  id="btn-fill-demo-teacher"
                  class="btn btn-arcade"
                  data-action="fill-demo-credentials"
                  data-demo-role="profesor"
                  style="flex:1 1 130px; min-height:44px; min-width:44px; font-size:0.74rem; font-weight:800;"
                >
                  👩‍🏫 Usar Docente Demo
                </button>
              </div>
            </div>
          ` : `
            <form id="auth-register-form" style="display:flex; flex-direction:column; gap:0.6rem;">
              <div style="display:flex; flex-direction:column; gap:0.2rem;">
                <label for="auth-reg-name" style="font-size:0.8rem; font-weight:700; color:#1C1B18;">Nombre de Usuario</label>
                <input
                  type="text"
                  id="auth-reg-name"
                  name="username"
                  required
                  minlength="2"
                  maxlength="60"
                  autocomplete="username"
                  class="form-input"
                  placeholder="Ej. marie_curie"
                  style="min-height:44px; border:2px solid #1C1B18; background:#FFFFFF; color:#1C1B18; padding:0.45rem 0.65rem;"
                />
              </div>
              <div style="display:flex; flex-direction:column; gap:0.2rem;">
                <label for="auth-reg-password" style="font-size:0.8rem; font-weight:700; color:#1C1B18;">Contraseña (mínimo 6 caracteres)</label>
                <input
                  type="password"
                  id="auth-reg-password"
                  name="password"
                  required
                  minlength="6"
                  autocomplete="new-password"
                  class="form-input"
                  placeholder="Crea una contraseña segura"
                  style="min-height:44px; border:2px solid #1C1B18; background:#FFFFFF; color:#1C1B18; padding:0.45rem 0.65rem;"
                />
              </div>
              <div style="display:flex; flex-direction:column; gap:0.2rem;">
                <label for="auth-reg-role" style="font-size:0.8rem; font-weight:700; color:#1C1B18;">Perfil de Usuario</label>
                <select
                  id="auth-reg-role"
                  name="rol"
                  class="form-select"
                  style="min-height:44px; border:2px solid #1C1B18; background:#FFFFFF; color:#1C1B18; padding:0.45rem 0.65rem;"
                >
                  <option value="estudiante">🎓 Estudiante</option>
                  <option value="profesor">👩‍🏫 Profesor / Docente</option>
                  <option value="investigador">🔬 Investigador</option>
                </select>
              </div>
              <button
                type="submit"
                id="btn-auth-register-submit"
                class="btn btn-primary"
                style="min-height:46px; width:100%; font-weight:900; font-size:0.9rem; margin-top:0.2rem;"
              >
                ✨ Crear Cuenta y Entrar al Laboratorio
              </button>
              <button
                type="button"
                class="btn btn-arcade"
                data-action="switch-auth-tab"
                data-tab="login"
                style="min-height:44px; width:100%; font-size:0.78rem; font-weight:700;"
              >
                ¿Ya tienes cuenta? Inicia sesión aquí →
              </button>
            </form>
          `}
        </div>
      </div>
    </section>
  `;
}

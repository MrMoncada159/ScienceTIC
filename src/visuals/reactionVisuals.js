/**
 * LAB QUEST 2.5D — Reaction Visual Events & Timeline Descriptors (Fase 6)
 * Capa: Visuales 2.5D y Representación de Resultados
 *
 * REGLAS ARQUITECTÓNICAS CRÍTICAS (Fase 6):
 * 1. Desacoplamiento estricto: Las reglas químicas viven exclusivamente en el motor (Fase 5).
 *    Este módulo ÚNICAMENTE traduce el resultado estructurado devuelto por el motor en eventos
 *    visuales deterministas (color, turbidez, precipitado, burbujas, indicadores térmicos y de pH).
 * 2. Inmutabilidad química: Ningún efecto, interpolación ni control de reproducción (pausa, salto,
 *    cancelación) puede mutar ni corromper las cantidades, moles, masas ni composiciones del recipiente.
 * 3. Fidelidad Neo-Vintage Arcade Ink: El entintado orgánico (#1C1B18), papel (#F4EFE6) y acentos
 *    neón arcade (#00F0FF, #FF1E8E, #FFEE00) integran las partículas y lecturas en el HUD 2.5D.
 * 4. Honestidad pedagógica: Todo efecto visual se etiqueta explícitamente como representación
 *    cualitativa/didáctica, no como medición analítica instrumental.
 */

function toSubscriptDigits(str) {
  const map = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
  return String(str || '').replace(/[0-9]/g, (d) => map[d] || d);
}

/**
 * Deriva los eventos y descriptores visuales estructurados a partir del resultado de la evaluación.
 * @param {object} evalResult
 * @param {object} targetVessel
 * @param {object} [options]
 * @returns {object}
 */
export function deriveVisualReactionEvents(evalResult, targetVessel, options = {}) {
  const lang = options.language === 'en' ? 'en' : 'es';
  const outcomeType = evalResult?.outcomeType || 'inert_mixture';
  const executed = Boolean(evalResult?.executed);
  const observables = Array.isArray(evalResult?.execution?.observables)
    ? evalResult.execution.observables
    : [];

  // 1. Detección de precipitado
  const precipitateObs = observables.find((o) => o.type === 'precipitate');
  const formedProducts = evalResult?.execution?.formedProducts || [];
  const precipitateProduct = formedProducts.find((p) => p.fate === 'precipitate' || p.equationPhase === 's');

  const hasPrecipitate = Boolean(precipitateObs || precipitateProduct);
  const rawPrecipFormula = precipitateProduct?.formula || 'AgCl';
  const precipitate = {
    active: hasPrecipitate,
    formula: toSubscriptDigits(rawPrecipFormula),
    substanceId: precipitateProduct?.substanceId || 'agcl',
    name: lang === 'en'
      ? (precipitateProduct?.nameEn || 'Silver Chloride')
      : (precipitateProduct?.nameEs || 'Cloruro de plata'),
    colorHex: precipitateObs?.colorHex || precipitateProduct?.appearanceHex || '#F4EFE6',
    sedimentHeightPx: 12,
    curdDensity: 14,
    description: precipitateObs
      ? (lang === 'en' ? precipitateObs.descriptionEn : precipitateObs.descriptionEs)
      : (lang === 'en' ? 'Precipitate formation' : 'Formación de precipitado sólido'),
    note: precipitateObs
      ? (lang === 'en' ? precipitateObs.noteEn : precipitateObs.noteEs)
      : ''
  };

  // 2. Detección de desprendimiento de gas / efervescencia
  const gasObs = observables.find((o) => o.type === 'gas_evolution' || o.type === 'gas_release');
  const gasProduct = formedProducts.find((p) => p.fate === 'released_gas' || p.equationPhase === 'g');

  const hasEffervescence = Boolean(gasObs || gasProduct);
  const rawGasFormula = gasObs?.gasFormula || gasProduct?.formula || 'CO2';
  const effervescence = {
    active: hasEffervescence,
    gasFormula: toSubscriptDigits(rawGasFormula),
    name: lang === 'en'
      ? (gasProduct?.nameEn || 'Carbon Dioxide')
      : (gasProduct?.nameEs || 'Dióxido de carbono'),
    bubbleCount: 16,
    intensity: 'active',
    description: gasObs
      ? (lang === 'en' ? gasObs.descriptionEn : gasObs.descriptionEs)
      : (lang === 'en' ? 'Gas effervescence' : 'Efervescencia gaseosa'),
    note: gasObs
      ? (lang === 'en' ? gasObs.noteEn : gasObs.noteEs)
      : ''
  };

  // 3. Detección de variación térmica (exotérmica / endotérmica)
  const heatObs = observables.find((o) => o.type === 'heat_release' || o.type === 'heat_absorption');
  const hasHeat = Boolean(heatObs);
  const isExothermic = heatObs?.type === 'heat_release' || (heatObs?.enthalpyKJPerMolWater && heatObs.enthalpyKJPerMolWater < 0);
  const thermal = {
    active: hasHeat,
    type: isExothermic ? 'exothermic' : 'endothermic',
    enthalpyKJPerMolWater: heatObs?.enthalpyKJPerMolWater ?? (isExothermic ? -55.84 : null),
    labelEs: isExothermic
      ? 'Reacción exotérmica (desprendimiento térmico, ΔH° < 0)'
      : 'Reacción endotérmica (absorción térmica, ΔH° > 0)',
    labelEn: isExothermic
      ? 'Exothermic reaction (heat release, ΔH° < 0)'
      : 'Endothermic reaction (heat absorption, ΔH° > 0)',
    hudBadgeText: isExothermic
      ? 'TERMOGRAMA: EXOTÉRMICA (ΔH° < 0)'
      : 'TERMOGRAMA: ENDOTÉRMICA (ΔH° > 0)',
    description: heatObs
      ? (lang === 'en' ? heatObs.descriptionEn : heatObs.descriptionEs)
      : '',
    note: heatObs
      ? (lang === 'en' ? heatObs.noteEn : heatObs.noteEs)
      : (lang === 'en' ? 'Temperature modeling evaluated in Phase 8' : 'Modelado de temperatura evaluado en Fase 8')
  };

  // 4. Detección de variación de pH (neutralizaciones, virajes)
  const isNeutralization = evalResult?.execution?.ruleId?.includes('neutralization') ||
    evalResult?.execution?.equations?.netIonic?.includes('OH⁻') ||
    evalResult?.execution?.equations?.netIonic?.includes('H⁺');
  const phShift = {
    active: isNeutralization,
    type: 'neutralization',
    labelEs: 'Variación de pH: Consumo de protones H⁺ e iones OH⁻ hacia medio neutro',
    labelEn: 'pH Shift: Consumption of H⁺ and OH⁻ ions towards neutral medium',
    hudBadgeText: 'SENSOR pH: NEUTRALIZACIÓN ÁCIDO-BASE',
    description: lang === 'en'
      ? 'Equivalence shift: Acid and base neutralize each other forming water and salt.'
      : 'Viraje de equivalencia: Ácido y base se neutralizan mutuamente formando agua y sal.'
  };

  // 5. Turbidez y opalescencia
  const turbidity = {
    active: hasPrecipitate,
    maxOpacity: 0.65,
    labelEs: 'Turbidez lechosa coloidal / dispersión de Tyndall',
    labelEn: 'Milky colloidal turbidity / Tyndall scattering'
  };

  // 6. Transición de color de líquido
  const startColorHex = targetVessel?.dominantColorHex || '#8AB8CE';
  let endColorHex = startColorHex;
  if (hasPrecipitate) {
    endColorHex = '#F4EFE6';
  } else if (targetVessel?.dominantColorHex) {
    endColorHex = targetVessel.dominantColorHex;
  }

  const colorTransition = {
    active: startColorHex !== endColorHex,
    startColorHex,
    endColorHex
  };

  // 7. Determinación de si existe cambio visible macroscópico observable
  const hasVisibleChange = Boolean(hasPrecipitate || hasEffervescence || colorTransition.active);

  // 8. Razón explícita en caso de no haber cambio visible
  let noChangeReasonEs = '';
  let noChangeReasonEn = '';
  if (!hasVisibleChange) {
    if (outcomeType === 'inert_mixture') {
      noChangeReasonEs = 'Mezcla inerte sin reacción química observable: Los reactivos coexisten sin afinidad reactiva bajo las condiciones presentes; no se observa desprendimiento de gas, precipitado ni viraje cromático.';
      noChangeReasonEn = 'Inert mixture without observable reaction: Reagents coexist without reactive affinity under current ambient conditions; no gas, precipitate, or color shift observed.';
    } else if (outcomeType === 'physical_dissolution') {
      noChangeReasonEs = 'Disolución física sin reacción química observable: El soluto se disuelve homogéneamente en el medio acuoso sin descomposición reactiva ni señales visuales de precipitación.';
      noChangeReasonEn = 'Physical dissolution without observable chemical reaction: Solute dissolves homogeneously in aqueous medium without reactive decomposition or precipitation signs.';
    } else if (outcomeType === 'already_evaluated') {
      noChangeReasonEs = 'Estado ya evaluado sin cambio observable adicional: El sistema permanece estático en su composición post-reacción; no hay nueva mezcla reactiva.';
      noChangeReasonEn = 'Already evaluated state without additional observable change: System remains static in post-reaction composition; no new reactive mixture.';
    } else if (outcomeType === 'conditions_not_met') {
      noChangeReasonEs = 'Condiciones no cumplidas sin cambio observable: Faltan requisitos de medio acuoso o rango térmico para iniciar una reacción observable.';
      noChangeReasonEn = 'Conditions not met without observable change: Aqueous medium or thermal range requirements not satisfied to trigger reaction.';
    } else if (outcomeType === 'insufficient_reagents') {
      noChangeReasonEs = 'Reactivos insuficientes sin cambio observable: Se requiere combinar reactivos compatibles para iniciar una reacción observable.';
      noChangeReasonEn = 'Insufficient reagents without observable change: Compatible reagents required to initiate an observable reaction.';
    } else {
      noChangeReasonEs = 'Sin reacción observable: Disolución incolora sin formación de gas ni precipitado detectable a simple vista.';
      noChangeReasonEn = 'No observable reaction: Colorless solution without gas formation or visible precipitate.';
    }
  }

  const disclaimerEs = 'Representación didáctica: Las partículas, burbujas y turbidez son recursos visuales ilustrativos, no mediciones analíticas cuantitativas.';
  const disclaimerEn = 'Didactic representation: Particles, bubbles, and turbidity are illustrative visual resources, not quantitative analytical measurements.';

  return Object.freeze({
    outcomeType,
    executed,
    hasVisibleChange,
    noChangeReasonEs,
    noChangeReasonEn,
    precipitate: Object.freeze(precipitate),
    effervescence: Object.freeze(effervescence),
    thermal: Object.freeze(thermal),
    phShift: Object.freeze(phShift),
    turbidity: Object.freeze(turbidity),
    colorTransition: Object.freeze(colorTransition),
    disclaimerEs,
    disclaimerEn
  });
}

/**
 * Coordenadas procedimentales deterministas para las partículas de precipitado.
 */
const DETERMINISTIC_PRECIPITATE_SEEDS = Object.freeze([
  { rx: 0.22, ry: 0.35, r: 2.8 },
  { rx: 0.45, ry: 0.55, r: 3.4 },
  { rx: 0.68, ry: 0.28, r: 2.5 },
  { rx: 0.32, ry: 0.72, r: 3.8 },
  { rx: 0.58, ry: 0.82, r: 3.2 },
  { rx: 0.78, ry: 0.62, r: 2.6 },
  { rx: 0.18, ry: 0.88, r: 3.5 },
  { rx: 0.84, ry: 0.42, r: 2.9 },
  { rx: 0.40, ry: 0.20, r: 2.4 },
  { rx: 0.52, ry: 0.68, r: 3.6 },
  { rx: 0.28, ry: 0.48, r: 3.0 },
  { rx: 0.72, ry: 0.85, r: 3.3 }
]);

/**
 * Coordenadas procedimentales deterministas para las burbujas de efervescencia.
 */
const DETERMINISTIC_BUBBLE_SEEDS = Object.freeze([
  { rx: 0.25, baseSpeed: 1.1, r: 3.2, phase: 0.1 },
  { rx: 0.42, baseSpeed: 1.4, r: 2.6, phase: 0.4 },
  { rx: 0.62, baseSpeed: 1.2, r: 3.8, phase: 0.7 },
  { rx: 0.78, baseSpeed: 1.5, r: 2.4, phase: 0.2 },
  { rx: 0.33, baseSpeed: 1.3, r: 3.5, phase: 0.85 },
  { rx: 0.52, baseSpeed: 1.6, r: 4.2, phase: 0.5 },
  { rx: 0.70, baseSpeed: 1.0, r: 2.8, phase: 0.9 },
  { rx: 0.85, baseSpeed: 1.4, r: 3.0, phase: 0.3 },
  { rx: 0.18, baseSpeed: 1.2, r: 2.5, phase: 0.6 },
  { rx: 0.48, baseSpeed: 1.5, r: 3.6, phase: 0.75 }
]);

/**
 * Genera el marcado SVG de los efectos de reacción dentro del líquido de un recipiente.
 * @param {'beaker_250'|'erlenmeyer_150'|'test_tube_1'} vesselId
 * @param {object} visualEvents
 * @param {number} progress (0.0 a 1.0)
 * @param {'idle'|'running'|'paused'|'completed'|'cancelled'} playbackState
 * @param {boolean} [isLowQuality]
 * @returns {string}
 */
export function renderVesselReactionSvg(vesselId, visualEvents, progress = 1.0, playbackState = 'completed', isLowQuality = false) {
  if (!visualEvents || playbackState === 'idle') {
    return '';
  }

  // Geometría por recipiente en coordenadas locales SVG
  const boundsMap = {
    beaker_250: { x: 256, yBottom: 194, width: 120, heightMax: 108 },
    erlenmeyer_150: { x: 86, yBottom: 250, width: 80, heightMax: 86 },
    test_tube_1: { x: 478, yBottom: 238, width: 18, heightMax: 92 }
  };

  const bounds = boundsMap[vesselId] || boundsMap.beaker_250;
  const clampedProgress = Math.max(0, Math.min(1, Number(progress) || 0));

  let elements = [];

  // 1. Turbidez y opalescencia (blanco lechoso semitransparente con crecimiento)
  if (visualEvents.turbidity?.active && playbackState !== 'cancelled') {
    const opacity = (clampedProgress * 0.52).toFixed(2);
    elements.push(`
      <rect
        class="reaction-turbidity-layer"
        x="${bounds.x}"
        y="${bounds.yBottom - bounds.heightMax}"
        width="${bounds.width}"
        height="${bounds.heightMax + 4}"
        fill="#F4EFE6"
        fill-opacity="${opacity}"
      />
    `);
  }

  // 2. Partículas de precipitado y capa de sedimento en el fondo
  if (visualEvents.precipitate?.active) {
    const sedimentMaxHeight = visualEvents.precipitate.sedimentHeightPx || 12;
    const currentSedimentHeight = Math.max(3, Math.round(clampedProgress * sedimentMaxHeight));
    const sedimentY = bounds.yBottom - currentSedimentHeight;

    // Capa de sedimento en el fondo
    elements.push(`
      <g class="reaction-sediment-group">
        <rect
          x="${bounds.x}"
          y="${sedimentY}"
          width="${bounds.width}"
          height="${currentSedimentHeight + 2}"
          fill="${visualEvents.precipitate.colorHex || '#F4EFE6'}"
          fill-opacity="0.95"
        />
        <line
          x1="${bounds.x}"
          y1="${sedimentY}"
          x2="${bounds.x + bounds.width}"
          y2="${sedimentY}"
          stroke="#1C1B18"
          stroke-width="2.5"
        />
        <line
          x1="${bounds.x + 2}"
          y1="${sedimentY + 2}"
          x2="${bounds.x + bounds.width - 2}"
          y2="${sedimentY + 2}"
          stroke="#1C1B18"
          stroke-width="1.2"
          stroke-dasharray="3 3"
        />
      </g>
    `);

    // Copos en suspensión (se hunden hacia el fondo con el avance)
    if (!isLowQuality && clampedProgress < 1.0 && playbackState !== 'cancelled') {
      const flakeElements = DETERMINISTIC_PRECIPITATE_SEEDS.map((seed, idx) => {
        const flakeX = bounds.x + seed.rx * bounds.width;
        // El copo cae desde su posición inicial hacia el fondo según el progreso
        const startY = bounds.yBottom - (seed.ry * bounds.heightMax);
        const finalY = bounds.yBottom - (seed.ry * 0.25 * bounds.heightMax);
        const currentY = startY + (finalY - startY) * clampedProgress;
        const radius = Math.max(0.2, seed.r * (0.8 + 0.4 * clampedProgress));

        return `
          <g transform="translate(${flakeX.toFixed(1)}, ${currentY.toFixed(1)})" opacity="0.88">
            <circle cx="0" cy="0" r="${radius.toFixed(1)}" fill="#F4EFE6" stroke="#1C1B18" stroke-width="1.2" />
            <line x1="-1.5" y1="0" x2="1.5" y2="0" stroke="#1C1B18" stroke-width="0.8" />
          </g>
        `;
      }).join('');

      elements.push(`<g class="reaction-precipitate-flakes">${flakeElements}</g>`);
    }
  }

  // 3. Burbujas de efervescencia (CO2 ascendiendo a la superficie)
  if (visualEvents.effervescence?.active && playbackState !== 'cancelled') {
    // Si la animación no está cancelada y no es modo estático bajo
    if (!isLowQuality && (playbackState === 'running' || playbackState === 'paused' || clampedProgress < 1.0)) {
      const bubbleElements = DETERMINISTIC_BUBBLE_SEEDS.map((seed) => {
        const bubbleX = bounds.x + seed.rx * bounds.width;
        // Posición Y ascendente con ciclo procedimental según progreso
        const cycleProgress = (clampedProgress * seed.baseSpeed + seed.phase) % 1.0;
        const bubbleY = bounds.yBottom - (cycleProgress * bounds.heightMax);
        const radius = Math.max(0.2, seed.r);
        const highlightR = Math.max(0.1, radius * 0.28);

        return `
          <g transform="translate(${bubbleX.toFixed(1)}, ${bubbleY.toFixed(1)})">
            <circle cx="0" cy="0" r="${radius.toFixed(1)}" fill="#F4EFE6" fill-opacity="0.85" stroke="#1C1B18" stroke-width="1.4" />
            <circle cx="${(-radius * 0.3).toFixed(1)}" cy="${(-radius * 0.3).toFixed(1)}" r="${highlightR.toFixed(1)}" fill="#00F0FF" />
          </g>
        `;
      }).join('');

      // Espuma o estallido en el menisco
      const foamY = bounds.yBottom - bounds.heightMax;
      const foamBurst = `
        <g class="reaction-foam-burst" stroke="#1C1B18" stroke-width="1.5" fill="#F4EFE6" opacity="0.9">
          <circle cx="${bounds.x + bounds.width * 0.3}" cy="${foamY}" r="3" />
          <circle cx="${bounds.x + bounds.width * 0.5}" cy="${foamY - 1}" r="3.5" />
          <circle cx="${bounds.x + bounds.width * 0.7}" cy="${foamY}" r="3" />
        </g>
      `;

      elements.push(`<g class="reaction-bubbles-group">${bubbleElements}${foamBurst}</g>`);
    } else if (clampedProgress >= 1.0) {
      // Estado final completado: pequeñas burbujas residuales en el menisco
      const foamY = bounds.yBottom - bounds.heightMax;
      elements.push(`
        <g class="reaction-bubbles-residual" stroke="#1C1B18" stroke-width="1.2" fill="#F4EFE6" opacity="0.75">
          <circle cx="${bounds.x + bounds.width * 0.4}" cy="${foamY}" r="2.5" />
          <circle cx="${bounds.x + bounds.width * 0.6}" cy="${foamY}" r="2" />
        </g>
      `);
    }
  }

  return elements.join('');
}

/**
 * Genera el marcado SVG de superposición visual para pruebas y renderizado genérico.
 */
export function renderReactionVisualOverlay(visualEvents, bounds, progress = 1.0, playbackState = 'completed', isLowQuality = false) {
  return renderVesselReactionSvg('beaker_250', visualEvents, progress, playbackState, isLowQuality);
}

/**
 * Genera el marcado de insignias / sensores en el HUD del escenario 2.5D.
 * @param {object} visualEvents
 * @param {'idle'|'running'|'paused'|'completed'|'cancelled'} playbackState
 * @param {object} dict
 * @returns {string}
 */
export function renderStageHudReactionBadges(visualEvents, playbackState, dict) {
  if (!visualEvents || playbackState === 'idle') {
    return '';
  }

  const badges = [];

  // Sensor Térmico
  if (visualEvents.thermal?.active) {
    badges.push(`
      <span
        class="stage-pill stage-pill--thermal"
        id="hud-sensor-thermal"
        data-sensor-type="${visualEvents.thermal.type}"
        title="${escapeHtml(visualEvents.thermal.labelEs)}"
        style="border-color:var(--neon-orange, #FF6B00); color:var(--paper-cream);"
      >
        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#FF6B00; margin-right:4px;"></span>
        ${escapeHtml(visualEvents.thermal.hudBadgeText)}
      </span>
    `);
  }

  // Sensor pH
  if (visualEvents.phShift?.active) {
    badges.push(`
      <span
        class="stage-pill stage-pill--ph"
        id="hud-sensor-ph"
        data-sensor-type="neutralization"
        title="${escapeHtml(visualEvents.phShift.labelEs)}"
        style="border-color:var(--neon-magenta, #FF1E8E); color:var(--paper-cream);"
      >
        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#FF1E8E; margin-right:4px;"></span>
        ${escapeHtml(visualEvents.phShift.hudBadgeText)}
      </span>
    `);
  }

  // Sensor Precipitado
  if (visualEvents.precipitate?.active) {
    badges.push(`
      <span
        class="stage-pill stage-pill--phase"
        id="hud-sensor-precipitate"
        data-sensor-type="precipitate"
        title="${escapeHtml(visualEvents.precipitate.description)}"
        style="border-color:var(--neon-cyan, #00F0FF); color:var(--paper-cream);"
      >
        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#00F0FF; margin-right:4px;"></span>
        SEDIMENTO: ${escapeHtml(visualEvents.precipitate.formula)}(s)
      </span>
    `);
  }

  // Sensor Gas
  if (visualEvents.effervescence?.active) {
    badges.push(`
      <span
        class="stage-pill stage-pill--gas"
        id="hud-sensor-gas"
        data-sensor-type="gas"
        title="${escapeHtml(visualEvents.effervescence.description)}"
        style="border-color:var(--neon-cyan, #00F0FF); color:var(--paper-cream);"
      >
        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#00F0FF; margin-right:4px;"></span>
        GAS: ${escapeHtml(visualEvents.effervescence.gasFormula)}(g)
      </span>
    `);
  }

  // Estado Sin Cambio Visible
  if (!visualEvents.hasVisibleChange) {
    badges.push(`
      <span
        class="stage-pill stage-pill--nochange"
        id="hud-sensor-nochange"
        data-sensor-type="no_visible_change"
        title="${escapeHtml(visualEvents.noChangeReasonEs)}"
        style="border-color:var(--comic-yellow, #F5D033); color:var(--paper-cream);"
      >
        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#F5D033; margin-right:4px;"></span>
        SIN CAMBIO VISIBLE
      </span>
    `);
  }

  return badges.join('\n');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

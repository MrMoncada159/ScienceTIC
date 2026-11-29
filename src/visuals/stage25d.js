/**
 * LAB QUEST 2.5D — 2.5D Multi-Plane Parallax Scene Renderer (Fases 2 y 4)
 * Capa: Visuales 2.5D (4 planos de profundidad según Biblia Visual §3, §4 y §5)
 *
 * En la Fase 4 refleja de forma reactiva y desacoplada el nivel visual, fase física,
 * color dominante y selección activa de los 3 recipientes de la mesa:
 * - beaker_250 (Vaso de precipitados 250 mL)
 * - erlenmeyer_150 (Matraz Erlenmeyer 150 mL)
 * - test_tube_1 (Tubo de ensayo A 50 mL)
 */

import { renderVesselReactionSvg, renderStageHudReactionBadges } from './reactionVisuals.js';

/**
 * Genera el marcado HTML/SVG del escenario 2.5D de 4 planos.
 * @param {{
 *   parallaxOffset: number,
 *   rimLight: 'cyan'|'magenta',
 *   lab?: object,
 *   dict: object,
 *   settings?: object
 * }} params
 * @returns {string}
 */
export function renderStage25DMarkup({ parallaxOffset = 0, rimLight = 'cyan', lab = null, dict, settings = null }) {
  const skyShift = (parallaxOffset * -0.25).toFixed(1);
  const gridShift = (parallaxOffset * -0.55).toFixed(1);
  const benchShift = (parallaxOffset * 0.85).toFixed(1);
  const rimColor = rimLight === 'magenta' ? '#FF1E8E' : '#00F0FF';

  const activeVesselId = lab?.activeVesselId || 'beaker_250';
  const instrumentsState = lab?.instrumentsState || {};
  const activeInstrumentId = lab?.activeInstrumentId || null;
  const bunsen = instrumentsState?.bunsen_burner || null;
  const playback = lab?.reactionPlayback || null;
  const playbackState = playback?.state || 'idle';
  const visualEvents = playback?.visualEvents || null;
  const progress = typeof playback?.progress === 'number' ? playback.progress : 1.0;
  const playbackVesselId = playback?.vesselId || activeVesselId;
  const isLowQuality = settings?.visualQuality === 'low' || settings?.reducedMotion;

  const beaker = lab?.vessels?.beaker_250 || {
    currentVolumeMl: 0,
    maxCapacityMl: 250,
    fillLevelPercent: 0,
    dominantColorHex: '#8AB8CE',
    physicalStateSummary: 'empty'
  };
  const erlenmeyer = lab?.vessels?.erlenmeyer_150 || {
    currentVolumeMl: 0,
    maxCapacityMl: 150,
    fillLevelPercent: 0,
    dominantColorHex: '#8AB8CE',
    physicalStateSummary: 'empty'
  };
  const testTube = lab?.vessels?.test_tube_1 || {
    currentVolumeMl: 0,
    maxCapacityMl: 50,
    fillLevelPercent: 0,
    dominantColorHex: '#8AB8CE',
    physicalStateSummary: 'empty'
  };

  // Geometría de niveles visuales en píxeles SVG
  const beakerMaxFillPx = 108; // y: 194 (fondo) -> y: 86 (marca 250 mL)
  const beakerFillPx = Math.round((Math.min(100, Math.max(0, beaker.fillLevelPercent)) / 100) * beakerMaxFillPx);
  const beakerLiquidY = 194 - beakerFillPx;

  const erlenMaxFillPx = 86; // y: 250 (fondo) -> y: 164 (marca 150 mL)
  const erlenFillPx = Math.round((Math.min(100, Math.max(0, erlenmeyer.fillLevelPercent)) / 100) * erlenMaxFillPx);
  const erlenLiquidY = 250 - erlenFillPx;

  const tubeMaxFillPx = 92; // y: 238 (fondo) -> y: 146 (marca 50 mL)
  const tubeFillPx = Math.round((Math.min(100, Math.max(0, testTube.fillLevelPercent)) / 100) * tubeMaxFillPx);
  const tubeLiquidY = 238 - tubeFillPx;

  return `
    <div class="stage-25d" id="lab-stage-25d" data-rim-light="${rimLight}" data-active-vessel="${escapeHtml(activeVesselId)}" data-playback-state="${escapeHtml(playbackState)}">
      <!-- HUD informativo de los 4 planos 2.5D y sensores de reacción (Fase 6) -->
      <div class="stage-hud-overlay">
        <span class="stage-pill">${escapeHtml(dict.lab.plane1Label)}</span>
        <span class="stage-pill">${escapeHtml(dict.lab.plane3Label)}</span>
        ${activeInstrumentId ? `<span class="stage-pill stage-pill--instrument" id="stage-hud-active-instrument">INST: ${escapeHtml(activeInstrumentId)}</span>` : ''}
        ${renderStageHudReactionBadges(visualEvents, playbackState, dict)}
      </div>

      <!-- PLANO 1: Fondo Lejano (Skybox Arcade #12092B + Nebulosa Halftone + Estrellas de 4 puntas + Wireframe) -->
      <div class="stage-layer stage-layer--skybox" style="transform: translate3d(${skyShift}px, 0, 0);">
        <svg viewBox="0 0 800 420" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <pattern id="arcadeHalftoneNebula" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <circle cx="6" cy="6" r="2.2" fill="#FF1E8E" fill-opacity="0.22" />
            </pattern>
          </defs>

          <ellipse cx="185" cy="95" rx="120" ry="52" fill="url(#arcadeHalftoneNebula)" />
          <ellipse cx="620" cy="88" rx="135" ry="56" fill="url(#arcadeHalftoneNebula)" />

          <g fill="#FFEE00" opacity="0.9">
            <polygon points="110,45 113,55 123,58 113,61 110,71 107,61 97,58 107,55" />
            <polygon points="670,38 672,45 679,47 672,49 670,56 668,49 661,47 668,45" />
            <polygon points="420,28 422,34 428,36 422,38 420,44 418,38 412,36 418,34" />
          </g>
          <g fill="#00F0FF" opacity="0.8">
            <polygon points="250,70 252,76 258,78 252,80 250,86 248,80 242,78 248,76" />
            <polygon points="560,64 562,70 568,72 562,74 560,80 558,74 552,72 558,70" />
          </g>

          <polyline
            points="0,205 90,168 165,195 260,142 355,190 460,148 560,188 675,140 800,195"
            fill="none"
            stroke="#00F0FF"
            stroke-width="2.2"
            stroke-opacity="0.52"
          />
          <polyline
            points="0,214 125,184 220,204 330,166 440,200 590,162 710,198 800,182"
            fill="none"
            stroke="#FF1E8E"
            stroke-width="1.6"
            stroke-opacity="0.42"
          />
        </svg>
      </div>

      <!-- PLANO 2: Fondo Medio (Perspectiva Synthwave Grid) -->
      <div
        class="stage-layer stage-layer--grid"
        style="transform: perspective(360px) rotateX(48deg) translate3d(${gridShift}px, 0, 0);"
        aria-hidden="true"
      ></div>

      <!-- PLANO 3: Mesa de Laboratorio en Papel (#F4EFE6) y Tinta Orgánica (#1C1B18) -->
      <div class="stage-layer stage-layer--bench" style="transform: translate3d(${benchShift}px, 0, 0);">
        <svg
          class="bench-svg-scene"
          viewBox="0 0 640 330"
          role="img"
          aria-label="${escapeHtml(dict.lab.title)}"
        >
          <defs>
            <pattern id="inkCrosshatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <line x1="0" y1="0" x2="0" y2="9" stroke="#1C1B18" stroke-width="1.6" stroke-opacity="0.24" />
            </pattern>
            <pattern id="inkBenDay" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <circle cx="4" cy="4" r="1.4" fill="#1C1B18" fill-opacity="0.2" />
            </pattern>
            <clipPath id="erlenmeyerClip">
              <path d="M 105 124 L 139 124 L 139 156 L 169 243 Q 172 252 160 252 L 84 252 Q 72 252 75 243 L 105 156 Z" />
            </clipPath>
            <clipPath id="beakerClip">
              <path d="M 255 60 L 259 188 Q 259 196 270 196 L 362 196 Q 373 196 373 188 L 377 60 Z" />
            </clipPath>
            <clipPath id="tube1Clip">
              <rect x="479" y="130" width="16" height="110" rx="8" />
            </clipPath>
          </defs>

          <!-- Tablero de mesa recortado de tira cómica (#F4EFE6) con Off-Register + Rim Light -->
          <g class="bench-table-group">
            <rect x="24" y="254" width="596" height="54" rx="8" fill="#F4EFE6" />
            <rect x="24" y="272" width="596" height="36" rx="6" fill="#E6DEC8" />
            <rect x="24" y="272" width="596" height="36" fill="url(#inkCrosshatch)" />
            <line x1="26" y1="252" x2="614" y2="252" stroke="${rimColor}" stroke-width="4" />
            <path
              d="M 20 252 Q 320 249 620 252 L 623 306 Q 320 309 18 306 Z"
              fill="none"
              stroke="#1C1B18"
              stroke-width="6"
              stroke-linejoin="round"
            />
          </g>

          <!-- IZQUIERDA: Matraz Erlenmeyer de 150 mL -->
          <g
            class="ink-boil-group"
            id="svg-vessel-erlenmeyer_150"
            data-vessel-svg="erlenmeyer_150"
            data-fill-percent="${erlenmeyer.fillLevelPercent}"
          >
            <ellipse cx="122" cy="259" rx="52" ry="8" fill="#1C1B18" opacity="0.2" />
            ${activeVesselId === 'erlenmeyer_150' ? `<ellipse cx="122" cy="259" rx="58" ry="11" fill="none" stroke="#FFEE00" stroke-width="3" stroke-dasharray="6 4" />` : ''}

            <path
              d="M 107 124 L 143 124 L 143 158 L 173 244 Q 176 254 164 254 L 84 254 Q 72 254 75 244 L 107 158 Z"
              fill="#F4EFE6"
              fill-opacity="0.92"
            />

            ${erlenFillPx > 0 ? `
              <g clip-path="url(#erlenmeyerClip)">
                <rect
                  x="70"
                  y="${erlenLiquidY}"
                  width="110"
                  height="${erlenFillPx + 8}"
                  fill="${escapeHtml(erlenmeyer.dominantColorHex)}"
                  fill-opacity="0.78"
                />
                <line
                  x1="72"
                  y1="${erlenLiquidY}"
                  x2="172"
                  y2="${erlenLiquidY}"
                  stroke="#1C1B18"
                  stroke-width="3"
                />
                ${playbackVesselId === 'erlenmeyer_150' ? renderVesselReactionSvg('erlenmeyer_150', visualEvents, progress, playbackState, isLowQuality) : ''}
              </g>
            ` : ''}

            <path d="M 106 160 L 80 246 L 104 246 L 116 160 Z" fill="url(#inkCrosshatch)" />
            <rect x="103" y="130" width="38" height="10" rx="2" fill="#8AB8CE" stroke="#1C1B18" stroke-width="2.5" />
            <rect x="88" y="198" width="68" height="22" rx="3" fill="${activeVesselId === 'erlenmeyer_150' ? '#FFEE00' : '#F5D033'}" stroke="#1C1B18" stroke-width="2.5" />
            <text x="122" y="213" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="9" font-weight="bold">
              ${erlenmeyer.currentVolumeMl}/150mL
            </text>
            <line x1="142" y1="158" x2="170" y2="242" stroke="${rimColor}" stroke-width="3.5" stroke-linecap="round" />
            <path
              d="M 100 122 L 144 122 M 104 122 L 104 156 L 73 243 Q 70 254 83 254 L 161 254 Q 174 254 171 243 L 140 156 L 140 122"
              fill="none"
              stroke="#1C1B18"
              stroke-width="5.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </g>

          <!-- CENTRO: Vaso de Precipitados 250 mL sobre Trípode + Mechero Bunsen Apagado -->
          <g
            class="ink-boil-group"
            id="svg-vessel-beaker_250"
            data-vessel-svg="beaker_250"
            data-fill-percent="${beaker.fillLevelPercent}"
          >
            <ellipse cx="316" cy="260" rx="84" ry="10" fill="#1C1B18" opacity="0.24" />
            ${activeVesselId === 'beaker_250' ? `<ellipse cx="316" cy="200" rx="74" ry="9" fill="none" stroke="#FFEE00" stroke-width="3" stroke-dasharray="6 4" />` : ''}

            <!-- Trípode y Mechero Bunsen (Fase 8-9 Activo) -->
            <line x1="252" y1="204" x2="238" y2="256" stroke="#1C1B18" stroke-width="5" stroke-linecap="round" />
            <line x1="380" y1="204" x2="394" y2="256" stroke="#1C1B18" stroke-width="5" stroke-linecap="round" />
            <rect x="242" y="198" width="148" height="7" rx="3" fill="#8AB8CE" stroke="#1C1B18" stroke-width="3.5" />
            <rect x="292" y="246" width="48" height="10" rx="3" fill="#E03C31" stroke="#1C1B18" stroke-width="3" />
            <rect x="309" y="212" width="14" height="34" fill="#F4EFE6" stroke="#1C1B18" stroke-width="3.5" />
            ${activeInstrumentId === 'bunsen_burner' ? `
              <rect x="290" y="244" width="52" height="14" rx="4" fill="none" stroke="${rimColor}" stroke-width="2" stroke-dasharray="4 2" />
            ` : ''}
            ${bunsen?.flameMode === 'non_luminous' || bunsen?.flameMode === 'roaring_blue' ? `
              <g class="ink-bunsen-flame-blue" id="svg-bunsen-flame" aria-label="Llama azul Bunsen">
                <path d="M 308 212 Q 316 184 324 212 Z" fill="#00F0FF" opacity="0.9" stroke="#00F0FF" stroke-width="1" />
                <path d="M 312 212 Q 316 194 320 212 Z" fill="#FFFFFF" opacity="0.95" />
              </g>
            ` : bunsen?.flameMode === 'luminous' || bunsen?.flameMode === 'luminous_yellow' ? `
              <g class="ink-bunsen-flame-yellow" id="svg-bunsen-flame" aria-label="Llama amarilla Bunsen">
                <path d="M 306 212 Q 316 178 326 212 Z" fill="#FFEE00" opacity="0.85" stroke="#FF6D00" stroke-width="1.5" />
                <path d="M 310 212 Q 316 190 322 212 Z" fill="#FF9100" opacity="0.9" />
              </g>
            ` : ''}

            <!-- Vaso de Precipitados 250 mL encima del trípode (Relleno Off-Register) -->
            <path
              d="M 254 58 L 258 188 Q 258 198 270 198 L 364 198 Q 376 198 376 188 L 380 58 Z"
              fill="#F4EFE6"
              fill-opacity="0.9"
            />

            ${beakerFillPx > 0 ? `
              <g clip-path="url(#beakerClip)">
                <rect
                  x="252"
                  y="${beakerLiquidY}"
                  width="130"
                  height="${beakerFillPx + 8}"
                  fill="${escapeHtml(beaker.dominantColorHex)}"
                  fill-opacity="0.78"
                />
                <line
                  x1="254"
                  y1="${beakerLiquidY}"
                  x2="378"
                  y2="${beakerLiquidY}"
                  stroke="#1C1B18"
                  stroke-width="3.5"
                />
                ${playbackVesselId === 'beaker_250' ? renderVesselReactionSvg('beaker_250', visualEvents, progress, playbackState, isLowQuality) : ''}
              </g>
            ` : ''}

            <path d="M 258 64 L 261 192 L 284 192 L 282 64 Z" fill="url(#inkCrosshatch)" />
            <path d="M 284 140 L 284 192 L 368 192 L 368 140 Z" fill="url(#inkBenDay)" />

            <line x1="376" y1="62" x2="373" y2="188" stroke="${rimColor}" stroke-width="4" stroke-linecap="round" />

            <path
              d="M 244 54 L 252 58 L 256 188 Q 257 198 270 198 L 362 198 Q 375 198 376 188 L 380 58 L 388 54"
              fill="none"
              stroke="#1C1B18"
              stroke-width="6.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <g stroke="#1C1B18" stroke-width="3" stroke-linecap="round">
              <line x1="344" y1="86" x2="364" y2="86" />
              <line x1="350" y1="114" x2="364" y2="114" />
              <line x1="344" y1="142" x2="364" y2="142" />
              <line x1="350" y1="170" x2="364" y2="170" />
            </g>
            <g fill="#1C1B18" font-family="monospace" font-size="11.5" font-weight="bold">
              <text x="302" y="90">250mL</text>
              <text x="302" y="146">100mL</text>
            </g>

            <!-- Etiqueta de papel mostaza (#F5D033 / #FFEE00 si activo) -->
            <rect x="262" y="102" width="84" height="26" rx="3" fill="${activeVesselId === 'beaker_250' ? '#FFEE00' : '#F5D033'}" stroke="#1C1B18" stroke-width="2.5" />
            <text x="304" y="119" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="9.5" font-weight="bold">
              ${beaker.currentVolumeMl}/250mL
            </text>
          </g>

          <!-- DERECHA: Gradilla con 3 Tubos de Ensayo (Tubo A 50 mL interactivo) -->
          <g
            class="ink-boil-group"
            id="svg-vessel-test_tube_1"
            data-vessel-svg="test_tube_1"
            data-fill-percent="${testTube.fillLevelPercent}"
          >
            <ellipse cx="516" cy="259" rx="68" ry="8" fill="#1C1B18" opacity="0.2" />
            ${activeVesselId === 'test_tube_1' ? `<ellipse cx="487" cy="259" rx="26" ry="8" fill="none" stroke="#FFEE00" stroke-width="3" stroke-dasharray="5 3" />` : ''}

            <rect x="454" y="170" width="10" height="84" fill="#F5D033" stroke="#1C1B18" stroke-width="3.5" />
            <rect x="568" y="170" width="10" height="84" fill="#F5D033" stroke="#1C1B18" stroke-width="3.5" />

            <!-- Tubo A (50 mL) interactivo -->
            <g>
              <rect x="478" y="128" width="18" height="114" rx="9" fill="#F4EFE6" stroke="#1C1B18" stroke-width="4" />
              ${tubeFillPx > 0 ? `
                <g clip-path="url(#tube1Clip)">
                  <rect
                    x="476"
                    y="${tubeLiquidY}"
                    width="22"
                    height="${tubeFillPx + 6}"
                    fill="${escapeHtml(testTube.dominantColorHex)}"
                    fill-opacity="0.82"
                  />
                  <line
                    x1="477"
                    y1="${tubeLiquidY}"
                    x2="497"
                    y2="${tubeLiquidY}"
                    stroke="#1C1B18"
                    stroke-width="2.5"
                  />
                  ${playbackVesselId === 'test_tube_1' ? renderVesselReactionSvg('test_tube_1', visualEvents, progress, playbackState, isLowQuality) : ''}
                </g>
              ` : ''}
              <rect x="478" y="128" width="18" height="114" rx="9" fill="none" stroke="#1C1B18" stroke-width="4" />
              <rect x="476" y="120" width="22" height="10" rx="2" fill="#E03C31" stroke="#1C1B18" stroke-width="3" />
            </g>
            <g>
              <rect x="508" y="128" width="18" height="114" rx="9" fill="#F4EFE6" stroke="#1C1B18" stroke-width="4" />
              <rect x="506" y="120" width="22" height="10" rx="2" fill="#74B743" stroke="#1C1B18" stroke-width="3" />
            </g>
            <g>
              <rect x="538" y="128" width="18" height="114" rx="9" fill="#F4EFE6" stroke="#1C1B18" stroke-width="4" />
              <rect x="536" y="120" width="22" height="10" rx="2" fill="#8AB8CE" stroke="#1C1B18" stroke-width="3" />
              <line x1="557" y1="132" x2="557" y2="232" stroke="${rimColor}" stroke-width="3" stroke-linecap="round" />
            </g>

            <rect x="448" y="182" width="136" height="10" rx="3" fill="#F5D033" stroke="#1C1B18" stroke-width="3.5" />
            <rect x="446" y="244" width="140" height="12" rx="3" fill="#F5D033" stroke="#1C1B18" stroke-width="4" />
          </g>

          ${renderActiveInstrumentSvg(activeInstrumentId, instrumentsState, activeVesselId, rimColor)}
        </svg>
      </div>

      <!-- PLANO 4: Primer Plano (Marco y Viñeta Óptica) -->
      <div class="stage-layer stage-layer--vignette" aria-hidden="true"></div>
    </div>
  `;
}

function renderActiveInstrumentSvg(activeInstrumentId, instrumentsState, activeVesselId, rimColor) {
  if (!activeInstrumentId) return '';
  const state = instrumentsState?.[activeInstrumentId] || {};

  let cx = 316;
  let topY = 58;
  if (activeVesselId === 'erlenmeyer_150') {
    cx = 122;
    topY = 122;
  } else if (activeVesselId === 'test_tube_1') {
    cx = 487;
    topY = 120;
  }

  if (activeInstrumentId === 'flame_tester') {
    const emission = state.emissionResult;
    const glowHex = emission?.dominantHex || emission?.colorHex || '#FFEE00';
    const hasEmission = Boolean(emission?.visibleEmission || emission?.diagnostic === 'characteristic_emission');
    const emissionLabel = emission?.colorNameEs || emission?.spectrumLabelEs || emission?.elementNameEs || emission?.element || emission?.cationSymbol || '';
    return `
      <!-- Instrumento Activo: Ensayo de Llama con asa de platino -->
      <g id="svg-active-instrument-flame_tester" class="instrument-overlay">
        <!-- Mango aislante y alambre de platino -->
        <line x1="${cx + 65}" y1="${topY - 35}" x2="${cx + 25}" y2="${topY + 12}" stroke="#7B1FA2" stroke-width="5.5" stroke-linecap="round" />
        <line x1="${cx + 25}" y1="${topY + 12}" x2="${cx + 4}" y2="${topY + 36}" stroke="#D1C4E9" stroke-width="2.5" stroke-linecap="round" />
        <circle cx="${cx + 4}" cy="${topY + 38}" r="4" fill="none" stroke="#1C1B18" stroke-width="2" />
        ${hasEmission ? `
          <!-- Halo de emisión atómica cuántica (ΔE = hc/λ) -->
          <circle cx="${cx + 4}" cy="${topY + 38}" r="16" fill="${escapeHtml(glowHex)}" fill-opacity="0.6" />
          <circle cx="${cx + 4}" cy="${topY + 38}" r="7" fill="#FFFFFF" fill-opacity="0.85" />
          <text x="${cx + 4}" y="${topY + 68}" text-anchor="middle" fill="#1C1B18" font-family="monospace" font-size="9" font-weight="bold">
            ${escapeHtml(emissionLabel)} (${emission.wavelengthNm}nm)
          </text>
        ` : ''}
      </g>
    `;
  }

  if (activeInstrumentId === 'ph_meter') {
    const rawPh = typeof state.lastReading === 'number' ? state.lastReading : state.lastReading?.ph;
    const reading = typeof rawPh === 'number' ? rawPh.toFixed(2) : '---';
    return `
      <!-- Instrumento Activo: Peachímetro con electrodo sumergido -->
      <g id="svg-active-instrument-ph_meter" class="instrument-overlay">
        <path d="M ${cx + 45} ${topY - 25} Q ${cx + 30} ${topY - 5} ${cx + 18} ${topY + 18} L ${cx + 14} ${topY + 55}" fill="none" stroke="#1C1B18" stroke-width="3" stroke-linecap="round" />
        <rect x="${cx + 10}" y="${topY + 15}" width="8" height="45" rx="3" fill="#00E5FF" fill-opacity="0.75" stroke="#1C1B18" stroke-width="2" />
        <circle cx="${cx + 14}" cy="${topY + 62}" r="4.5" fill="#FFEE00" stroke="#1C1B18" stroke-width="2" />
        <rect x="${cx + 25}" y="${topY - 40}" width="65" height="20" rx="3" fill="#12092B" stroke="#00F0FF" stroke-width="2" />
        <text x="${cx + 57}" y="${topY - 26}" text-anchor="middle" fill="#00F0FF" font-family="monospace" font-size="9.5" font-weight="bold">
          pH ${reading}
        </text>
      </g>
    `;
  }

  if (activeInstrumentId === 'indicator_dropper') {
    return `
      <!-- Instrumento Activo: Gotero de indicador -->
      <g id="svg-active-instrument-indicator_dropper" class="instrument-overlay">
        <ellipse cx="${cx}" cy="${topY - 32}" rx="6" ry="10" fill="#E03C31" stroke="#1C1B18" stroke-width="2.5" />
        <rect x="${cx - 2.5}" y="${topY - 22}" width="5" height="30" rx="1" fill="#F4EFE6" stroke="#1C1B18" stroke-width="2" />
        <polygon points="${cx - 2.5},${topY + 8} ${cx + 2.5},${topY + 8} ${cx},${topY + 16}" fill="#8AB8CE" stroke="#1C1B18" stroke-width="1.5" />
        <circle cx="${cx}" cy="${topY + 24}" r="2.8" fill="#FF1E8E" opacity="0.85" />
      </g>
    `;
  }

  if (activeInstrumentId === 'gas_collector_tester') {
    const splint = state.splintTestResult || state.splintResult;
    const isFlammable = splint?.reactionKind === 'gas_flammable_pop';
    const isExtinguished = splint?.reactionKind === 'gas_flame_extinguished';
    return `
      <!-- Instrumento Activo: Trampa de gases y astilla -->
      <g id="svg-active-instrument-gas_collector_tester" class="instrument-overlay">
        <path d="M ${cx - 15} ${topY + 8} L ${cx - 15} ${topY - 28} Q ${cx} ${topY - 38} ${cx + 15} ${topY - 28} L ${cx + 15} ${topY + 8}" fill="#00E5FF" fill-opacity="0.18" stroke="#1C1B18" stroke-width="2.5" />
        <line x1="${cx + 35}" y1="${topY - 12}" x2="${cx + 10}" y2="${topY - 8}" stroke="#8D6E63" stroke-width="3" stroke-linecap="round" />
        ${isFlammable ? `
          <circle cx="${cx + 8}" cy="${topY - 8}" r="11" fill="#FFEE00" opacity="0.9" />
          <circle cx="${cx + 8}" cy="${topY - 8}" r="5" fill="#FF1E8E" opacity="0.8" />
          <text x="${cx}" y="${topY - 44}" text-anchor="middle" fill="#FFEE00" font-family="monospace" font-size="9.5" font-weight="bold">
            💥 ¡POP! (H2)
          </text>
        ` : isExtinguished ? `
          <circle cx="${cx + 8}" cy="${topY - 8}" r="3.5" fill="#757575" opacity="0.8" />
          <text x="${cx}" y="${topY - 44}" text-anchor="middle" fill="#B0BEC5" font-family="monospace" font-size="9" font-weight="bold">
            💨 Extinguida (CO2)
          </text>
        ` : `
          <circle cx="${cx + 8}" cy="${topY - 8}" r="3" fill="#FF5722" />
        `}
      </g>
    `;
  }

  return '';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

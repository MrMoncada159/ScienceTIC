/**
 * LAB QUEST 2.5D — Acid-Base Titration Simulator Plugin (Fase 11)
 * Capa: Plugins Internos / Herramientas Educativas (100% Desacoplada del Núcleo)
 *
 * Contrato: PLUGIN_LAYER_CONTRACT
 * - Valoración de ácido fuerte (HCl) o débil (CH3COOH) con base fuerte (NaOH).
 * - Bureta interactiva con adición de alícuotas graduadas (+0.5 mL, +1.0 mL, +5.0 mL, salto a Veq).
 * - Gráfica SVG de la curva de titulación sigmoidea teórica con cursor dinámico en tiempo real.
 * - Indicador de viraje cromático en el matraz (fenolftaleína e indicador universal).
 * - Supuestos y limitaciones científicas explícitas.
 * - 100% responsive y accesible (áreas táctiles >= 44x44 px).
 */

import {
  computeEquivalenceVolume,
  generateTitrationCurve,
  evaluateTitrationState,
  TITRATION_ASSUMPTIONS_AND_LIMITATIONS
} from '../tools/titrationEngine.js';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const titrationPlugin = Object.freeze({
  id: 'acid_base_titration_simulator',
  name: 'Simulador de Titulación Ácido-Base',
  nameEs: 'Simulador de Titulación Ácido-Base',
  nameEn: 'Acid-Base Titration Simulator',
  version: '1.1.0',
  category: 'educational_tool',
  description: 'Simulador de valoración cuantitativa con bureta de precisión, curva de pH teórica en tiempo real, detección de punto de equivalencia y viraje de fenolftaleína.',
  dependencies: Object.freeze([]),

  lifecycle: Object.freeze({
    init() {},

    mount(containerElement, context) {
      let systemId = 'hcl_naoh';
      let analyteVolMl = 25.0;
      let analyteConcM = 0.100;
      let titrantConcM = 0.100;
      let addedTitrantVolMl = 0.0;
      let indicatorId = 'phenolphthalein';

      function render() {
        const state = evaluateTitrationState({
          systemId,
          analyteConcM,
          analyteVolMl,
          titrantConcM,
          addedTitrantVolMl,
          indicatorId
        });

        const curvePoints = generateTitrationCurve({
          systemId,
          analyteConcM,
          analyteVolMl,
          titrantConcM
        }, 50.0, 0.5);

        // Generar SVG de la curva de titulación
        // Coordenadas viewBox: 0 0 400 240
        // Padding: x: 45 a 380 (ancho 335 para 0 a 50 mL), y: 20 a 200 (alto 180 para pH 14 a 0)
        const scaleX = (v) => 45 + (Math.min(50, Math.max(0, v)) / 50) * 335;
        const scaleY = (ph) => 200 - (Math.min(14, Math.max(0, ph)) / 14) * 180;

        const pathD = curvePoints.map((pt, idx) => {
          const x = scaleX(pt.volumeMl);
          const y = scaleY(pt.ph);
          return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        }).join(' ');

        const eqX = scaleX(state.equivalenceVolumeMl);
        const eqY = scaleY(state.system.analyte.equivalencePh);
        const currentX = scaleX(state.addedTitrantVolMl);
        const currentY = scaleY(state.currentPh);

        const curveSvgHtml = `
          <svg viewBox="0 0 400 240" style="width:100%; height:auto; background:#1C1B18; border-radius:3px; border:2px solid var(--ink-black);" id="titration-curve-svg">
            <!-- Rejilla y Ejes -->
            <line x1="45" y1="20" x2="45" y2="200" stroke="#444" stroke-width="1.5" />
            <line x1="45" y1="200" x2="380" y2="200" stroke="#444" stroke-width="1.5" />

            <!-- Líneas de referencia pH 7 y pH 14 -->
            <line x1="45" y1="${scaleY(7)}" x2="380" y2="${scaleY(7)}" stroke="#333" stroke-dasharray="4,4" />
            <text x="10" y="${scaleY(14) + 4}" fill="#AAA" font-size="10" font-family="monospace">14</text>
            <text x="15" y="${scaleY(7) + 4}" fill="#00F0FF" font-size="10" font-family="monospace">7</text>
            <text x="20" y="${scaleY(0)}" fill="#AAA" font-size="10" font-family="monospace">0</text>
            <text x="15" y="15" fill="#AAA" font-size="10" font-family="sans-serif">pH</text>

            <!-- Marcas de volumen en eje X -->
            <text x="${scaleX(0) - 4}" y="215" fill="#AAA" font-size="10" font-family="monospace">0</text>
            <text x="${scaleX(25) - 6}" y="215" fill="#00F0FF" font-size="10" font-family="monospace">25</text>
            <text x="${scaleX(50) - 12}" y="215" fill="#AAA" font-size="10" font-family="monospace">50 mL</text>

            <!-- Curva de titulación sigmoidea -->
            <path d="${pathD}" fill="none" stroke="#00F0FF" stroke-width="2.5" />

            <!-- Punto de equivalencia teórico -->
            <circle cx="${eqX}" cy="${eqY}" r="5" fill="#FFEE00" stroke="#1C1B18" stroke-width="1.5" />
            <line x1="${eqX}" y1="20" x2="${eqX}" y2="200" stroke="#FFEE00" stroke-width="1" stroke-dasharray="3,3" />
            <text x="${eqX + 6}" y="${eqY - 6}" fill="#FFEE00" font-size="9" font-family="monospace" font-weight="bold">Veq=${state.equivalenceVolumeMl}mL</text>

            <!-- Cursor en tiempo real de la posición actual -->
            <circle cx="${currentX}" cy="${currentY}" r="7" fill="#FF1E8E" stroke="#FFF" stroke-width="2" id="svg-titration-live-cursor" />
          </svg>
        `;

        const assumptionsListHtml = TITRATION_ASSUMPTIONS_AND_LIMITATIONS.map((as) => `
          <li style="margin-bottom:0.25rem;">${escapeHtml(as)}</li>
        `).join('');

        containerElement.innerHTML = `
          <div class="arcade-card titration-tool-root" style="border:3px solid var(--ink-black); background:var(--comic-cream); padding:1rem; border-radius:4px; max-width:100%; box-sizing:border-box;">
            <!-- Cabecera -->
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.75rem;">
              <div>
                <h2 class="arcade-glitch-title" style="margin:0; font-size:1.3rem;">💧 SIMULADOR DE TITULACIÓN ÁCIDO-BASE</h2>
                <span style="font-size:var(--text-xs); color:var(--text-muted-on-paper);">
                  Análisis Volumétrico Riguroso · Curva Teórica en Tiempo Real · Cero Aleatoriedad
                </span>
              </div>
              <button
                type="button"
                class="btn btn-arcade"
                id="btn-exit-titration"
                data-action="plugin-close"
                style="min-height:44px; min-width:44px; font-weight:700;"
              >
                ✕ Cerrar Herramienta
              </button>
            </div>

            <!-- Selector de sistema químico e indicador -->
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:0.5rem; margin-bottom:0.85rem; background:var(--paper-cream); padding:0.6rem; border:2px solid var(--ink-black); border-radius:3px;">
              <div>
                <label for="select-titration-system" style="font-size:var(--text-xs); font-weight:700; display:block;">Sistema de Reacción:</label>
                <select id="select-titration-system" class="form-select" style="min-height:44px; width:100%;">
                  <option value="hcl_naoh" ${systemId === 'hcl_naoh' ? 'selected' : ''}>HCl (fuerte) + NaOH (fuerte)</option>
                  <option value="ch3cooh_naoh" ${systemId === 'ch3cooh_naoh' ? 'selected' : ''}>CH₃COOH (débil) + NaOH (fuerte)</option>
                </select>
              </div>
              <div>
                <label for="select-titration-indicator" style="font-size:var(--text-xs); font-weight:700; display:block;">Indicador Ácido-Base:</label>
                <select id="select-titration-indicator" class="form-select" style="min-height:44px; width:100%;">
                  <option value="phenolphthalein" ${indicatorId === 'phenolphthalein' ? 'selected' : ''}>Fenolftaleína (incoloro → fucsia, pH 8.2–10)</option>
                  <option value="universal_indicator" ${indicatorId === 'universal_indicator' ? 'selected' : ''}>Indicador Universal (Escala continua Yamada)</option>
                </select>
              </div>
            </div>

            <!-- Panel de Controles de Bureta y Lecturas -->
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:0.85rem; margin-bottom:0.85rem;">
              <!-- Columna 1: Controles de la Bureta graduada -->
              <div class="ink-card" style="border:2px solid var(--ink-black); background:#FFFDF8; padding:0.75rem; border-radius:3px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
                  <strong style="font-size:var(--text-xs); text-transform:uppercase;">Bureta con NaOH (${titrantConcM.toFixed(3)} M)</strong>
                  <span class="badge badge-confirmed">Veq Teórico: ${state.equivalenceVolumeMl} mL</span>
                </div>

                <div style="text-align:center; padding:0.5rem; background:var(--paper-cream); border:1.5px solid var(--ink-black); border-radius:3px; margin-bottom:0.6rem;">
                  <span style="font-size:var(--text-xs); color:var(--text-muted-on-paper);">Volumen añadido de NaOH:</span>
                  <div style="font-size:1.8rem; font-weight:700; font-family:var(--font-mono); color:var(--ink-black);" id="titration-added-volume-display">
                    ${addedTitrantVolMl.toFixed(1)} mL
                  </div>
                </div>

                <!-- Botones de dosificación rápida -->
                <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.45rem;">
                  <button type="button" class="btn btn-arcade btn-titrant-add" data-add-vol="0.5" style="flex:1; min-height:44px; min-width:44px; font-weight:700;">+0.5 mL</button>
                  <button type="button" class="btn btn-arcade btn-titrant-add" data-add-vol="1.0" style="flex:1; min-height:44px; min-width:44px; font-weight:700;">+1.0 mL</button>
                  <button type="button" class="btn btn-arcade btn-titrant-add" data-add-vol="5.0" style="flex:1; min-height:44px; min-width:44px; font-weight:700;">+5.0 mL</button>
                </div>
                <div style="display:flex; gap:0.35rem;">
                  <button type="button" class="btn btn-primary" id="btn-jump-veq" style="flex:2; min-height:44px; min-width:44px; font-weight:700;">🎯 Ir a Veq (${state.equivalenceVolumeMl} mL)</button>
                  <button type="button" class="btn btn-arcade" id="btn-reset-burette" style="flex:1; min-height:44px; min-width:44px; font-weight:700;">↺ Vaciado</button>
                </div>
              </div>

              <!-- Columna 2: Matraz Erlenmeyer y Sensor de pH -->
              <div class="ink-card" style="border:2px solid var(--ink-black); background:#FFFDF8; padding:0.75rem; border-radius:3px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
                  <strong style="font-size:var(--text-xs); text-transform:uppercase;">Matraz Analito: 25.0 mL ${state.system.analyte.formula}</strong>
                  <span class="badge ${state.isAtEquivalence ? 'badge-confirmed' : (state.isPastEquivalence ? 'badge-phase-active' : 'badge-verify')}" id="titration-stage-badge">
                    ${state.isAtEquivalence ? 'EQUIVALENCIA ALCANZADA' : (state.isPastEquivalence ? 'EXCESO BASE' : 'ÁCIDO REMANENTE')}
                  </span>
                </div>

                <!-- Sensor digital de pH -->
                <div style="display:flex; align-items:center; justify-content:space-between; padding:0.5rem; background:var(--ink-black); border-radius:3px; margin-bottom:0.6rem;">
                  <span style="font-size:var(--text-xs); color:#AAA; font-family:monospace;">pH Electrodo PT100:</span>
                  <strong style="font-size:1.6rem; color:var(--neon-cyan, #00F0FF); font-family:var(--font-mono);" id="titration-live-ph-reading">
                    ${state.currentPh.toFixed(2)}
                  </strong>
                </div>

                <!-- Vial de color del matraz según indicador -->
                <div style="display:flex; align-items:center; gap:0.6rem; padding:0.45rem; border:1.5px solid var(--ink-black); border-radius:3px; background:${state.indicatorAppearance.colorHex}; color:${state.indicatorAppearance.colorHex === '#FFFFFF' || state.indicatorAppearance.colorHex === '#FFEE00' ? '#1C1B18' : '#FFF'}; font-weight:700;">
                  <div style="width:28px; height:28px; border-radius:50%; border:2px solid #1C1B18; background:${state.indicatorAppearance.colorHex};"></div>
                  <div style="font-size:var(--text-xs);">
                    <div>Color: <strong id="titration-liquid-color-name">${escapeHtml(state.indicatorAppearance.colorNameEs)}</strong></div>
                    <div style="font-size:0.7rem; font-weight:normal;">${escapeHtml(state.indicatorAppearance.descriptionEs)}</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Curva de Titulación Sigmoidea en SVG -->
            <div class="ink-card" style="border:2px solid var(--ink-black); background:#FFFDF8; padding:0.75rem; border-radius:3px; margin-bottom:0.85rem;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
                <h4 style="margin:0; font-size:var(--text-xs); text-transform:uppercase;">Curva de Titulación Analítica pH vs Volumen Añadido:</h4>
                <span style="font-size:var(--text-xs); color:var(--text-muted-on-paper);">Ecuación: <code>${escapeHtml(state.system.equationDisplay)}</code></span>
              </div>
              ${curveSvgHtml}
            </div>

            <!-- Supuestos y limitaciones del modelo -->
            <div class="badge badge-verify" style="display:block; text-align:left; white-space:normal; padding:0.6rem; font-size:0.72rem; line-height:1.4;" id="titration-assumptions-box">
              <strong>🔬 SUPUESTOS Y LIMITACIONES DEL MODELO:</strong>
              <ul style="margin:0.25rem 0 0 1.1rem; padding:0;">
                ${assumptionsListHtml}
              </ul>
            </div>
          </div>
        `;

        attachEventListeners();
      }

      function attachEventListeners() {
        const root = containerElement.querySelector('.titration-tool-root');
        if (!root) return;

        const listen = (context?.addEventListener || context?.resources?.addEventListener || ((el, ev, fn) => el.addEventListener(ev, fn))).bind(context);

        // Salir
        const exitBtn = root.querySelector('#btn-exit-titration');
        if (exitBtn) {
          listen(exitBtn, 'click', () => {
            if (context.store && typeof context.store.closePlugin === 'function') {
              context.store.closePlugin();
            } else if (typeof context.emit === 'function') {
              context.emit('plugin:exit', { pluginId: 'acid_base_titration_simulator' });
            } else if (context.eventBus) {
              context.eventBus.emit('plugin:exit', { pluginId: 'acid_base_titration_simulator' });
            }
          });
        }

        // Cambio de sistema
        const systemSelect = root.querySelector('#select-titration-system');
        if (systemSelect) {
          listen(systemSelect, 'change', (e) => {
            systemId = e.target.value;
            addedTitrantVolMl = 0.0;
            render();
          });
        }

        // Cambio de indicador
        const indSelect = root.querySelector('#select-titration-indicator');
        if (indSelect) {
          listen(indSelect, 'change', (e) => {
            indicatorId = e.target.value;
            render();
          });
        }

        // Botones de adición de alícuotas
        const addButtons = root.querySelectorAll('.btn-titrant-add');
        addButtons.forEach((btn) => {
          listen(btn, 'click', () => {
            const delta = Number(btn.getAttribute('data-add-vol') || 0);
            addedTitrantVolMl = Math.min(50.0, Math.round((addedTitrantVolMl + delta) * 10) / 10);
            render();
          });
        });

        // Salto a Veq
        const jumpVeqBtn = root.querySelector('#btn-jump-veq');
        if (jumpVeqBtn) {
          listen(jumpVeqBtn, 'click', () => {
            const Veq = computeEquivalenceVolume(analyteConcM, analyteVolMl, titrantConcM);
            addedTitrantVolMl = Veq;
            render();
          });
        }

        // Reset bureta
        const resetBtn = root.querySelector('#btn-reset-burette');
        if (resetBtn) {
          listen(resetBtn, 'click', () => {
            addedTitrantVolMl = 0.0;
            render();
          });
        }
      }

      render();
    },

    pause() {},
    resume() {},
    reset() {},
    unmount() {}
  })
});

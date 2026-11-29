/**
 * LAB QUEST 2.5D — Analytical Chemical Equation Balancer Plugin (Fase 11)
 * Capa: Plugins Internos / Herramientas Educativas (100% Desacoplada del Núcleo)
 *
 * Contrato: PLUGIN_LAYER_CONTRACT
 * - Analizador algorítmico determinista de ecuaciones químicas arbitrarias.
 * - Conteo atómico riguroso elemento por elemento y verificación de carga.
 * - Resolución exacta por eliminación Gauss-Jordan racional (cero números aleatorios).
 * - Detección y reporte amigable de fórmulas mal formadas o elementos no conservados.
 * - Explicación pedagógica paso a paso con tabla de conservación.
 * - 100% responsive y accesible (áreas táctiles >= 44x44 px).
 */

import { balanceEquation } from '../tools/equationSolver.js';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const PRESET_EQUATIONS = [
  { label: 'Combustión Metano', eq: 'CH4 + O2 -> CO2 + H2O' },
  { label: 'Óxido de Hierro', eq: 'Fe + O2 -> Fe2O3' },
  { label: 'Neutralización Ca(OH)2', eq: 'HCl + Ca(OH)2 -> CaCl2 + H2O' },
  { label: 'Termita (Al + Fe2O3)', eq: 'Al + Fe2O3 -> Al2O3 + Fe' },
  { label: 'Redox Cobre/Nítrico', eq: 'Cu + HNO3 -> Cu(NO3)2 + NO2 + H2O' },
  { label: 'Permanganato + HCl', eq: 'KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O' }
];

export const equationBalancerToolPlugin = Object.freeze({
  id: 'analytical_equation_balancer',
  name: 'Balanceador Analítico de Ecuaciones Químicas',
  nameEs: 'Balanceador Analítico de Ecuaciones Químicas',
  nameEn: 'Analytical Chemical Equation Balancer',
  version: '1.1.0',
  category: 'educational_tool',
  description: 'Balanceo determinista de ecuaciones químicas generales mediante álgebra lineal exacta, verificación de conservación de materia y desglose paso a paso.',
  dependencies: Object.freeze([]),

  lifecycle: Object.freeze({
    init() {},

    mount(containerElement, context) {
      let currentInput = 'Fe + O2 -> Fe2O3';
      let lastResult = balanceEquation(currentInput);

      function render() {
        const presetsHtml = PRESET_EQUATIONS.map((p, idx) => `
          <button
            type="button"
            class="btn btn-arcade btn-balancer-preset"
            data-preset-index="${idx}"
            data-equation="${escapeHtml(p.eq)}"
            style="min-height:44px; min-width:44px; font-size:var(--text-xs); padding:0.4rem 0.6rem; font-weight:700;"
          >
            ${escapeHtml(p.label)}
          </button>
        `).join('');

        let resultBoxHtml = '';
        if (lastResult.ok) {
          const auditRowsHtml = lastResult.verificationAudit.map((a) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:0.35rem 0.5rem; border-bottom:1px solid #E0D8C8; font-size:var(--text-xs); font-family:var(--font-mono);">
              <strong>${escapeHtml(a.item)}</strong>
              <span>Reactivos: <strong>${a.reactantsTotal}</strong></span>
              <span>Productos: <strong>${a.productsTotal}</strong></span>
              <span class="badge ${a.balanced ? 'badge-confirmed' : 'badge-verify'}">${a.balanced ? 'BALANCEADO OK' : 'DESBALANCEADO'}</span>
            </div>
          `).join('');

          const stepsListHtml = lastResult.stepsExplanation.map((st) => `
            <li style="margin-bottom:0.25rem;">${escapeHtml(st)}</li>
          `).join('');

          resultBoxHtml = `
            <div class="ink-card" id="balancer-success-card" style="border:2px solid var(--neon-cyan); background:#F4FCFD; padding:0.85rem; border-radius:3px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.6rem;">
                <span style="font-size:var(--text-xs); font-weight:700; text-transform:uppercase;">Ecuación Balanceada Determinista:</span>
                <span class="badge badge-confirmed" id="balancer-status-badge">100% CONSERVACIÓN DE MASA</span>
              </div>

              <!-- Fórmula balanceada destacada -->
              <div style="text-align:center; padding:0.75rem; background:var(--ink-black); color:var(--neon-yellow, #FFEE00); font-family:var(--font-mono); font-size:1.15rem; font-weight:700; border-radius:3px; margin-bottom:0.75rem; overflow-x:auto;">
                <span id="balancer-result-formula">${escapeHtml(lastResult.balancedEquation)}</span>
              </div>

              <!-- Tabla de comprobación atómica -->
              <h4 style="font-size:var(--text-xs); text-transform:uppercase; margin:0 0 0.35rem 0;">Auditoría de Conservación de Átomos:</h4>
              <div style="border:1.5px solid var(--ink-black); background:#FFFDF8; border-radius:3px; margin-bottom:0.75rem;" id="balancer-audit-table">
                ${auditRowsHtml}
              </div>

              <!-- Pasos de deducción matemática -->
              <h4 style="font-size:var(--text-xs); text-transform:uppercase; margin:0 0 0.35rem 0;">Procedimiento Analítico de Solución:</h4>
              <ol style="margin:0; padding-left:1.25rem; font-size:var(--text-xs); line-height:1.45;" id="balancer-steps-list">
                ${stepsListHtml}
              </ol>
            </div>
          `;
        } else {
          resultBoxHtml = `
            <div class="ink-card" id="balancer-error-card" style="border:2px solid var(--neon-magenta); background:#FFF5F8; padding:0.85rem; border-radius:3px;">
              <div style="display:flex; align-items:center; gap:0.5rem; color:var(--accent-crimson); margin-bottom:0.4rem;">
                <strong style="font-size:1.1rem;">⚠️ ERROR DE BALANCEO</strong>
                <span class="badge badge-verify">${escapeHtml(lastResult.errorCode)}</span>
              </div>
              <p style="margin:0; font-size:var(--text-sm); line-height:1.4;" id="balancer-error-message">
                ${escapeHtml(lastResult.messageEs || lastResult.error || 'Error al analizar la ecuación.')}
              </p>
            </div>
          `;
        }

        containerElement.innerHTML = `
          <div class="arcade-card balancer-tool-root" style="border:3px solid var(--ink-black); background:var(--comic-cream); padding:1rem; border-radius:4px; max-width:100%; box-sizing:border-box;">
            <!-- Cabecera -->
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.75rem;">
              <div>
                <h2 class="arcade-glitch-title" style="margin:0; font-size:1.3rem;">⚖️ BALANCEADOR ANALÍTICO DE ECUACIONES QUÍMICAS</h2>
                <span style="font-size:var(--text-xs); color:var(--text-muted-on-paper);">
                  Método Algebraico Determinista (Gauss-Jordan) · Fracciones Exactas · Cero Tanteo
                </span>
              </div>
              <button
                type="button"
                class="btn btn-arcade"
                id="btn-exit-balancer"
                data-action="plugin-close"
                style="min-height:44px; min-width:44px; font-weight:700;"
              >
                ✕ Cerrar Herramienta
              </button>
            </div>

            <!-- Presets rápidos -->
            <div style="margin-bottom:0.75rem;">
              <span style="font-size:var(--text-xs); font-weight:700; display:block; margin-bottom:0.35rem;">Ejemplos Químicos Verificados:</span>
              <div style="display:flex; flex-wrap:wrap; gap:0.35rem;" id="balancer-presets-container">
                ${presetsHtml}
              </div>
            </div>

            <!-- Input y acciones -->
            <div style="display:flex; flex-direction:column; gap:0.5rem; margin-bottom:0.85rem; background:var(--paper-cream); padding:0.75rem; border:2px solid var(--ink-black); border-radius:3px;">
              <label for="balancer-input-equation" style="font-size:var(--text-xs); font-weight:700;">
                Escribe tu ecuación (usa -> o = para separar reactivos y productos, y + entre especies):
              </label>
              <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
                <input
                  type="text"
                  id="balancer-input-equation"
                  class="form-input"
                  value="${escapeHtml(currentInput)}"
                  placeholder="Ej. Fe + O2 -> Fe2O3"
                  style="min-height:44px; flex:3; font-family:var(--font-mono); font-size:1rem; font-weight:700; padding:0.5rem;"
                />
                <button
                  type="button"
                  class="btn btn-primary"
                  id="btn-balance-equation"
                  style="min-height:44px; min-width:44px; flex:1; font-weight:700;"
                >
                  ⚡ Balancear Ecuación
                </button>
                <button
                  type="button"
                  class="btn btn-arcade"
                  id="btn-clear-balancer"
                  style="min-height:44px; min-width:44px; font-weight:700;"
                >
                  ↺ Borrar
                </button>
              </div>
            </div>

            <!-- Bloque de resultados -->
            <div id="balancer-result-container">
              ${resultBoxHtml}
            </div>
          </div>
        `;

        attachEventListeners();
      }

      function attachEventListeners() {
        const root = containerElement.querySelector('.balancer-tool-root');
        if (!root) return;

        const listen = (context?.addEventListener || context?.resources?.addEventListener || ((el, ev, fn) => el.addEventListener(ev, fn))).bind(context);

        // Cerrar
        const exitBtn = root.querySelector('#btn-exit-balancer');
        if (exitBtn) {
          listen(exitBtn, 'click', () => {
            if (context.store && typeof context.store.closePlugin === 'function') {
              context.store.closePlugin();
            } else if (typeof context.emit === 'function') {
              context.emit('plugin:exit', { pluginId: 'analytical_equation_balancer' });
            } else if (context.eventBus) {
              context.eventBus.emit('plugin:exit', { pluginId: 'analytical_equation_balancer' });
            }
          });
        }

        // Input
        const inputField = root.querySelector('#balancer-input-equation');
        if (inputField) {
          listen(inputField, 'input', (e) => {
            currentInput = e.target.value;
          });
          listen(inputField, 'keydown', (e) => {
            if (e.key === 'Enter') {
              lastResult = balanceEquation(currentInput);
              render();
            }
          });
        }

        // Botón Balancear
        const runBtn = root.querySelector('#btn-balance-equation') || root.querySelector('#btn-run-balance');
        if (runBtn) {
          listen(runBtn, 'click', () => {
            lastResult = balanceEquation(currentInput);
            render();
          });
        }

        // Botón Borrar
        const clearBtn = root.querySelector('#btn-clear-balancer');
        if (clearBtn) {
          listen(clearBtn, 'click', () => {
            currentInput = '';
            lastResult = balanceEquation('');
            render();
          });
        }

        // Presets
        const presetButtons = root.querySelectorAll('.btn-balancer-preset');
        presetButtons.forEach((btn) => {
          listen(btn, 'click', () => {
            const eq = btn.getAttribute('data-equation');
            if (eq) {
              currentInput = eq;
              lastResult = balanceEquation(currentInput);
              render();
            }
          });
        });
      }

      render();
    },

    pause() {},
    resume() {},
    reset() {},
    unmount() {}
  })
});

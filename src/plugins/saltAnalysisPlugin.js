/**
 * LAB QUEST 2.5D — Qualitative Salt Analysis & Systematic March Plugin (Fase 11)
 * Capa: Plugins Internos / Herramientas Educativas (100% Desacoplada del Núcleo)
 *
 * Contrato: PLUGIN_LAYER_CONTRACT
 * - Marcha analítica sistemática (ensayo a la llama, AgNO3, HCl, NaOH).
 * - Modo exploración guiada y modo reto de muestra incógnita.
 * - Validación lógica de deducción de cationes y aniones.
 * - Supuestos científicos y limitaciones pedagógicas declaradas.
 * - 100% responsive y accesible (áreas táctiles >= 44x44 px).
 */

import {
  VERIFIED_SALTS_CATALOG,
  DIAGNOSTIC_TESTS,
  executeDiagnosticTest,
  generateMysterySample,
  evaluateStudentDeduction,
  SALT_ANALYSIS_ASSUMPTIONS_AND_LIMITATIONS
} from '../tools/saltAnalysisEngine.js';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const saltAnalysisPlugin = Object.freeze({
  id: 'qualitative_salt_analyzer',
  name: 'Análisis Sistemático de Sales y Retos',
  nameEs: 'Análisis Sistemático de Sales y Retos',
  nameEn: 'Qualitative Salt Analysis & Challenges',
  version: '1.1.0',
  category: 'educational_tool',
  description: 'Marcha analítica cualitativa sistemática para la identificación de sales inorgánicas mediante ensayos a la llama, precipitación con AgNO₃ y desprendimiento gaseoso con ácido.',
  dependencies: Object.freeze([]),

  lifecycle: Object.freeze({
    init() {},

    mount(containerElement, context) {
      let currentMode = 'guided'; // 'guided' | 'challenge'
      let selectedSaltId = 'nacl';
      let mysterySample = generateMysterySample(1);
      let executedTests = [];
      let guessedCation = 'Na+';
      let guessedAnion = 'Cl-';
      let deductionFeedback = null;

      function render() {
        const activeSaltId = currentMode === 'guided' ? selectedSaltId : mysterySample.secretSaltId;
        const activeSalt = VERIFIED_SALTS_CATALOG.find((s) => s.id === activeSaltId) || VERIFIED_SALTS_CATALOG[0];

        const saltOptionsHtml = VERIFIED_SALTS_CATALOG.map((s) => `
          <option value="${s.id}" ${s.id === selectedSaltId ? 'selected' : ''}>
            ${escapeHtml(s.nameEs)} (${escapeHtml(s.formula)})
          </option>
        `).join('');

        const cationOptions = ['Na+', 'K+', 'Cu2+', 'Ca2+', 'Zn2+'];
        const anionOptions = ['Cl-', 'SO4(2-)', 'HCO3-'];

        const cationOptionsHtml = cationOptions.map((c) => `
          <option value="${c}" ${c === guessedCation ? 'selected' : ''}>Catión ${c}</option>
        `).join('');

        const anionOptionsHtml = anionOptions.map((a) => `
          <option value="${a}" ${a === guessedAnion ? 'selected' : ''}>Anión ${a}</option>
        `).join('');

        // Historial de pruebas ejecutadas
        const testCardsHtml = executedTests.length > 0
          ? executedTests.map((t) => {
              const testDef = DIAGNOSTIC_TESTS[t.testId] || {};
              const swatchHtml = t.colorHex
                ? `<div style="width:24px; height:24px; border-radius:3px; background:${t.colorHex}; border:1.5px solid var(--ink-black); margin-right:0.4rem;"></div>`
                : '';

              return `
                <div class="ink-card" style="border:1.5px solid var(--ink-black); background:#FFFDF8; padding:0.5rem; border-radius:3px; margin-bottom:0.45rem;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.25rem;">
                    <div style="display:flex; align-items:center;">
                      ${swatchHtml}
                      <strong>${testDef.icon || '🧪'} ${escapeHtml(testDef.nameEs || t.testId)}</strong>
                    </div>
                    <span class="badge ${t.diagnostic ? 'badge-confirmed' : 'badge-verify'}">
                      ${t.diagnostic ? 'RESULTADO DIAGNÓSTICO' : 'SIN OBSERVACIÓN VISIBLE'}
                    </span>
                  </div>
                  <div style="font-size:var(--text-xs); margin-bottom:0.2rem;">
                    <strong>Observación:</strong> ${escapeHtml(t.observationEs)}
                  </div>
                  ${t.equationEs ? `<div style="font-size:0.75rem; font-family:var(--font-mono); color:var(--text-muted-on-paper);"><strong>Reacción:</strong> ${escapeHtml(t.equationEs)}</div>` : ''}
                  <div style="font-size:var(--text-xs); color:var(--neon-magenta); font-weight:700; margin-top:0.2rem;">
                    💡 Deducción: ${escapeHtml(t.deductionEs)}
                  </div>
                </div>
              `;
            }).join('')
          : `
            <div style="padding:0.75rem; text-align:center; color:var(--text-muted-on-paper); font-size:var(--text-xs); background:#FFFDF8; border:1px dashed var(--ink-black); border-radius:3px;" id="salt-tests-empty-notice">
              Selecciona una prueba analítica abajo para registrar observaciones experimentales.
            </div>
          `;

        const assumptionsListHtml = SALT_ANALYSIS_ASSUMPTIONS_AND_LIMITATIONS.map((as) => `
          <li style="margin-bottom:0.25rem;">${escapeHtml(as)}</li>
        `).join('');

        containerElement.innerHTML = `
          <div class="arcade-card salt-analysis-root" style="border:3px solid var(--ink-black); background:var(--comic-cream); padding:1rem; border-radius:4px; max-width:100%; box-sizing:border-box;">
            <!-- Cabecera -->
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.75rem;">
              <div>
                <h2 class="arcade-glitch-title" style="margin:0; font-size:1.3rem;">🧪 ANÁLISIS SISTEMÁTICO DE SALES Y RETOS CUALITATIVOS</h2>
                <span style="font-size:var(--text-xs); color:var(--text-muted-on-paper);">
                  Marcha Analítica de Cationes y Aniones · Evidencias Espectroscópicas y de Precipitación
                </span>
              </div>
              <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                <button
                  type="button"
                  class="btn ${currentMode === 'guided' ? 'btn-primary' : 'btn-arcade'}"
                  id="btn-mode-guided"
                  style="min-height:44px; min-width:44px; font-weight:700;"
                >
                  🔬 Modo Exploración
                </button>
                <button
                  type="button"
                  class="btn ${currentMode === 'challenge' ? 'btn-primary' : 'btn-arcade'}"
                  id="btn-mode-challenge"
                  style="min-height:44px; min-width:44px; font-weight:700;"
                >
                  🎯 Reto Incógnita
                </button>
                <button
                  type="button"
                  class="btn btn-arcade"
                  id="btn-exit-salt-analyzer"
                  data-action="plugin-close"
                  style="min-height:44px; min-width:44px; font-weight:700;"
                >
                  ✕ Cerrar
                </button>
              </div>
            </div>

            <!-- Panel de selección de muestra -->
            <div style="background:var(--paper-cream); padding:0.65rem; border:2px solid var(--ink-black); border-radius:3px; margin-bottom:0.75rem;">
              ${currentMode === 'guided' ? `
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem;">
                  <div>
                    <label for="select-salt-sample" style="font-size:var(--text-xs); font-weight:700; display:block;">Sal de Referencia:</label>
                    <select id="select-salt-sample" class="form-select" style="min-height:44px;">
                      ${saltOptionsHtml}
                    </select>
                  </div>
                  <div style="font-size:var(--text-xs);">
                    <strong>Aspecto visual sólido:</strong> ${escapeHtml(activeSalt.solidAppearanceEs)}
                  </div>
                </div>
              ` : `
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem;">
                  <div>
                    <span class="badge badge-verify" style="font-size:0.8rem; font-weight:700;">❓ ${escapeHtml(mysterySample.sampleLabelEs)}</span>
                    <span style="font-size:var(--text-xs); margin-left:0.5rem;">Aspecto: <em>${escapeHtml(mysterySample.solidAppearanceEs)}</em></span>
                  </div>
                  <button type="button" class="btn btn-arcade" id="btn-new-mystery-sample" style="min-height:44px; min-width:44px; font-weight:700;">
                    🎲 Nueva Muestra Incógnita
                  </button>
                </div>
              `}
            </div>

            <!-- Botones de Ensayos Analíticos -->
            <div style="margin-bottom:0.75rem;">
              <span style="font-size:var(--text-xs); font-weight:700; display:block; margin-bottom:0.35rem;">Ejecutar Ensayos de Marcha Sistemática:</span>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:0.4rem;">
                <button type="button" class="btn btn-arcade btn-run-salt-test" data-test-id="flame_test" style="min-height:44px; min-width:44px; font-weight:700;">
                  🔥 Ensayo Llama
                </button>
                <button type="button" class="btn btn-arcade btn-run-salt-test" data-test-id="agno3_test" style="min-height:44px; min-width:44px; font-weight:700;">
                  🧪 Ensayo AgNO₃
                </button>
                <button type="button" class="btn btn-arcade btn-run-salt-test" data-test-id="acid_test" style="min-height:44px; min-width:44px; font-weight:700;">
                  🫧 Ensayo Ácido HCl
                </button>
                <button type="button" class="btn btn-arcade btn-run-salt-test" data-test-id="naoh_test" style="min-height:44px; min-width:44px; font-weight:700;">
                  ⚗️ Ensayo NaOH
                </button>
              </div>
            </div>

            <!-- Registro de Observaciones y Evidencias -->
            <div style="margin-bottom:0.75rem;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;">
                <strong style="font-size:var(--text-xs); text-transform:uppercase;">Bitácora de Observaciones y Evidencias Registradas:</strong>
                <button type="button" class="btn btn-arcade" id="btn-clear-salt-tests" style="min-height:44px; min-width:44px; font-size:var(--text-xs);">
                  ↺ Limpiar Pruebas
                </button>
              </div>
              <div id="salt-tests-log-container">
                ${testCardsHtml}
              </div>
            </div>

            ${currentMode === 'challenge' ? `
              <!-- Panel de deducción de la hipótesis para el estudiante -->
              <div class="ink-card" id="salt-challenge-deduction-panel" style="border:2px solid var(--neon-magenta); background:#FFFDF8; padding:0.75rem; border-radius:3px; margin-bottom:0.75rem;">
                <h4 style="margin:0 0 0.4rem 0; font-size:var(--text-xs); text-transform:uppercase;">Deducción Científica de la Muestra Incógnita:</h4>
                <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:flex-end; margin-bottom:0.5rem;">
                  <div style="flex:1; min-width:140px;">
                    <label for="select-guess-cation" style="font-size:var(--text-xs); font-weight:700; display:block;">Catión deducido:</label>
                    <select id="select-guess-cation" class="form-select" style="min-height:44px; width:100%;">
                      ${cationOptionsHtml}
                    </select>
                  </div>
                  <div style="flex:1; min-width:140px;">
                    <label for="select-guess-anion" style="font-size:var(--text-xs); font-weight:700; display:block;">Anión deducido:</label>
                    <select id="select-guess-anion" class="form-select" style="min-height:44px; width:100%;">
                      ${anionOptionsHtml}
                    </select>
                  </div>
                  <button type="button" class="btn btn-primary" id="btn-check-salt-deduction" style="min-height:44px; min-width:44px; font-weight:700;">
                    ✓ Verificar Hipótesis
                  </button>
                </div>
                ${deductionFeedback ? `
                  <div style="padding:0.5rem; border-radius:3px; background:${deductionFeedback.fullyCorrect ? '#E8F5E9' : '#FFF3E0'}; border:1.5px solid ${deductionFeedback.fullyCorrect ? '#4CAF50' : '#FF9800'}; font-size:var(--text-xs);" id="salt-deduction-feedback">
                    <strong>${deductionFeedback.fullyCorrect ? '¡CORRECTO!' : 'REVISIÓN REQUERIDA:'}</strong> ${escapeHtml(deductionFeedback.feedbackEs)}
                  </div>
                ` : ''}
              </div>
            ` : ''}

            <!-- Supuestos y Limitaciones -->
            <div class="badge badge-verify" style="display:block; text-align:left; white-space:normal; padding:0.6rem; font-size:0.72rem; line-height:1.4;" id="salt-analysis-assumptions-box">
              <strong>🔬 SUPUESTOS Y LIMITACIONES DEL ANÁLISIS CUALITATIVO:</strong>
              <ul style="margin:0.25rem 0 0 1.1rem; padding:0;">
                ${assumptionsListHtml}
              </ul>
            </div>
          </div>
        `;

        attachEventListeners();
      }

      function attachEventListeners() {
        const root = containerElement.querySelector('.salt-analysis-root');
        if (!root) return;

        const listen = (context?.addEventListener || context?.resources?.addEventListener || ((el, ev, fn) => el.addEventListener(ev, fn))).bind(context);

        // Salir
        const exitBtn = root.querySelector('#btn-exit-salt-analyzer');
        if (exitBtn) {
          listen(exitBtn, 'click', () => {
            if (context.store && typeof context.store.closePlugin === 'function') {
              context.store.closePlugin();
            } else if (typeof context.emit === 'function') {
              context.emit('plugin:exit', { pluginId: 'qualitative_salt_analyzer' });
            } else if (context.eventBus) {
              context.eventBus.emit('plugin:exit', { pluginId: 'qualitative_salt_analyzer' });
            }
          });
        }

        // Modo guiado
        const modeGuidedBtn = root.querySelector('#btn-mode-guided');
        if (modeGuidedBtn) {
          listen(modeGuidedBtn, 'click', () => {
            currentMode = 'guided';
            executedTests = [];
            deductionFeedback = null;
            render();
          });
        }

        // Modo reto
        const modeChallengeBtn = root.querySelector('#btn-mode-challenge');
        if (modeChallengeBtn) {
          listen(modeChallengeBtn, 'click', () => {
            currentMode = 'challenge';
            executedTests = [];
            deductionFeedback = null;
            render();
          });
        }

        // Cambio de sal en modo guiado
        const saltSelect = root.querySelector('#select-salt-sample');
        if (saltSelect) {
          listen(saltSelect, 'change', (e) => {
            selectedSaltId = e.target.value;
            executedTests = [];
            render();
          });
        }

        // Nueva muestra incógnita
        const newMysteryBtn = root.querySelector('#btn-new-mystery-sample');
        if (newMysteryBtn) {
          listen(newMysteryBtn, 'click', () => {
            const nextSeed = Math.floor(Math.random() * 100);
            mysterySample = generateMysterySample(nextSeed);
            executedTests = [];
            deductionFeedback = null;
            render();
          });
        }

        // Limpiar pruebas
        const clearBtn = root.querySelector('#btn-clear-salt-tests');
        if (clearBtn) {
          listen(clearBtn, 'click', () => {
            executedTests = [];
            deductionFeedback = null;
            render();
          });
        }

        // Ejecutar pruebas
        const testButtons = root.querySelectorAll('.btn-run-salt-test');
        testButtons.forEach((btn) => {
          listen(btn, 'click', () => {
            const testId = btn.getAttribute('data-test-id');
            const targetSaltId = currentMode === 'guided' ? selectedSaltId : mysterySample.secretSaltId;
            const result = executeDiagnosticTest(targetSaltId, testId);

            // Reemplazar o añadir resultado de este test
            const existingIdx = executedTests.findIndex((t) => t.testId === testId);
            if (existingIdx >= 0) {
              executedTests[existingIdx] = result;
            } else {
              executedTests.push(result);
            }
            render();
          });
        });

        // Controles de deducción en modo reto
        if (currentMode === 'challenge') {
          const cationSelect = root.querySelector('#select-guess-cation');
          if (cationSelect) {
            listen(cationSelect, 'change', (e) => {
              guessedCation = e.target.value;
            });
          }

          const anionSelect = root.querySelector('#select-guess-anion');
          if (anionSelect) {
            listen(anionSelect, 'change', (e) => {
              guessedAnion = e.target.value;
            });
          }

          const checkBtn = root.querySelector('#btn-check-salt-deduction');
          if (checkBtn) {
            listen(checkBtn, 'click', () => {
              deductionFeedback = evaluateStudentDeduction(mysterySample.secretSaltId, guessedCation, guessedAnion);
              if (typeof context.emit === 'function') {
                context.emit('salt:deduction_evaluated', {
                  secretSaltId: mysterySample.secretSaltId,
                  guessedCation,
                  guessedAnion,
                  isCorrect: Boolean(deductionFeedback?.fullyCorrect),
                  feedback: deductionFeedback
                });
              }
              render();
            });
          }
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

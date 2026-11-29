/**
 * LAB QUEST 2.5D — Interactive Periodic Table Plugin (Fase 11)
 * Capa: Plugins Internos / Herramientas Educativas (100% Desacoplada del Núcleo)
 *
 * Contrato: PLUGIN_LAYER_CONTRACT
 * - 118 Elementos químicos estructurados IUPAC 2021.
 * - Búsqueda en tiempo real por nombre, símbolo o número atómico.
 * - Filtros por categoría, bloque orbital, estado a 20 °C y nivel de verificación.
 * - Ficha técnica detallada con unidades, fuentes científicas y sin ceros silenciosos.
 * - Comparador lado a lado de dos elementos.
 * - 100% responsive (Escritorio 1280×800 y Móvil 390×844) con áreas táctiles >= 44×44 px.
 */

import {
  PERIODIC_ELEMENTS,
  ELEMENT_CATEGORIES,
  ELEMENT_BLOCKS,
  ELEMENT_STATES_20C,
  queryElements,
  getElement
} from '../tools/periodicTableData.js';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const periodicTablePlugin = Object.freeze({
  id: 'periodic_table_explorer',
  name: 'Tabla Periódica Interactiva (118 elementos)',
  nameEs: 'Tabla Periódica Interactiva (118 elementos)',
  nameEn: 'Interactive Periodic Table (118 elements)',
  version: '1.1.0',
  category: 'educational_tool',
  description: 'Exploración completa de los 118 elementos químicos IUPAC 2021, búsqueda, filtros por categoría/bloque/estado, ficha técnica con fuentes y comparador lado a lado.',
  dependencies: Object.freeze([]),

  lifecycle: Object.freeze({
    init() {},

    mount(containerElement, context) {
      let currentQuery = '';
      let currentCategory = 'all';
      let currentBlock = 'all';
      let currentState = 'all';
      let currentVerification = 'all';
      let selectedElement = PERIODIC_ELEMENTS[0]; // Hidrógeno
      let compareElementA = getElement(11); // Na
      let compareElementB = getElement(19); // K
      let activeTab = 'explorer'; // 'explorer' | 'comparator'

      function render() {
        const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
        const wasSearchFocused = Boolean(activeEl && activeEl.id === 'periodic-search-input' && containerElement.contains(activeEl));
        const selStart = wasSearchFocused && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;
        const selEnd = wasSearchFocused && typeof activeEl.selectionEnd === 'number' ? activeEl.selectionEnd : null;

        const filtered = queryElements({
          query: currentQuery,
          category: currentCategory,
          block: currentBlock,
          state: currentState,
          verificationStatus: currentVerification
        });

        // Asegurar que el elemento seleccionado esté visible si es posible
        if (!filtered.some((e) => e.id === selectedElement.id) && filtered.length > 0) {
          selectedElement = filtered[0];
        }

        const categoryOptionsHtml = Object.entries(ELEMENT_CATEGORIES).map(([catKey, cat]) => {
          const sel = currentCategory === catKey ? 'selected' : '';
          return `<option value="${catKey}" ${sel}>${escapeHtml(cat.labelEs)}</option>`;
        }).join('');

        const blockOptionsHtml = ELEMENT_BLOCKS.map((blk) => {
          const sel = currentBlock === blk ? 'selected' : '';
          return `<option value="${blk}" ${sel}>Bloque ${blk.toUpperCase()}</option>`;
        }).join('');

        const stateOptionsHtml = Object.entries(ELEMENT_STATES_20C).map(([stKey, st]) => {
          const sel = currentState === stKey ? 'selected' : '';
          return `<option value="${stKey}" ${sel}>${escapeHtml(st.labelEs)}</option>`;
        }).join('');

        // Ficha técnica del elemento seleccionado
        const weightText = selectedElement.atomicWeight.value !== null
          ? `${selectedElement.atomicWeight.value} ${selectedElement.atomicWeight.unit}`
          : '—';
        const enegText = selectedElement.electronegativityPauling.value !== null
          ? String(selectedElement.electronegativityPauling.value)
          : '—';
        const radText = selectedElement.atomicRadiusPm.value !== null
          ? `${selectedElement.atomicRadiusPm.value} pm`
          : '—';
        const meltText = selectedElement.meltingPointC.value !== null
          ? `${selectedElement.meltingPointC.value} °C`
          : '—';
        const boilText = selectedElement.boilingPointC.value !== null
          ? `${selectedElement.boilingPointC.value} °C`
          : '—';
        const densText = selectedElement.density.value !== null
          ? `${selectedElement.density.value} g/cm³`
          : '—';

        const catData = ELEMENT_CATEGORIES[selectedElement.category] || { labelEs: selectedElement.category, colorHex: '#00F0FF' };

        // Grid de celdas de la tabla periódica (ordenadas por Z)
        const elementGridHtml = filtered.map((el) => {
          const isSelected = el.id === selectedElement.id;
          const elCat = ELEMENT_CATEGORIES[el.category] || { colorHex: '#8AB8CE' };
          return `
            <button
              type="button"
              class="periodic-cell-btn ${isSelected ? 'is-selected' : ''}"
              data-element-id="${escapeHtml(el.id)}"
              data-element-z="${el.atomicNumber}"
              style="
                min-width:48px;
                min-height:54px;
                padding:0.25rem;
                display:flex;
                flex-direction:column;
                align-items:center;
                justify-content:center;
                border:2px solid ${isSelected ? 'var(--neon-magenta, #FF1E8E)' : 'var(--ink-black)'};
                background:${isSelected ? 'var(--paper-cream)' : '#FFFDF8'};
                border-top:5px solid ${elCat.colorHex};
                border-radius:3px;
                cursor:pointer;
                font-family:var(--font-mono);
                box-shadow:${isSelected ? '0 0 0 2px var(--neon-magenta)' : '2px 2px 0 var(--ink-black)'};
              "
              title="Z=${el.atomicNumber} · ${escapeHtml(el.nameEs)} (${el.symbol})"
            >
              <span style="font-size:0.65rem; color:var(--text-muted-on-paper);">${el.atomicNumber}</span>
              <strong style="font-size:1.1rem; line-height:1.1; color:var(--ink-black);">${escapeHtml(el.symbol)}</strong>
              <span style="font-size:0.65rem; max-width:44px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${el.atomicWeight.value || '—'}</span>
            </button>
          `;
        }).join('');

        // HTML del comparador de dos elementos
        const compPropRow = (label, valA, valB, unit = '') => `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:0.4rem 0.5rem; border-bottom:1px solid #E0D8C8; font-size:var(--text-xs);">
            <strong style="flex:1;">${escapeHtml(label)}</strong>
            <span style="flex:1; text-align:center; font-family:var(--font-mono);">${escapeHtml(valA !== null ? `${valA} ${unit}`.trim() : '—')}</span>
            <span style="flex:1; text-align:center; font-family:var(--font-mono);">${escapeHtml(valB !== null ? `${valB} ${unit}`.trim() : '—')}</span>
          </div>
        `;

        const compareViewHtml = `
          <div class="ink-card" id="periodic-comparator-panel" style="margin-top:0.75rem;">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.75rem;">
              <h3 style="margin:0;">⚖️ Comparador Químico Lado a Lado</h3>
              <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                <div>
                  <label for="select-compare-a" style="font-size:var(--text-xs); font-weight:700;">Elemento A:</label>
                  <select id="select-compare-a" class="form-select" style="min-height:44px;">
                    ${PERIODIC_ELEMENTS.map((e) => `<option value="${e.id}" ${e.id === compareElementA.id ? 'selected' : ''}>${e.atomicNumber}. ${escapeHtml(e.nameEs)} (${e.symbol})</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label for="select-compare-b" style="font-size:var(--text-xs); font-weight:700;">Elemento B:</label>
                  <select id="select-compare-b" class="form-select" style="min-height:44px;">
                    ${PERIODIC_ELEMENTS.map((e) => `<option value="${e.id}" ${e.id === compareElementB.id ? 'selected' : ''}>${e.atomicNumber}. ${escapeHtml(e.nameEs)} (${e.symbol})</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>

            <div style="border:2px solid var(--ink-black); border-radius:3px; background:#FFFDF8; overflow-x:auto;">
              <div style="display:flex; justify-content:space-between; background:var(--paper-cream); padding:0.5rem; border-bottom:2px solid var(--ink-black); font-weight:700;">
                <span style="flex:1;">Propiedad</span>
                <span style="flex:1; text-align:center; color:var(--neon-magenta);">${escapeHtml(compareElementA.nameEs)} (${compareElementA.symbol})</span>
                <span style="flex:1; text-align:center; color:var(--neon-cyan);">${escapeHtml(compareElementB.nameEs)} (${compareElementB.symbol})</span>
              </div>
              ${compPropRow('Número Atómico (Z)', compareElementA.atomicNumber, compareElementB.atomicNumber)}
              ${compPropRow('Masa Atómica Estándar', compareElementA.atomicWeight.value, compareElementB.atomicWeight.value, 'g/mol')}
              ${compPropRow('Categoría / Familia', ELEMENT_CATEGORIES[compareElementA.category]?.labelEs, ELEMENT_CATEGORIES[compareElementB.category]?.labelEs)}
              ${compPropRow('Bloque Orbital', compareElementA.block.toUpperCase(), compareElementB.block.toUpperCase())}
              ${compPropRow('Periodo / Grupo', `P${compareElementA.period} / G${compareElementA.group}`, `P${compareElementB.period} / G${compareElementB.group}`)}
              ${compPropRow('Electronegatividad (Pauling)', compareElementA.electronegativityPauling.value, compareElementB.electronegativityPauling.value)}
              ${compPropRow('Radio Atómico', compareElementA.atomicRadiusPm.value, compareElementB.atomicRadiusPm.value, 'pm')}
              ${compPropRow('Punto de Fusión', compareElementA.meltingPointC.value, compareElementB.meltingPointC.value, '°C')}
              ${compPropRow('Punto de Ebullición', compareElementA.boilingPointC.value, compareElementB.boilingPointC.value, '°C')}
              ${compPropRow('Densidad (20 °C)', compareElementA.density.value, compareElementB.density.value, 'g/cm³')}
              ${compPropRow('Configuración Electrónica', compareElementA.electronConfiguration.value, compareElementB.electronConfiguration.value)}
              ${compPropRow('Estados de Oxidación', compareElementA.commonOxidationStates, compareElementB.commonOxidationStates)}
            </div>
          </div>
        `;

        containerElement.innerHTML = `
          <div class="arcade-card periodic-plugin-root" style="border:3px solid var(--ink-black); background:var(--comic-cream); padding:1rem; border-radius:4px; max-width:100%; box-sizing:border-box;">
            <!-- Cabecera del Módulo -->
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.75rem;">
              <div>
                <h2 class="arcade-glitch-title" style="margin:0; font-size:1.3rem;">⚛️ TABLA PERIÓDICA DE LOS ELEMENTOS (118 ELEMENTOS)</h2>
                <span style="font-size:var(--text-xs); color:var(--text-muted-on-paper);">
                  Estándar IUPAC/CIAAW 2021 · ${filtered.length} / ${PERIODIC_ELEMENTS.length} elementos visibles
                </span>
              </div>
              <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                <button
                  type="button"
                  class="btn ${activeTab === 'explorer' ? 'btn-primary' : 'btn-arcade'}"
                  id="btn-tab-explorer"
                  style="min-height:44px; min-width:44px; font-weight:700;"
                >
                  🔬 Explorador y Ficha
                </button>
                <button
                  type="button"
                  class="btn ${activeTab === 'comparator' ? 'btn-primary' : 'btn-arcade'}"
                  id="btn-tab-comparator"
                  style="min-height:44px; min-width:44px; font-weight:700;"
                >
                  ⚖️ Comparador Lado a Lado
                </button>
                <button
                  type="button"
                  class="btn btn-arcade"
                  id="btn-exit-periodic-table"
                  data-action="plugin-close"
                  style="min-height:44px; min-width:44px; font-weight:700;"
                >
                  ✕ Cerrar Herramienta
                </button>
              </div>
            </div>

            <!-- Barra de búsqueda y filtros -->
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:0.5rem; margin-bottom:0.85rem; background:var(--paper-cream); padding:0.6rem; border:1.5px solid var(--ink-black); border-radius:3px;">
              <div>
                <label for="periodic-search-input" style="font-size:var(--text-xs); font-weight:700; display:block;">Buscar Elemento:</label>
                <input
                  type="search"
                  id="periodic-search-input"
                  class="form-input"
                  value="${escapeHtml(currentQuery)}"
                  placeholder="Ej. Fe, Hierro, 26..."
                  style="min-height:44px; width:100%; box-sizing:border-box;"
                />
              </div>
              <div>
                <label for="periodic-category-filter" style="font-size:var(--text-xs); font-weight:700; display:block;">Familia / Categoría:</label>
                <select id="periodic-category-filter" class="form-select" style="min-height:44px; width:100%;">
                  <option value="all">Todas las familias</option>
                  ${categoryOptionsHtml}
                </select>
              </div>
              <div>
                <label for="periodic-block-filter" style="font-size:var(--text-xs); font-weight:700; display:block;">Bloque:</label>
                <select id="periodic-block-filter" class="form-select" style="min-height:44px; width:100%;">
                  <option value="all">Todos (s, p, d, f)</option>
                  ${blockOptionsHtml}
                </select>
              </div>
              <div>
                <label for="periodic-state-filter" style="font-size:var(--text-xs); font-weight:700; display:block;">Estado a 20 °C:</label>
                <select id="periodic-state-filter" class="form-select" style="min-height:44px; width:100%;">
                  <option value="all">Todos los estados</option>
                  ${stateOptionsHtml}
                </select>
              </div>
              <div style="display:flex; align-items:flex-end;">
                <button
                  type="button"
                  class="btn btn-arcade"
                  id="btn-periodic-reset-filters"
                  style="min-height:44px; min-width:44px; width:100%; font-weight:700;"
                >
                  ↺ Limpiar
                </button>
              </div>
            </div>

            ${activeTab === 'explorer' ? `
              <!-- Contenedor responsive con scroll horizontal controlado para móviles -->
              <div style="display:grid; grid-template-columns:1fr; gap:0.85rem;">
                <!-- Lista / Matriz de Elementos -->
                <div
                  class="periodic-table-scroll-container"
                  id="periodic-elements-grid"
                  style="
                    display:grid;
                    grid-template-columns:repeat(auto-fill, minmax(50px, 1fr));
                    gap:0.35rem;
                    max-height:360px;
                    overflow-y:auto;
                    overflow-x:hidden;
                    padding:0.4rem;
                    background:#F0EBE1;
                    border:2px solid var(--ink-black);
                    border-radius:3px;
                  "
                >
                  ${elementGridHtml}
                </div>

                <!-- Ficha Técnica Detallada del Elemento Seleccionado -->
                <div class="ink-card" id="periodic-element-detail-card" style="border:2px solid var(--ink-black); background:#FFFDF8; padding:0.85rem; border-radius:3px;">
                  <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-start; gap:0.5rem; margin-bottom:0.65rem; border-bottom:2px dashed var(--ink-black); padding-bottom:0.5rem;">
                    <div style="display:flex; align-items:center; gap:0.75rem;">
                      <div style="min-width:60px; min-height:64px; background:var(--paper-cream); border:2.5px solid var(--ink-black); border-radius:4px; display:flex; flex-direction:column; align-items:center; justify-content:center; border-top:6px solid ${catData.colorHex};">
                        <span style="font-size:0.7rem; font-weight:700;">Z = ${selectedElement.atomicNumber}</span>
                        <strong style="font-size:1.5rem; line-height:1; font-family:var(--font-mono);">${escapeHtml(selectedElement.symbol)}</strong>
                      </div>
                      <div>
                        <h3 id="detail-element-name" style="margin:0 0 0.15rem 0;">${escapeHtml(selectedElement.nameEs)} (${escapeHtml(selectedElement.nameEn)})</h3>
                        <span class="badge" style="background:${catData.colorHex}; color:#1C1B18; font-weight:700;">${escapeHtml(catData.labelEs)}</span>
                        <span class="badge badge-confirmed">Bloque ${selectedElement.block.toUpperCase()}</span>
                        <span class="badge badge-phase-active">Periodo ${selectedElement.period} · Grupo ${selectedElement.group}</span>
                      </div>
                    </div>
                    <div>
                      <span class="badge ${selectedElement.verificationStatus === 'confirmed' ? 'badge-confirmed' : 'badge-verify'}" id="detail-element-verification-badge">
                        ${selectedElement.verificationStatus === 'confirmed' ? 'IUPAC 2021 VERIFICADO' : 'PENDIENTE / SINTÉTICO'}
                      </span>
                    </div>
                  </div>

                  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:0.5rem; font-size:var(--text-xs);">
                    <div class="feature-item" style="padding:0.4rem;">
                      <div><strong>Masa Atómica Estándar:</strong></div>
                      <span class="formula-pill" id="detail-element-mass">${escapeHtml(weightText)}</span>
                    </div>
                    <div class="feature-item" style="padding:0.4rem;">
                      <div><strong>Configuración Electrónica:</strong></div>
                      <span class="formula-pill">${escapeHtml(selectedElement.electronConfiguration.value || '—')}</span>
                    </div>
                    <div class="feature-item" style="padding:0.4rem;">
                      <div><strong>Electronegatividad (Pauling):</strong></div>
                      <span class="formula-pill">${escapeHtml(enegText)}</span>
                    </div>
                    <div class="feature-item" style="padding:0.4rem;">
                      <div><strong>Radio Atómico:</strong></div>
                      <span class="formula-pill">${escapeHtml(radText)}</span>
                    </div>
                    <div class="feature-item" style="padding:0.4rem;">
                      <div><strong>Punto de Fusión:</strong></div>
                      <span class="formula-pill">${escapeHtml(meltText)}</span>
                    </div>
                    <div class="feature-item" style="padding:0.4rem;">
                      <div><strong>Punto de Ebullición:</strong></div>
                      <span class="formula-pill">${escapeHtml(boilText)}</span>
                    </div>
                    <div class="feature-item" style="padding:0.4rem;">
                      <div><strong>Densidad (20 °C):</strong></div>
                      <span class="formula-pill">${escapeHtml(densText)}</span>
                    </div>
                    <div class="feature-item" style="padding:0.4rem;">
                      <div><strong>Estados de Oxidación:</strong></div>
                      <span class="formula-pill">${escapeHtml(selectedElement.commonOxidationStates)}</span>
                    </div>
                  </div>

                  <div style="margin-top:0.6rem; font-size:0.75rem; color:var(--text-muted-on-paper);">
                    <strong>Fuente Científica:</strong> ${escapeHtml(selectedElement.sourceRecord.sourceName)} (${escapeHtml(selectedElement.sourceRecord.versionOrDate)}).
                  </div>
                </div>
              </div>
            ` : compareViewHtml}
          </div>
        `;

        attachEventListeners();

        if (wasSearchFocused) {
          const restoredInput = containerElement.querySelector('#periodic-search-input');
          if (restoredInput) {
            restoredInput.focus();
            if (selStart !== null && typeof restoredInput.setSelectionRange === 'function') {
              try {
                restoredInput.setSelectionRange(selStart, selEnd);
              } catch {
                // Ignorar si no soporta selección
              }
            }
          }
        }
      }

      function attachEventListeners() {
        const root = containerElement.querySelector('.periodic-plugin-root');
        if (!root) return;

        const listen = (context?.addEventListener || context?.resources?.addEventListener || ((el, ev, fn) => el.addEventListener(ev, fn))).bind(context);

        // Botón de salir / cerrar
        const exitBtn = root.querySelector('#btn-exit-periodic-table');
        if (exitBtn) {
          listen(exitBtn, 'click', () => {
            if (context.store && typeof context.store.closePlugin === 'function') {
              context.store.closePlugin();
            } else if (typeof context.emit === 'function') {
              context.emit('plugin:exit', { pluginId: 'periodic_table_explorer' });
            } else if (context.eventBus) {
              context.eventBus.emit('plugin:exit', { pluginId: 'periodic_table_explorer' });
            }
          });
        }

        // Pestañas
        const tabExplorerBtn = root.querySelector('#btn-tab-explorer');
        if (tabExplorerBtn) {
          listen(tabExplorerBtn, 'click', () => {
            activeTab = 'explorer';
            render();
          });
        }

        const tabCompBtn = root.querySelector('#btn-tab-comparator');
        if (tabCompBtn) {
          listen(tabCompBtn, 'click', () => {
            activeTab = 'comparator';
            render();
          });
        }

        if (activeTab === 'explorer') {
          // Input de búsqueda
          const searchInput = root.querySelector('#periodic-search-input');
          if (searchInput) {
            listen(searchInput, 'input', (e) => {
              currentQuery = e.target.value;
              render();
            });
          }

          // Filtro de categoría
          const catSelect = root.querySelector('#periodic-category-filter');
          if (catSelect) {
            listen(catSelect, 'change', (e) => {
              currentCategory = e.target.value;
              render();
            });
          }

          // Filtro de bloque
          const blkSelect = root.querySelector('#periodic-block-filter');
          if (blkSelect) {
            listen(blkSelect, 'change', (e) => {
              currentBlock = e.target.value;
              render();
            });
          }

          // Filtro de estado
          const stateSelect = root.querySelector('#periodic-state-filter');
          if (stateSelect) {
            listen(stateSelect, 'change', (e) => {
              currentState = e.target.value;
              render();
            });
          }

          // Botón limpiar filtros
          const resetBtn = root.querySelector('#btn-periodic-reset-filters');
          if (resetBtn) {
            listen(resetBtn, 'click', () => {
              currentQuery = '';
              currentCategory = 'all';
              currentBlock = 'all';
              currentState = 'all';
              currentVerification = 'all';
              render();
            });
          }

          // Clics en celdas de elementos
          const cellButtons = root.querySelectorAll('.periodic-cell-btn');
          cellButtons.forEach((btn) => {
            listen(btn, 'click', () => {
              const elId = btn.getAttribute('data-element-id');
              const found = PERIODIC_ELEMENTS.find((e) => e.id === elId);
              if (found) {
                selectedElement = found;
                render();
              }
            });
          });
        } else {
          // Comparador
          const selectA = root.querySelector('#select-compare-a');
          if (selectA) {
            listen(selectA, 'change', (e) => {
              const el = getElement(e.target.value);
              if (el) {
                compareElementA = el;
                render();
              }
            });
          }

          const selectB = root.querySelector('#select-compare-b');
          if (selectB) {
            listen(selectB, 'change', (e) => {
              const el = getElement(e.target.value);
              if (el) {
                compareElementB = el;
                render();
              }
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

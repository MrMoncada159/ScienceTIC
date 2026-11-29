/**
 * LAB QUEST 2.5D — Arcade Equation Balancer Minigame (Fase 10)
 * Minijuego arcade completamente jugable que implementa el contrato declarativo de plugins.
 *
 * Características:
 * - 5 rondas de retos con ecuaciones químicas reales y balance determinista.
 * - Conteo exacto de conservación atómica elemento por elemento.
 * - Puntuación, cronómetro arcade, rachas y estados (jugando, pausado, completado).
 * - Estética Neo-Vintage Arcade Ink (#F4EFE6, #1C1B18, acentos #00F0FF y #FF1E8E).
 * - Uso exclusivo de context.addEventListener y context.setInterval para auditoría de 0 fugas.
 */

export const ARCADE_CHALLENGES = Object.freeze([
  {
    id: 'round_1_water',
    titleEs: 'Formación de Agua',
    titleEn: 'Water Synthesis',
    reactants: [
      { key: 'r0', formula: 'H2', displayFormula: 'H₂', atoms: { H: 2 } },
      { key: 'r1', formula: 'O2', displayFormula: 'O₂', atoms: { O: 2 } }
    ],
    products: [
      { key: 'p0', formula: 'H2O', displayFormula: 'H₂O', atoms: { H: 2, O: 1 } }
    ],
    targetCoeffs: { r0: 2, r1: 1, p0: 2 },
    tipEs: 'Multiplica H₂ y H₂O por 2 para balancear tanto el hidrógeno como el oxígeno.'
  },
  {
    id: 'round_2_ammonia',
    titleEs: 'Síntesis de Amoníaco (Haber-Bosch)',
    titleEn: 'Ammonia Synthesis',
    reactants: [
      { key: 'r0', formula: 'N2', displayFormula: 'N₂', atoms: { N: 2 } },
      { key: 'r1', formula: 'H2', displayFormula: 'H₂', atoms: { H: 2 } }
    ],
    products: [
      { key: 'p0', formula: 'NH3', displayFormula: 'NH₃', atoms: { N: 1, H: 3 } }
    ],
    targetCoeffs: { r0: 1, r1: 3, p0: 2 },
    tipEs: 'Cada molécula de N₂ requiere 3 moléculas de H₂ para producir 2 de NH₃.'
  },
  {
    id: 'round_3_methane',
    titleEs: 'Combustión Completa del Metano',
    titleEn: 'Methane Combustion',
    reactants: [
      { key: 'r0', formula: 'CH4', displayFormula: 'CH₄', atoms: { C: 1, H: 4 } },
      { key: 'r1', formula: 'O2', displayFormula: 'O₂', atoms: { O: 2 } }
    ],
    products: [
      { key: 'p0', formula: 'CO2', displayFormula: 'CO₂', atoms: { C: 1, O: 2 } },
      { key: 'p1', formula: 'H2O', displayFormula: 'H₂O', atoms: { H: 2, O: 1 } }
    ],
    targetCoeffs: { r0: 1, r1: 2, p0: 1, p1: 2 },
    tipEs: 'Primero balancea el carbono (1), luego el hidrógeno (4 con 2 H₂O) y finalmente el oxígeno (4 con 2 O₂).'
  },
  {
    id: 'round_4_zinc_acid',
    titleEs: 'Ataque de Ácido Clorhídrico a Zinc',
    titleEn: 'Zinc and Hydrochloric Acid',
    reactants: [
      { key: 'r0', formula: 'Zn', displayFormula: 'Zn', atoms: { Zn: 1 } },
      { key: 'r1', formula: 'HCl', displayFormula: 'HCl', atoms: { H: 1, Cl: 1 } }
    ],
    products: [
      { key: 'p0', formula: 'ZnCl2', displayFormula: 'ZnCl₂', atoms: { Zn: 1, Cl: 2 } },
      { key: 'p1', formula: 'H2', displayFormula: 'H₂', atoms: { H: 2 } }
    ],
    targetCoeffs: { r0: 1, r1: 2, p0: 1, p1: 1 },
    tipEs: 'Observa que se liberan 2 cloruros y 2 hidrógenos en los productos: necesitas 2 HCl.'
  },
  {
    id: 'round_5_aluminum_oxide',
    titleEs: 'Oxidación de Aluminio Metálico',
    titleEn: 'Aluminum Oxidation',
    reactants: [
      { key: 'r0', formula: 'Al', displayFormula: 'Al', atoms: { Al: 1 } },
      { key: 'r1', formula: 'O2', displayFormula: 'O₂', atoms: { O: 2 } }
    ],
    products: [
      { key: 'p0', formula: 'Al2O3', displayFormula: 'Al₂O₃', atoms: { Al: 2, O: 3 } }
    ],
    targetCoeffs: { r0: 4, r1: 3, p0: 2 },
    tipEs: 'El mínimo común múltiplo entre 2 y 3 para el oxígeno es 6: 3 O₂ y 2 Al₂O₃, con 4 Al.'
  }
]);

/**
 * Calcula el balance elemento por elemento para un reto y un conjunto de coeficientes.
 */
export function evaluateEquationCoefficients(challenge, coeffs) {
  const elements = new Set();
  for (const r of challenge.reactants) {
    for (const el of Object.keys(r.atoms)) elements.add(el);
  }
  for (const p of challenge.products) {
    for (const el of Object.keys(p.atoms)) elements.add(el);
  }

  const elementBalance = {};
  let allBalanced = true;

  for (const el of elements) {
    let leftCount = 0;
    for (const r of challenge.reactants) {
      const c = coeffs[r.key] || 1;
      leftCount += c * (r.atoms[el] || 0);
    }

    let rightCount = 0;
    for (const p of challenge.products) {
      const c = coeffs[p.key] || 1;
      rightCount += c * (p.atoms[el] || 0);
    }

    const balanced = leftCount === rightCount;
    if (!balanced) allBalanced = false;

    elementBalance[el] = {
      left: leftCount,
      right: rightCount,
      balanced
    };
  }

  return {
    isBalanced: allBalanced,
    elementBalance
  };
}

/**
 * Módulo de Plugin: Reto Arcade de Balanceo de Ecuaciones.
 */
export const arcadeEquationBalancerPlugin = {
  id: 'arcade_equation_balancer',
  name: {
    es: 'Reto Arcade: Balanceo Químico',
    en: 'Arcade Equation Balancer'
  },
  version: '1.0.0',
  category: 'minigame',
  dependencies: [],
  description: {
    es: 'Ajusta los coeficientes estequiométricos para conservar los átomos en reactivos y productos. ¡Supera las 5 rondas arcade!',
    en: 'Adjust stoichiometric coefficients to conserve atoms across reactants and products. Beat all 5 arcade rounds!'
  },

  lifecycle: {
    init(context) {
      context._gameState = {
        roundIndex: 0,
        score: 0,
        streak: 0,
        status: 'playing', // 'playing' | 'paused' | 'round_completed' | 'game_completed'
        coeffs: {},
        elapsedSeconds: 0,
        feedback: null,
        timerId: null
      };
      initializeRoundCoefficients(context._gameState);
    },

    mount(containerEl, context) {
      if (!context._gameState) {
        context._gameState = {
          roundIndex: 0,
          score: 0,
          streak: 0,
          status: 'playing',
          coeffs: {},
          elapsedSeconds: 0,
          feedback: null,
          timerId: null
        };
        initializeRoundCoefficients(context._gameState);
      }

      const state = context._gameState;
      state.status = 'playing';

      // Configurar temporizador virtual de cronómetro arcade mediante context.setInterval
      if (!state.timerId) {
        state.timerId = context.setInterval(() => {
          if (state.status === 'playing') {
            state.elapsedSeconds += 1;
            updateArcadeTimerDisplay(containerEl, state.elapsedSeconds);
          }
        }, 1000);
      }

      function render() {
        containerEl.innerHTML = renderArcadeCabinetHtml(state);
        attachArcadeListeners(containerEl, context, render);
      }

      render();
    },

    pause(context) {
      if (context._gameState) {
        context._gameState.status = 'paused';
      }
    },

    resume(context) {
      if (context._gameState) {
        context._gameState.status = 'playing';
      }
    },

    reset(context) {
      if (context._gameState) {
        context._gameState.roundIndex = 0;
        context._gameState.score = 0;
        context._gameState.streak = 0;
        context._gameState.status = 'playing';
        context._gameState.elapsedSeconds = 0;
        context._gameState.feedback = null;
        initializeRoundCoefficients(context._gameState);
      }
    },

    unmount(context) {
      if (context._gameState) {
        if (context._gameState.timerId) {
          context.clearInterval(context._gameState.timerId);
          context._gameState.timerId = null;
        }
      }
    }
  }
};

function initializeRoundCoefficients(state) {
  const challenge = ARCADE_CHALLENGES[state.roundIndex] || ARCADE_CHALLENGES[0];
  state.coeffs = {};
  for (const r of challenge.reactants) state.coeffs[r.key] = 1;
  for (const p of challenge.products) state.coeffs[p.key] = 1;
  state.feedback = null;
}

function updateArcadeTimerDisplay(containerEl, elapsed) {
  const timerEl = containerEl.querySelector('#arcade-timer-val');
  if (timerEl) {
    const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
    const secs = (elapsed % 60).toString().padStart(2, '0');
    timerEl.textContent = `${mins}:${secs}`;
  }
}

function renderArcadeCabinetHtml(state) {
  const challenge = ARCADE_CHALLENGES[state.roundIndex] || ARCADE_CHALLENGES[0];
  const isGameOver = state.roundIndex >= ARCADE_CHALLENGES.length;
  const mins = Math.floor(state.elapsedSeconds / 60).toString().padStart(2, '0');
  const secs = (state.elapsedSeconds % 60).toString().padStart(2, '0');

  if (isGameOver || state.status === 'game_completed') {
    return `
      <section class="ink-card arcade-cabinet-box" id="arcade-balancer-cabinet" style="border:3px solid var(--ink-black); background:var(--comic-cream, #FFFDF8); padding:1rem; box-shadow:4px 4px 0 var(--ink-black);">
        <div style="background:var(--ink-black); color:var(--paper-white, #F4EFE6); padding:0.6rem 0.8rem; border-radius:3px; margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center;">
          <strong style="color:var(--neon-yellow, #FFEE00); font-family:monospace; font-size:1.1rem;">★ ¡VICTORIA ARCADE TOTAL! ★</strong>
          <span style="color:var(--neon-cyan, #00F0FF); font-family:monospace; font-size:0.95rem;">PUNTOS FINALES: ${state.score}</span>
        </div>
        <p style="font-size:var(--text-sm); line-height:1.4; margin-bottom:1rem;">
          ¡Has balanceado con éxito las 5 ecuaciones químicas del reto! Todos los átomos se conservaron rigurosamente según la Ley de Lavoisier.
        </p>
        <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
          <button type="button" class="btn btn-primary" id="btn-minigame-reset" data-action="minigame-reset" style="min-height:44px; min-width:44px; font-weight:700;">
            ↺ Jugar de Nuevo
          </button>
          <button type="button" class="btn btn-arcade" id="btn-minigame-exit" data-action="minigame-exit" style="min-height:44px; min-width:44px; font-weight:700;">
            ← Salir a Galería
          </button>
        </div>
      </section>
    `;
  }

  const reactantsHtml = challenge.reactants.map((r, idx) => `
    <div style="display:flex; align-items:center; gap:0.35rem;" class="balancer-term-group">
      ${idx > 0 ? '<span style="font-size:1.2rem; font-weight:bold; color:var(--ink-black);">+</span>' : ''}
      <div style="display:inline-flex; align-items:center; background:#FFFFFF; border:1.5px solid var(--ink-black); border-radius:3px; padding:0.15rem 0.25rem;">
        <button
          type="button"
          class="btn btn-arcade btn-coeff-minus"
          id="btn-coeff-minus-${r.key}"
          data-coeff-key="${r.key}"
          data-delta="-1"
          style="min-height:44px; min-width:44px; padding:0; font-size:1.1rem; font-weight:700;"
          title="Disminuir coeficiente"
          ${state.status === 'paused' ? 'disabled' : ''}
        >–</button>
        <span
          class="balancer-coeff-display"
          id="coeff-val-${r.key}"
          style="min-width:32px; text-align:center; font-family:monospace; font-size:1.15rem; font-weight:bold; color:var(--neon-magenta, #FF1E8E);"
        >${state.coeffs[r.key] || 1}</span>
        <button
          type="button"
          class="btn btn-arcade btn-coeff-plus"
          id="btn-coeff-plus-${r.key}"
          data-coeff-key="${r.key}"
          data-delta="1"
          style="min-height:44px; min-width:44px; padding:0; font-size:1.1rem; font-weight:700;"
          title="Aumentar coeficiente"
          ${state.status === 'paused' ? 'disabled' : ''}
        >+</button>
      </div>
      <span class="formula-pill" style="font-size:1.1rem; font-weight:bold; background:#FFF3E8;">${r.displayFormula}</span>
    </div>
  `).join('');

  const productsHtml = challenge.products.map((p, idx) => `
    <div style="display:flex; align-items:center; gap:0.35rem;" class="balancer-term-group">
      ${idx > 0 ? '<span style="font-size:1.2rem; font-weight:bold; color:var(--ink-black);">+</span>' : ''}
      <div style="display:inline-flex; align-items:center; background:#FFFFFF; border:1.5px solid var(--ink-black); border-radius:3px; padding:0.15rem 0.25rem;">
        <button
          type="button"
          class="btn btn-arcade btn-coeff-minus"
          id="btn-coeff-minus-${p.key}"
          data-coeff-key="${p.key}"
          data-delta="-1"
          style="min-height:44px; min-width:44px; padding:0; font-size:1.1rem; font-weight:700;"
          title="Disminuir coeficiente"
          ${state.status === 'paused' ? 'disabled' : ''}
        >–</button>
        <span
          class="balancer-coeff-display"
          id="coeff-val-${p.key}"
          style="min-width:32px; text-align:center; font-family:monospace; font-size:1.15rem; font-weight:bold; color:var(--neon-magenta, #FF1E8E);"
        >${state.coeffs[p.key] || 1}</span>
        <button
          type="button"
          class="btn btn-arcade btn-coeff-plus"
          id="btn-coeff-plus-${p.key}"
          data-coeff-key="${p.key}"
          data-delta="1"
          style="min-height:44px; min-width:44px; padding:0; font-size:1.1rem; font-weight:700;"
          title="Aumentar coeficiente"
          ${state.status === 'paused' ? 'disabled' : ''}
        >+</button>
      </div>
      <span class="formula-pill" style="font-size:1.1rem; font-weight:bold; background:#FFF3E8;">${p.displayFormula}</span>
    </div>
  `).join('');

  return `
    <div class="ink-card arcade-cabinet-box" id="arcade-balancer-cabinet" style="border:3px solid var(--ink-black); background:var(--comic-cream, #FFFDF8); padding:0.85rem; box-shadow:4px 4px 0 var(--ink-black);">
      <!-- HUD Superior Arcade -->
      <div style="background:var(--ink-black); color:var(--paper-white, #F4EFE6); padding:0.5rem 0.75rem; border-radius:3px; margin-bottom:0.75rem; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem;">
        <div style="display:flex; align-items:center; gap:0.5rem;">
          <span style="color:var(--neon-yellow, #FFEE00); font-family:monospace; font-weight:bold; font-size:var(--text-sm);">
            🕹️ RETO ${state.roundIndex + 1}/5
          </span>
          <span class="badge ${state.status === 'paused' ? 'badge-verify' : 'badge-confirmed'}" id="arcade-status-badge" style="font-size:0.65rem;">
            ${state.status === 'paused' ? 'PAUSADO' : 'JUGANDO'}
          </span>
        </div>
        <div style="display:flex; align-items:center; gap:0.75rem; font-family:monospace; font-size:0.85rem;">
          <span>PUNTOS: <strong id="arcade-score-val" style="color:var(--neon-cyan, #00F0FF);">${state.score}</strong></span>
          <span>TIEMPO: <strong id="arcade-timer-val" style="color:var(--neon-yellow, #FFEE00);">${mins}:${secs}</strong></span>
        </div>
      </div>

      <!-- Título de la ronda y pistas didácticas -->
      <div style="margin-bottom:0.75rem;">
        <h3 style="margin:0 0 0.25rem 0; font-size:var(--text-base); color:var(--ink-black);">
          ${challenge.titleEs}
        </h3>
        <p style="margin:0; font-size:var(--text-xs); color:var(--text-muted-on-paper);">
          ${challenge.tipEs}
        </p>
      </div>

      <!-- Tablero interactivo de la Ecuación Química -->
      <div
        id="arcade-equation-board"
        style="background:var(--paper-white, #F4EFE6); border:2px solid var(--ink-black); border-radius:4px; padding:0.85rem; margin-bottom:0.85rem; display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:0.75rem;"
      >
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem;">
          ${reactantsHtml}
        </div>
        <div style="font-size:1.6rem; font-weight:bold; color:var(--neon-magenta, #FF1E8E); padding:0 0.35rem;">
          ➔
        </div>
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem;">
          ${productsHtml}
        </div>
      </div>

      <!-- Feedback y Tabla de Conservación Atómica -->
      ${renderFeedbackSection(state)}

      <!-- Barra de Botones Arcade (Áreas táctiles >= 44x44px) -->
      <div style="display:flex; flex-wrap:wrap; gap:0.5rem; border-top:1.5px dashed var(--ink-black); padding-top:0.75rem;">
        <button
          type="button"
          class="btn btn-primary"
          id="btn-minigame-check"
          data-action="minigame-check"
          style="flex:2; min-height:44px; min-width:44px; font-weight:700;"
          ${state.status === 'paused' ? 'disabled' : ''}
        >
          ⚖️ Verificar Balance
        </button>

        ${state.status === 'round_completed' ? `
          <button
            type="button"
            class="btn btn-primary"
            id="btn-minigame-next-round"
            data-action="minigame-next-round"
            style="flex:2; min-height:44px; min-width:44px; font-weight:700; background:var(--comic-green, #74B743);"
          >
            Siguiente Ronda ➔
          </button>
        ` : ''}

        <button
          type="button"
          class="btn btn-arcade"
          id="btn-minigame-pause"
          data-action="minigame-toggle-pause"
          style="flex:1; min-height:44px; min-width:44px; font-weight:700;"
        >
          ${state.status === 'paused' ? '▶ Reanudar' : '❚❚ Pausar'}
        </button>

        <button
          type="button"
          class="btn btn-arcade"
          id="btn-minigame-reset"
          data-action="minigame-reset"
          style="min-height:44px; min-width:44px; font-weight:700;"
          title="Reiniciar juego"
        >
          ↺
        </button>

        <button
          type="button"
          class="btn btn-danger"
          id="btn-minigame-exit"
          data-action="minigame-exit"
          style="min-height:44px; min-width:44px; font-weight:700;"
          title="Salir del minijuego"
        >
          ✕ Salir
        </button>
      </div>
    </div>
  `;
}

function renderFeedbackSection(state) {
  if (!state.feedback) {
    return `
      <div style="padding:0.45rem 0.6rem; border:1px solid var(--ink-black); background:#FFFFFF; border-radius:3px; margin-bottom:0.75rem; font-size:var(--text-xs); color:var(--text-muted-on-paper);">
        ℹ️ Ajusta los coeficientes y pulsa <strong>"Verificar Balance"</strong> para comprobar la conservación de átomos elemento a elemento.
      </div>
    `;
  }

  const { isBalanced, elementBalance } = state.feedback;

  const rowsHtml = Object.entries(elementBalance).map(([el, data]) => `
    <tr style="border-bottom:1px solid #DDD;">
      <td style="padding:0.25rem 0.5rem; font-weight:bold;">${el}</td>
      <td style="padding:0.25rem 0.5rem; text-align:center; font-family:monospace;">${data.left}</td>
      <td style="padding:0.25rem 0.5rem; text-align:center; font-family:monospace;">${data.right}</td>
      <td style="padding:0.25rem 0.5rem; text-align:center;">
        ${data.balanced ? '<span style="color:#2E7D32; font-weight:bold;">✔ OK</span>' : '<span style="color:#C62828; font-weight:bold;">✖ Desbalance</span>'}
      </td>
    </tr>
  `).join('');

  return `
    <div
      class="balancer-feedback-box"
      id="arcade-balancer-feedback"
      style="border:2px solid ${isBalanced ? 'var(--comic-green, #74B743)' : 'var(--neon-magenta, #FF1E8E)'}; background:${isBalanced ? '#F1F8E9' : '#FFF3E0'}; padding:0.65rem; border-radius:3px; margin-bottom:0.75rem;"
    >
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.4rem;">
        <strong style="color:${isBalanced ? '#2E7D32' : '#D84315'}; font-size:var(--text-sm);">
          ${isBalanced ? '🎉 ¡ECUACIÓN BALANCEADA CORRECTAMENTE! (+100 PUNTOS)' : '⚠️ ECUACIÓN DESBALANCEADA: REVISA LA CONSERVACIÓN DE ÁTOMOS'}
        </strong>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:var(--text-xs); background:#FFFFFF;">
        <thead>
          <tr style="background:#EEE;">
            <th style="padding:0.25rem 0.5rem; text-align:left;">Elemento</th>
            <th style="padding:0.25rem 0.5rem; text-align:center;">Reactivos</th>
            <th style="padding:0.25rem 0.5rem; text-align:center;">Productos</th>
            <th style="padding:0.25rem 0.5rem; text-align:center;">Estado</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>
  `;
}

function attachArcadeListeners(containerEl, context, render) {
  const state = context._gameState;
  const challenge = ARCADE_CHALLENGES[state.roundIndex] || ARCADE_CHALLENGES[0];

  // 1. Modificación de Coeficientes (+ / -)
  const minusBtns = containerEl.querySelectorAll('.btn-coeff-minus');
  minusBtns.forEach((btn) => {
    context.addEventListener(btn, 'click', () => {
      const key = btn.getAttribute('data-coeff-key');
      const cur = state.coeffs[key] || 1;
      if (cur > 1) {
        state.coeffs[key] = cur - 1;
        state.feedback = null;
        render();
      }
    });
  });

  const plusBtns = containerEl.querySelectorAll('.btn-coeff-plus');
  plusBtns.forEach((btn) => {
    context.addEventListener(btn, 'click', () => {
      const key = btn.getAttribute('data-coeff-key');
      const cur = state.coeffs[key] || 1;
      if (cur < 9) {
        state.coeffs[key] = cur + 1;
        state.feedback = null;
        render();
      }
    });
  });

  // 2. Botón Verificar Balance
  const checkBtn = containerEl.querySelector('#btn-minigame-check');
  if (checkBtn) {
    context.addEventListener(checkBtn, 'click', () => {
      const evalRes = evaluateEquationCoefficients(challenge, state.coeffs);
      state.feedback = evalRes;

      if (evalRes.isBalanced) {
        state.score += 100;
        state.streak += 1;
        state.status = 'round_completed';
        context.emit('arcade:round_won', {
          round: state.roundIndex + 1,
          score: state.score,
          coeffs: { ...state.coeffs }
        });
      } else {
        state.streak = 0;
        context.emit('arcade:check_failed', {
          round: state.roundIndex + 1,
          feedback: evalRes
        });
      }
      render();
    });
  }

  // 3. Siguiente Ronda
  const nextBtn = containerEl.querySelector('#btn-minigame-next-round');
  if (nextBtn) {
    context.addEventListener(nextBtn, 'click', () => {
      state.roundIndex += 1;
      if (state.roundIndex >= ARCADE_CHALLENGES.length) {
        state.status = 'game_completed';
        context.emit('arcade:game_won', { finalScore: state.score });
      } else {
        state.status = 'playing';
        initializeRoundCoefficients(state);
      }
      render();
    });
  }

  // 4. Pausar / Reanudar
  const pauseBtn = containerEl.querySelector('#btn-minigame-pause');
  if (pauseBtn) {
    context.addEventListener(pauseBtn, 'click', () => {
      if (state.status === 'paused') {
        state.status = 'playing';
      } else {
        state.status = 'paused';
      }
      render();
    });
  }

  // 5. Reiniciar
  const resetBtn = containerEl.querySelector('#btn-minigame-reset');
  if (resetBtn) {
    context.addEventListener(resetBtn, 'click', () => {
      arcadeEquationBalancerPlugin.lifecycle.reset(context);
      render();
    });
  }

  // 6. Salir
  const exitBtn = containerEl.querySelector('#btn-minigame-exit');
  if (exitBtn) {
    context.addEventListener(exitBtn, 'click', () => {
      context.emit('plugin:exit', { pluginId: 'arcade_equation_balancer' });
    });
  }
}

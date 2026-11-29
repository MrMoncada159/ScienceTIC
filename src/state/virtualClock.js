/**
 * LAB QUEST 2.5D — Submódulo de Reloj Virtual Desacoplado (Fase 8)
 * Capa: Estado Puro y Evolución Temporal (Desacoplada de UI y DOM)
 *
 * Responsabilidades:
 * - Gobernanza del tiempo virtual del experimento (pausa, ralentización, normal, aceleración).
 * - Multiplicadores admitidos: 0x (pausa), 0.5x (lento), 1.0x (normal), 2.0x (rápido), 4.0x (muy rápido).
 * - Desacoplamiento estricto: el multiplicador solo afecta el avance del tiempo virtual
 *   y la evolución cinética/térmica simulada, sin alterar transiciones CSS ni animaciones de la interfaz.
 * - Invariante de seguridad: cambiar de velocidad NO re-evalúa reacciones químicas ni repite eventos pasados.
 */

export const TIME_SPEEDS = Object.freeze({
  PAUSED: 0,
  QUARTER: 0.25,
  SLOW: 0.5,
  NORMAL: 1.0,
  FAST: 2.0,
  VERY_FAST: 4.0
});

export const VALID_SPEED_MULTIPLIERS = Object.freeze([
  TIME_SPEEDS.PAUSED,
  TIME_SPEEDS.QUARTER,
  TIME_SPEEDS.SLOW,
  TIME_SPEEDS.NORMAL,
  TIME_SPEEDS.FAST,
  TIME_SPEEDS.VERY_FAST
]);

/**
 * Crea el estado inicial limpio del reloj virtual del experimento.
 * @returns {object}
 */
export function createInitialClockState() {
  return Object.freeze({
    virtualTimeSeconds: 0.0,
    speedMultiplier: TIME_SPEEDS.NORMAL,
    isPaused: false,
    tickCount: 0,
    lastTickRealMs: null
  });
}

/**
 * Modifica la velocidad del reloj virtual sin alterar la interfaz de usuario ni repetir eventos.
 * @param {object} clockState
 * @param {number} newSpeed
 * @returns {object}
 */
export function setTimeSpeed(clockState, newSpeed) {
  const speed = Number(newSpeed);
  const matched = VALID_SPEED_MULTIPLIERS.includes(speed) ? speed : TIME_SPEEDS.NORMAL;
  const isPaused = matched === TIME_SPEEDS.PAUSED;

  return Object.freeze({
    ...clockState,
    speedMultiplier: matched,
    isPaused,
    lastTickRealMs: clockState.lastTickRealMs ?? null
  });
}

/**
 * Pausa el reloj virtual (fija velocidad 0x preservando la velocidad previa como referencia).
 * @param {object} clockState
 * @returns {object}
 */
export function pauseClock(clockState) {
  return Object.freeze({
    ...clockState,
    speedMultiplier: TIME_SPEEDS.PAUSED,
    isPaused: true
  });
}

/**
 * Reanuda el reloj virtual a una velocidad especificada (por defecto 1.0x).
 * @param {object} clockState
 * @param {number} [speed]
 * @returns {object}
 */
export function resumeClock(clockState, speed = TIME_SPEEDS.NORMAL) {
  const target = Number(speed) > 0 ? Number(speed) : TIME_SPEEDS.NORMAL;
  return setTimeSpeed(clockState, target);
}

/**
 * Avanza el tiempo virtual en función del delta de tiempo real transcurrido (en milisegundos).
 * @param {object} clockState
 * @param {number} deltaRealMs
 * @returns {object}
 */
export function advanceVirtualTime(clockState, deltaRealMs) {
  const deltaMs = Number(deltaRealMs) || 0;
  if (deltaMs <= 0 || clockState.isPaused || clockState.speedMultiplier <= 0) {
    return clockState;
  }

  const deltaSeconds = (deltaMs / 1000) * clockState.speedMultiplier;
  const nextSeconds = Math.max(0, clockState.virtualTimeSeconds + deltaSeconds);

  return Object.freeze({
    ...clockState,
    virtualTimeSeconds: nextSeconds,
    tickCount: (clockState.tickCount || 0) + 1
  });
}

/**
 * Reinicia el reloj virtual a cero segundos.
 * @param {object} [clockState]
 * @returns {object}
 */
export function resetVirtualClock(clockState = {}) {
  return Object.freeze({
    virtualTimeSeconds: 0.0,
    speedMultiplier: clockState.speedMultiplier ?? TIME_SPEEDS.NORMAL,
    isPaused: clockState.isPaused ?? false,
    tickCount: 0,
    lastTickRealMs: null
  });
}

/**
 * Formatea el tiempo virtual en una cadena didáctica (ej. "01:25.4 s" o "00:08.0 s").
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatVirtualTime(totalSeconds) {
  const secs = Math.max(0, Number(totalSeconds) || 0);
  const minutes = Math.floor(secs / 60);
  const remainingSecs = secs % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = remainingSecs.toFixed(1).padStart(4, '0');
  return `${mm}:${ss} s`;
}

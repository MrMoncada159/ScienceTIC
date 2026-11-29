/**
 * ScienceTIC 2.5D — Motor Puro y Determinista de Game Feel (3C + Combate + Física)
 * Capa: Núcleo de Sensación Táctil, Cámara, Hitstop, Ondas y Variación Sonora.
 *
 * 100% puro, sin dependencias del DOM ni importaciones externas, determinista.
 */

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  Object.freeze(obj);
  for (const key of Object.keys(obj)) {
    deepFreeze(obj[key]);
  }
  return obj;
}

export const FEEL_TUNING = deepFreeze({
  hitstop: {
    maxMs: 120,
    slowmoScale: 0.35,
    slowmoMs: 220
  },
  trauma: {
    decayPerSec: 1.6,
    maxOffsetPx: 14,
    maxAngleRad: 0.035,
    frequencyHz: 22
  },
  flash: {
    decayPerSec: 12,
    reducedMotionCap: 0.25
  },
  zoom: {
    stiffness: 260,
    damping: 16
  },
  liquidSpring: {
    stiffness: 140,
    damping: 14
  },
  beakerSpring: {
    stiffness: 320,
    damping: 18
  },
  surface: {
    columns: 40,
    tension: 0.025,
    damping: 0.025,
    spread: 0.25,
    maxHeightPx: 14
  },
  inputBuffer: {
    windowMs: 180
  },
  particles: {
    maxHigh: 600,
    maxLow: 260
  },
  levels: {
    explosion: {
      trauma: 0.85,
      hitstopMs: 90,
      flash: 0.85,
      zoom: 0.06,
      haptic: [40, 30, 90]
    },
    violent: {
      trauma: 0.45,
      hitstopMs: 50,
      flash: 0.35,
      zoom: 0.03,
      haptic: [25, 20, 40]
    },
    exothermic: {
      trauma: 0.22,
      hitstopMs: 0,
      flash: 0.12,
      zoom: 0.012,
      haptic: [15]
    },
    endothermic: {
      trauma: 0.08,
      hitstopMs: 0,
      flash: 0,
      zoom: 0,
      haptic: [8]
    },
    mild: {
      trauma: 0.05,
      hitstopMs: 0,
      flash: 0,
      zoom: 0,
      haptic: [8]
    }
  }
});

function hashLattice(seed, n) {
  const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453123;
  const frac = s - Math.floor(s);
  return frac * 2 - 1;
}

/**
 * Ruido de valor determinista 1D en [-1, 1] con interpolación smoothstep.
 * @param {number} seed
 * @param {number} t
 * @returns {number}
 */
export function smoothNoise1D(seed, t) {
  const s = Number(seed) || 0;
  const x = Number(t) || 0;
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hashLattice(s, i);
  const b = hashLattice(s, i + 1);
  return Math.max(-1, Math.min(1, a + (b - a) * u));
}

/**
 * Crea un estado de resorte amortiguado 1D.
 * @param {number} [x=0]
 * @returns {{ x: number, v: number }}
 */
export function createSpring(x = 0) {
  return { x: Number(x) || 0, v: 0 };
}

/**
 * Integra un resorte con Euler semi-implícito sub-paso <= 1/120 s.
 * @param {{ x: number, v: number }} s
 * @param {number} target
 * @param {number} dtSec
 * @param {number} stiffness
 * @param {number} damping
 * @returns {number}
 */
export function stepSpring(s, target, dtSec, stiffness, damping) {
  if (!s) return Number(target) || 0;
  const totalDt = Math.max(0, Math.min(0.1, Number(dtSec) || 0));
  if (totalDt === 0) return s.x;
  const maxStep = 1 / 120;
  const steps = Math.max(1, Math.ceil(totalDt / maxStep));
  const h = totalDt / steps;
  const k = Number(stiffness) || 0;
  const c = Number(damping) || 0;
  const tgt = Number(target) || 0;
  for (let i = 0; i < steps; i++) {
    const accel = (tgt - s.x) * k - s.v * c;
    s.v += accel * h;
    s.x += s.v * h;
  }
  return s.x;
}

/**
 * Crea un contenedor completo de estado de cámara, trauma, hitstop y flash.
 */
export function createFeelState() {
  return {
    trauma: 0,
    hitstopMs: 0,
    slowmoMs: 0,
    slowmoTotalMs: 0,
    flash: 0,
    zoom: createSpring(1),
    time: 0,
    seed: 1337,
    options: {
      hitstop: true,
      shake: true,
      flash: true
    }
  };
}

export function setFeelStateOptions(fs, opts = {}) {
  if (!fs || !opts || typeof opts !== 'object') return;
  if (!fs.options) fs.options = { hitstop: true, shake: true, flash: true };
  if (typeof opts.hitstop === 'boolean') {
    fs.options.hitstop = opts.hitstop;
    if (!opts.hitstop) {
      fs.hitstopMs = 0;
      fs.slowmoMs = 0;
      fs.slowmoTotalMs = 0;
    }
  }
  if (typeof opts.shake === 'boolean') {
    fs.options.shake = opts.shake;
    if (!opts.shake) {
      fs.trauma = 0;
      fs.zoom.x = 1;
      fs.zoom.v = 0;
    }
  }
  if (typeof opts.flash === 'boolean') {
    fs.options.flash = opts.flash;
    if (!opts.flash) {
      fs.flash = 0;
    }
  }
}

export function addTrauma(fs, amount) {
  if (!fs || !fs.options?.shake) return 0;
  const a = Number(amount) || 0;
  fs.trauma = Math.max(0, Math.min(1, (fs.trauma || 0) + a));
  return fs.trauma;
}

export function triggerHitstop(fs, ms, slowmoMs = FEEL_TUNING.hitstop.slowmoMs) {
  if (!fs || !fs.options?.hitstop) return 0;
  const clamped = Math.max(0, Math.min(FEEL_TUNING.hitstop.maxMs, Number(ms) || 0));
  if (clamped <= 0) return fs.hitstopMs || 0;
  fs.hitstopMs = Math.max(fs.hitstopMs || 0, clamped);
  const sMs = Math.max(0, Number(slowmoMs) || 0);
  if (sMs > 0) {
    fs.slowmoMs = Math.max(fs.slowmoMs || 0, sMs);
    fs.slowmoTotalMs = Math.max(fs.slowmoTotalMs || 0, fs.slowmoMs);
  }
  return fs.hitstopMs;
}

export function triggerFlash(fs, alpha) {
  if (!fs || !fs.options?.flash) return 0;
  const clamped = Math.max(0, Math.min(1, Number(alpha) || 0));
  fs.flash = Math.max(fs.flash || 0, clamped);
  return fs.flash;
}

export function kickZoom(fs, amount) {
  if (!fs || !fs.options?.shake) return 1;
  const amt = Number(amount) || 0;
  fs.zoom.x = 1 + amt;
  return fs.zoom.x;
}

export function isHitstopActive(fs) {
  return Boolean(fs && fs.hitstopMs > 0);
}

/**
 * Avanza un paso de cámara, trauma, hitstop y destello sobre dt real.
 * @param {ReturnType<typeof createFeelState>} fs
 * @param {number} realDtSec
 * @param {{ reducedMotion?: boolean }} [opts]
 */
export function stepFeel(fs, realDtSec, { reducedMotion = false } = {}) {
  const dt = Math.max(0, Math.min(0.1, Number(realDtSec) || 0));
  if (!fs) {
    return {
      timeScale: 1,
      simDtSec: dt,
      shakeX: 0,
      shakeY: 0,
      shakeAngle: 0,
      zoom: 1,
      flashAlpha: 0,
      hitstopEnded: false
    };
  }

  const dtMs = dt * 1000;
  fs.time += dt;

  // Trauma, flash y zoom decaen siempre sobre tiempo real
  fs.trauma = Math.max(0, (fs.trauma || 0) - FEEL_TUNING.trauma.decayPerSec * dt);
  fs.flash = Math.max(0, (fs.flash || 0) - FEEL_TUNING.flash.decayPerSec * dt);
  const zoomVal = stepSpring(
    fs.zoom,
    1,
    dt,
    FEEL_TUNING.zoom.stiffness,
    FEEL_TUNING.zoom.damping
  );

  const wasHitstop = fs.hitstopMs > 0;
  let hitstopEnded = false;
  let timeScale = 1;

  if (reducedMotion || !fs.options?.hitstop) {
    if (wasHitstop) {
      fs.hitstopMs = 0;
      fs.slowmoMs = 0;
      fs.slowmoTotalMs = 0;
      hitstopEnded = true;
    }
    timeScale = 1;
  } else if (wasHitstop) {
    fs.hitstopMs = Math.max(0, fs.hitstopMs - dtMs);
    if (fs.hitstopMs <= 0) {
      hitstopEnded = true;
      timeScale = fs.slowmoMs > 0 ? FEEL_TUNING.hitstop.slowmoScale : 1;
    } else {
      timeScale = 0;
    }
  } else if (fs.slowmoMs > 0) {
    const total = Math.max(1, fs.slowmoTotalMs || FEEL_TUNING.hitstop.slowmoMs);
    const elapsedRatio = Math.max(0, Math.min(1, 1 - fs.slowmoMs / total));
    const easeOutCubic = 1 - Math.pow(1 - elapsedRatio, 3);
    timeScale =
      FEEL_TUNING.hitstop.slowmoScale +
      (1 - FEEL_TUNING.hitstop.slowmoScale) * easeOutCubic;
    fs.slowmoMs = Math.max(0, fs.slowmoMs - dtMs);
    if (fs.slowmoMs <= 0) {
      fs.slowmoTotalMs = 0;
    }
  }

  let shakeX = 0;
  let shakeY = 0;
  let shakeAngle = 0;
  let zoom = 1;

  if (!reducedMotion && fs.options?.shake) {
    const shakeSq = fs.trauma * fs.trauma;
    const tNoise = fs.time * FEEL_TUNING.trauma.frequencyHz;
    shakeX = smoothNoise1D(fs.seed, tNoise) * FEEL_TUNING.trauma.maxOffsetPx * shakeSq;
    shakeY = smoothNoise1D(fs.seed + 17, tNoise) * FEEL_TUNING.trauma.maxOffsetPx * shakeSq;
    shakeAngle = smoothNoise1D(fs.seed + 53, tNoise) * FEEL_TUNING.trauma.maxAngleRad * shakeSq;
    zoom = zoomVal;
  }

  let flashAlpha = fs.options?.flash ? fs.flash : 0;
  if (reducedMotion) {
    flashAlpha = Math.min(flashAlpha, FEEL_TUNING.flash.reducedMotionCap);
  }

  return {
    timeScale,
    simDtSec: dt * timeScale,
    shakeX,
    shakeY,
    shakeAngle,
    zoom,
    flashAlpha,
    hitstopEnded
  };
}

/**
 * Crea una simulación de superficie líquida 1D de N columnas acopladas por resortes.
 * @param {number} [n=FEEL_TUNING.surface.columns]
 */
export function createSurface(n = FEEL_TUNING.surface.columns) {
  const count = Math.max(2, Math.trunc(Number(n) || FEEL_TUNING.surface.columns));
  return {
    n: count,
    h: new Float32Array(count),
    v: new Float32Array(count),
    acc: 0,
    _leftD: new Float32Array(count),
    _rightD: new Float32Array(count)
  };
}

export function disturbSurface(s, x01, impulse) {
  if (!s || s.n <= 0) return;
  const clampedX = Math.max(0, Math.min(1, Number(x01) || 0));
  const idx = Math.max(0, Math.min(s.n - 1, Math.round(clampedX * (s.n - 1))));
  const imp = Number(impulse) || 0;
  s.v[idx] += imp;
  if (idx - 1 >= 0) s.v[idx - 1] += imp * 0.5;
  if (idx + 1 < s.n) s.v[idx + 1] += imp * 0.5;
}

export function stepSurface(s, dtSec) {
  if (!s || s.n <= 0) return;
  const dt = Math.max(0, Math.min(0.1, Number(dtSec) || 0));
  if (dt === 0) return;
  s.acc += dt * 60;
  const ticks = Math.min(6, Math.floor(s.acc));
  if (ticks <= 0) return;
  s.acc -= ticks;

  const { tension, damping, spread, maxHeightPx } = FEEL_TUNING.surface;
  const { n, h, v, _leftD: leftD, _rightD: rightD } = s;

  for (let t = 0; t < ticks; t++) {
    for (let i = 0; i < n; i++) {
      const accel = -tension * h[i] - damping * v[i];
      v[i] += accel;
      h[i] += v[i];
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        if (i > 0) {
          leftD[i] = spread * (h[i] - h[i - 1]);
          v[i - 1] += leftD[i];
        } else {
          leftD[i] = 0;
        }
        if (i < n - 1) {
          rightD[i] = spread * (h[i] - h[i + 1]);
          v[i + 1] += rightD[i];
        } else {
          rightD[i] = 0;
        }
      }
      for (let i = 0; i < n; i++) {
        if (i > 0) h[i - 1] += leftD[i];
        if (i < n - 1) h[i + 1] += rightD[i];
      }
    }
    for (let i = 0; i < n; i++) {
      if (h[i] > maxHeightPx) {
        h[i] = maxHeightPx;
        v[i] *= 0.5;
      } else if (h[i] < -maxHeightPx) {
        h[i] = -maxHeightPx;
        v[i] *= 0.5;
      }
    }
  }
}

export function sampleSurface(s, x01) {
  if (!s || s.n <= 0) return 0;
  const clampedX = Math.max(0, Math.min(1, Number(x01) || 0));
  const pos = clampedX * (s.n - 1);
  const i0 = Math.floor(pos);
  const i1 = Math.min(s.n - 1, i0 + 1);
  const f = pos - i0;
  return s.h[i0] * (1 - f) + s.h[i1] * f;
}

/**
 * Crea un búfer de entrada con ventana temporal en milisegundos.
 * @param {number} [windowMs=FEEL_TUNING.inputBuffer.windowMs]
 */
export function createInputBuffer(windowMs = FEEL_TUNING.inputBuffer.windowMs) {
  return {
    windowMs: Math.max(0, Number(windowMs) || FEEL_TUNING.inputBuffer.windowMs),
    queue: []
  };
}

export function pushBufferedInput(buf, entry, nowMs) {
  if (!buf) return;
  buf.queue.push({
    entry,
    timeMs: Number(nowMs) || 0
  });
}

export function drainBufferedInputs(buf, nowMs) {
  if (!buf || !Array.isArray(buf.queue) || buf.queue.length === 0) {
    if (buf && Array.isArray(buf.queue)) buf.queue.length = 0;
    return [];
  }
  const now = Number(nowMs) || 0;
  const valid = [];
  for (let i = 0; i < buf.queue.length; i++) {
    const item = buf.queue[i];
    const age = now - item.timeMs;
    if (age >= 0 && age <= buf.windowMs) {
      valid.push(item.entry);
    }
  }
  buf.queue.length = 0;
  return valid;
}

const SOUND_BASE_TABLE = [
  [1.0, 0.0],
  [1.035, -0.8],
  [0.97, -0.4],
  [1.06, -1.2],
  [0.955, -0.6],
  [1.02, -0.2],
  [0.985, -1.0],
  [1.045, -0.5]
];

const SOUND_TYPE_VARIANCE = {
  click: 0.4,
  tab: 0.4,
  dose: 0.5,
  dial: 0.6,
  typewriter: 0.8,
  drop: 1.0,
  pour: 1.0,
  solid: 1.0,
  clink: 0.8,
  fizz: 0.7,
  fizz_violent: 0.7,
  explosion: 0.5,
  restore: 0.0,
  synth: 0.0,
  correct: 0.0,
  victory: 0.0,
  fanfare: 0.0
};

/**
 * Calcula variación cíclica determinista de tono (playbackRate) y ganancia lineal.
 * @param {string} type
 * @param {number} index
 * @returns {{ rate: number, gain: number }}
 */
export function getSoundVariation(type, index) {
  const slot = Math.abs(Math.trunc(Number(index) || 0)) % SOUND_BASE_TABLE.length;
  const [baseRate, baseDb] = SOUND_BASE_TABLE[slot];
  const variance = Object.prototype.hasOwnProperty.call(SOUND_TYPE_VARIANCE, type)
    ? SOUND_TYPE_VARIANCE[type]
    : 0.6;
  const rate = 1 + (baseRate - 1) * variance;
  const gain = Math.pow(10, (baseDb * variance) / 20);
  return { rate, gain };
}

/**
 * Clasifica la intensidad física/térmica de una reacción química para retroalimentación 3C/VFX/Audio.
 * @param {object} evalResult
 * @param {string} outcomeType
 * @param {object} visualEvents
 * @returns {'explosion'|'violent'|'exothermic'|'endothermic'|'mild'}
 */
export function classifyReactionIntensity(evalResult, outcomeType, visualEvents) {
  if (outcomeType === 'explosion' || evalResult?.execution?.explosion) {
    return 'explosion';
  }
  const deltaH = evalResult?.thermo?.deltaHkJ;
  const hasDeltaH = typeof deltaH === 'number' && !Number.isNaN(deltaH);
  if (evalResult?.execution?.specialEffect === 'thermite' || (hasDeltaH && Math.abs(deltaH) >= 200)) {
    return 'violent';
  }
  if (visualEvents?.thermal?.type === 'exothermic' || (hasDeltaH && deltaH < 0)) {
    return 'exothermic';
  }
  if (visualEvents?.thermal?.type === 'endothermic' || (hasDeltaH && deltaH > 0)) {
    return 'endothermic';
  }
  return 'mild';
}

export function getFeedbackForLevel(level) {
  return FEEL_TUNING.levels[level] || FEEL_TUNING.levels.mild;
}

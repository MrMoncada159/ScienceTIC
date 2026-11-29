/**
 * ScienceTIC 2.5D — Capa DOM de Retroalimentación Táctil (UI Juice & Haptics)
 * Vive fuera de #app (montada en document.body) para sobrevivir a los re-renderizados.
 */

const HAPTIC_PATTERNS = {
  tap: 8,
  tick: 4,
  detent: 12,
  dose: 12,
  pour: 5,
  reaction: [20],
  explosion: [40, 30, 90],
  restore: [10, 40, 10]
};

const FLOAT_OFFSETS_X = [-95, 85, -75, 95, -85, 75];
let floatCursor = 0;
let juiceEnabled = true;
let hapticsEnabled = true;

function isReducedMotionActive() {
  if (typeof document === 'undefined') return false;
  if (document.documentElement?.getAttribute('data-reduced-motion') === 'true') {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }
  return false;
}

export function setJuiceOptions({ enabled, haptics } = {}) {
  if (typeof enabled === 'boolean') {
    juiceEnabled = enabled;
  }
  if (typeof haptics === 'boolean') {
    hapticsEnabled = haptics;
  }
}

export function ensureJuiceLayer() {
  if (typeof document === 'undefined' || !document.body) return null;
  let layer = document.getElementById('juice-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'juice-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }
  return layer;
}

/**
 * Muestra texto flotante estilizado sobre el recipiente activo sin afectar layout.
 * @param {string} text
 * @param {{ color?: string, size?: number, kind?: string, anchor?: string }} [opts]
 */
export function floatText(text, { color = '#FFEE00', size = 18, kind = 'info', anchor = 'beaker' } = {}) {
  if (!juiceEnabled || typeof document === 'undefined' || !text) return null;
  const canvas = document.getElementById('labCanvas');
  if (!canvas || anchor !== 'beaker') return null;

  const rect = canvas.getBoundingClientRect();
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;

  const layer = ensureJuiceLayer();
  if (!layer) return null;

  const activeFloats = layer.querySelectorAll('.juice-float');
  if (activeFloats.length >= 8) {
    activeFloats[0].remove();
  }

  const offsetX = FLOAT_OFFSETS_X[floatCursor % FLOAT_OFFSETS_X.length];
  floatCursor += 1;
  const x = rect.left + rect.width * 0.5 + offsetX;
  const y = rect.top + rect.height * 0.10;

  const el = document.createElement('span');
  el.className = 'juice-float';
  el.textContent = String(text);
  el.setAttribute('data-kind', String(kind));
  el.style.left = `${Math.round(x)}px`;
  el.style.top = `${Math.round(y)}px`;
  el.style.color = color;
  el.style.fontSize = `${size}px`;
  el.style.transform = 'translate(-50%, -50%)';
  layer.appendChild(el);

  if (isReducedMotionActive() || typeof el.animate !== 'function') {
    setTimeout(() => {
      if (el.isConnected) el.remove();
    }, 700);
    return el;
  }

  try {
    const anim = el.animate(
      [
        { opacity: 0, transform: 'translate(-50%, -50%) scale(0.6)', offset: 0 },
        { opacity: 1, transform: 'translate(-50%, -65%) scale(1.18)', offset: 0.15 },
        { opacity: 1, transform: 'translate(-50%, -80%) scale(1)', offset: 0.3 },
        { opacity: 0, transform: 'translate(-50%, -160%) scale(0.95)', offset: 1 }
      ],
      {
        duration: 900,
        easing: 'cubic-bezier(.2,.8,.2,1)',
        fill: 'forwards'
      }
    );
    anim.onfinish = () => {
      if (el.isConnected) el.remove();
    };
  } catch {
    setTimeout(() => {
      if (el.isConnected) el.remove();
    }, 900);
  }

  setTimeout(() => {
    if (el.isConnected) el.remove();
  }, 1000);

  return el;
}

/**
 * Destello radial de pantalla completa para impactos de alta intensidad.
 */
export function flashViewport(color = '#FFEE00', alpha = 0.35, ms = 160) {
  if (!juiceEnabled || typeof document === 'undefined' || isReducedMotionActive()) return null;
  const layer = ensureJuiceLayer();
  if (!layer) return null;

  const el = document.createElement('div');
  el.className = 'juice-flash';
  el.style.background = `radial-gradient(circle at 50% 45%, ${color} 0%, transparent 72%)`;
  el.style.opacity = String(Math.max(0, Math.min(1, Number(alpha) || 0.35)));
  layer.appendChild(el);

  const dur = Math.max(40, Number(ms) || 160);
  if (typeof el.animate === 'function') {
    try {
      const anim = el.animate(
        [
          { opacity: Math.max(0, Math.min(1, Number(alpha) || 0.35)) },
          { opacity: 0 }
        ],
        { duration: dur, easing: 'ease-out', fill: 'forwards' }
      );
      anim.onfinish = () => {
        if (el.isConnected) el.remove();
      };
    } catch {
      setTimeout(() => {
        if (el.isConnected) el.remove();
      }, dur);
    }
  }

  setTimeout(() => {
    if (el.isConnected) el.remove();
  }, dur + 40);

  return el;
}

/**
 * Dispara retroalimentación háptica por patrón nominal si el dispositivo lo soporta.
 */
export function haptic(name) {
  if (!hapticsEnabled || typeof navigator === 'undefined' || isReducedMotionActive()) return false;
  if (typeof navigator.vibrate !== 'function') return false;
  const pattern = HAPTIC_PATTERNS[name];
  if (pattern === undefined) return false;
  try {
    return Boolean(navigator.vibrate(pattern));
  } catch {
    return false;
  }
}

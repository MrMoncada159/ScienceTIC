/**
 * ScienceTIC — Interactive 2.5D Lab Beaker Canvas Renderer
 * Capa: Visuales 2.5D e Interactividad Dinámica (Fase C + AAA Game Feel)
 *
 * Renderiza en un <canvas id="labCanvas"> de alto rendimiento:
 * - Plano 1: Skybox Arcade (#12092B) + Estrellas centelleantes + Malla synthwave (#1F1147) con overscan de cámara.
 * - Plano 3: Soporte de hierro, trípode y mechero Bunsen (#1C1B18 / #F4EFE6).
 * - Cámara física con trauma², ruido determinista, hitstop acotado (<=120 ms), slow-mo y aberración cromática.
 * - Superficie líquida elástica de 40 columnas acopladas por resorte + nivel con rebote + squash & stretch del vaso.
 * - Gotas en chorro escalonado con smear de velocidad, impacto con salpicadura y onda superficial.
 * - Chispas aditivas con estela y fragmentos de vidrio en explosiones.
 */

import { scheduleBeakerRestore } from '../lab/beakerRestore.js';
import { playLabSound } from '../lab/soundEffects.js';
import {
  getSubstancePhysicsProfile,
  computeLiquidLayers,
  computeBuoyancyTargetY
} from '../chemistry/vesselPhysics.js';
import {
  getSolubilityLimitGPer100Ml,
  getSoluteSolubilityProfile,
  normalizeSolubilityId
} from '../chemistry/solubilityEngine.js';
import {
  FEEL_TUNING,
  createFeelState,
  setFeelStateOptions,
  addTrauma,
  triggerHitstop,
  triggerFlash,
  kickZoom,
  isHitstopActive,
  stepFeel,
  createSpring,
  stepSpring,
  createSurface,
  disturbSurface,
  stepSurface,
  sampleSurface,
  classifyReactionIntensity,
  getFeedbackForLevel
} from './gameFeel.js';

let activeAnimationId = null;
let currentCanvas = null;
let currentCtx = null;
let particles = [];
let onExplosionRestoreCallback = null;
let onHitstopEnd = null;
let resizeObserver = null;
let resizeRafId = null;

const feel = createFeelState();
const surface = createSurface(FEEL_TUNING.surface.columns);
const levelSpring = createSpring(0);
const beakerSpring = createSpring(1);
const carouselSpring = createSpring(1);
let lastCarouselSlot = 1;
let benchVesselHitboxes = [];

let fizzTimer = 0;
let fizzColumnCursor = 0;
let cachedFlagsAt = 0;
let cachedReducedMotion = false;
let cachedLowQuality = false;
let cachedAberration = true;

function refreshDisplayFlags(nowMs) {
  if (nowMs - cachedFlagsAt < 500) return;
  cachedFlagsAt = nowMs;
  if (typeof document !== 'undefined') {
    const html = document.documentElement;
    const attrReduced = html?.getAttribute('data-reduced-motion') === 'true';
    const mediaReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cachedReducedMotion = Boolean(attrReduced || mediaReduced);
    cachedLowQuality = html?.getAttribute('data-visual-quality') === 'low';
    cachedAberration = html?.getAttribute('data-aberration') !== 'off';
  }
}

function pushParticle(p) {
  const maxCap = cachedLowQuality
    ? FEEL_TUNING.particles.maxLow
    : FEEL_TUNING.particles.maxHigh;
  if (particles.length >= maxCap) {
    particles.splice(0, particles.length - maxCap + 1);
  }
  particles.push(p);
}

export function setOnExplosionRestoreCallback(cb) {
  onExplosionRestoreCallback = typeof cb === 'function' ? cb : null;
}

export function setOnHitstopEnd(cb) {
  onHitstopEnd = typeof cb === 'function' ? cb : null;
}

export function isCanvasHitstopActive() {
  return isHitstopActive(feel);
}

export function setCanvasFeelOptions(opts = {}) {
  setFeelStateOptions(feel, opts);
}

export function getFeelSnapshot() {
  return {
    trauma: feel.trauma,
    hitstopMs: feel.hitstopMs,
    slowmoMs: feel.slowmoMs,
    flash: feel.flash,
    zoom: feel.zoom.x,
    liquidFill: levelSpring.x,
    beakerScaleY: beakerSpring.x,
    particleCount: particles.length,
    options: { ...feel.options }
  };
}

/**
 * Aplica un impulso cinemático (trauma, hitstop, flash, zoom, squash) según la intensidad.
 * @param {'explosion'|'violent'|'exothermic'|'endothermic'|'mild'} level
 */
export function applyFeelImpulse(level) {
  const cfg = getFeedbackForLevel(level);
  if (cfg.trauma > 0) {
    addTrauma(feel, cfg.trauma);
  }
  if (cfg.hitstopMs > 0) {
    triggerHitstop(feel, cfg.hitstopMs);
  }
  if (cfg.flash > 0) {
    triggerFlash(feel, cfg.flash);
  }
  if (cfg.zoom > 0) {
    kickZoom(feel, cfg.zoom);
  }
  if (level === 'violent') {
    beakerSpring.v -= 1.4;
    disturbSurface(surface, 0.5, 4.5);
  } else if (level === 'exothermic') {
    beakerSpring.v -= 0.6;
    disturbSurface(surface, 0.5, 2.2);
  }
}

export function getBeakerGeometry(w, h) {
  const beakerW = Math.min(168, w * 0.32);
  const beakerH = Math.min(204, h * 0.54);
  const bx = (w - beakerW) / 2;
  const by = Math.max(22, h * 0.115);
  const bottomY = by + beakerH;
  return { beakerW, beakerH, bx, by, bottomY };
}

export function getClickedBenchVesselId(canvas, clientX, clientY) {
  if (!canvas || !benchVesselHitboxes.length) return null;
  const rect = canvas.getBoundingClientRect();
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;
  const dims = getCanvasLogicalDimensions();
  const lx = ((clientX - rect.left) / rect.width) * dims.w;
  const ly = ((clientY - rect.top) / rect.height) * dims.h;
  for (const box of benchVesselHitboxes) {
    if (lx >= box.x && lx <= box.x + box.w && ly >= box.y && ly <= box.y + box.h) {
      return box.vesselId;
    }
  }
  return null;
}

function getVesselSlotIndex(vesselIdOrType) {
  const key = String(vesselIdOrType || '').toLowerCase();
  if (key.includes('erlenmeyer')) return 0;
  if (key.includes('test_tube') || key.includes('tubo')) return 2;
  return 1;
}

// Estado interactivo del lienzo 2.5D
const canvasState = {
  temperature: 25.0,
  vesselTemperature: 20.0,
  targetTemperature: 25.0,
  burnerActive: false,
  stirrerActive: false,
  flameTestActive: false,
  activeFlameColor: null,
  activeFlameName: null,
  beakerCracked: false,
  vesselDamageLevel: 0, // 0 = intacto, 1 = fisurado (reacción fuerte), 2 = destruido/estallado
  replaceBannerUntil: 0,
  clockSpeed: 1.0,
  liveClockSeconds: 0,
  totalVolume: 0,
  totalSolidMass: 0,
  totalSolidVolume: 0,
  totalOccupiedVolume: 0,
  totalGasVolume: 0,
  vesselInstanceNumber: 1,
  mixingLevel: 0,
  solidDissolveFactor: 0,
  dissolveProgressById: {},
  solubilitySnapshot: null,
  hasIndicatorTintLock: false,
  glassEtched: false,
  newVesselDropOffsetY: 0,
  physGrains: [],
  liquidColor: { r: 138, g: 184, b: 206, a: 0.15 },
  targetLiquidColor: { r: 138, g: 184, b: 206, a: 0.15 },
  wavePhase: 0,
  waveAmp: 1.0,
  contents: [],
  precipitates: [],
  surfaceDarters: [],
  activeGas: null,
  columnEffect: null,
  activeVesselId: 'beaker_250',
  activeVesselType: 'beaker',
  allVessels: []
};

export function parseCssColorToRgba(colorInput, defaultAlpha = 0.42) {
  if (!colorInput) return { r: 138, g: 184, b: 206, a: 0.15 };
  if (typeof colorInput === 'object' && typeof colorInput.r === 'number') {
    return colorInput;
  }
  const str = String(colorInput).trim();
  const rgbaMatch = str.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (rgbaMatch) {
    return {
      r: Number(rgbaMatch[1]),
      g: Number(rgbaMatch[2]),
      b: Number(rgbaMatch[3]),
      a: rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : defaultAlpha
    };
  }
  const hexMatch = str.replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(hexMatch)) {
    return {
      r: parseInt(hexMatch.slice(0, 2), 16),
      g: parseInt(hexMatch.slice(2, 4), 16),
      b: parseInt(hexMatch.slice(4, 6), 16),
      a: str.toUpperCase() === '#8AB8CE' ? 0.15 : defaultAlpha
    };
  }
  if (/^[0-9a-fA-F]{3}$/.test(hexMatch)) {
    return {
      r: parseInt(hexMatch[0] + hexMatch[0], 16),
      g: parseInt(hexMatch[1] + hexMatch[1], 16),
      b: parseInt(hexMatch[2] + hexMatch[2], 16),
      a: defaultAlpha
    };
  }
  return { r: 138, g: 184, b: 206, a: 0.15 };
}

export function getCanvasLabState() {
  return canvasState;
}

function getCanvasLogicalDimensions() {
  if (!currentCanvas) return { w: 600, h: 380 };
  const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
  return {
    w: (currentCanvas.width / dpr) || 600,
    h: (currentCanvas.height / dpr) || 380
  };
}

function syncPhysicalGrains() {
  const solids = (canvasState.contents || []).filter((c) => c.state === 'solido');
  if (solids.length === 0) {
    canvasState.physGrains = [];
    return;
  }
  const grains = [];
  solids.forEach((s, sIdx) => {
    const prof = s.physics || getSubstancePhysicsProfile(s);
    const amount = Number(s.massG ?? s.amount) || 5;
    const count = Math.min(18, Math.max(4, Math.round(amount * 0.45)));
    for (let g = 0; g < count; g++) {
      const seed = (sIdx + 1) * 97 + g * 31;
      const hash01 = (n) => {
        const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
        return x - Math.floor(x);
      };
      grains.push({
        id: prof.id,
        rawId: String(s.id || prof.id || ''),
        normalizedId: normalizeSolubilityId(s.id || prof.id || ''),
        color: s.color || '#D4C4A8',
        massG: Number(s.massG ?? s.amount) || 5,
        density: prof.density,
        floatsInWater: prof.floatsInWater,
        magnetic: prof.magnetic,
        solubleWater: prof.solubleWater,
        meltingPointC: prof.meltingPointC,
        style: prof.grainStyle || 'powder',
        xNorm: 0.14 + hash01(1) * 0.72,
        yNorm: 0.75 + hash01(2) * 0.22,
        orbitPhase: hash01(3) * Math.PI * 2,
        orbitRadius: 0.14 + hash01(4) * 0.30,
        size: prof.grainStyle === 'metal_chunk' ? 3.8 + hash01(5) * 2.6 : (prof.grainStyle === 'crystal' ? 2.8 + hash01(5) * 1.8 : 2.1 + hash01(5) * 1.2)
      });
    }
  });
  canvasState.physGrains = grains;
}

export function clearCanvasVesselParticles() {
  particles = [];
  canvasState.physGrains = [];
  canvasState.precipitates = [];
  canvasState.surfaceDarters = [];
  canvasState.columnEffect = null;
  canvasState.activeGas = null;
  canvasState.dissolveProgressById = {};
  canvasState.solidDissolveFactor = 0;
  canvasState.mixingLevel = 0;
  canvasState.solubilitySnapshot = null;
  canvasState.hasIndicatorTintLock = false;
  canvasState.glassEtched = false;
  canvasState.totalVolume = 0;
  canvasState.totalSolidMass = 0;
  canvasState.totalSolidVolume = 0;
  canvasState.totalOccupiedVolume = 0;
  canvasState.totalGasVolume = 0;
  canvasState.liquidColor = { r: 138, g: 184, b: 206, a: 0.15 };
  canvasState.targetLiquidColor = { r: 138, g: 184, b: 206, a: 0.15 };
  levelSpring.x = 0;
  levelSpring.v = 0;
  surface.h.fill(0);
  surface.v.fill(0);
  surface.acc = 0;
}

export function updateCanvasLabState(patch = {}) {
  const normalized = { ...patch };
  const shouldClearParticles = Boolean(normalized.clearParticles);
  delete normalized.clearParticles;
  if (normalized.targetLiquidColor) {
    normalized.targetLiquidColor = parseCssColorToRgba(normalized.targetLiquidColor);
  }
  if (normalized.liquidColor) {
    normalized.liquidColor = parseCssColorToRgba(normalized.liquidColor);
  }
  const prevContentsMap = new Map(
    (canvasState.contents || []).map((c) => [String(c.id), Number(c.massG ?? c.amount) || 0])
  );
  const prevContentsSig = (canvasState.contents || []).map((c) => `${c.id}:${c.amount}`).join('|');
  const prevSlot = lastCarouselSlot;
  Object.assign(canvasState, normalized);
  if (normalized.beakerCracked === false) {
    canvasState.vesselDamageLevel = 0;
    canvasState.glassEtched = false;
  }
  if (normalized.contents) {
    const nextContentsSig = (canvasState.contents || []).map((c) => `${c.id}:${c.amount}`).join('|');
    if ((canvasState.contents || []).length === 0) {
      if (prevContentsSig !== '' || shouldClearParticles) {
        clearCanvasVesselParticles();
      } else {
        canvasState.physGrains = [];
        canvasState.precipitates = [];
        canvasState.surfaceDarters = [];
        canvasState.columnEffect = null;
        canvasState.activeGas = null;
        canvasState.dissolveProgressById = {};
        canvasState.solidDissolveFactor = 0;
        canvasState.mixingLevel = 0;
        canvasState.glassEtched = false;
      }
    } else if (nextContentsSig !== prevContentsSig) {
      const nextDissolve = {};
      for (const c of canvasState.contents || []) {
        if (c.state !== 'solido') continue;
        const oldMass = prevContentsMap.get(String(c.id)) || 0;
        const newMass = Number(c.massG ?? c.amount) || 0;
        const prevProg = canvasState.dissolveProgressById?.[c.id] || 0;
        if (oldMass > 0 && newMass > oldMass) {
          nextDissolve[c.id] = prevProg * (oldMass / newMass);
        } else if (oldMass > 0) {
          nextDissolve[c.id] = prevProg;
        } else {
          nextDissolve[c.id] = 0;
        }
      }
      canvasState.dissolveProgressById = nextDissolve;
      canvasState.mixingLevel = canvasState.stirrerActive ? Math.max(0.35, canvasState.mixingLevel || 0) : 0;
      syncPhysicalGrains();
    }
  } else if (shouldClearParticles) {
    clearCanvasVesselParticles();
  }
  const nextSlot = getVesselSlotIndex(canvasState.activeVesselId || canvasState.activeVesselType);
  if (nextSlot !== prevSlot) {
    // Escala suavemente el impulso de transición y rebote en la mesa giratoria
    let delta = nextSlot - prevSlot;
    if (delta === 2) delta = -1;
    else if (delta === -2) delta = 1;
    carouselSpring.x -= delta;
    carouselSpring.v += delta * 3.4;
    beakerSpring.v -= 0.7;
    lastCarouselSlot = nextSlot;
  }
}

/**
 * Añade partículas de vertido escalonadas en chorro al dosificar una sustancia.
 */
export function spawnPourParticles(chem, amount, w, bx, beakerW) {
  let targetBx = bx ?? 190;
  let targetBy = 50;
  let targetBeakerW = beakerW ?? 220;

  if (currentCanvas) {
    const dims = getCanvasLogicalDimensions();
    const geom = getBeakerGeometry(dims.w, dims.h);
    targetBx = geom.bx;
    targetBy = geom.by;
    targetBeakerW = geom.beakerW;
  }

  const profile = getSubstancePhysicsProfile(chem);
  const phase = chem.state || chem.referenceState || chem.presentations?.[0]?.physicalPhase || '';
  const isGas = phase === 'gas' || phase === 'gas_cylinder' || profile.phase === 'gas';
  const isLiquid = !isGas && (
    phase === 'liquido' ||
    phase === 'liquid' ||
    phase === 'aqueous' ||
    phase === 'liquid_aqueous' ||
    phase === 'pure_liquid' ||
    profile.phase === 'liquid' ||
    chem.presentations?.[0]?.defaultUnit === 'mL'
  );
  const color = chem.aqColor || chem.color || chem.colorHex || '#8AB8CE';
  const count = Math.min(26, Math.max(6, Math.floor((Number(amount) || 5) * 0.7)));
  const spawnX = targetBx + targetBeakerW * 0.5 + (Math.random() - 0.5) * 14;
  const spawnY = isGas ? targetBy + 35 : targetBy - 12;

  for (let i = 0; i < count; i++) {
    if (isGas) {
      pushParticle({
        type: 'gas_puff',
        x: spawnX + (Math.random() - 0.5) * 26,
        y: spawnY + (Math.random() - 0.5) * 22,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -0.4 * (profile.buoyancy >= 0 ? 1.5 : -0.6) + (Math.random() - 0.5) * 0.9,
        size: 10 + Math.random() * 14,
        color,
        delay: i * 0.6,
        life: 85
      });
    } else {
      pushParticle({
        type: isLiquid ? 'liquid_drop' : 'solid_drop',
        x: spawnX + (Math.random() - 0.5) * 14,
        y: spawnY + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 1.1,
        vy: isLiquid ? (2.2 + Math.random() * 2.0) : (2.6 + Math.random() * 2.4),
        size: isLiquid ? 2.2 + Math.random() * 1.8 : (profile.grainStyle === 'metal_chunk' ? 3.5 + Math.random() * 2.0 : 2.4 + Math.random() * 1.6),
        color,
        density: profile.density,
        viscosity: profile.viscosity,
        floatsInWater: profile.floatsInWater,
        grainStyle: profile.grainStyle,
        delay: isLiquid ? i * 1.0 : i * 0.45,
        life: 110
      });
    }
  }

  // Detección de metales alcalinos en agua (Na, K, Li): crear darter superficial efervescente
  const subId = String(chem.id || '').toLowerCase();
  const subName = String(chem.name || chem.names?.es || '').toLowerCase();
  if (['na', 'k', 'li'].includes(subId) || ['sodio', 'potasio', 'litio'].includes(subName)) {
    const dColor = subId === 'k' ? '#B388FF' : (subId === 'li' ? '#FF1744' : '#FFEE00');
    canvasState.surfaceDarters.push({
      x: 0.4 + (Math.random() - 0.5) * 0.2,
      vx: (Math.random() > 0.5 ? 1 : -1) * (0.014 + Math.random() * 0.012),
      radius: 4.5,
      color: dColor,
      timer: 260
    });
  }
}

/**
 * Emite una chispa eléctrica visible sobre la boca e interior del recipiente actual.
 */
export function triggerSparkVisualEffect() {
  if (!currentCanvas) return;
  const { w, h } = getCanvasLogicalDimensions();
  const { beakerW, bx, by, bottomY } = getBeakerGeometry(w, h);
  const cx = bx + beakerW * 0.5;
  const sparkY = Math.max(by + 18, bottomY - Math.max(26, (levelSpring.x || 0) * 120));

  addTrauma(feel, 0.14);
  for (let i = 0; i < 18; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.8 + Math.random() * 4.2;
    pushParticle({
      type: 'spark',
      x: cx + (Math.random() - 0.5) * 16,
      y: sparkY + (Math.random() - 0.5) * 12,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      size: 2.6 + Math.random() * 2.2,
      color: i % 2 === 0 ? '#00F0FF' : '#FFEE00',
      life: 32
    });
  }
  pushParticle({
    type: 'comic_tag',
    x: cx,
    y: Math.max(24, by + 6),
    vy: -0.3,
    text: '⚡ ¡CHISPA!',
    bg: '#00F0FF',
    fg: '#1C1B18',
    life: 44
  });
}

/**
 * Dispara efectos visuales específicos según la reacción evaluada:
 * - Precipitado: lluvia cristalina dorada (PbI2) o velo coloidal (AgCl, BaSO4).
 * - Gases: efervescencia y humos coloreados (NO2 pardo, Cl2 verde, I2 violeta).
 * - Térmico: chispas, flash, cámara y resplandor exotérmico.
 */
export function triggerReactionVisualEffect(events, outcomeType, evalResult) {
  if (!currentCanvas) return;
  const { w, h } = getCanvasLogicalDimensions();
  const { beakerW, beakerH, bx, by, bottomY } = getBeakerGeometry(w, h);

  if (evalResult?.execution?.liquidColorOverride) {
    canvasState.targetLiquidColor = parseCssColorToRgba(evalResult.execution.liquidColorOverride, 0.55);
  }

  const specialEffect = evalResult?.execution?.specialEffect || null;
  if (specialEffect === 'faraoh_snake' || specialEffect === 'black_snake') {
    canvasState.columnEffect = {
      type: 'faraoh_snake',
      heightRatio: 0.08,
      targetHeightRatio: 0.84
    };
  } else if (specialEffect === 'thermite') {
    canvasState.columnEffect = {
      type: 'thermite',
      timer: 420
    };
    for (let i = 0; i < 42; i++) {
      const angle = -Math.PI * (0.15 + Math.random() * 0.7);
      const speed = 2.0 + Math.random() * 5.5;
      pushParticle({
        type: 'spark',
        x: bx + beakerW * 0.5 + (Math.random() - 0.5) * 44,
        y: bottomY - 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 3.0 + Math.random() * 2.5,
        color: i % 2 === 0 ? '#FFEE00' : '#FF6B00',
        life: 65
      });
    }
  } else if (specialEffect === 'combustion_flame' || specialEffect === 'green_flame') {
    const isGreen = specialEffect === 'green_flame';
    canvasState.columnEffect = {
      type: 'combustion_flame',
      timer: 260,
      color: isGreen ? '#74B743' : '#FF6B00'
    };
    for (let i = 0; i < 24; i++) {
      pushParticle({
        type: 'spark',
        x: bx + beakerW * 0.5 + (Math.random() - 0.5) * 32,
        y: bottomY - 24,
        vx: (Math.random() - 0.5) * 2.8,
        vy: -(1.8 + Math.random() * 3.6),
        size: 2.5 + Math.random() * 2.0,
        color: isGreen ? '#74B743' : (i % 2 === 0 ? '#FFEE00' : '#FF6B00'),
        life: 52
      });
    }
  } else if (specialEffect === 'chemical_volcano') {
    canvasState.columnEffect = {
      type: 'chemical_volcano',
      timer: 320
    };
    for (let i = 0; i < 34; i++) {
      const angle = -Math.PI * (0.2 + Math.random() * 0.6);
      const speed = 2.0 + Math.random() * 4.8;
      pushParticle({
        type: 'spark',
        x: bx + beakerW * 0.5 + (Math.random() - 0.5) * 26,
        y: bottomY - 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 2.8 + Math.random() * 2.0,
        color: i % 2 === 0 ? '#FF1E8E' : '#FF6B00',
        life: 64
      });
    }
  } else if (specialEffect === 'chemiluminescence') {
    canvasState.columnEffect = {
      type: 'chemiluminescence',
      timer: 420
    };
  } else if (specialEffect === 'atp_energy_pulse') {
    canvasState.columnEffect = {
      type: 'atp_energy_pulse',
      timer: 360
    };
  } else if (specialEffect === 'elephant_toothpaste') {
    canvasState.columnEffect = {
      type: 'elephant_toothpaste',
      heightRatio: 0.12,
      targetHeightRatio: 0.96,
      timer: 420
    };
    for (let i = 0; i < 24; i++) {
      pushParticle({
        type: 'fume',
        x: bx + beakerW * 0.5 + (Math.random() - 0.5) * 38,
        y: bottomY - 25 - Math.random() * 55,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -(1.4 + Math.random() * 2.2),
        size: 11 + Math.random() * 14,
        color: i % 2 === 0 ? 'rgba(254, 240, 138, 0.72)' : 'rgba(244, 239, 230, 0.68)',
        life: 88
      });
    }
  } else if (specialEffect === 'genie_smoke') {
    canvasState.columnEffect = {
      type: 'genie_smoke',
      timer: 360
    };
    for (let i = 0; i < 26; i++) {
      pushParticle({
        type: 'fume',
        x: bx + beakerW * 0.5 + (Math.random() - 0.5) * 24,
        y: by + 26 + Math.random() * 35,
        vx: (Math.random() - 0.5) * 1.1,
        vy: -(1.6 + Math.random() * 2.4),
        size: 13 + Math.random() * 18,
        color: 'rgba(248, 250, 252, 0.72)',
        life: 95
      });
    }
  } else if (specialEffect === 'sublimation_violet') {
    canvasState.columnEffect = {
      type: 'sublimation_violet',
      timer: 380
    };
    for (let i = 0; i < 20; i++) {
      pushParticle({
        type: 'fume',
        x: bx + beakerW * 0.5 + (Math.random() - 0.5) * 32,
        y: bottomY - 20 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -(0.9 + Math.random() * 1.5),
        size: 12 + Math.random() * 14,
        color: 'rgba(147, 51, 234, 0.58)',
        life: 95
      });
    }
  } else if (specialEffect === 'dazzling_flash') {
    canvasState.columnEffect = {
      type: 'dazzling_flash',
      timer: 190
    };
    triggerFlash(feel, 0.55);
    for (let i = 0; i < 36; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 5.2;
      pushParticle({
        type: 'spark',
        x: bx + beakerW * 0.5,
        y: bottomY - 28,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 0.8,
        size: 3.0 + Math.random() * 2.8,
        color: i % 3 === 0 ? '#FFFFFF' : '#FEF08A',
        life: 48
      });
    }
  } else if (specialEffect === 'artificial_blood' || specialEffect === 'prussian_blue') {
    canvasState.columnEffect = {
      type: specialEffect,
      timer: 260
    };
  } else if (specialEffect === 'blue_bottle') {
    canvasState.columnEffect = {
      type: 'blue_bottle',
      oxygenLevel: canvasState.stirrerActive ? 1.0 : 0.72,
      timer: 9999
    };
  } else if (specialEffect === 'aqua_regia') {
    canvasState.columnEffect = {
      type: 'aqua_regia',
      timer: 320
    };
  } else if (specialEffect === 'glass_attack') {
    canvasState.glassEtched = true;
    canvasState.vesselDamageLevel = Math.max(canvasState.vesselDamageLevel || 0, 1);
    canvasState.columnEffect = {
      type: 'glass_attack',
      timer: 320
    };
  } else if (specialEffect === 'magnetite_stir') {
    canvasState.columnEffect = {
      type: 'magnetite_stir',
      timer: 360
    };
  } else if (specialEffect === 'cobalt_thermochromism') {
    canvasState.columnEffect = {
      type: 'cobalt_thermochromism',
      timer: 9999
    };
  }

  const level = classifyReactionIntensity(evalResult, outcomeType, events);
  const isExplosion = Boolean(outcomeType === 'explosion' || evalResult?.execution?.explosion);
  const absDeltaH = Math.abs(Number(evalResult?.execution?.enthalpyKj ?? evalResult?.execution?.deltaHkJ ?? 0));
  if (specialEffect === 'alkali_water' && !isExplosion) {
    const eqText = String(evalResult?.execution?.equations?.molecular || '').toUpperCase();
    const isLithium = eqText.includes('LI');
    const isPotassium = eqText.includes('2K(') || eqText.includes('KOH');
    const dColor = isPotassium ? '#C084FC' : (isLithium ? '#E03C31' : '#FFEE00');
    canvasState.surfaceDarters.push({
      x: 0.38 + (Math.random() - 0.5) * 0.2,
      vx: (Math.random() > 0.5 ? 1 : -1) * 0.017,
      radius: 4.8,
      color: dColor,
      timer: 300
    });
  }
  if (isExplosion) {
    canvasState.vesselDamageLevel = 2;
    const eqText = String(evalResult?.execution?.equations?.molecular || '').toUpperCase();
    const isPotassium = eqText.includes('2K(') || eqText.includes('KOH');
    const isLithium = eqText.includes('2LI(') || eqText.includes('LIOH');
    const darterColor = isPotassium ? '#FF1E8E' : (isLithium ? '#E03C31' : '#FFEE00');
    canvasState.surfaceDarters.push({
      x: 0.45 + (Math.random() - 0.5) * 0.2,
      vx: (Math.random() > 0.5 ? 1 : -1) * 0.018,
      radius: 5.5,
      color: darterColor,
      timer: 320
    });
    triggerCanvasExplosion(w, h, bx, bottomY, beakerW);
    pushParticle({
      type: 'comic_tag',
      x: bx + beakerW * 0.5,
      y: Math.max(26, by - 4),
      vy: -0.35,
      text: '¡BOOM! DESTRUIDO',
      bg: '#E03C31',
      fg: '#FFEE00',
      life: 75
    });
  } else {
    applyFeelImpulse(level);
    const isStrongCrack = level === 'violent' || (level === 'exothermic' && absDeltaH >= 80);
    if (isStrongCrack) {
      canvasState.vesselDamageLevel = Math.max(canvasState.vesselDamageLevel || 0, 1);
      playLabSound('glass_crack');
      if (!cachedLowQuality) {
        for (let i = 0; i < 4; i++) {
          pushParticle({
            type: 'shard',
            x: bx + beakerW * (0.25 + Math.random() * 0.5),
            y: bottomY - 22 - Math.random() * 48,
            vx: (Math.random() - 0.5) * 3.2,
            vy: -(1.0 + Math.random() * 2.2),
            size: 3.5 + Math.random() * 3,
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.28,
            bounced: false,
            life: 48
          });
        }
      }
    }
    const comicWord = isStrongCrack
      ? '¡CRACK! FISURA'
      : (events?.effervescence?.active
        ? '¡FIZZ!'
        : (events?.precipitate?.active || specialEffect === 'golden_rain'
          ? '¡CRISTAL!'
          : (events?.thermal?.type === 'exothermic' ? '¡CALOR!' : '¡REACCIÓN!')));
    pushParticle({
      type: 'comic_tag',
      x: bx + beakerW * 0.5 + (Math.random() - 0.5) * 18,
      y: Math.max(24, by - 2),
      vy: -0.3,
      text: comicWord,
      bg: isStrongCrack ? '#FF6B00' : '#FFEE00',
      fg: '#1C1B18',
      life: 72
    });
  }

  // 1. Precipitados cristalinos o coloidales
  if (events?.precipitate?.active || specialEffect === 'golden_rain') {
    const p = events?.precipitate || {};
    const rawF = p.formula || (specialEffect === 'golden_rain' ? 'PbI₂' : '');
    const isGoldRain = specialEffect === 'golden_rain' || (rawF.includes('I') && (rawF.includes('Pb') || rawF.includes('₂'))) || (p.substanceId || '').includes('pbi');

    if (!canvasState.precipitates.some((pr) => pr.formula === rawF)) {
      canvasState.precipitates.push({
        id: p.substanceId || (isGoldRain ? 'PbI2' : 'precip'),
        formula: rawF,
        name: p.name || rawF,
        color: isGoldRain ? '#F5D033' : (p.colorHex || '#F4EFE6'),
        mass: isGoldRain ? 14 : 8,
        sparkling: isGoldRain
      });
    }

    const flakeCount = isGoldRain ? 40 : 18;
    for (let i = 0; i < flakeCount; i++) {
      pushParticle({
        type: isGoldRain ? 'crystal_flake' : 'colloid_drift',
        x: bx + 16 + Math.random() * (beakerW - 32),
        y: by + 28 + Math.random() * (beakerH * 0.45),
        vx: (Math.random() - 0.5) * 1.1,
        vy: 0.45 + Math.random() * 0.95,
        size: isGoldRain ? 3.2 + Math.random() * 2.6 : 2.0 + Math.random() * 2.0,
        color: isGoldRain ? '#FFEE00' : (p.colorHex || '#F4EFE6'),
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.25,
        life: isGoldRain ? 210 : 120
      });
    }
  }

  // 2. Desprendimiento de gas / efervescencia
  if (events?.effervescence?.active) {
    fizzTimer = Math.max(fizzTimer, 90);
    const rawForm = events.effervescence.gasFormula || '';
    const isNO2 = rawForm.includes('NO') || rawForm.includes('NO₂');
    const isCl2 = rawForm.includes('Cl') || rawForm.includes('Cl₂');
    const isI2 = rawForm.includes('I') || rawForm.includes('I₂');

    const gasColor = isNO2
      ? 'rgba(141, 64, 4, 0.55)'
      : (isCl2 ? 'rgba(181, 230, 29, 0.45)' : (isI2 ? 'rgba(255, 30, 142, 0.55)' : 'rgba(244, 239, 230, 0.3)'));

    for (let i = 0; i < 24; i++) {
      pushParticle({
        type: 'bubble',
        x: bx + 16 + Math.random() * (beakerW - 32),
        y: bottomY - 10,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -(2.0 + Math.random() * 2.8),
        size: 2.2 + Math.random() * 3.2,
        minY: by + 20,
        life: 75
      });
    }

    for (let i = 0; i < 14; i++) {
      pushParticle({
        type: 'fume',
        x: bx + 18 + Math.random() * (beakerW - 36),
        y: by + 30 + (Math.random() - 0.5) * 15,
        vx: (Math.random() - 0.5) * 1.2,
        vy: -(1.0 + Math.random() * 1.6),
        size: 10 + Math.random() * 16,
        color: gasColor,
        life: 85
      });
    }
  }

  // 3. Destellos térmicos exotérmicos
  if (events?.thermal?.type === 'exothermic') {
    for (let i = 0; i < 12; i++) {
      pushParticle({
        type: 'spark',
        x: bx + beakerW * 0.5 + (Math.random() - 0.5) * (beakerW * 0.6),
        y: bottomY - 20 - Math.random() * 35,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -(1.5 + Math.random() * 2.8),
        size: 2.5 + Math.random() * 2.0,
        color: '#FF6B00',
        life: 45
      });
    }
  }
}

/**
 * Dispara una deflagración visual coreografiada en el lienzo con hitstop, cámara,
 * doble onda de choque, fragmentos de vidrio y reposición programada.
 */
export function triggerCanvasExplosion(w, h, bx, bottomY, beakerW) {
  canvasState.beakerCracked = true;
  canvasState.vesselDamageLevel = 2;
  playLabSound('explosion');
  applyFeelImpulse('explosion');
  beakerSpring.v = -3.4;

  const cx = bx + beakerW * 0.5;
  const blastY = bottomY - 35;

  // Doble onda de choque circular (amarillo inmediato + magenta escalonado)
  pushParticle({
    type: 'shockwave',
    x: cx,
    y: blastY,
    radius: 6,
    color: '#FFEE00',
    life: 30
  });
  pushParticle({
    type: 'shockwave',
    x: cx,
    y: blastY,
    radius: 6,
    color: '#FF1E8E',
    delay: 4,
    life: 32
  });

  // Chispas ardientes incandescentes con estela
  for (let i = 0; i < 40; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 6.0;
    pushParticle({
      type: 'spark',
      x: cx,
      y: blastY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.5,
      size: 3.5 + Math.random() * 2.5,
      color: i % 2 === 0 ? '#FF1E8E' : '#FFEE00',
      life: 55
    });
  }

  // Salpicadura de gotas al estallar el recipiente
  if (canvasState.totalVolume > 0.01) {
    const { r, g, b } = canvasState.liquidColor;
    const dropCss = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
    for (let i = 0; i < 14; i++) {
      const ang = -Math.PI * (0.1 + (i / 13) * 0.8);
      const spd = 2.5 + Math.random() * 4.5;
      pushParticle({
        type: 'splash',
        x: cx + (Math.random() - 0.5) * beakerW * 0.4,
        y: bottomY - 30 - Math.random() * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: 2.4 + Math.random() * 2.2,
        color: dropCss,
        life: 32
      });
    }
  }

  // Fragmentos de vidrio con rebote (omitidos en calidad baja)
  if (!cachedLowQuality) {
    for (let i = 0; i < 22; i++) {
      const angle = -Math.PI * (0.05 + (i / 21) * 0.9) + (Math.random() - 0.5) * 0.3;
      const speed = 3.0 + Math.random() * 5.2;
      pushParticle({
        type: 'shard',
        x: cx + (Math.random() - 0.5) * beakerW * 0.55,
        y: bottomY - 18 - Math.random() * 55,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.6,
        size: 5 + Math.random() * 6,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.4,
        bounced: false,
        life: 75
      });
    }
  }

  // Humo denso
  for (let i = 0; i < 18; i++) {
    pushParticle({
      type: 'fume',
      x: cx + (Math.random() - 0.5) * 40,
      y: bottomY - 45 + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 2.2,
      vy: -(1.5 + Math.random() * 2.5),
      size: 14 + Math.random() * 18,
      color: 'rgba(28, 27, 24, 0.45)',
      life: 90
    });
  }

  // Brasas lentas persistentes
  for (let i = 0; i < 12; i++) {
    pushParticle({
      type: 'spark',
      x: cx + (Math.random() - 0.5) * beakerW * 0.6,
      y: bottomY - 25 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 1.4,
      vy: -(0.6 + Math.random() * 1.4),
      size: 2.2 + Math.random() * 1.5,
      color: i % 2 === 0 ? '#FF6B00' : '#FFEE00',
      life: 120
    });
  }

  const explodedVesselId = canvasState.activeVesselId;

  // Sustitución literal por un recipiente completamente nuevo y vacío tras la explosión
  scheduleBeakerRestore(() => {
    canvasState.beakerCracked = false;
    canvasState.vesselDamageLevel = 0;
    canvasState.contents = [];
    canvasState.precipitates = [];
    canvasState.surfaceDarters = [];
    canvasState.columnEffect = null;
    canvasState.activeGas = null;
    canvasState.physGrains = [];
    canvasState.totalVolume = 0;
    canvasState.totalSolidMass = 0;
    canvasState.totalSolidVolume = 0;
    canvasState.totalOccupiedVolume = 0;
    canvasState.totalGasVolume = 0;
    // Cierre limpio del estado al restaurar vaso nuevo
    canvasState.mixingLevel = 0;
    canvasState.solidDissolveFactor = 0;
    canvasState.dissolveProgressById = {};
    canvasState.glassEtched = false;
    canvasState.stirrerActive = false;
    canvasState.burnerActive = false;
    canvasState.flameTestActive = false;
    canvasState.temperature = 20.0;
    canvasState.vesselTemperature = 20.0;
    canvasState.targetTemperature = 20.0;
    canvasState.liquidColor = { r: 138, g: 184, b: 206, a: 0.15 };
    canvasState.targetLiquidColor = { r: 138, g: 184, b: 206, a: 0.15 };
    canvasState.vesselInstanceNumber = (canvasState.vesselInstanceNumber || 1) + 1;
    canvasState.newVesselDropOffsetY = cachedReducedMotion ? 0 : -92;
    levelSpring.x = 0;
    levelSpring.v = 0;
    beakerSpring.x = 0.78;
    beakerSpring.v = 2.6;
    particles = [];
    for (let i = 0; i < 10; i++) {
      pushParticle({
        type: 'spark',
        x: cx + (Math.random() - 0.5) * beakerW * 0.7,
        y: bottomY - Math.random() * 55,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -(1.2 + Math.random() * 2.2),
        size: 2.5,
        color: i % 2 === 0 ? '#74B743' : '#00F0FF',
        life: 36
      });
    }
    pushParticle({
      type: 'comic_tag',
      x: cx,
      y: Math.max(28, bottomY - 120),
      vy: -0.35,
      text: '¡VASO NUEVO!',
      bg: '#74B743',
      fg: '#1C1B18',
      life: 58
    });
    canvasState.replaceBannerUntil = Date.now() + 3800;
    playLabSound('restore');
    if (typeof onExplosionRestoreCallback === 'function') {
      try {
        onExplosionRestoreCallback(explodedVesselId);
      } catch {
        // Ignorar errores en entorno de pruebas
      }
    }
    if (typeof document !== 'undefined') {
      const banner = document.getElementById('beakerReplaceBanner');
      if (banner) {
        banner.style.display = 'flex';
        banner.style.opacity = '1';
        setTimeout(() => {
          const b = document.getElementById('beakerReplaceBanner');
          if (b && Date.now() >= canvasState.replaceBannerUntil - 100) {
            b.style.opacity = '0';
            setTimeout(() => {
              const b2 = document.getElementById('beakerReplaceBanner');
              if (b2 && Date.now() >= canvasState.replaceBannerUntil - 100) {
                b2.style.display = 'none';
              }
            }, 400);
          }
        }, 3500);
      }
    }
  }, 1800);
}

/**
 * Inicializa y arranca el bucle de renderizado interactivo del lienzo 2.5D.
 * @param {HTMLCanvasElement} canvas
 * @param {Function} [onTelemetryTick]
 */
export function initLabCanvas(canvas, onTelemetryTick = null) {
  if (!canvas) return { destroy: () => {} };
  if (activeAnimationId) {
    cancelAnimationFrame(activeAnimationId);
    activeAnimationId = null;
  }
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (resizeRafId) {
    cancelAnimationFrame(resizeRafId);
    resizeRafId = null;
  }

  currentCanvas = canvas;
  currentCtx = canvas.getContext('2d');

  function syncCanvasSize() {
    if (!canvas) return;
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width > 0 ? rect.width : 580;
    const h = rect.height > 0 ? rect.height : 360;
    const targetW = Math.floor(w * dpr);
    const targetH = Math.floor(h * dpr);
    if (Math.abs(canvas.width - targetW) > 1 || Math.abs(canvas.height - targetH) > 1) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }

  syncCanvasSize();
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = null;
        syncCanvasSize();
      });
    });
    resizeObserver.observe(canvas);
  }

  let lastFrameTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const lerpK = (a, steps) => 1 - Math.pow(1 - a, Math.max(0, steps));
  const chanceK = (p, steps) => 1 - Math.pow(1 - p, Math.max(0, steps));

  function renderLoop() {
    if (!currentCanvas || !currentCtx) return;
    activeAnimationId = requestAnimationFrame(renderLoop);

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const realDt = Math.min(0.1, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    refreshDisplayFlags(now);

    const fx = stepFeel(feel, realDt, { reducedMotion: cachedReducedMotion });
    if (fx.hitstopEnded && typeof onHitstopEnd === 'function') {
      try {
        onHitstopEnd();
      } catch {
        // Ignorar errores en callbacks externos
      }
    }

    const k = fx.simDtSec * 60;
    const kReal = realDt * 60;

    // Telemetría térmica y reloj virtual siempre en tiempo real (inmunes a hitstop)
    const speedFactor = typeof canvasState.clockSpeed === 'number' ? canvasState.clockSpeed : 1.0;
    if (speedFactor > 0) {
      canvasState.liveClockSeconds += realDt * speedFactor;
      const targetT = canvasState.burnerActive ? canvasState.targetTemperature : (canvasState.vesselTemperature ?? 20.0);
      const rate = (canvasState.burnerActive ? 0.025 : 0.012) * Math.min(2.5, Math.max(0.25, speedFactor));
      canvasState.temperature += (targetT - canvasState.temperature) * lerpK(rate, kReal);
    }

    if (typeof onTelemetryTick === 'function') {
      onTelemetryTick(canvasState.temperature, canvasState.liveClockSeconds, speedFactor);
    }

    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    const w = currentCanvas.width / dpr;
    const h = currentCanvas.height / dpr;
    if (w <= 0 || h <= 0) return;

    currentCtx.save();
    currentCtx.scale(dpr, dpr);
    currentCtx.clearRect(0, 0, w, h);

    // Transformación de cámara (shake + rotación + zoom alrededor del centro)
    currentCtx.save();
    currentCtx.translate(w * 0.5 + fx.shakeX, h * 0.5 + fx.shakeY);
    currentCtx.rotate(fx.shakeAngle);
    currentCtx.scale(fx.zoom, fx.zoom);
    currentCtx.translate(-w * 0.5, -h * 0.5);

    // 1. Dibujar Plano 1: Skybox Arcade y cuadrícula Synthwave con overscan
    drawSkyboxArcade(currentCtx, w, h);

    // 1b. Cinética viva de disolución S(T), recristalización por enfriamiento y tinte cromático de solutos
    {
      const tempC = canvasState.temperature ?? 20.0;
      let waterMl = 0;
      for (const c of canvasState.contents || []) {
        const nid = normalizeSolubilityId(c.id);
        if (nid === 'h2o') {
          waterMl += Number(c.volumeMl ?? c.amount) || 0;
        } else if (c.state === 'liquido') {
          const isWaterCarrier = Boolean(
            c.physics?.isAqueous ||
            ['hcl', 'naoh', 'h2so4', 'hno3', 'nh3', 'h2o2', 'ch3cooh', 'agno3', 'cuso4', 'nacl', 'ki', 'pb_no3_2', 'fecl3', 'bacl2', 'koh'].includes(nid)
          );
          if (isWaterCarrier) {
            waterMl += (Number(c.volumeMl ?? c.amount) || 0) * 0.98;
          }
        }
      }

      let weightedProgressSum = 0;
      let totalSolidMassAcc = 0;
      let dynamicTintHex = null;
      let dynamicTintWeight = 0;
      const solidsList = (canvasState.contents || []).filter((c) => c.state === 'solido');

      for (const s of solidsList) {
        const massG = Number(s.massG ?? s.amount) || 1;
        const prof = getSoluteSolubilityProfile(s.id, tempC);
        const limitPer100 = getSolubilityLimitGPer100Ml(s.id, tempC);
        const prevProg = canvasState.dissolveProgressById[s.id] ?? 0;
        let nextProg = prevProg;

        if (prof && prof.curveType !== 'insoluble_ksp' && limitPer100 !== null && limitPer100 > 0.01) {
          const targetFrac = waterMl > 0.01
            ? Math.min(1.0, ((limitPer100 * waterMl) / 100) / Math.max(0.001, massG))
            : 0;
          if (targetFrac > prevProg + 1e-4) {
            const tempFactor = Math.max(0.35, (tempC + 10) / 35);
            const ratePerSec = canvasState.stirrerActive ? (0.48 * tempFactor) : (0.045 * tempFactor);
            nextProg = Math.min(targetFrac, prevProg + ratePerSec * realDt);
          } else if (targetFrac < prevProg - 1e-4) {
            nextProg = Math.max(targetFrac, prevProg - 0.16 * realDt);
            if (!cachedReducedMotion && Math.random() < chanceK(0.28, k)) {
              const geomPre = getBeakerGeometry(w, h);
              pushParticle({
                type: 'crystal_flake',
                x: geomPre.bx + 16 + Math.random() * Math.max(20, geomPre.beakerW - 32),
                y: geomPre.by + geomPre.beakerH * 0.45 + Math.random() * 28,
                vx: (Math.random() - 0.5) * 0.6,
                vy: 0.45 + Math.random() * 0.75,
                size: 2.8 + Math.random() * 2.0,
                color: prof.crystalColorHex || s.color || '#F4EFE6',
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.2,
                life: 110
              });
            }
          }
          if (nextProg > 0.03 && prof.solutionTintHex) {
            dynamicTintHex = prof.solutionTintHex;
            dynamicTintWeight = Math.max(dynamicTintWeight, nextProg);
          }
        } else {
          nextProg = 0;
        }

        canvasState.dissolveProgressById[s.id] = nextProg;
        weightedProgressSum += nextProg * massG;
        totalSolidMassAcc += massG;
      }

      canvasState.solidDissolveFactor = totalSolidMassAcc > 0
        ? Math.min(1.0, weightedProgressSum / totalSolidMassAcc)
        : 0;

      // Termocromismo dinámico de CoCl2 o Botella Azul por agitación
      const hasCoCl2 = (canvasState.contents || []).some((c) => normalizeSolubilityId(c.id) === 'cocl2');
      if (hasCoCl2 && !canvasState.hasIndicatorTintLock) {
        dynamicTintHex = tempC >= 55 ? '#1D4ED8' : '#F472B6';
        dynamicTintWeight = Math.max(dynamicTintWeight, 0.85);
      } else if (canvasState.columnEffect?.type === 'blue_bottle' && !canvasState.hasIndicatorTintLock) {
        const col = canvasState.columnEffect;
        col.oxygenLevel = canvasState.stirrerActive
          ? Math.min(1, (col.oxygenLevel ?? 0.5) + 0.55 * realDt)
          : Math.max(0.08, (col.oxygenLevel ?? 0.5) - 0.14 * realDt);
        const blueParsed = parseCssColorToRgba('#1D4ED8', 0.85);
        const ox = col.oxygenLevel;
        canvasState.targetLiquidColor = {
          r: Math.round(138 + (blueParsed.r - 138) * ox),
          g: Math.round(184 + (blueParsed.g - 184) * ox),
          b: Math.round(206 + (blueParsed.b - 206) * ox),
          a: 0.22 + 0.62 * ox
        };
      }

      if (dynamicTintHex && dynamicTintWeight > 0.03 && !canvasState.hasIndicatorTintLock) {
        const tintRgba = parseCssColorToRgba(dynamicTintHex, 0.72);
        const wFactor = Math.min(1, 0.18 + 0.82 * dynamicTintWeight);
        canvasState.targetLiquidColor = {
          r: Math.round(138 + (tintRgba.r - 138) * wFactor),
          g: Math.round(184 + (tintRgba.g - 184) * wFactor),
          b: Math.round(206 + (tintRgba.b - 206) * wFactor),
          a: 0.28 + 0.48 * wFactor
        };
      }
    }

    // 2. Interpolación cromática suave del líquido
    const colorLerp = lerpK(0.08, k);
    if (colorLerp > 0) {
      canvasState.liquidColor.r += (canvasState.targetLiquidColor.r - canvasState.liquidColor.r) * colorLerp;
      canvasState.liquidColor.g += (canvasState.targetLiquidColor.g - canvasState.liquidColor.g) * colorLerp;
      canvasState.liquidColor.b += (canvasState.targetLiquidColor.b - canvasState.liquidColor.b) * colorLerp;
      canvasState.liquidColor.a += (canvasState.targetLiquidColor.a - canvasState.liquidColor.a) * colorLerp;
    }

    // Animación física de mezcla por agitador y entrada de recipiente nuevo
    if (canvasState.stirrerActive) {
      canvasState.mixingLevel = Math.min(1, (canvasState.mixingLevel || 0) + 0.025 * k);
    }
    if (cachedReducedMotion) {
      canvasState.newVesselDropOffsetY = 0;
    } else if (Math.abs(canvasState.newVesselDropOffsetY || 0) > 0.4) {
      canvasState.newVesselDropOffsetY += (0 - canvasState.newVesselDropOffsetY) * lerpK(0.20, k);
    } else {
      canvasState.newVesselDropOffsetY = 0;
    }

    // Dimensiones y posición del vaso en el lienzo
    const baseGeom = getBeakerGeometry(w, h);
    let slideOffsetX = 0;
    let rotDelta = 0;
    if (cachedReducedMotion) {
      carouselSpring.x = lastCarouselSlot;
      carouselSpring.v = 0;
    } else {
      const cPos = stepSpring(carouselSpring, lastCarouselSlot, fx.simDtSec, 240, 22);
      rotDelta = lastCarouselSlot - cPos;
      slideOffsetX = rotDelta * Math.min(110, w * 0.22);
    }

    const dropOffsetY = Math.round(canvasState.newVesselDropOffsetY || 0);
    const geom = {
      ...baseGeom,
      bx: baseGeom.bx + slideOffsetX,
      by: baseGeom.by + dropOffsetY,
      bottomY: baseGeom.bottomY + dropOffsetY
    };
    const { beakerW, beakerH, bx, by, bottomY } = geom;

    // 2b. Mesa de laboratorio 2.5D y recipientes laterales seleccionables
    drawLabBenchAndSideVessels(currentCtx, w, h, baseGeom, now, rotDelta);

    // 3. Soporte, Trípode y Mechero Bunsen / Placa Fría (siempre fijo sobre la mesa)
    drawBurnerAndStand(currentCtx, w, h, bx, baseGeom.bottomY, beakerW);

    // 4. Nivel de Líquido con resorte y superficie física 1D (solo si existe líquido real)
    const vType = canvasState.activeVesselType || 'beaker';
    const maxCapacityMl = vType === 'erlenmeyer' ? 150 : (vType === 'test_tube' ? 50 : 250);
    const hasTrueLiquid = canvasState.totalVolume > 0.01;
    const totalMassFactor = hasTrueLiquid ? canvasState.totalSolidMass * 0.35 : 0;
    const fillRatio = hasTrueLiquid
      ? Math.min(0.92, (canvasState.totalVolume + totalMassFactor) / maxCapacityMl)
      : 0;
    let displayFill;
    if (cachedReducedMotion) {
      levelSpring.x = fillRatio;
      levelSpring.v = 0;
      displayFill = fillRatio;
    } else {
      displayFill = Math.max(
        0,
        stepSpring(
          levelSpring,
          fillRatio,
          fx.simDtSec,
          FEEL_TUNING.liquidSpring.stiffness,
          FEEL_TUNING.liquidSpring.damping
        )
      );
    }
    const liquidHeight = displayFill * (beakerH - 24);
    const liqTopY = bottomY - liquidHeight;
    const hasLiquid = hasTrueLiquid && displayFill > 0.002;

    if (fizzTimer > 0 && k > 0) {
      fizzTimer = Math.max(0, fizzTimer - k);
      fizzColumnCursor = (fizzColumnCursor + 7) % surface.n;
      disturbSurface(surface, fizzColumnCursor / (surface.n - 1), 0.6 * Math.min(1, k));
    }
    stepSurface(surface, fx.simDtSec);

    // Menisco ondulante y vórtice
    canvasState.wavePhase += (canvasState.stirrerActive ? 0.16 : 0.05) * k;
    const baseAmp = canvasState.stirrerActive ? 4.5 : (canvasState.temperature >= 99.0 ? 3.5 : 1.0);
    canvasState.waveAmp += (baseAmp - canvasState.waveAmp) * lerpK(0.05, k);

    // Squash & stretch elástico del recipiente
    let bs = 1;
    if (cachedReducedMotion) {
      beakerSpring.x = 1;
      beakerSpring.v = 0;
    } else {
      bs = stepSpring(
        beakerSpring,
        1,
        fx.simDtSec,
        FEEL_TUNING.beakerSpring.stiffness,
        FEEL_TUNING.beakerSpring.damping
      );
    }
    const beakerSy = Math.max(0.45, Math.min(1.5, bs));
    const beakerSx = Math.max(0.5, Math.min(1.55, 2 - beakerSy));

    const isVesselDestroyed = Boolean(canvasState.vesselDamageLevel === 2 && canvasState.beakerCracked);

    // 5-8. Contenido interior bajo squash & stretch del vaso (cristal papel-crema Neo-Vintage)
    if (!isVesselDestroyed) {
      withBeakerTransform(currentCtx, geom, beakerSx, beakerSy, () => {
        currentCtx.save();
        defineVesselInteriorClip(currentCtx, vType, bx, by, beakerW, beakerH);
        currentCtx.clip();

        drawComicPaperGlassFill(currentCtx, bx, by, beakerW, beakerH);

      if (hasLiquid) {
        currentCtx.save();
        currentCtx.beginPath();
        currentCtx.moveTo(bx + 2, liqTopY);
        const segments = 40;
        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const px = bx + 2 + t * (beakerW - 4);
          const vortexDip = canvasState.stirrerActive ? Math.sin(t * Math.PI) * 9.5 : 0;
          const waveOffset = sampleSurface(surface, t);
          const py =
            liqTopY +
            Math.sin(t * Math.PI * 2.5 + canvasState.wavePhase) * canvasState.waveAmp +
            vortexDip +
            waveOffset;
          currentCtx.lineTo(px, py);
        }
        currentCtx.lineTo(bx + beakerW - 2, bottomY + 4);
        currentCtx.lineTo(bx + 2, bottomY + 4);
        currentCtx.closePath();

        const { r, g, b, a } = canvasState.liquidColor;
        const blendedCss = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.max(0.36, a)})`;
        const liquidLayers = computeLiquidLayers(canvasState.contents, canvasState.mixingLevel, blendedCss);

        if (liquidLayers.length > 1) {
          // Dibujar estratificación física real ordenada por densidad (denso abajo, ligero arriba)
          currentCtx.save();
          currentCtx.clip();
          const spanH = Math.max(8, bottomY - liqTopY);
          let layerBottomY = bottomY;
          liquidLayers.forEach((layer, lIdx) => {
            const lh = layer.fraction * spanH;
            const layerTopY = layerBottomY - lh;
            const parsed = parseCssColorToRgba(layer.color, layer.oily || layer.metallicLiquid ? 0.84 : 0.48);
            const lg = currentCtx.createLinearGradient(0, layerTopY, 0, layerBottomY);
            lg.addColorStop(0, `rgba(${Math.round(parsed.r)}, ${Math.round(parsed.g)}, ${Math.round(parsed.b)}, ${Math.max(0.42, parsed.a)})`);
            lg.addColorStop(1, `rgba(${Math.max(0, Math.round(parsed.r - 28))}, ${Math.max(0, Math.round(parsed.g - 28))}, ${Math.max(0, Math.round(parsed.b - 28))}, ${Math.min(0.95, Math.max(0.55, parsed.a + 0.22))})`);
            currentCtx.fillStyle = lg;
            currentCtx.fillRect(bx, layerTopY - 2, beakerW, lh + 6);

            if (lIdx < liquidLayers.length - 1) {
              currentCtx.strokeStyle = 'rgba(28, 27, 24, 0.45)';
              currentCtx.lineWidth = 1.4;
              currentCtx.beginPath();
              for (let s = 0; s <= 16; s++) {
                const st = s / 16;
                const sxp = bx + st * beakerW;
                const syp = layerTopY + Math.sin(st * Math.PI * 3 + canvasState.wavePhase * 0.8 + lIdx) * (canvasState.stirrerActive ? 3.2 : 1.1);
                if (s === 0) currentCtx.moveTo(sxp, syp);
                else currentCtx.lineTo(sxp, syp);
              }
              currentCtx.stroke();
            }
            layerBottomY = layerTopY;
          });
          drawComicTextureOverlay(currentCtx, bx, liqTopY, beakerW, Math.max(8, bottomY - liqTopY), false);
          currentCtx.restore();
        } else {
          const grad = currentCtx.createLinearGradient(0, liqTopY, 0, bottomY);
          grad.addColorStop(0, blendedCss);
          grad.addColorStop(1, `rgba(${Math.max(0, Math.round(r - 32))}, ${Math.max(0, Math.round(g - 32))}, ${Math.max(0, Math.round(b - 32))}, ${Math.min(0.95, Math.max(0.5, a + 0.25))})`);
          currentCtx.fillStyle = grad;
          currentCtx.fill();

          // Trama de cómic impreso y achurado dentro del líquido
          currentCtx.save();
          currentCtx.clip();
          drawComicTextureOverlay(currentCtx, bx, liqTopY, beakerW, Math.max(8, bottomY - liqTopY), false);
          currentCtx.restore();
        }

        // Líneas espirales de remolino 2.5D cuando el agitador magnético gira
        if (canvasState.stirrerActive && !cachedReducedMotion && bottomY - liqTopY > 18) {
          currentCtx.save();
          currentCtx.strokeStyle = 'rgba(255, 253, 248, 0.48)';
          currentCtx.lineWidth = 1.5;
          const vortexMidX = bx + beakerW * 0.5;
          for (let ring = 0; ring < 3; ring++) {
            const ry = bottomY - 14 - ring * Math.min(28, (bottomY - liqTopY) * 0.28);
            const rw = (beakerW * (0.14 + ring * 0.08)) * (0.82 + 0.18 * Math.sin(now * 0.015 + ring));
            const phaseAng = now * 0.016 + ring * 1.3;
            currentCtx.beginPath();
            currentCtx.ellipse(vortexMidX, ry, Math.max(6, rw), 4, 0, phaseAng, phaseAng + Math.PI * 1.15);
            currentCtx.stroke();
          }
          currentCtx.restore();
        }

        // Menisco de tinta negra orgánica + brillo papel crema superior
        currentCtx.beginPath();
        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const px = bx + 2 + t * (beakerW - 4);
          const vortexDip = canvasState.stirrerActive ? Math.sin(t * Math.PI) * 9.5 : 0;
          const waveOffset = sampleSurface(surface, t);
          const py =
            liqTopY +
            Math.sin(t * Math.PI * 2.5 + canvasState.wavePhase) * canvasState.waveAmp +
            vortexDip +
            waveOffset;
          if (i === 0) currentCtx.moveTo(px, py);
          else currentCtx.lineTo(px, py);
        }
        currentCtx.strokeStyle = '#1C1B18';
        currentCtx.lineWidth = 2.6;
        currentCtx.stroke();

        currentCtx.strokeStyle = 'rgba(255, 253, 248, 0.72)';
        currentCtx.lineWidth = 1.2;
        currentCtx.stroke();
        currentCtx.restore();
      }

        drawVesselGasCloud(currentCtx, bx, by, beakerW, beakerH, now);
        drawPrecipitatesAndSolids(currentCtx, bx, bottomY, beakerW, vType, {
          liqTopY,
          hasLiquid,
          beakerH,
          maxCapacityMl,
          k,
          now
        });
        drawSpecialColumnEffects(currentCtx, bx, by, bottomY, beakerW, beakerH, liqTopY, k);
        drawSurfaceDarters(currentCtx, bx, liqTopY, beakerW, k);
        currentCtx.restore();
      });
    }

    // 9. Burbujas de Ebullición / Gases / Vapores
    const isBoiling = canvasState.totalVolume > 0 && canvasState.temperature >= 99.5;
    if (isBoiling && Math.random() < chanceK(0.6, k)) {
      pushParticle({
        type: 'bubble',
        x: bx + 16 + Math.random() * (beakerW - 32),
        y: bottomY - 8,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -(1.6 + Math.random() * 2.2),
        size: 2.2 + Math.random() * 3.5,
        minY: liqTopY,
        life: 80
      });
      pushParticle({
        type: 'fume',
        x: bx + 18 + Math.random() * (beakerW - 36),
        y: liqTopY,
        vx: (Math.random() - 0.5) * 0.6,
        vy: -(0.8 + Math.random() * 1.2),
        size: 8 + Math.random() * 12,
        color: 'rgba(244, 239, 230, 0.25)',
        life: 75
      });
    }

    if ((canvasState.contents || []).length > 0 && canvasState.temperature < 15.0 && Math.random() < chanceK(0.4, k)) {
      pushParticle({
        type: 'fume',
        x: bx + 20 + Math.random() * (beakerW - 40),
        y: liqTopY + 10,
        vx: (Math.random() - 0.5) * 0.4,
        vy: 0.6 + Math.random() * 0.8,
        size: 10 + Math.random() * 10,
        color: 'rgba(0, 240, 255, 0.18)',
        life: 85
      });
    }

    // 10. Actualización y Renderizado de Partículas
    updateAndDrawParticles(currentCtx, {
      bx,
      beakerW,
      liqTopY,
      bottomY,
      hasLiquid,
      h,
      k
    });

    // 11. Barra Magnética de Agitación (con contorno tinta orgánica)
    if (canvasState.stirrerActive) {
      const barW = (vType === 'test_tube' ? 9 : 24) * Math.cos(now * 0.02);
      const stirCx = bx + beakerW * 0.5;
      const stirY = bottomY - 7;
      currentCtx.save();
      currentCtx.lineCap = 'round';
      currentCtx.strokeStyle = '#1C1B18';
      currentCtx.lineWidth = 7.5;
      currentCtx.beginPath();
      currentCtx.moveTo(stirCx - barW, stirY);
      currentCtx.lineTo(stirCx + barW, stirY);
      currentCtx.stroke();
      currentCtx.strokeStyle = '#F4EFE6';
      currentCtx.lineWidth = 4;
      currentCtx.beginPath();
      currentCtx.moveTo(stirCx - barW, stirY);
      currentCtx.lineTo(stirCx + barW, stirY);
      currentCtx.stroke();
      currentCtx.restore();
    }

    // 12. Vaso de Vidrio (fisurado si recibió reacción fuerte, base rota si estalló, o intacto)
    if (isVesselDestroyed) {
      drawShatteredVesselBase(currentCtx, vType, bx, by, beakerW, beakerH, now);
    } else {
      withBeakerTransform(currentCtx, geom, beakerSx, beakerSy, () => {
        if (isHitstopActive(feel) && cachedAberration && !cachedReducedMotion) {
          drawAberrationGhosts(currentCtx, vType, bx, by, beakerW, beakerH);
        }
        drawGlassBeaker(currentCtx, bx, by, beakerW, beakerH);
      });
    }

    // 13. Pluma de Ensayo a la Llama
    if (canvasState.flameTestActive) {
      drawFlameTestPlume(currentCtx, w, h, bx, bottomY, beakerW);
    }

    currentCtx.restore(); // Fin de transformación de cámara

    // 14. Destello de pantalla en espacio de vista
    if (fx.flashAlpha > 0.01) {
      currentCtx.save();
      currentCtx.fillStyle = `rgba(244, 239, 230, ${Math.min(1, fx.flashAlpha).toFixed(3)})`;
      currentCtx.fillRect(0, 0, w, h);
      currentCtx.restore();
    }

    currentCtx.restore(); // Fin de escala DPR
  }

  activeAnimationId = requestAnimationFrame(renderLoop);

  return {
    destroy: () => {
      if (activeAnimationId) {
        cancelAnimationFrame(activeAnimationId);
        activeAnimationId = null;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (resizeRafId) {
        cancelAnimationFrame(resizeRafId);
        resizeRafId = null;
      }
      currentCanvas = null;
      currentCtx = null;
    }
  };
}

function withBeakerTransform(ctx, geom, sx, sy, fn) {
  const cx = geom.bx + geom.beakerW * 0.5;
  const cy = geom.bottomY;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sx, sy);
  ctx.translate(-cx, -cy);
  try {
    fn();
  } finally {
    ctx.restore();
  }
}

function drawComicTextureOverlay(ctx, x, y, w, h, includeRuledLines = true) {
  if (w <= 2 || h <= 2) return;
  ctx.save();
  if (includeRuledLines) {
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.08)';
    ctx.lineWidth = 1;
    for (let ly = y + 8; ly < y + h - 4; ly += 7) {
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.lineTo(x + w, ly);
      ctx.stroke();
    }
  }

  // Achurado diagonal izquierdo estilo cómic en tinta
  const hatchW = Math.min(w * 0.34, 42);
  ctx.strokeStyle = 'rgba(28, 27, 24, 0.22)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let hy = y - hatchW; hy < y + h; hy += 7) {
    ctx.moveTo(x, hy + hatchW);
    ctx.lineTo(x + hatchW, hy);
  }
  ctx.stroke();

  // Puntos halftone Ben-Day en zona media/inferior
  ctx.fillStyle = 'rgba(28, 27, 24, 0.14)';
  const startDotY = y + h * 0.38;
  for (let dy = startDotY; dy < y + h - 4; dy += 8) {
    const rowShift = Math.floor((dy - startDotY) / 8) % 2 === 0 ? 0 : 4;
    for (let dx = x + 6 + rowShift; dx < x + w - 4; dx += 8) {
      ctx.beginPath();
      ctx.arc(dx, dy, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawComicPaperGlassFill(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(244, 239, 230, 0.88)';
  ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
  drawComicTextureOverlay(ctx, x, y, w, h, true);
  ctx.restore();
}

function drawVolumePillBadge(ctx, cx, cy, w, h, text, bg = '#FFEE00') {
  ctx.save();
  const px = cx - w * 0.5;
  const py = cy - h * 0.5;
  ctx.fillStyle = '#1C1B18';
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(px + 2, py + 2, w, h, 4);
  } else {
    ctx.rect(px + 2, py + 2, w, h);
  }
  ctx.fill();

  ctx.fillStyle = bg;
  ctx.strokeStyle = '#1C1B18';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(px, py, w, h, 4);
  } else {
    ctx.rect(px, py, w, h);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1C1B18';
  ctx.font = `900 ${Math.max(8, Math.round(h * 0.54))}px 'Courier New', monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

function getTestTubeLayouts(bx, by, w, h) {
  const tubeW = Math.min(48, Math.max(28, w * 0.34));
  const startX = bx + (w - tubeW) * 0.5;
  const tubeTop = by + h * 0.08;
  const tubeBottom = by + h - 8;
  const tubeR = tubeW * 0.5;
  return [{
    x: startX,
    w: tubeW,
    r: tubeR,
    top: tubeTop,
    bottom: tubeBottom,
    arcCenterY: tubeBottom - tubeR,
    capColor: '#E03C31'
  }];
}

function drawSkyboxArcade(ctx, w, h) {
  // Plano 1: Cielo Synthwave profundo con gradiente y halftone magenta superior
  const skyGrad = ctx.createLinearGradient(0, -24, 0, h * 0.44);
  skyGrad.addColorStop(0, '#0D0620');
  skyGrad.addColorStop(0.65, '#190B3A');
  skyGrad.addColorStop(1, '#2C114E');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-24, -24, w + 48, h + 48);

  const horizon = h * 0.36;

  // Halftone magenta tenue en esquinas superiores del cielo (estilo retro impreso)
  if (!cachedLowQuality) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 30, 142, 0.16)';
    for (let y = 10; y < horizon - 18; y += 11) {
      for (let x = 14; x < w - 14; x += 12) {
        if (x < w * 0.32 || x > w * 0.68) {
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // Montañas wireframe duales (fondo magenta y primer plano cian)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 30, 142, 0.78)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-24, horizon);
  ctx.lineTo(w * 0.14, horizon - 28);
  ctx.lineTo(w * 0.29, horizon - 6);
  ctx.lineTo(w * 0.48, horizon - 40);
  ctx.lineTo(w * 0.67, horizon - 12);
  ctx.lineTo(w * 0.84, horizon - 32);
  ctx.lineTo(w + 24, horizon);
  ctx.stroke();

  ctx.strokeStyle = '#00F0FF';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-24, horizon);
  ctx.lineTo(w * 0.10, horizon - 14);
  ctx.lineTo(w * 0.24, horizon - 42);
  ctx.lineTo(w * 0.42, horizon - 8);
  ctx.lineTo(w * 0.58, horizon - 46);
  ctx.lineTo(w * 0.76, horizon - 14);
  ctx.lineTo(w * 0.90, horizon - 36);
  ctx.lineTo(w + 24, horizon);
  ctx.stroke();

  // Línea brillante de horizonte neón magenta
  ctx.strokeStyle = '#FF1E8E';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-24, horizon);
  ctx.lineTo(w + 24, horizon);
  ctx.stroke();
  ctx.restore();

  // Suelo cuadriculado en perspectiva synthwave inferior
  ctx.save();
  ctx.fillStyle = '#12092B';
  ctx.fillRect(-24, horizon, w + 48, h - horizon + 30);

  ctx.strokeStyle = 'rgba(130, 44, 175, 0.48)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let i = -8; i <= 8; i++) {
    const topX = w * 0.5 + i * (w * 0.085);
    const botX = w * 0.5 + i * (w * 0.26);
    ctx.moveTo(topX, horizon);
    ctx.lineTo(botX, h + 28);
  }
  const rows = [0.06, 0.14, 0.24, 0.36, 0.51, 0.68, 0.88];
  rows.forEach((f) => {
    const gy = horizon + (h - horizon) * f;
    ctx.moveTo(-28, gy);
    ctx.lineTo(w + 28, gy);
  });
  ctx.stroke();
  ctx.restore();
}

function drawLabBenchAndSideVessels(ctx, w, h, baseGeom, now, rotDelta = 0) {
  benchVesselHitboxes = [];
  const tableTopY = Math.min(h - 48, baseGeom.bottomY + 34);
  const tableFaceY = tableTopY + 11;
  const tableH = 26;
  const marginX = w < 460 ? 12 : Math.max(24, w * 0.075);
  const topLeftX = marginX + 10;
  const topRightX = w - marginX - 10;
  const botLeftX = marginX;
  const botRightX = w - marginX;

  ctx.save();
  // Sombra proyectada de la mesa flotante sobre el piso arcade
  ctx.fillStyle = 'rgba(10, 4, 24, 0.65)';
  ctx.fillRect(botLeftX - 4, tableFaceY + tableH, botRightX - botLeftX + 8, 9);

  // Cara superior papel-crema de la mesa
  ctx.fillStyle = '#F4EFE6';
  ctx.beginPath();
  ctx.moveTo(topLeftX, tableTopY);
  ctx.lineTo(topRightX, tableTopY);
  ctx.lineTo(botRightX, tableFaceY);
  ctx.lineTo(botLeftX, tableFaceY);
  ctx.closePath();
  ctx.fill();

  // Líneas horizontales finas de papel en tablero superior
  ctx.strokeStyle = 'rgba(28, 27, 24, 0.1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(topLeftX + 4, tableTopY + 5);
  ctx.lineTo(topRightX - 4, tableTopY + 5);
  ctx.stroke();

  // Canto frontal con achurado diagonal de cómic
  ctx.fillStyle = '#E6DEC8';
  ctx.fillRect(botLeftX, tableFaceY, botRightX - botLeftX, tableH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(botLeftX, tableFaceY, botRightX - botLeftX, tableH);
  ctx.clip();
  ctx.strokeStyle = 'rgba(28, 27, 24, 0.24)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let hx = botLeftX - tableH; hx < botRightX + tableH; hx += 7) {
    ctx.moveTo(hx, tableFaceY + tableH);
    ctx.lineTo(hx + tableH * 0.72, tableFaceY);
  }
  ctx.stroke();
  ctx.restore();

  // Contorno grueso de tinta negra alrededor de la losa de mesa
  ctx.strokeStyle = '#1C1B18';
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(topLeftX, tableTopY);
  ctx.lineTo(topRightX, tableTopY);
  ctx.lineTo(botRightX, tableFaceY);
  ctx.lineTo(botRightX, tableFaceY + tableH);
  ctx.lineTo(botLeftX, tableFaceY + tableH);
  ctx.lineTo(botLeftX, tableFaceY);
  ctx.closePath();
  ctx.stroke();

  // Borde inferior extragrueso para sensación 2.5D
  ctx.fillStyle = '#1C1B18';
  ctx.fillRect(botLeftX - 2, tableFaceY + tableH - 2, botRightX - botLeftX + 4, 6);

  // Sombra elíptica central bajo trípode/mechero
  ctx.fillStyle = 'rgba(28, 27, 24, 0.22)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, tableTopY + 6, Math.min(82, baseGeom.beakerW * 0.48), 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Estaciones laterales sobre la mesa (clickeables para rotar al centro)
  if (w >= 320) {
    const ring = [
      { id: 'erlenmeyer_150', type: 'erlenmeyer', cap: 150, badgeBg: '#F5D033' },
      { id: 'beaker_250', type: 'beaker', cap: 250, badgeBg: '#FFEE00' },
      { id: 'test_tube_1', type: 'test_tube', cap: 50, badgeBg: '#F5D033' }
    ];
    const activeIdx = getVesselSlotIndex(canvasState.activeVesselId || canvasState.activeVesselType);
    const leftEntry = ring[(activeIdx + 2) % 3];
    const rightEntry = ring[(activeIdx + 1) % 3];

    const sideScale = w >= 500 ? 0.64 : 0.46;
    const baseSideW = Math.round(baseGeom.beakerW * sideScale);
    const baseSideH = Math.round(baseGeom.beakerH * sideScale);
    const rotShift = Math.max(-1.2, Math.min(1.2, rotDelta || 0));
    const leftCenter = Math.max(botLeftX + baseSideW * 0.5 + 14, w * 0.215 + rotShift * 54);
    const rightCenter = Math.min(botRightX - baseSideW * 0.5 - 14, w * 0.785 + rotShift * 54);

    // Estelas cómic de rotación giratoria sobre la mesa cuando cambia el recipiente
    if (!cachedReducedMotion && Math.abs(rotShift) > 0.025) {
      ctx.save();
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(w * 0.5, tableTopY + 5, Math.min(w * 0.34, 195), 9, 0, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
      ctx.strokeStyle = '#1C1B18';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, tableTopY + 8, Math.min(w * 0.3, 170), 6, 0, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const drawSideVessel = (entry, cx, arcDir) => {
      const rotScaleFactor = Math.max(0.84, Math.min(1.12, 1 + arcDir * rotShift * 0.14));
      const sideW = Math.round(baseSideW * rotScaleFactor);
      const sideH = Math.round(baseSideH * rotScaleFactor);
      const depthArcY = Math.sin(rotShift * 1.45) * 6 * arcDir;
      const sideBottomY = tableTopY + 5 + depthArcY;
      const sideTopY = sideBottomY - sideH;
      const sx = Math.round(cx - sideW * 0.5);
      const summary = (canvasState.allVessels || []).find((v) => v.id === entry.id);
      const bob = cachedReducedMotion ? 0 : Math.sin(now * 0.0028 + sx * 0.04) * 0.9;
      const sy = sideTopY + bob;

      // Sombra en tablero
      ctx.fillStyle = 'rgba(28, 27, 24, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx, sideBottomY + 1.5, sideW * 0.48, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Interior papel-crema con relleno líquido si existe
      ctx.save();
      defineVesselInteriorClip(ctx, entry.type, sx, sy, sideW, sideH);
      ctx.clip();
      drawComicPaperGlassFill(ctx, sx, sy, sideW, sideH);
      if (summary && summary.liquidVol > 0.01) {
        const ratio = Math.min(0.86, Math.max(0.16, summary.liquidVol / entry.cap));
        const ly = sy + sideH * (1 - ratio);
        ctx.fillStyle = summary.color || 'rgba(138, 184, 206, 0.75)';
        ctx.fillRect(sx, ly, sideW, sideH * ratio + 4);
        ctx.strokeStyle = '#1C1B18';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, ly);
        ctx.lineTo(sx + sideW, ly);
        ctx.stroke();
      }
      ctx.restore();

      // Estructura frontal Comic Ink del recipiente lateral
      drawGlassBeakerFor(ctx, entry.type, sx, sy, sideW, sideH, {
        isCenter: false,
        displayVol: Math.round(summary?.liquidVol || 0),
        maxCap: entry.cap,
        badgeBg: entry.badgeBg
      });

      benchVesselHitboxes.push({
        vesselId: entry.id,
        x: sx - 10,
        y: sy - 10,
        w: sideW + 20,
        h: sideH + 22
      });
    };

    drawSideVessel(leftEntry, leftCenter, -1);
    drawSideVessel(rightEntry, rightCenter, 1);
  }
  ctx.restore();
}

function drawVesselGasCloud(ctx, bx, by, beakerW, beakerH, now) {
  const gasItems = (canvasState.contents || []).filter((c) => c.state === 'gas');
  if (canvasState.totalGasVolume <= 0.01 && gasItems.length === 0) return;

  const primaryGas = gasItems[gasItems.length - 1];
  const gasRgba = primaryGas?.color
    ? parseCssColorToRgba(primaryGas.color, 0.45)
    : { r: 196, g: 234, b: 252, a: 0.42 };

  ctx.save();
  const puffs = cachedLowQuality ? 4 : 6;
  for (let i = 0; i < puffs; i++) {
    const phase = (now * 0.0016) + i * 1.25;
    const px = bx + beakerW * 0.24 + ((i * 29) % Math.max(12, beakerW * 0.52)) + Math.sin(phase) * 7;
    const py = by + beakerH * 0.24 + ((i * 23) % Math.max(14, beakerH * 0.44)) + Math.cos(phase * 1.3) * 5;
    const rad = Math.min(20, beakerW * 0.13) + (i % 3) * 4;

    // Nube festoneada de cómic con borde en tinta negra
    ctx.fillStyle = `rgba(${gasRgba.r}, ${gasRgba.g}, ${gasRgba.b}, 0.52)`;
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, rad, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    // Línea espiral / movimiento cómic
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(px - rad * 0.4, py + rad * 0.3);
    ctx.quadraticCurveTo(px, py - rad * 0.1, px + rad * 0.45, py + rad * 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBurnerAndStand(ctx, w, h, bx, bottomY, beakerW) {
  const centerX = bx + beakerW * 0.5;
  const tableTopY = Math.min(h - 48, bottomY + 34);
  const footY = tableTopY + 5;
  const plateY = bottomY + 2;

  ctx.save();
  // Placa de calentamiento azul-acero con extremos amarillos (idéntica a la imagen de referencia)
  const plateX = bx - 8;
  const plateW = beakerW + 16;
  ctx.fillStyle = '#8AB8CE';
  ctx.strokeStyle = '#1C1B18';
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(plateX, plateY, plateW, 7, 3);
  } else {
    ctx.rect(plateX, plateY, plateW, 7);
  }
  ctx.fill();
  ctx.stroke();

  // Puntas amarillas en esquinas de placa
  ctx.fillStyle = '#FFEE00';
  ctx.fillRect(plateX + 2, plateY + 1.5, 10, 4);
  ctx.fillRect(plateX + plateW - 12, plateY + 1.5, 10, 4);

  // Rejilla difusora inferior arqueada en amarillo + guiones negros
  ctx.strokeStyle = '#FFEE00';
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(bx + 4, plateY + 7);
  ctx.quadraticCurveTo(centerX, plateY + 16, bx + beakerW - 4, plateY + 7);
  ctx.stroke();
  ctx.setLineDash([]);

  // Patas del trípode en tinta negra inclinadas hasta la mesa
  ctx.strokeStyle = '#1C1B18';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx + 10, plateY + 7);
  ctx.lineTo(bx - 12, footY);
  ctx.moveTo(bx + beakerW - 10, plateY + 7);
  ctx.lineTo(bx + beakerW + 12, footY);
  ctx.stroke();

  // Mechero Bunsen central: vástago crema achurado + collarín bronce + llave de gas + base roja
  const stemTop = bottomY + 21;
  const stemH = Math.max(8, footY - 9 - stemTop);
  ctx.fillStyle = '#F4EFE6';
  ctx.strokeStyle = '#1C1B18';
  ctx.lineWidth = 2.6;
  ctx.fillRect(centerX - 6, stemTop, 12, stemH);
  ctx.strokeRect(centerX - 6, stemTop, 12, stemH);

  // Achurado cómic en el vástago + collarín regulador de aire + válvula azul
  ctx.strokeStyle = 'rgba(28, 27, 24, 0.35)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let sy = stemTop + 3; sy < stemTop + stemH - 2; sy += 4) {
    ctx.moveTo(centerX - 4, sy);
    ctx.lineTo(centerX + 4, sy - 2);
  }
  ctx.stroke();

  const collarY = stemTop + stemH - 11;
  ctx.fillStyle = '#F5D033';
  ctx.strokeStyle = '#1C1B18';
  ctx.lineWidth = 2;
  ctx.fillRect(centerX - 8, collarY, 16, 5);
  ctx.strokeRect(centerX - 8, collarY, 16, 5);

  ctx.fillStyle = '#8AB8CE';
  ctx.fillRect(centerX + 6, footY - 8, 12, 4);
  ctx.strokeRect(centerX + 6, footY - 8, 12, 4);

  ctx.fillStyle = '#E03C31';
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(centerX - 22, footY - 9, 44, 10, 4);
  } else {
    ctx.rect(centerX - 22, footY - 9, 44, 10);
  }
  ctx.fill();
  ctx.stroke();

  const tNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (canvasState.burnerActive && canvasState.targetTemperature > 20) {
    const heatNorm = Math.min(1, Math.max(0.2, (canvasState.targetTemperature - 20) / 420));
    const isTestFlame = Boolean(canvasState.flameTestActive && canvasState.activeFlameColor);
    const outerColor = isTestFlame ? canvasState.activeFlameColor : '#FF6B00';
    const midColor = '#FFEE00';
    const coreColor = isTestFlame ? '#FFFFFF' : '#00F0FF';

    // Resplandor incandescente en la rejilla difusora
    const plateGlow = ctx.createRadialGradient(centerX, plateY + 6, 3, centerX, plateY + 6, beakerW * 0.46);
    plateGlow.addColorStop(0, `rgba(255, 107, 0, ${(0.25 + heatNorm * 0.42).toFixed(2)})`);
    plateGlow.addColorStop(1, 'rgba(255, 107, 0, 0)');
    ctx.fillStyle = plateGlow;
    ctx.beginPath();
    ctx.ellipse(centerX, plateY + 6, beakerW * 0.44, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const sway = Math.sin(tNow * 0.022) * (2.5 + heatNorm * 2.5) + (Math.random() - 0.5) * 1.6;
    const flameH = 22 + heatNorm * 14 + Math.sin(tNow * 0.036) * 3.8;
    const baseHalfW = 10 + heatNorm * 4;

    // Capa 1: Manto exterior con lenguas laterales y contorno cómic negro
    ctx.fillStyle = outerColor;
    ctx.strokeStyle = '#1C1B18';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(centerX - baseHalfW, stemTop + 1);
    ctx.quadraticCurveTo(centerX - baseHalfW * 1.15, stemTop - flameH * 0.45, centerX - 4 + sway * 0.4, stemTop - flameH * 0.65);
    ctx.quadraticCurveTo(centerX + sway, stemTop - flameH, centerX + 4 + sway * 0.3, stemTop - flameH * 0.62);
    ctx.quadraticCurveTo(centerX + baseHalfW * 1.15, stemTop - flameH * 0.42, centerX + baseHalfW, stemTop + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Capa 2: Llama media amarilla viva
    ctx.fillStyle = midColor;
    ctx.beginPath();
    ctx.moveTo(centerX - baseHalfW * 0.66, stemTop);
    ctx.quadraticCurveTo(centerX + sway * 0.65, stemTop - flameH * 0.78, centerX + baseHalfW * 0.66, stemTop);
    ctx.closePath();
    ctx.fill();

    // Capa 3: Cono interno azul oxidante de alta temperatura
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.moveTo(centerX - 4.2, stemTop);
    ctx.quadraticCurveTo(centerX + sway * 0.35, stemTop - flameH * 0.45, centerX + 4.2, stemTop);
    ctx.closePath();
    ctx.fill();

    // Ondas térmicas ascendentes alrededor del recipiente + micro-chispas ocasionales
    if (!cachedReducedMotion) {
      ctx.strokeStyle = 'rgba(255, 238, 0, 0.55)';
      ctx.lineWidth = 1.6;
      [-1, 1].forEach((dir) => {
        const waveOff = ((tNow * 0.04) % 16);
        ctx.beginPath();
        const wx = centerX + dir * (beakerW * 0.42);
        ctx.moveTo(wx, plateY - waveOff);
        ctx.quadraticCurveTo(wx + dir * 5, plateY - 8 - waveOff, wx - dir * 3, plateY - 16 - waveOff);
        ctx.stroke();
      });
      if (Math.random() < 0.25 + heatNorm * 0.35) {
        pushParticle({
          type: 'spark',
          x: centerX + (Math.random() - 0.5) * 14,
          y: stemTop - flameH * 0.5,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -(1.2 + Math.random() * 1.8),
          size: 1.8 + Math.random() * 1.4,
          color: Math.random() > 0.4 ? '#FFEE00' : outerColor,
          life: 24
        });
      }
    }
  } else if (canvasState.burnerActive && canvasState.targetTemperature < 20) {
    const pulse = 0.75 + 0.25 * Math.sin(tNow * 0.008);
    const frostGrad = ctx.createRadialGradient(centerX, plateY + 6, 4, centerX, plateY + 6, beakerW * 0.48);
    frostGrad.addColorStop(0, `rgba(0, 240, 255, ${(0.62 * pulse).toFixed(2)})`);
    frostGrad.addColorStop(0.55, 'rgba(214, 236, 250, 0.38)');
    frostGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = frostGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, plateY + 6, beakerW * 0.42, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Estrellas de escarcha criogénica en cómic
    if (!cachedReducedMotion) {
      [-1, 0, 1].forEach((idx) => {
        const fx = centerX + idx * (beakerW * 0.25);
        const fy = plateY + 5 + Math.sin(tNow * 0.006 + idx) * 2.5;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1C1B18';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 4);
        ctx.lineTo(fx + 1.4, fy - 1.2);
        ctx.lineTo(fx + 4, fy);
        ctx.lineTo(fx + 1.4, fy + 1.2);
        ctx.lineTo(fx, fy + 4);
        ctx.lineTo(fx - 1.4, fy + 1.2);
        ctx.lineTo(fx - 4, fy);
        ctx.lineTo(fx - 1.4, fy - 1.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }
  }
  ctx.restore();
}

function drawPrecipitatesAndSolids(ctx, bx, bottomY, beakerW, vType = 'beaker', env = {}) {
  const {
    liqTopY = bottomY,
    hasLiquid = false,
    beakerH = 200,
    maxCapacityMl = 250,
    k = 1,
    now = 0
  } = env;

  if (canvasState.precipitates.length > 0) {
    const latest = canvasState.precipitates[canvasState.precipitates.length - 1];
    const stirLift = canvasState.stirrerActive && hasLiquid ? 0.58 : 1.0;
    const layerH = Math.min(28, (7 + canvasState.precipitates.reduce((acc, p) => acc + (p.mass || 1), 0) * 0.24) * stirLift);
    const waveShift = canvasState.stirrerActive && hasLiquid && !cachedReducedMotion ? Math.sin(now * 0.012) * 5 : 0;

    ctx.save();
    ctx.fillStyle = latest.color || '#F4EFE6';
    ctx.strokeStyle = '#1C1B18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + 4, bottomY);
    ctx.lineTo(bx + 4, bottomY - layerH);
    ctx.quadraticCurveTo(bx + beakerW * 0.3, bottomY - layerH - 4 + waveShift, bx + beakerW * 0.5, bottomY - layerH - Math.abs(waveShift * 0.5));
    ctx.quadraticCurveTo(bx + beakerW * 0.72, bottomY - layerH + 3 - waveShift, bx + beakerW - 4, bottomY - layerH);
    ctx.lineTo(bx + beakerW - 4, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (canvasState.stirrerActive && hasLiquid && !cachedReducedMotion && Math.random() < chanceK(0.35, k)) {
      pushParticle({
        type: latest.sparkling || latest.id === 'PbI2' || latest.formula === 'PbI₂' ? 'crystal_flake' : 'colloid_drift',
        x: bx + 16 + Math.random() * Math.max(12, beakerW - 32),
        y: bottomY - layerH - Math.random() * 14,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -(0.5 + Math.random() * 0.9),
        size: 2.2 + Math.random() * 1.8,
        color: latest.sparkling ? '#FFEE00' : (latest.color || '#F4EFE6'),
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: 0.15,
        life: 52
      });
    }

    if (latest.sparkling || latest.id === 'PbI2' || latest.formula === 'PbI₂') {
      for (let i = 0; i < 8; i++) {
        const sx = bx + 14 + ((i * 31 + Math.floor(performance.now() * 0.03)) % Math.max(16, beakerW - 28));
        const sy = bottomY - 4 - (i % 3) * 4.5 - (canvasState.stirrerActive && hasLiquid ? Math.abs(Math.sin(now * 0.008 + i)) * 18 : 0);
        ctx.fillStyle = '#FFEE00';
        ctx.strokeStyle = '#1C1B18';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 3.5);
        ctx.lineTo(sx + 1.4, sy - 1.2);
        ctx.lineTo(sx + 3.5, sy);
        ctx.lineTo(sx + 1.4, sy + 1.2);
        ctx.lineTo(sx, sy + 3.5);
        ctx.lineTo(sx - 1.4, sy + 1.2);
        ctx.lineTo(sx - 3.5, sy);
        ctx.lineTo(sx - 1.4, sy - 1.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  const hasActiveSurfaceDarter = hasLiquid && (canvasState.surfaceDarters || []).length > 0;
  const rawSolids = canvasState.contents.filter(
    (c) => c.state === 'solido' && (!hasActiveSurfaceDarter || !['na', 'k', 'li'].includes(String(c.id || '').toLowerCase()))
  );
  const activeSolids = rawSolids.filter((s) => (1 - (canvasState.dissolveProgressById?.[s.id] || 0)) > 0.03);
  let solidPileTopY = bottomY - 4;

  if (activeSolids.length > 0) {
    const moundW = vType === 'test_tube' ? beakerW * 0.84 : beakerW * 0.90;
    const moundCenter = bx + beakerW * 0.5;
    const effectiveSolidVol = activeSolids.reduce((acc, s) => {
      const remFrac = Math.max(0, 1 - (canvasState.dissolveProgressById?.[s.id] || 0));
      const baseVol = Number(s.volumeMl) || ((Number(s.massG ?? s.amount) || 5) / 2.2);
      return acc + baseVol * remFrac;
    }, 0);
    const solidFillFrac = Math.min(0.86, effectiveSolidVol / Math.max(1, maxCapacityMl));
    const stirFlattenFactor = canvasState.stirrerActive ? (hasLiquid ? 0.45 : 0.78) : 1.0;
    const rawMoundH = (8 + solidFillFrac * (beakerH - 24)) * stirFlattenFactor;
    const moundH = Math.max(4, Math.min(beakerH * 0.84, rawMoundH));
    solidPileTopY = bottomY - moundH;
    const isMoltenGallium = activeSolids.some((s) => String(s.id || '').toLowerCase() === 'ga') && (canvasState.temperature || 20) >= 29.7;
    const hasMagnetic = activeSolids.some((s) => (s.physics || getSubstancePhysicsProfile(s)).magnetic) && canvasState.stirrerActive;

    // Dibujar estratos reales apilables para reflejar llenado físico con sólidos no disueltos
    const stackCount = Math.min(4, activeSolids.length);
    let layerCursorY = bottomY - 2;
    activeSolids.slice(-stackCount).forEach((s, idx) => {
      const frac = 1 / stackCount;
      const bandH = moundH * frac;
      const topY = layerCursorY - bandH;
      const dryShakeX = canvasState.stirrerActive && !hasLiquid && !cachedReducedMotion ? Math.sin(now * 0.03 + idx) * 2.5 : 0;
      const topPeak = hasMagnetic && idx === stackCount - 1
        ? topY - Math.min(20, moundH * 0.55)
        : (isMoltenGallium ? topY + 3 : topY - (canvasState.stirrerActive ? 1 : 6));

      ctx.save();
      ctx.fillStyle = isMoltenGallium && String(s.id || '').toLowerCase() === 'ga'
        ? '#CBD5E1'
        : (s.color || '#D4C4A8');
      ctx.strokeStyle = '#1C1B18';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(moundCenter - moundW * 0.5, layerCursorY);
      ctx.lineTo(moundCenter - moundW * 0.46 + dryShakeX, topY + 4);
      ctx.quadraticCurveTo(moundCenter + dryShakeX, topPeak, moundCenter + moundW * 0.46 + dryShakeX, topY + 4);
      ctx.lineTo(moundCenter + moundW * 0.5, layerCursorY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      layerCursorY = topY + 2;
    });
  }

  // Partículas/granos físicos individuales con disolución S(T), magnetismo y vórtice 3D al agitar
  const grains = canvasState.physGrains || [];
  if (grains.length > 0) {
    const liquidLayers = hasLiquid ? computeLiquidLayers(canvasState.contents, canvasState.mixingLevel) : [];
    const topLiquidDensity = liquidLayers.length > 0 ? liquidLayers[liquidLayers.length - 1].density : 1.0;
    const isStirring = Boolean(canvasState.stirrerActive && !cachedReducedMotion);
    const stirCx = bx + beakerW * 0.5;

    ctx.save();
    grains.forEach((gr, gIdx) => {
      if (hasActiveSurfaceDarter && ['na', 'k', 'li'].includes(String(gr.rawId || '').toLowerCase())) return;
      if (gr.meltingPointC && (canvasState.temperature || 20) >= gr.meltingPointC) return;

      const dissProg = canvasState.dissolveProgressById?.[gr.rawId] ?? 0;
      const remFrac = Math.max(0, 1 - dissProg);
      if (remFrac <= 0.03) return; // Soluto completamente disuelto en fase acuosa

      // Ir ocultando progresivamente granos conforme aumenta el porcentaje disuelto
      const survivalThreshold = ((gIdx % 10) + 0.5) / 10;
      if (remFrac < survivalThreshold * 0.85) return;

      const grainScale = Math.max(0.42, Math.sqrt(remFrac));
      const drawSize = gr.size * grainScale;
      ctx.globalAlpha = Math.max(0.28, Math.min(1, remFrac * 1.4));

      let gx;
      let gy;
      if (isStirring && gr.magnetic) {
        // Sólidos ferromagnéticos (Fe, Fe3O4, Ni, Co) forman cresta/remolino pegado al rotor magnético
        const magAngle = (now * 0.022) + gIdx * 0.85;
        const magSpan = vType === 'test_tube' ? 7 : 18;
        gx = stirCx + Math.cos(magAngle) * magSpan * (0.35 + (gIdx % 4) * 0.16);
        gy = bottomY - 9 - (gIdx % 5) * 4.2 - Math.abs(Math.sin(magAngle)) * 6;
      } else if (isStirring && hasLiquid) {
        // Órbita helicoidal 3D realista empujada por el vórtice del agitador
        const omega = 0.0085 + (0.004 * (1 - gr.orbitRadius));
        const theta = gr.orbitPhase + (now * omega) + gIdx * 0.45;
        const verticalCycle = (0.12 + ((gIdx * 0.17 + now * 0.00075) % 0.80));
        const verticalSpan = Math.max(14, bottomY - liqTopY - 8);
        gy = bottomY - 7 - verticalCycle * verticalSpan;
        // Perfil embudo del vórtice: más estrecho cerca del fondo central, más ancho arriba
        const coneScale = 0.55 + verticalCycle * 0.45;
        const spreadX = (beakerW * 0.38) * (gr.orbitRadius / 0.34) * coneScale;
        gx = stirCx + Math.cos(theta) * spreadX;
      } else if (isStirring && !hasLiquid) {
        // Sólidos secos sin líquido vibran y saltan golpeados por la barra magnética giratoria
        const jitterPhase = now * 0.025 + gIdx * 1.7;
        const drySpan = beakerW * 0.36;
        gx = stirCx + Math.sin(jitterPhase) * drySpan * (0.25 + (gIdx % 5) * 0.15);
        gy = bottomY - 6 - Math.abs(Math.cos(jitterPhase * 1.3)) * Math.max(8, Math.min(22, bottomY - solidPileTopY + 8));
      } else if (hasLiquid) {
        gx = bx + beakerW * gr.xNorm;
        gy = computeBuoyancyTargetY(gr.density, topLiquidDensity, liqTopY, bottomY, solidPileTopY);
        if (gr.floatsInWater) {
          gy += Math.sin((now * 0.006) + gIdx) * 1.4;
        } else {
          gy = Math.min(bottomY - 5, solidPileTopY + ((gIdx * 7) % Math.max(6, (bottomY - solidPileTopY))));
        }
      } else {
        gx = bx + beakerW * gr.xNorm;
        gy = Math.min(bottomY - 5, solidPileTopY + ((gIdx * 7) % Math.max(6, (bottomY - solidPileTopY))));
      }

      ctx.fillStyle = gr.color || '#8AB8CE';
      ctx.strokeStyle = '#1C1B18';
      ctx.lineWidth = 1.25;
      if (gr.style === 'crystal') {
        ctx.beginPath();
        ctx.moveTo(gx, gy - drawSize);
        ctx.lineTo(gx + drawSize, gy);
        ctx.lineTo(gx, gy + drawSize);
        ctx.lineTo(gx - drawSize, gy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.rect(gx - drawSize * 0.7, gy - drawSize * 0.55, drawSize * 1.4, drawSize * 1.1);
        ctx.fill();
        ctx.stroke();
      }
    });
    ctx.restore();
  }
}

function drawSpecialColumnEffects(ctx, bx, by, bottomY, beakerW, beakerH, liqTopY, k) {
  const col = canvasState.columnEffect;
  if (!col) return;

  if (col.type === 'faraoh_snake') {
    col.heightRatio = Math.min(col.targetHeightRatio || 0.84, (col.heightRatio || 0.08) + 0.0045 * k);
    const snakeH = beakerH * col.heightRatio;
    const snakeW = Math.min(44, beakerW * 0.28);
    const sx = bx + beakerW * 0.5;
    const topY = bottomY - snakeH;

    ctx.save();
    ctx.fillStyle = '#1C1B18';
    ctx.strokeStyle = '#F5D033';
    ctx.lineWidth = 1.5;
    const segments = 14;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const segY = bottomY - t * snakeH;
      const curveX = sx + Math.sin(t * Math.PI * 1.6) * 10;
      const radius = (snakeW * 0.5) * (1 - t * 0.28);
      ctx.beginPath();
      ctx.arc(curveX, segY, Math.max(4, radius), 0, Math.PI * 2);
      ctx.fill();
    }
    const fumeChance = 1 - Math.pow(1 - 0.45, Math.max(0, k));
    if (col.heightRatio < (col.targetHeightRatio || 0.84) && Math.random() < fumeChance) {
      pushParticle({
        type: 'fume',
        x: sx + (Math.random() - 0.5) * 20,
        y: topY,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -(1.0 + Math.random() * 1.4),
        size: 10 + Math.random() * 12,
        color: 'rgba(244, 239, 230, 0.35)',
        life: 65
      });
    }
    ctx.restore();
  } else if (col.type === 'thermite') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    ctx.save();
    if (!cachedLowQuality) {
      ctx.globalCompositeOperation = 'lighter';
    }
    const cx = bx + beakerW * 0.5;
    const grad = ctx.createRadialGradient(cx, bottomY - 12, 4, cx, bottomY - 16, beakerW * 0.42);
    grad.addColorStop(0, '#FFEE00');
    grad.addColorStop(0.5, '#FF6B00');
    grad.addColorStop(1, 'rgba(224, 60, 49, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, bottomY - 10, beakerW * 0.38, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();

    const sparkChance = 1 - Math.pow(1 - 0.55, Math.max(0, k));
    if (Math.random() < sparkChance) {
      pushParticle({
        type: 'spark',
        x: cx + (Math.random() - 0.5) * 40,
        y: bottomY - 14,
        vx: (Math.random() - 0.5) * 3.5,
        vy: -(2.0 + Math.random() * 4.2),
        size: 2.5 + Math.random() * 2.0,
        color: Math.random() > 0.4 ? '#FFEE00' : '#FF6B00',
        life: 45
      });
    }
  } else if (col.type === 'chemiluminescence') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    ctx.save();
    const cx = bx + beakerW * 0.5;
    const midY = (liqTopY + bottomY) * 0.5;
    const pulse = 0.28 + 0.14 * Math.sin(performance.now() * 0.008);
    const grad = ctx.createRadialGradient(cx, midY, 6, cx, midY, beakerW * 0.46);
    grad.addColorStop(0, `rgba(0, 240, 255, ${pulse.toFixed(2)})`);
    grad.addColorStop(1, 'rgba(0, 240, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(bx + 6, liqTopY, beakerW - 12, Math.max(10, bottomY - liqTopY));
    ctx.restore();
  } else if (col.type === 'combustion_flame') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    const cx = bx + beakerW * 0.5;
    const baseFlameY = Math.min(bottomY - 12, liqTopY + 8);
    const flameColor = col.color || '#FF6B00';
    const sway = Math.sin(performance.now() * 0.025) * 6;
    const fh = 42 + Math.sin(performance.now() * 0.04) * 7;
    ctx.save();
    ctx.fillStyle = flameColor;
    ctx.strokeStyle = '#1C1B18';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 18, baseFlameY);
    ctx.quadraticCurveTo(cx - 22, baseFlameY - fh * 0.5, cx + sway, baseFlameY - fh);
    ctx.quadraticCurveTo(cx + 22, baseFlameY - fh * 0.5, cx + 18, baseFlameY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFEE00';
    ctx.beginPath();
    ctx.moveTo(cx - 9, baseFlameY);
    ctx.quadraticCurveTo(cx + sway * 0.6, baseFlameY - fh * 0.65, cx + 9, baseFlameY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (col.type === 'chemical_volcano') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    const cx = bx + beakerW * 0.5;
    if (Math.random() < 1 - Math.pow(1 - 0.55, Math.max(0, k))) {
      pushParticle({
        type: 'spark',
        x: cx + (Math.random() - 0.5) * 18,
        y: bottomY - 18,
        vx: (Math.random() - 0.5) * 3.4,
        vy: -(2.6 + Math.random() * 4.0),
        size: 2.6 + Math.random() * 2.0,
        color: Math.random() > 0.4 ? '#FF1E8E' : '#FF6B00',
        life: 44
      });
    }
  } else if (col.type === 'atp_energy_pulse') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    const atpChance = 1 - Math.pow(1 - 0.35, Math.max(0, k));
    if (Math.random() < atpChance) {
      pushParticle({
        type: 'spark',
        x: bx + 20 + Math.random() * (beakerW - 40),
        y: bottomY - 14 - Math.random() * Math.max(12, (bottomY - liqTopY) * 0.6),
        vx: (Math.random() - 0.5) * 1.0,
        vy: -(0.8 + Math.random() * 1.4),
        size: 2.4,
        color: Math.random() > 0.5 ? '#74B743' : '#00F0FF',
        life: 35
      });
    }
  } else if (col.type === 'elephant_toothpaste') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    col.heightRatio = Math.min(col.targetHeightRatio || 0.96, (col.heightRatio || 0.12) + 0.011 * k);
    const foamH = beakerH * col.heightRatio;
    const fx = bx + beakerW * 0.5;
    const foamTopY = bottomY - foamH;
    const foamW = Math.min(beakerW * 0.78, 56);

    ctx.save();
    const segs = 11;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const py = bottomY - t * foamH;
      const px = fx + Math.sin(t * Math.PI * 2 + performance.now() * 0.005) * 6;
      const rad = foamW * (0.34 + 0.14 * Math.sin(t * Math.PI));
      ctx.fillStyle = i % 2 === 0 ? '#F4EFE6' : '#FEF08A';
      ctx.strokeStyle = '#1C1B18';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(6, rad), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (Math.random() < 1 - Math.pow(1 - 0.45, Math.max(0, k))) {
      pushParticle({
        type: 'fume',
        x: fx + (Math.random() - 0.5) * 28,
        y: foamTopY,
        vx: (Math.random() - 0.5) * 1.2,
        vy: -(1.2 + Math.random() * 1.5),
        size: 10 + Math.random() * 12,
        color: 'rgba(254, 240, 138, 0.58)',
        life: 58
      });
    }
    ctx.restore();
  } else if (col.type === 'genie_smoke') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    const cx = bx + beakerW * 0.5;
    if (Math.random() < 1 - Math.pow(1 - 0.65, Math.max(0, k))) {
      pushParticle({
        type: 'fume',
        x: cx + (Math.random() - 0.5) * 22,
        y: by + 24,
        vx: (Math.random() - 0.5) * 1.0,
        vy: -(1.6 + Math.random() * 2.2),
        size: 12 + Math.random() * 16,
        color: 'rgba(248, 250, 252, 0.68)',
        life: 82
      });
    }
  } else if (col.type === 'sublimation_violet') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    const cx = bx + beakerW * 0.5;
    ctx.save();
    const grad = ctx.createLinearGradient(0, bottomY, 0, by + 10);
    grad.addColorStop(0, 'rgba(147, 51, 234, 0.12)');
    grad.addColorStop(0.55, 'rgba(147, 51, 234, 0.42)');
    grad.addColorStop(1, 'rgba(168, 85, 247, 0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(bx + 6, by + 14, beakerW - 12, bottomY - by - 14);
    ctx.restore();
    if (Math.random() < 1 - Math.pow(1 - 0.5, Math.max(0, k))) {
      pushParticle({
        type: 'fume',
        x: cx + (Math.random() - 0.5) * 28,
        y: bottomY - 18,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -(1.0 + Math.random() * 1.6),
        size: 11 + Math.random() * 14,
        color: 'rgba(147, 51, 234, 0.52)',
        life: 85
      });
    }
  } else if (col.type === 'dazzling_flash') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    const cx = bx + beakerW * 0.5;
    const fy = bottomY - 26;
    const pulse = 0.65 + 0.35 * Math.sin(performance.now() * 0.03);
    ctx.save();
    const grad = ctx.createRadialGradient(cx, fy, 4, cx, fy, beakerW * 0.68);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.4, `rgba(254, 240, 138, ${pulse.toFixed(2)})`);
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, fy, beakerW * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (col.type === 'artificial_blood' || col.type === 'prussian_blue') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    const isBlood = col.type === 'artificial_blood';
    const swirlColor = isBlood ? 'rgba(153, 0, 0, 0.45)' : 'rgba(0, 31, 63, 0.45)';
    const cx = bx + beakerW * 0.5;
    const midY = (liqTopY + bottomY) * 0.5;
    ctx.save();
    ctx.strokeStyle = swirlColor;
    ctx.lineWidth = 4;
    for (let s = 0; s < 3; s++) {
      const ang = performance.now() * 0.008 + s * 2.1;
      ctx.beginPath();
      ctx.arc(cx, midY + (s - 1) * 14, Math.max(8, beakerW * (0.14 + s * 0.06)), ang, ang + Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  } else if (col.type === 'aqua_regia') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    if (Math.random() < 1 - Math.pow(1 - 0.45, Math.max(0, k))) {
      pushParticle({
        type: 'fume',
        x: bx + beakerW * 0.5 + (Math.random() - 0.5) * 26,
        y: Math.max(by + 20, liqTopY),
        vx: (Math.random() - 0.5) * 1.1,
        vy: -(1.1 + Math.random() * 1.6),
        size: 10 + Math.random() * 12,
        color: 'rgba(234, 88, 12, 0.48)',
        life: 70
      });
    }
  } else if (col.type === 'glass_attack') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    if (Math.random() < 1 - Math.pow(1 - 0.35, Math.max(0, k))) {
      pushParticle({
        type: 'bubble',
        x: Math.random() > 0.5 ? bx + 9 : bx + beakerW - 9,
        y: bottomY - 12 - Math.random() * Math.max(10, bottomY - liqTopY - 12),
        vx: 0,
        vy: -0.7,
        size: 2.2,
        minY: liqTopY,
        life: 48
      });
    }
  } else if (col.type === 'magnetite_stir') {
    col.timer = (col.timer || 0) - k;
    if (col.timer <= 0) {
      canvasState.columnEffect = null;
      return;
    }
    const cx = bx + beakerW * 0.5;
    ctx.save();
    ctx.fillStyle = '#1C1B18';
    for (let s = -2; s <= 2; s++) {
      const spX = cx + s * 7 + (canvasState.stirrerActive ? Math.sin(performance.now() * 0.02 + s) * 2 : 0);
      const spH = 12 - Math.abs(s) * 2.5 + (canvasState.stirrerActive ? 5 : 0);
      ctx.beginPath();
      ctx.moveTo(spX - 3, bottomY - 4);
      ctx.lineTo(spX, bottomY - 4 - spH);
      ctx.lineTo(spX + 3, bottomY - 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSurfaceDarters(ctx, bx, liqTopY, beakerW, k) {
  const spawnChance = 1 - Math.pow(1 - 0.45, Math.max(0, k));
  for (let i = canvasState.surfaceDarters.length - 1; i >= 0; i--) {
    const d = canvasState.surfaceDarters[i];
    d.timer -= k;
    if (d.timer <= 0) {
      canvasState.surfaceDarters.splice(i, 1);
      continue;
    }
    d.x += d.vx * k;
    if (d.x < 0.12) {
      d.x = 0.12;
      d.vx = Math.abs(d.vx);
    } else if (d.x > 0.88) {
      d.x = 0.88;
      d.vx = -Math.abs(d.vx);
    }

    const px = bx + d.x * beakerW;
    const py = liqTopY;

    if (Math.random() < spawnChance) {
      pushParticle({
        type: 'spark',
        x: px + (Math.random() - 0.5) * 4,
        y: py - 2,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -(1.0 + Math.random() * 2.0),
        size: 2.0,
        color: d.color || '#FFEE00',
        life: 25
      });
      pushParticle({
        type: 'fume',
        x: px,
        y: py - 4,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -(0.8 + Math.random() * 1.2),
        size: 5 + Math.random() * 6,
        color: 'rgba(244, 239, 230, 0.4)',
        life: 40
      });
    }

    ctx.save();
    if (!cachedLowQuality) {
      ctx.globalCompositeOperation = 'lighter';
    }
    const grad = ctx.createRadialGradient(px, py, 1, px, py, d.radius * 2.2);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.5, d.color || '#FFEE00');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1, d.radius * 2.2), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }
}

function updateAndDrawParticles(ctx, env) {
  const { bx, beakerW, liqTopY, bottomY, hasLiquid, h, k } = env;

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    if (p.delay && p.delay > 0) {
      p.delay -= k;
      continue;
    }

    p.life -= k;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }

    p.x += (p.vx || 0) * k;
    p.y += (p.vy || 0) * k;

    if (p.type === 'liquid_drop' || p.type === 'solid_drop') {
      p.vy += 0.22 * k;
      if (p.type === 'liquid_drop') {
        const stretch = Math.min(2.1, 1 + Math.abs(p.vy || 0) * 0.12);
        const angle = Math.atan2(p.vy || 1, p.vx || 0);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#1C1B18';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          Math.max(0.8, p.size * stretch),
          Math.max(0.8, p.size / Math.sqrt(stretch)),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF8';
        ctx.beginPath();
        ctx.arc(-p.size * 0.25, -p.size * 0.2, Math.max(0.5, p.size * 0.25), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        // Líneas de velocidad cómic arriba del grano sólido
        ctx.strokeStyle = '#1C1B18';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x - 1.5, p.y - p.size - 2);
        ctx.lineTo(p.x - 1.5, p.y - p.size - 7);
        ctx.moveTo(p.x + 1.5, p.y - p.size - 3);
        ctx.lineTo(p.x + 1.5, p.y - p.size - 8);
        ctx.stroke();

        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#1C1B18';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.rect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (hasLiquid && p.y >= liqTopY) {
        if (!p.enteredLiquid) {
          p.enteredLiquid = true;
          const x01 = Math.max(0, Math.min(1, (p.x - bx) / Math.max(1, beakerW)));
          const impulse = p.type === 'liquid_drop' ? p.size * 1.6 : p.size * 2.4;
          disturbSurface(surface, x01, impulse);
          beakerSpring.v -= (0.25 * p.size) / 5;
          const splashCount = cachedLowQuality ? 1 : (p.type === 'liquid_drop' ? 2 : 3);
          for (let s = 0; s < splashCount; s++) {
            pushParticle({
              type: 'splash',
              x: p.x,
              y: liqTopY - 1,
              vx: (Math.random() - 0.5) * 3.2,
              vy: -(1.6 + Math.random() * 2.4),
              size: Math.max(1.2, p.size * 0.55),
              color: p.color,
              life: 18
            });
          }
          if (p.type === 'liquid_drop') {
            particles.splice(i, 1);
            continue;
          }
        }
        // Sólidos dentro del líquido obedecen flotación o arrastre viscoso hasta el fondo
        if (p.floatsInWater) {
          p.y = liqTopY + 1;
          p.vy = 0;
          p.vx *= Math.pow(0.9, k);
        } else {
          p.vy = Math.min(2.2, p.vy * Math.pow(0.84, k));
          p.vx *= Math.pow(0.92, k);
        }
        if (p.y >= bottomY - 6) {
          particles.splice(i, 1);
        }
      } else if (!hasLiquid && p.y >= bottomY - 6) {
        beakerSpring.v -= (0.25 * p.size) / 5;
        if (p.type === 'liquid_drop') {
          const splashCount = cachedLowQuality ? 1 : 2;
          for (let s = 0; s < splashCount; s++) {
            pushParticle({
              type: 'splash',
              x: p.x,
              y: bottomY - 5,
              vx: (Math.random() - 0.5) * 2.8,
              vy: -(1.2 + Math.random() * 1.8),
              size: Math.max(1.2, p.size * 0.5),
              color: p.color,
              life: 16
            });
          }
        } else {
          const dustCount = cachedLowQuality ? 1 : 2;
          for (let s = 0; s < dustCount; s++) {
            pushParticle({
              type: 'fume',
              x: p.x + (Math.random() - 0.5) * 6,
              y: bottomY - 5,
              vx: (Math.random() - 0.5) * 1.4,
              vy: -(0.4 + Math.random() * 0.6),
              size: 4 + Math.random() * 4,
              color: 'rgba(244, 239, 230, 0.35)',
              life: 30
            });
          }
        }
        particles.splice(i, 1);
      }
    } else if (p.type === 'splash') {
      p.vy += 0.25 * k;
      ctx.save();
      ctx.strokeStyle = p.color || '#8AB8CE';
      ctx.lineWidth = Math.max(1, p.size);
      ctx.lineCap = 'round';
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 18));
      ctx.beginPath();
      ctx.moveTo(p.x - (p.vx || 0) * 1.4, p.y - (p.vy || 0) * 1.4);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.restore();
    } else if (p.type === 'crystal_flake') {
      p.rotation = (p.rotation || 0) + (p.rotSpeed || 0.1) * k;
      p.vy = (p.vy || 1.2) * Math.pow(0.99, k);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      const shimmer = Math.abs(Math.sin(p.rotation * 2));
      ctx.fillStyle = p.color || '#FFEE00';
      ctx.globalAlpha = 0.55 + shimmer * 0.45;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      ctx.restore();
      if (p.y >= bottomY - 6) {
        particles.splice(i, 1);
      }
    } else if (p.type === 'colloid_drift') {
      ctx.save();
      ctx.fillStyle = p.color || '#F4EFE6';
      ctx.globalAlpha = Math.min(0.85, p.life / 70);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.8, p.size), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (p.y >= bottomY - 8) {
        particles.splice(i, 1);
      }
    } else if (p.type === 'bubble') {
      const bxPos = p.x + Math.sin(p.life * 0.2) * 1.5;
      ctx.save();
      ctx.fillStyle = 'rgba(244, 239, 230, 0.55)';
      ctx.strokeStyle = '#1C1B18';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bxPos, p.y, Math.max(1.2, p.size), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.arc(bxPos - p.size * 0.3, p.y - p.size * 0.3, Math.max(0.5, p.size * 0.28), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (p.y <= p.minY) {
        particles.splice(i, 1);
      }
    } else if (p.type === 'fume') {
      p.size += 0.14 * k;
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.strokeStyle = 'rgba(28, 27, 24, 0.48)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.size), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.size), Math.PI * 1.05, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
    } else if (p.type === 'gas_puff') {
      p.size += 0.11 * k;
      ctx.save();
      const gRgba = parseCssColorToRgba(p.color || '#D6ECFA', 0.45);
      ctx.globalAlpha = Math.max(0.08, Math.min(0.65, p.life / 85));
      ctx.fillStyle = `rgba(${gRgba.r}, ${gRgba.g}, ${gRgba.b}, 0.58)`;
      ctx.strokeStyle = '#1C1B18';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.5, p.size), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.5, p.size), Math.PI * 1.0, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();
    } else if (p.type === 'comic_tag') {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 22));
      ctx.translate(p.x, p.y);
      ctx.rotate(-0.07);
      const label = String(p.text || '¡REACCIÓN!');
      const bw = Math.max(66, label.length * 9 + 18);
      const bh = 22;
      ctx.fillStyle = '#1C1B18';
      ctx.fillRect(-bw * 0.5 + 2, -bh * 0.5 + 2, bw, bh);
      ctx.fillStyle = p.bg || '#FFEE00';
      ctx.strokeStyle = '#1C1B18';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.fillStyle = p.fg || '#1C1B18';
      ctx.font = "900 11px 'Courier New', monospace";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);
      ctx.restore();
    } else if (p.type === 'spark') {
      p.vy += 0.16 * k;
      const sparkW = Math.max(0.4, p.size * (p.life / 55));
      ctx.save();
      if (!cachedLowQuality) {
        ctx.globalCompositeOperation = 'lighter';
      }
      ctx.strokeStyle = p.color;
      ctx.lineWidth = sparkW;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x - (p.vx || 0) * 1.8, p.y - (p.vy || 0) * 1.8);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    } else if (p.type === 'shockwave') {
      p.radius += 7.0 * k;
      ctx.save();
      if (!cachedLowQuality) {
        ctx.globalCompositeOperation = 'lighter';
      }
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(0.2, 3 * (p.life / 30));
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    } else if (p.type === 'shard') {
      p.vy += 0.3 * k;
      p.rotation = (p.rotation || 0) + (p.rotSpeed || 0) * k;
      if (p.y >= h - 8 && p.vy > 0 && !p.bounced) {
        p.y = h - 8;
        p.vy *= -0.35;
        p.vx *= 0.6;
        p.rotSpeed *= 0.4;
        p.bounced = true;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 30));
      ctx.fillStyle = 'rgba(138, 184, 206, 0.35)';
      ctx.strokeStyle = '#F4EFE6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.85, p.size * 0.7);
      ctx.lineTo(-p.size * 0.7, p.size * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}

function defineVesselInteriorClip(ctx, vType, bx, by, beakerW, beakerH) {
  ctx.beginPath();
  if (vType === 'erlenmeyer') {
    const neckW = beakerW * 0.36;
    const neckLeft = bx + (beakerW - neckW) * 0.5;
    const neckRight = neckLeft + neckW;
    const neckBottom = by + beakerH * 0.28;
    ctx.moveTo(neckLeft + 2, by + 2);
    ctx.lineTo(neckLeft + 2, neckBottom);
    ctx.lineTo(bx + 6, by + beakerH - 10);
    ctx.quadraticCurveTo(bx + 6, by + beakerH - 2, bx + 16, by + beakerH - 2);
    ctx.lineTo(bx + beakerW - 16, by + beakerH - 2);
    ctx.quadraticCurveTo(bx + beakerW - 6, by + beakerH - 2, bx + beakerW - 6, by + beakerH - 10);
    ctx.lineTo(neckRight - 2, neckBottom);
    ctx.lineTo(neckRight - 2, by + 2);
    ctx.closePath();
  } else if (vType === 'test_tube') {
    const tubes = getTestTubeLayouts(bx, by, beakerW, beakerH);
    tubes.forEach((tb) => {
      ctx.moveTo(tb.x + 2, tb.top + 6);
      ctx.lineTo(tb.x + 2, tb.arcCenterY);
      ctx.arc(tb.x + tb.r, tb.arcCenterY, Math.max(2, tb.r - 2), Math.PI, 0, true);
      ctx.lineTo(tb.x + tb.w - 2, tb.top + 6);
      ctx.closePath();
    });
  } else {
    ctx.moveTo(bx + 2, by + 6);
    ctx.lineTo(bx + 2, by + beakerH - 12);
    ctx.quadraticCurveTo(bx + 2, by + beakerH - 2, bx + 14, by + beakerH - 2);
    ctx.lineTo(bx + beakerW - 14, by + beakerH - 2);
    ctx.quadraticCurveTo(bx + beakerW - 2, by + beakerH - 2, bx + beakerW - 2, by + beakerH - 12);
    ctx.lineTo(bx + beakerW - 2, by + 6);
    ctx.closePath();
  }
}

function strokeVesselOutline(ctx, vType, bx, by, beakerW, beakerH) {
  if (vType === 'erlenmeyer') {
    const neckW = beakerW * 0.36;
    const neckLeft = bx + (beakerW - neckW) * 0.5;
    const neckRight = neckLeft + neckW;
    const neckBottom = by + beakerH * 0.28;
    ctx.beginPath();
    ctx.moveTo(neckLeft - 5, by);
    ctx.lineTo(neckRight + 5, by);
    ctx.moveTo(neckLeft, by);
    ctx.lineTo(neckLeft, neckBottom);
    ctx.lineTo(bx + 4, by + beakerH - 10);
    ctx.quadraticCurveTo(bx + 4, by + beakerH, bx + 16, by + beakerH);
    ctx.lineTo(bx + beakerW - 16, by + beakerH);
    ctx.quadraticCurveTo(bx + beakerW - 4, by + beakerH, bx + beakerW - 4, by + beakerH - 10);
    ctx.lineTo(neckRight, neckBottom);
    ctx.lineTo(neckRight, by);
    ctx.stroke();
  } else if (vType === 'test_tube') {
    const tubes = getTestTubeLayouts(bx, by, beakerW, beakerH);
    tubes.forEach((tb) => {
      ctx.beginPath();
      ctx.moveTo(tb.x, tb.top);
      ctx.lineTo(tb.x, tb.arcCenterY);
      ctx.arc(tb.x + tb.r, tb.arcCenterY, tb.r, Math.PI, 0, true);
      ctx.lineTo(tb.x + tb.w, tb.top);
      ctx.stroke();
    });
  } else {
    ctx.beginPath();
    ctx.moveTo(bx - 7, by);
    ctx.lineTo(bx, by + 6);
    ctx.lineTo(bx, by + beakerH - 12);
    ctx.quadraticCurveTo(bx, by + beakerH, bx + 14, by + beakerH);
    ctx.lineTo(bx + beakerW - 14, by + beakerH);
    ctx.quadraticCurveTo(bx + beakerW, by + beakerH, bx + beakerW, by + beakerH - 12);
    ctx.lineTo(bx + beakerW, by + 6);
    ctx.lineTo(bx + beakerW + 7, by);
    ctx.stroke();
  }
}

function drawAberrationGhosts(ctx, vType, bx, by, beakerW, beakerH) {
  ctx.save();
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = '#FF1E8E';
  strokeVesselOutline(ctx, vType, bx - 2, by, beakerW, beakerH);
  ctx.strokeStyle = '#00F0FF';
  strokeVesselOutline(ctx, vType, bx + 2, by, beakerW, beakerH);
  ctx.restore();
}

function drawGlassBeakerFor(ctx, vType, bx, by, beakerW, beakerH, opts = {}) {
  const isCenter = opts.isCenter !== false;
  const displayVol = opts.displayVol ?? Math.round(canvasState.totalVolume || 0);
  const maxCap = opts.maxCap ?? (vType === 'erlenmeyer' ? 150 : (vType === 'test_tube' ? 50 : 250));
  const inkW = isCenter ? 5.0 : 3.4;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (vType === 'erlenmeyer') {
    const neckW = beakerW * 0.36;
    const neckLeft = bx + (beakerW - neckW) * 0.5;
    const neckRight = neckLeft + neckW;
    const neckBottom = by + beakerH * 0.28;

    // Collar azul-acero debajo del borde superior
    ctx.fillStyle = '#8AB8CE';
    ctx.strokeStyle = '#1C1B18';
    ctx.lineWidth = isCenter ? 2.4 : 1.8;
    const collarY = by + beakerH * 0.065;
    const collarH = Math.max(6, beakerH * 0.085);
    ctx.fillRect(neckLeft + 1, collarY, neckW - 2, collarH);
    ctx.strokeRect(neckLeft + 1, collarY, neckW - 2, collarH);

    // Reflejo cian vertical en el costado derecho
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = isCenter ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.moveTo(neckRight - 3, by + 6);
    ctx.lineTo(neckRight - 3, neckBottom);
    ctx.lineTo(bx + beakerW - 10, by + beakerH - 12);
    ctx.stroke();

    // Contorno principal de tinta negra
    ctx.strokeStyle = canvasState.beakerCracked && isCenter ? '#E03C31' : '#1C1B18';
    ctx.lineWidth = inkW;
    strokeVesselOutline(ctx, vType, bx, by, beakerW, beakerH);

    // Etiqueta amarilla de volumen (0/150mL)
    const pillW = Math.min(beakerW * 0.72, isCenter ? 102 : 76);
    const pillH = isCenter ? 24 : 18;
    drawVolumePillBadge(ctx, bx + beakerW * 0.5, by + beakerH * 0.66, pillW, pillH, `${displayVol}/${maxCap}mL`, '#F5D033');
  } else if (vType === 'test_tube') {
    const tubes = getTestTubeLayouts(bx, by, beakerW, beakerH);
    const tb = tubes[0];

    // Brillo cian derecho en el tubo único
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = isCenter ? 3.5 : 2.3;
    ctx.beginPath();
    ctx.moveTo(tb.x + tb.w - 3, tb.top + 8);
    ctx.lineTo(tb.x + tb.w - 3, tb.arcCenterY);
    ctx.stroke();

    // Tapón rojo estilo cómic en tinta
    const capH = Math.max(8, beakerH * 0.085);
    ctx.fillStyle = tb.capColor;
    ctx.strokeStyle = '#1C1B18';
    ctx.lineWidth = isCenter ? 3.0 : 2.1;
    ctx.fillRect(tb.x - 2, tb.top - capH + 2, tb.w + 4, capH);
    ctx.strokeRect(tb.x - 2, tb.top - capH + 2, tb.w + 4, capH);

    // Contorno principal en tinta negra del tubo de ensayo único
    ctx.strokeStyle = canvasState.beakerCracked && isCenter ? '#E03C31' : '#1C1B18';
    ctx.lineWidth = isCenter ? 4.4 : 3.0;
    strokeVesselOutline(ctx, vType, bx, by, beakerW, beakerH);

    // Graduaciones en el tubo único (50 mL, 25 mL, 10 mL)
    if (isCenter) {
      ctx.strokeStyle = '#1C1B18';
      ctx.lineWidth = 2;
      [0.24, 0.5, 0.72].forEach((f) => {
        const ty = tb.top + (tb.bottom - tb.top) * f;
        ctx.beginPath();
        ctx.moveTo(tb.x + tb.w - 11, ty);
        ctx.lineTo(tb.x + tb.w - 4, ty);
        ctx.stroke();
      });
    }

    // Gradilla amarilla de 2 niveles + postes verticales enmarcando el tubo único
    const rackPad = isCenter ? 24 : 15;
    const rackLeft = tb.x - rackPad;
    const rackRight = tb.x + tb.w + rackPad;
    const rackW = rackRight - rackLeft;
    const midBarY = by + beakerH * 0.5;
    const botBarY = by + beakerH - 8;
    const barH = isCenter ? 11 : 8;
    const postW = isCenter ? 7 : 5;

    ctx.fillStyle = '#F5D033';
    ctx.strokeStyle = '#1C1B18';
    ctx.lineWidth = isCenter ? 3.0 : 2.2;

    // Postes verticales de la gradilla
    ctx.fillRect(rackLeft + 4, midBarY - 6, postW, botBarY - midBarY + 6);
    ctx.strokeRect(rackLeft + 4, midBarY - 6, postW, botBarY - midBarY + 6);
    ctx.fillRect(rackRight - 4 - postW, midBarY - 6, postW, botBarY - midBarY + 6);
    ctx.strokeRect(rackRight - 4 - postW, midBarY - 6, postW, botBarY - midBarY + 6);

    // Barra media y barra base amarillas
    ctx.fillRect(rackLeft + 2, midBarY, rackW - 4, barH);
    ctx.strokeRect(rackLeft + 2, midBarY, rackW - 4, barH);
    ctx.fillRect(rackLeft, botBarY, rackW, barH);
    ctx.strokeRect(rackLeft, botBarY, rackW, barH);

    if (isCenter || displayVol > 0) {
      drawVolumePillBadge(ctx, bx + beakerW * 0.5, midBarY + barH * 0.5, isCenter ? 78 : 54, isCenter ? 19 : 14, `${displayVol}/${maxCap}mL`, '#FFEE00');
    }
  } else {
    // Vaso de precipitados 250 mL: franja neón cian derecha + graduaciones negras + tarjeta amarilla 0/250mL
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = isCenter ? 3.8 : 2.5;
    ctx.beginPath();
    ctx.moveTo(bx + beakerW - 4, by + 6);
    ctx.lineTo(bx + beakerW - 4, by + beakerH - 12);
    ctx.stroke();

    // Contorno principal en tinta negra gruesa
    ctx.strokeStyle = canvasState.beakerCracked && isCenter ? '#E03C31' : '#1C1B18';
    ctx.lineWidth = inkW;
    strokeVesselOutline(ctx, vType, bx, by, beakerW, beakerH);

    // Marcas negras a la derecha (250mL, 200, 100mL, 50)
    ctx.fillStyle = '#1C1B18';
    ctx.strokeStyle = '#1C1B18';
    ctx.lineWidth = isCenter ? 2.6 : 1.8;
    ctx.font = `900 ${isCenter ? 10 : 7}px 'Courier New', monospace`;
    ctx.textAlign = 'right';
    const marks = [
      { ml: 250, label: '250mL', yFrac: 0.24 },
      { ml: 200, label: '', yFrac: 0.42 },
      { ml: 100, label: '100mL', yFrac: 0.62 },
      { ml: 50, label: '', yFrac: 0.80 }
    ];
    marks.forEach((mk) => {
      const my = by + beakerH * mk.yFrac;
      const tickW = isCenter ? 18 : 11;
      ctx.beginPath();
      ctx.moveTo(bx + beakerW - tickW - 4, my);
      ctx.lineTo(bx + beakerW - 5, my);
      ctx.stroke();
      if (mk.label && isCenter) {
        ctx.fillText(mk.label, bx + beakerW - tickW - 8, my + 3);
      }
    });

    // Etiqueta amarilla frontal de capacidad (0/250mL)
    const pillW = Math.min(beakerW * 0.66, isCenter ? 96 : 64);
    const pillH = isCenter ? 26 : 17;
    drawVolumePillBadge(ctx, bx + beakerW * 0.42, by + beakerH * 0.44, pillW, pillH, `${displayVol}/${maxCap}mL`, '#FFEE00');
  }

  if (canvasState.glassEtched && isCenter) {
    ctx.strokeStyle = 'rgba(244, 239, 230, 0.55)';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(bx + 10, by + beakerH * 0.45);
    ctx.lineTo(bx + 10, bottomY - 10);
    ctx.moveTo(bx + beakerW - 10, by + beakerH * 0.45);
    ctx.lineTo(bx + beakerW - 10, bottomY - 10);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if ((canvasState.beakerCracked || canvasState.vesselDamageLevel >= 1) && isCenter) {
    // Fisuras multi-rama estilo cómic sobre la pared del recipiente
    ctx.strokeStyle = '#1C1B18';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(bx + beakerW * 0.48, by + beakerH * 0.34);
    ctx.lineTo(bx + beakerW * 0.36, by + beakerH * 0.54);
    ctx.lineTo(bx + beakerW * 0.52, by + beakerH * 0.72);
    ctx.lineTo(bx + beakerW * 0.44, by + beakerH * 0.88);
    ctx.moveTo(bx + beakerW * 0.36, by + beakerH * 0.54);
    ctx.lineTo(bx + beakerW * 0.2, by + beakerH * 0.65);
    ctx.moveTo(bx + beakerW * 0.52, by + beakerH * 0.72);
    ctx.lineTo(bx + beakerW * 0.68, by + beakerH * 0.64);
    ctx.stroke();

    ctx.strokeStyle = '#E03C31';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(bx + beakerW * 0.49, by + beakerH * 0.35);
    ctx.lineTo(bx + beakerW * 0.38, by + beakerH * 0.53);
    ctx.stroke();
  }

  ctx.restore();
}

function drawShatteredVesselBase(ctx, vType, bx, by, beakerW, beakerH, now) {
  const bottomY = by + beakerH;
  const stubTopY = bottomY - Math.min(44, beakerH * 0.26);
  const leftX = vType === 'test_tube' ? bx + beakerW * 0.32 : bx + 6;
  const rightX = vType === 'test_tube' ? bx + beakerW * 0.68 : bx + beakerW - 6;
  const midX = (leftX + rightX) * 0.5;

  ctx.save();
  // Base dentada de vidrio roto sobre la rejilla del mechero
  ctx.fillStyle = 'rgba(224, 60, 49, 0.25)';
  ctx.strokeStyle = '#1C1B18';
  ctx.lineWidth = 4.0;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(leftX, stubTopY + 8);
  ctx.lineTo(leftX + (rightX - leftX) * 0.22, stubTopY + 20);
  ctx.lineTo(midX - 8, stubTopY + 2);
  ctx.lineTo(midX + 10, stubTopY + 18);
  ctx.lineTo(rightX - 10, stubTopY + 4);
  ctx.lineTo(rightX, bottomY - 8);
  ctx.quadraticCurveTo(rightX, bottomY, rightX - 10, bottomY);
  ctx.lineTo(leftX + 10, bottomY);
  ctx.quadraticCurveTo(leftX, bottomY, leftX, bottomY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Contorno rojo de alerta sobre bordes astillados
  ctx.strokeStyle = '#E03C31';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(leftX, stubTopY + 8);
  ctx.lineTo(leftX + (rightX - leftX) * 0.22, stubTopY + 20);
  ctx.lineTo(midX - 8, stubTopY + 2);
  ctx.lineTo(midX + 10, stubTopY + 18);
  ctx.lineTo(rightX - 10, stubTopY + 4);
  ctx.stroke();

  // Triángulos rotos caídos en el fondo
  const wobble = cachedReducedMotion ? 0 : Math.sin(now * 0.015) * 1;
  ctx.fillStyle = '#F4EFE6';
  ctx.strokeStyle = '#1C1B18';
  ctx.lineWidth = 1.8;
  [-16, 4, 18].forEach((ox, idx) => {
    ctx.beginPath();
    ctx.moveTo(midX + ox, bottomY - 6 + wobble);
    ctx.lineTo(midX + ox + 8, bottomY - 12 - idx * 2);
    ctx.lineTo(midX + ox + 12, bottomY - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  drawVolumePillBadge(ctx, midX, stubTopY - 16, 98, 22, '¡DESTRUIDO!', '#FFEE00');
  ctx.restore();
}

function drawGlassBeaker(ctx, bx, by, beakerW, beakerH) {
  const vType = canvasState.activeVesselType || 'beaker';
  drawGlassBeakerFor(ctx, vType, bx, by, beakerW, beakerH, {
    isCenter: true,
    displayVol: Math.round(canvasState.totalOccupiedVolume || canvasState.totalVolume || 0),
    maxCap: vType === 'erlenmeyer' ? 150 : (vType === 'test_tube' ? 50 : 250)
  });
}

function drawFlameTestPlume(ctx, w, h, bx, bottomY, beakerW) {
  const fColor = canvasState.activeFlameColor || '#FF6B00';
  const fName = canvasState.activeFlameName || 'Llama Base de Gas (Añade metal o sal)';
  const cx = w * 0.5;
  const cy = bottomY + 12;

  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy - 35, 65);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.35, fColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx + (Math.random() - 0.5) * 4, cy - 22, 32, 56, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1C1B18';
  ctx.strokeStyle = fColor;
  ctx.lineWidth = 1.8;
  const boxW = Math.min(260, w - 40);
  const boxX = cx - boxW * 0.5;
  const boxY = Math.max(10, h * 0.05);

  ctx.fillRect(boxX, boxY, boxW, 26);
  ctx.strokeRect(boxX, boxY, boxW, 26);

  ctx.fillStyle = '#F4EFE6';
  ctx.font = "bold 11px 'Courier New', monospace";
  ctx.textAlign = 'center';
  ctx.fillText(`Espectro: ${fName}`, cx, boxY + 17);
  ctx.restore();
}

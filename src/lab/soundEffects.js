/**
 * ScienceTIC — Synthesizer & Dynamic Web Audio Engine
 * Capa: Audio Programado + Variación Dinámica + Bus Maestro (Fase C + Game Feel)
 *
 * Arquitectura híbrida determinista 100% offline:
 * - Bus maestro: Fuentes -> Muffle Lowpass (20 kHz) -> Master Gain (0.9) -> DynamicsCompressor -> Destination.
 * - Buffers Web Audio API pre-decodificados con variación cíclica de tono/ganancia (sin repetición robótica),
 *   retardo anti-retrigger (evita dobles disparos como doble explosión) y loops modulables por estado físico.
 * - Fallback transparente a HTML5 Audio y síntesis procedural Web Audio API si el contexto o fetch fallan.
 */

import { getSoundVariation } from '../visuals/gameFeel.js';

let audioCtx = null;
let soundEnabled = true;
let busNodes = null;
let sfxVolumeScale = 0.8;
let bgmVolumeScale = 0.5;

function getEffectiveBgmVolume() {
  return Math.max(0, Math.min(1, 0.7 * bgmVolumeScale));
}

export function setSfxVolume(vol0to100) {
  const num = Number(vol0to100);
  if (!Number.isFinite(num)) return Math.round(sfxVolumeScale * 100);
  const clamped = Math.max(0, Math.min(100, Math.round(num)));
  sfxVolumeScale = clamped / 100;
  try {
    if (busNodes?.masterGain) {
      busNodes.masterGain.gain.value = 0.9 * sfxVolumeScale;
    }
  } catch {}
  return clamped;
}

export function getSfxVolume() {
  return Math.round(sfxVolumeScale * 100);
}

export function setBgmVolume(vol0to100) {
  const num = Number(vol0to100);
  if (!Number.isFinite(num)) return Math.round(bgmVolumeScale * 100);
  const clamped = Math.max(0, Math.min(100, Math.round(num)));
  bgmVolumeScale = clamped / 100;
  try {
    if (bgmAudio) {
      bgmAudio.volume = getEffectiveBgmVolume();
    }
  } catch {}
  return clamped;
}

export function getBgmVolume() {
  return Math.round(bgmVolumeScale * 100);
}

/** Mapa de mapeo a archivos de audio binarios en assets/audio/ */
const AUDIO_FILE_MAP = {
  drop: './assets/audio/sfx_reactions/liquid_pour_beaker.mp3',
  pour: './assets/audio/sfx_reactions/liquid_pour_beaker.mp3',
  solid: './assets/audio/sfx_reactions/solid_drop_powder.mp3',
  fizz: './assets/audio/sfx_reactions/bubble_fizz_gentle.mp3',
  fizz_violent: './assets/audio/sfx_reactions/bubble_fizz_violent.mp3',
  boiling: './assets/audio/sfx_reactions/boiling_water_loop.mp3',
  precipitation: './assets/audio/sfx_reactions/precipitation_settle.mp3',
  neutralization: './assets/audio/sfx_reactions/neutralization_sizzle.mp3',
  gas_pop: './assets/audio/sfx_reactions/gas_pop_hydrogen.mp3',
  bunsen_spark: './assets/audio/sfx_reactions/bunsen_spark_ignition.mp3',
  bunsen_flame: './assets/audio/sfx_reactions/bunsen_flame_active_loop.mp3',
  explosion: './assets/audio/sfx_reactions/chemical_explosion_blast.mp3',
  clink: './assets/audio/sfx_reactions/glass_clink_soft.mp3',
  restore: './assets/audio/sfx_reactions/beaker_restore_chime.mp3',
  alarm: './assets/audio/sfx_reactions/alarm_critical_warning.mp3',
  click: './assets/audio/sfx_ui/ui_button_click_arcade.mp3',
  switch: './assets/audio/sfx_ui/ui_switch_metal_toggle.mp3',
  modal_open: './assets/audio/sfx_ui/ui_modal_open_tech.mp3',
  modal_close: './assets/audio/sfx_ui/ui_modal_close_tap.mp3',
  dial: './assets/audio/sfx_ui/ui_dial_thermostat_step.mp3',
  clock: './assets/audio/sfx_ui/ui_clock_speed_switch.mp3',
  tab: './assets/audio/sfx_ui/ui_tab_change_paper.mp3',
  dose: './assets/audio/sfx_ui/ui_dose_stepper_tick.mp3',
  empty: './assets/audio/sfx_ui/ui_trash_empty_swoosh.mp3',
  fanfare: './assets/audio/sfx_tools/arcade_game_fanfare_start.mp3',
  correct: './assets/audio/sfx_tools/arcade_equation_correct.mp3',
  wrong: './assets/audio/sfx_tools/arcade_equation_wrong.mp3',
  victory: './assets/audio/sfx_tools/arcade_level_victory.mp3',
  beep: './assets/audio/sfx_tools/arcade_timer_countdown_beep.mp3',
  titration_drop: './assets/audio/sfx_tools/titration_single_drop.mp3',
  titration_endpoint: './assets/audio/sfx_tools/titration_indicator_endpoint.mp3',
  salt_flame: './assets/audio/sfx_tools/salt_flame_crackle_spark.mp3',
  synth: './assets/audio/sfx_tools/synth_compound_created.mp3',
};

const PRELOAD_KEYS = [
  'drop',
  'solid',
  'fizz',
  'fizz_violent',
  'explosion',
  'clink',
  'click',
  'dose',
  'tab',
  'dial',
  'restore',
  'bunsen_spark',
  'empty',
  'modal_open',
  'modal_close',
  'synth',
];

const MIN_RETRIGGER_MS = {
  drop: 45,
  pour: 45,
  dose: 30,
  hover: 45,
  vessel_rotate: 60,
  login_success: 200,
  glass_crack: 180,
  page_flip: 90,
  typewriter: 25,
  dial: 35,
  click: 20,
  tab: 30,
  fizz: 80,
  fizz_violent: 120,
  explosion: 250,
  restore: 300,
};

const audioCache = new Map();
const decodedBuffers = new Map();
const loadingBuffers = new Map();
const playCounters = Object.create(null);
const lastPlayTime = Object.create(null);
const activeLoops = new Map();

function ensureBus(ctx) {
  if (!ctx) return null;
  if (busNodes && busNodes.ctx === ctx) return busNodes;
  try {
    const muffleFilter = ctx.createBiquadFilter();
    muffleFilter.type = 'lowpass';
    muffleFilter.frequency.value = 20000;
    muffleFilter.Q.value = 0.7;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.9 * sfxVolumeScale;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.25;

    muffleFilter.connect(masterGain);
    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    busNodes = { ctx, muffleFilter, masterGain, compressor };
    return busNodes;
  } catch {
    return null;
  }
}

function getOutputNode(ctx) {
  const bus = ensureBus(ctx);
  return bus?.muffleFilter || ctx.destination;
}

function loadBuffer(url, ctx = audioCtx) {
  if (!url || !ctx || typeof fetch !== 'function') {
    return Promise.resolve('failed');
  }
  if (decodedBuffers.has(url)) {
    return Promise.resolve(decodedBuffers.get(url));
  }
  if (loadingBuffers.has(url)) {
    return loadingBuffers.get(url);
  }
  const p = (async () => {
    try {
      const res = await fetch(url);
      if (!res || !res.ok) {
        decodedBuffers.set(url, 'failed');
        return 'failed';
      }
      const arr = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      if (decoded) {
        decodedBuffers.set(url, decoded);
        return decoded;
      }
      decodedBuffers.set(url, 'failed');
      return 'failed';
    } catch {
      decodedBuffers.set(url, 'failed');
      return 'failed';
    } finally {
      loadingBuffers.delete(url);
    }
  })();
  loadingBuffers.set(url, p);
  return p;
}

/**
 * Pre-decodifica los efectos clave en Web Audio API para latencia sub-frame.
 */
export function preloadLabSounds() {
  if (!audioCtx) return;
  try {
    for (const key of PRELOAD_KEYS) {
      const url = AUDIO_FILE_MAP[key];
      if (url) {
        loadBuffer(url, audioCtx);
      }
    }
  } catch {
    // Silencio seguro si el entorno restringe fetch/decode
  }
}

/**
 * Pre-carga y obtiene un elemento Audio HTML5 para reproducción binaria.
 * @param {string} url
 * @returns {HTMLAudioElement|null}
 */
function getPreloadedAudio(url) {
  if (typeof Audio === 'undefined') return null;
  if (!audioCache.has(url)) {
    try {
      const audio = new Audio(url);
      audio.preload = 'auto';
      audioCache.set(url, audio);
    } catch {
      return null;
    }
  }
  return audioCache.get(url) || null;
}

/**
 * Inicializa el contexto de audio y el bus maestro en respuesta a un gesto del usuario.
 */
export function initAudio() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      try {
        audioCtx = new AudioContextClass();
      } catch {
        audioCtx = null;
      }
    }
  }
  if (audioCtx) {
    ensureBus(audioCtx);
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    preloadLabSounds();
  }
  return audioCtx;
}

function stopAllLoops() {
  for (const key of Array.from(activeLoops.keys())) {
    stopLoop(key, 40);
  }
}

/**
 * Alterna el estado activo de sonido del laboratorio.
 * @returns {boolean}
 */
export function toggleAudio() {
  soundEnabled = !soundEnabled;
  if (soundEnabled) {
    initAudio();
  } else {
    stopAllLoops();
  }
  return soundEnabled;
}

/**
 * Consulta si los efectos de sonido están habilitados.
 * @returns {boolean}
 */
export function isAudioEnabled() {
  return soundEnabled;
}

/**
 * Fija explícitamente el estado del audio.
 * @param {boolean} enabled
 */
export function setAudioEnabled(enabled) {
  soundEnabled = Boolean(enabled);
  if (soundEnabled) {
    initAudio();
  } else {
    stopAllLoops();
  }
}

/**
 * Reproduce un efecto de sonido de laboratorio con guard anti-retrigger y variación dinámica.
 * @param {'drop'|'fizz'|'explosion'|'clink'|'typewriter'|string} type
 * @param {{ intensity?: number, rate?: number }} [opts]
 */
export function playLabSound(type, opts = {}) {
  if (!soundEnabled || sfxVolumeScale <= 0.001) return;

  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const minCooldown = Object.prototype.hasOwnProperty.call(MIN_RETRIGGER_MS, type)
    ? MIN_RETRIGGER_MS[type]
    : 18;
  const lastAt = lastPlayTime[type];
  if (typeof lastAt === 'number' && nowMs - lastAt < minCooldown) {
    return;
  }
  lastPlayTime[type] = nowMs;

  const counterIdx = playCounters[type] || 0;
  playCounters[type] = counterIdx + 1;
  const variation = getSoundVariation(type, counterIdx);
  const rawIntensity = opts && typeof opts.intensity === 'number' ? opts.intensity : 1;
  const intensity = Math.max(0, Math.min(1.5, rawIntensity));
  const optRate = opts && typeof opts.rate === 'number' ? opts.rate : 1;
  const finalRate = Math.max(0.25, Math.min(4, variation.rate * optRate));
  const finalGain = Math.max(0, Math.min(1.5, 0.85 * variation.gain * (0.6 + 0.4 * intensity)));

  const fileUrl = AUDIO_FILE_MAP[type];
  if (fileUrl && audioCtx && audioCtx.state === 'running') {
    try {
      const buf = decodedBuffers.get(fileUrl);
      if (buf && buf !== 'failed') {
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = finalRate;
        const gainNode = audioCtx.createGain();
        gainNode.gain.value = finalGain;
        src.connect(gainNode);
        gainNode.connect(getOutputNode(audioCtx));
        src.start(0);
        return;
      }
      if (buf !== 'failed') {
        loadBuffer(fileUrl, audioCtx);
      }
    } catch {
      // Continuar hacia fallback HTML5 Audio / procedural
    }
  }

  if (fileUrl && typeof Audio !== 'undefined') {
    try {
      const audio = getPreloadedAudio(fileUrl);
      if (audio) {
        const instance = audio.cloneNode();
        instance.playbackRate = finalRate;
        try {
          if ('preservesPitch' in instance) instance.preservesPitch = false;
        } catch {}
        instance.volume = Math.max(0, Math.min(1, finalGain * sfxVolumeScale));
        const playPromise = instance.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            playProceduralLabSound(type, variation, intensity, optRate);
          });
        }
        return;
      }
    } catch {
      // Fallback
    }
  }

  playProceduralLabSound(type, variation, intensity, optRate);
}

/**
 * Motor procedural determinista de síntesis sonora mediante Web Audio API.
 * @param {string} type
 * @param {{ rate: number, gain: number }} [variation]
 * @param {number} [intensity=1]
 * @param {number} [optRate=1]
 */
function playProceduralLabSound(type, variation = { rate: 1, gain: 1 }, intensity = 1, optRate = 1) {
  try {
    const ctx = initAudio();
    if (!ctx) return;
    const out = getOutputNode(ctx);
    const now = ctx.currentTime;
    const pitchMul = Math.max(0.5, Math.min(2, (variation?.rate || 1) * (optRate || 1)));
    const gainMul = Math.max(0.2, Math.min(1.5, (variation?.gain || 1) * (0.6 + 0.4 * intensity)));

    if (type === 'drop' || type === 'pour' || type === 'solid') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type === 'solid' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime((type === 'solid' ? 240 : 320) * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime((type === 'solid' ? 520 : 680) * pitchMul, now + 0.11);
      gain.gain.setValueAtTime(0.12 * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'clink') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1420 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(1960 * pitchMul, now + 0.08);
      gain.gain.setValueAtTime(0.1 * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === 'typewriter') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(920 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(240 * pitchMul, now + 0.028);
      gain.gain.setValueAtTime(0.08 * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.03);
    } else if (type === 'fizz' || type === 'fizz_violent') {
      const dur = type === 'fizz_violent' ? 0.55 : 0.45;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = (type === 'fizz_violent' ? 2400 : 1800) * pitchMul;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime((type === 'fizz_violent' ? 0.18 : 0.12) * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);
    } else if (type === 'explosion') {
      const bufferSize = Math.floor(ctx.sampleRate * 0.7);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.18));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420 * pitchMul, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.45 * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.68);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);
    } else if (type === 'glass_crack') {
      const dur = 0.16;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.032));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3400 * pitchMul, now);
      filter.frequency.exponentialRampToValueAtTime(900 * pitchMul, now + dur);
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22 * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.002, now + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);

      const ping = ctx.createOscillator();
      const pingGain = ctx.createGain();
      ping.type = 'sawtooth';
      ping.frequency.setValueAtTime(2200 * pitchMul, now);
      ping.frequency.exponentialRampToValueAtTime(1150 * pitchMul, now + 0.11);
      pingGain.gain.setValueAtTime(0.09 * gainMul, now);
      pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      ping.connect(pingGain);
      pingGain.connect(out);
      ping.start(now);
      ping.stop(now + 0.125);
    } else if (type === 'page_flip') {
      const dur = 0.15;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.sin((i / bufferSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(950 * pitchMul, now);
      filter.frequency.exponentialRampToValueAtTime(2600 * pitchMul, now + 0.06);
      filter.frequency.exponentialRampToValueAtTime(1400 * pitchMul, now + dur);
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14 * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.003, now + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);

      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(140 * pitchMul, now + 0.05);
      thump.frequency.exponentialRampToValueAtTime(88 * pitchMul, now + 0.12);
      thumpGain.gain.setValueAtTime(0.05 * gainMul, now + 0.05);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      thump.connect(thumpGain);
      thumpGain.connect(out);
      thump.start(now + 0.05);
      thump.stop(now + 0.135);
    } else if (type === 'hover') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(1520 * pitchMul, now + 0.018);
      gain.gain.setValueAtTime(0.022 * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.02);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.022);
    } else if (type === 'vessel_rotate') {
      const baseOsc = ctx.createOscillator();
      const baseGain = ctx.createGain();
      baseOsc.type = 'triangle';
      baseOsc.frequency.setValueAtTime(180 * pitchMul, now);
      baseOsc.frequency.exponentialRampToValueAtTime(340 * pitchMul, now + 0.09);
      baseGain.gain.setValueAtTime(0.08 * gainMul, now);
      baseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      baseOsc.connect(baseGain);
      baseGain.connect(out);
      baseOsc.start(now);
      baseOsc.stop(now + 0.11);

      const chimeOsc = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chimeOsc.type = 'sine';
      chimeOsc.frequency.setValueAtTime(1380 * pitchMul, now + 0.02);
      chimeOsc.frequency.exponentialRampToValueAtTime(1760 * pitchMul, now + 0.1);
      chimeGain.gain.setValueAtTime(0.055 * gainMul, now + 0.02);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      chimeOsc.connect(chimeGain);
      chimeGain.connect(out);
      chimeOsc.start(now + 0.02);
      chimeOsc.stop(now + 0.115);
    } else if (type === 'modal_open' || type === 'modal_close') {
      const asc = type === 'modal_open';
      const freqs = asc ? [440, 880] : [780, 390];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f * pitchMul, now + idx * 0.035);
        gain.gain.setValueAtTime(0.065 * gainMul, now + idx * 0.035);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.08);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + idx * 0.035);
        osc.stop(now + idx * 0.035 + 0.085);
      });
    } else if (type === 'tab' || type === 'dose') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const startF = type === 'dose' ? 880 : 620;
      const endF = type === 'dose' ? 1320 : 940;
      osc.frequency.setValueAtTime(startF * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(endF * pitchMul, now + 0.04);
      gain.gain.setValueAtTime(0.065 * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'restore' || type === 'synth' || type === 'correct' || type === 'victory' || type === 'fanfare' || type === 'login_success') {
      const freqs = type === 'login_success'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f * pitchMul, now + idx * 0.055);
        gain.gain.setValueAtTime(0.08 * gainMul, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.18);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.19);
      });
    } else if (type === 'alarm' || type === 'wrong' || type === 'beep') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime((type === 'wrong' ? 160 : 880) * pitchMul, now);
      gain.gain.setValueAtTime(0.1 * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.17);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740 * pitchMul, now);
      osc.frequency.exponentialRampToValueAtTime(420 * pitchMul, now + 0.045);
      gain.gain.setValueAtTime(0.06 * gainMul, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  } catch {
    // Silencio seguro en navegadores o entornos con restricciones de audio
  }
}

/**
 * Atenúa temporalmente la música ambiental (ducking) tras una explosión o impacto grave.
 */
let duckHoldTimer = null;
let duckReleaseRaf = null;

function cancelBgmDuckTimers() {
  if (duckHoldTimer) {
    clearTimeout(duckHoldTimer);
    duckHoldTimer = null;
  }
  if (duckReleaseRaf && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(duckReleaseRaf);
    duckReleaseRaf = null;
  }
}

export function duckBgm(db = -10, holdMs = 450, releaseMs = 900) {
  try {
    if (!bgmAudio || !bgmPlaying) return;
    cancelBgmDuckTimers();
    const baseVol = getEffectiveBgmVolume();
    const targetVol = Math.max(0.0, Math.min(baseVol, baseVol * Math.pow(10, (Number(db) || -10) / 20)));
    bgmAudio.volume = targetVol;
    const hold = Math.max(0, Number(holdMs) || 450);
    const rel = Math.max(50, Number(releaseMs) || 900);

    duckHoldTimer = setTimeout(() => {
      duckHoldTimer = null;
      if (!bgmAudio || !bgmPlaying) return;
      const startTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const step = () => {
        if (!bgmAudio || !bgmPlaying) {
          duckReleaseRaf = null;
          return;
        }
        const curBaseVol = getEffectiveBgmVolume();
        const nowTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const t = Math.min(1, (nowTs - startTs) / rel);
        try {
          bgmAudio.volume = targetVol + (curBaseVol - targetVol) * t;
        } catch {}
        if (t < 1 && typeof requestAnimationFrame === 'function') {
          duckReleaseRaf = requestAnimationFrame(step);
        } else {
          try {
            bgmAudio.volume = curBaseVol;
          } catch {}
          duckReleaseRaf = null;
        }
      };
      if (typeof requestAnimationFrame === 'function') {
        duckReleaseRaf = requestAnimationFrame(step);
      } else {
        try {
          bgmAudio.volume = getEffectiveBgmVolume();
        } catch {}
      }
    }, hold);
  } catch {}
}

/**
 * Aplica un filtro paso-bajo transitorio (atenuación acústica por onda expansiva).
 */
export function muffleSfx(freqHz = 700, releaseMs = 450) {
  try {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const bus = ensureBus(audioCtx);
    if (!bus?.muffleFilter) return;
    const now = audioCtx.currentTime;
    const freq = Math.max(80, Math.min(20000, Number(freqHz) || 700));
    const relSec = Math.max(0.03, (Number(releaseMs) || 450) / 1000);
    bus.muffleFilter.frequency.cancelScheduledValues(now);
    bus.muffleFilter.frequency.setValueAtTime(freq, now);
    bus.muffleFilter.frequency.exponentialRampToValueAtTime(20000, now + relSec);
  } catch {}
}

/**
 * Reproduce un zumbido sutil post-detonación (tinnitus controlado a 3100 Hz).
 */
export function playEarRing(durationMs = 900) {
  try {
    if (!soundEnabled || !audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const dur = Math.max(0.08, (Number(durationMs) || 900) / 1000);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3100, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(getOutputNode(audioCtx));
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {}
}

/**
 * Inicia un bucle de audio Web Audio API modulable en tono (requiere buffer decodificado).
 * @returns {boolean}
 */
export function startLoop(type, { rate = 1, gain = 0.6 } = {}) {
  try {
    if (!soundEnabled || !audioCtx || audioCtx.state !== 'running') return false;
    const fileUrl = AUDIO_FILE_MAP[type];
    if (!fileUrl) return false;
    const buf = decodedBuffers.get(fileUrl);
    if (!buf || buf === 'failed') {
      loadBuffer(fileUrl, audioCtx);
      return false;
    }
    stopLoop(type, 30);
    const now = audioCtx.currentTime;
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.setValueAtTime(Math.max(0.25, Math.min(4, Number(rate) || 1)), now);
    const gainNode = audioCtx.createGain();
    const targetGain = Math.max(0, Math.min(1, Number(gain) || 0.6));
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(targetGain, now + 0.04);
    src.connect(gainNode);
    gainNode.connect(getOutputNode(audioCtx));
    src.start(now);
    activeLoops.set(type, { src, gainNode });
    return true;
  } catch {
    return false;
  }
}

export function setLoopRate(type, rate) {
  try {
    if (!audioCtx) return;
    const entry = activeLoops.get(type);
    if (!entry?.src) return;
    const r = Math.max(0.25, Math.min(4, Number(rate) || 1));
    entry.src.playbackRate.setTargetAtTime(r, audioCtx.currentTime, 0.03);
  } catch {}
}

export function stopLoop(type, fadeMs = 120) {
  try {
    const entry = activeLoops.get(type);
    if (!entry) return;
    activeLoops.delete(type);
    if (audioCtx && entry.gainNode) {
      const now = audioCtx.currentTime;
      const fadeSec = Math.max(0.01, (Number(fadeMs) || 120) / 1000);
      entry.gainNode.gain.cancelScheduledValues(now);
      entry.gainNode.gain.setValueAtTime(Math.max(0.0001, entry.gainNode.gain.value || 0.0001), now);
      entry.gainNode.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      entry.src.stop(now + fadeSec + 0.02);
    } else {
      entry.src.stop();
    }
  } catch {}
}

/** Reproductor de Música Ambiental Aleatoria de Laboratorio (assets/audio/sfx_ambiance/Cancion1..11.mp3) */
const BGM_TRACK_COUNT = 11;
let bgmAudio = null;
let bgmPlaying = false;
let bgmUserMuted = false;
let currentBgmTrack = null;
let bgmShuffleQueue = [];

function refillBgmShuffleQueue() {
  const pool = Array.from({ length: BGM_TRACK_COUNT }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (pool.length > 1 && pool[0] === currentBgmTrack) {
    const swapIdx = 1 + Math.floor(Math.random() * (pool.length - 1));
    [pool[0], pool[swapIdx]] = [pool[swapIdx], pool[0]];
  }
  bgmShuffleQueue = pool;
}

export function pickNextRandomBgmTrack() {
  if (bgmShuffleQueue.length === 0) {
    refillBgmShuffleQueue();
  }
  currentBgmTrack = bgmShuffleQueue.shift();
  return currentBgmTrack;
}

export function isLabBgmPlaying() {
  return bgmPlaying;
}

export function isBgmUserMuted() {
  return bgmUserMuted;
}

export function getCurrentBgmTrack() {
  return currentBgmTrack;
}

function playNextRandomBgmTrack(onStarted = null) {
  cancelBgmDuckTimers();
  const trackNum = pickNextRandomBgmTrack();
  if (typeof Audio === 'undefined') return trackNum;
  if (bgmAudio) {
    try {
      bgmAudio.onended = null;
      bgmAudio.pause();
    } catch {}
  }
  try {
    bgmAudio = new Audio(`./assets/audio/sfx_ambiance/Cancion${trackNum}.mp3`);
    bgmAudio.loop = false;
    bgmAudio.volume = getEffectiveBgmVolume();
    bgmAudio.onended = () => {
      if (bgmPlaying) {
        playNextRandomBgmTrack(onStarted);
      }
    };
    if (bgmPlaying) {
      const p = bgmAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (typeof onStarted === 'function') onStarted();
        }).catch(() => {
          bgmPlaying = false;
          if (typeof onStarted === 'function') onStarted();
        });
      }
    }
  } catch {}
  return trackNum;
}

export function ensureLoginBgm(onStarted = null) {
  if (typeof window !== 'undefined' && window.location?.pathname?.includes('tests.html')) {
    return false;
  }
  if (bgmPlaying || bgmUserMuted || getBgmVolume() <= 0) {
    if (typeof onStarted === 'function') onStarted();
    return bgmPlaying;
  }
  bgmPlaying = true;
  if (typeof onStarted === 'function') onStarted();
  playNextRandomBgmTrack(onStarted);
  return bgmPlaying;
}

export function stopLabBgm() {
  bgmPlaying = false;
  bgmUserMuted = false;
  bgmShuffleQueue = [];
  currentBgmTrack = null;
  cancelBgmDuckTimers();
  if (bgmAudio) {
    try {
      bgmAudio.onended = null;
      bgmAudio.pause();
    } catch {}
  }
}

export function toggleLabBgm() {
  bgmPlaying = !bgmPlaying;
  bgmUserMuted = !bgmPlaying;
  if (bgmPlaying) {
    playNextRandomBgmTrack();
  } else {
    cancelBgmDuckTimers();
    if (bgmAudio) {
      try {
        bgmAudio.onended = null;
        bgmAudio.pause();
      } catch {}
    }
  }
  return bgmPlaying;
}

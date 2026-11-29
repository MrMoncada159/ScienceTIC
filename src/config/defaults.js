/**
 * ScienceTIC — Default Configuration, Visual Tokens & 15-Phase Master Plan
 * Capa: Configuración base (Fase 2 — Sistema Visual Neo-Vintage Arcade Ink)
 */

export const APP_META = Object.freeze({
  appId: 'sciencetic-25d',
  version: '1.0.0-phase15',
  schemaVersion: 1,
  currentPhase: 15,
  aestheticName: 'Neo-Vintage Arcade Ink',
  storageKeys: Object.freeze({
    settings: 'sciencetic_v1_settings',
    navigation: 'sciencetic_v1_nav',
    experiments: 'sciencetic_v1_experiments'
  })
});

export const DEFAULT_SETTINGS = Object.freeze({
  gameTitle: 'ScienceTIC',
  language: 'es',              // 'es' | 'en'
  visualQuality: 'high',       // 'high' | 'medium' | 'low'
  crtScanlines: true,          // boolean: Scanlines CRT 5%
  chromaticAberration: true,   // boolean: Desfase RGB selectivo en rótulos arcade
  halftoneTexture: true,       // boolean: Trama Ben-Day 45° y grano de papel
  reducedMotion: false,        // boolean: Accesibilidad / desactiva Line Boil 12 FPS
  showPhaseBadges: false,      // boolean: Mantener interfaz limpia sin insignias internas de fase
  sfxVolume: 80,               // integer 0..100: Volumen de efectos de sonido (SFX)
  bgmVolume: 50                // integer 0..100: Volumen de música ambiental (BGM)
});

export const VALID_LANGUAGES = Object.freeze(['es', 'en']);
export const VALID_QUALITIES = Object.freeze(['high', 'medium', 'low']);

/**
 * Paleta de referencia exacta e inalterable (Biblia Visual §3 y Prompt Fase 2 Regla 3)
 */
export const CANONICAL_PALETTE = Object.freeze({
  comicPaper: Object.freeze([
    { id: 'ink-black',    hex: '#1C1B18', roleEs: 'Tinta Carbón Cálido',    roleEn: 'Warm Charcoal Ink' },
    { id: 'paper-cream',  hex: '#F4EFE6', roleEs: 'Blanco Papel Antiguo',   roleEn: 'Vintage Comic Paper' },
    { id: 'comic-yellow', hex: '#F5D033', roleEs: 'Amarillo Mostaza Cálido', roleEn: 'Warm Mustard Yellow' },
    { id: 'comic-red',    hex: '#E03C31', roleEs: 'Rojo Bermellón Impreso', roleEn: 'Printed Vermilion Red' },
    { id: 'comic-blue',   hex: '#8AB8CE', roleEs: 'Azul Pastel Sucio',      roleEn: 'Muted Pastel Blue' },
    { id: 'comic-green',  hex: '#74B743', roleEs: 'Verde Hoja Retro',       roleEn: 'Retro Leaf Green' }
  ]),
  arcadeCabinet: Object.freeze([
    { id: 'arcade-void',  hex: '#12092B', roleEs: 'Violeta Abisal (Fondo)', roleEn: 'Abyssal Violet (Void)' },
    { id: 'arcade-night', hex: '#1F1147', roleEs: 'Azul Noche (Paneles)',   roleEn: 'Night Blue (Panels)' },
    { id: 'neon-magenta', hex: '#FF1E8E', roleEs: 'Magenta Eléctrico',      roleEn: 'Electric Magenta' },
    { id: 'neon-cyan',    hex: '#00F0FF', roleEs: 'Cian Láser',             roleEn: 'Laser Cyan' },
    { id: 'neon-orange',  hex: '#FF6B00', roleEs: 'Naranja Sintético',      roleEn: 'Synthetic Orange' },
    { id: 'neon-yellow',  hex: '#FFEE00', roleEs: 'Amarillo Láser (HUD)',   roleEn: 'Laser Yellow (HUD)' }
  ])
});

/**
 * Definición de rutas de navegación con su fase real según el Plan Maestro de 15 fases
 */
export const ROUTES = Object.freeze([
  { id: 'home',     shortcut: 'Alt+1', phase: 1,  status: 'ready' },
  { id: 'lab',      shortcut: 'Alt+2', phase: 4,  status: 'ready' },
  { id: 'catalog',  shortcut: 'Alt+3', phase: 3,  status: 'ready' },
  { id: 'tools',    shortcut: 'Alt+4', phase: 10, status: 'ready' },
  { id: 'saved',    shortcut: 'Alt+5', phase: 12, status: 'ready' },
  { id: 'help',     shortcut: 'Alt+6', phase: 2,  status: 'ready' },
  { id: 'settings', shortcut: 'Alt+7', phase: 2,  status: 'ready' }
]);

export const ROUTE_IDS = Object.freeze(ROUTES.map((r) => r.id));

/**
 * Plan Maestro Oficial e Inalterable de 15 Fases (Parte A.2)
 */
export const PHASE_ROADMAP = Object.freeze([
  { phase: 0,  code: 'F0',  status: 'completed', key: 'phase0' },
  { phase: 1,  code: 'F1',  status: 'completed', key: 'phase1' },
  { phase: 2,  code: 'F2',  status: 'completed', key: 'phase2' },
  { phase: 3,  code: 'F3',  status: 'completed', key: 'phase3' },
  { phase: 4,  code: 'F4',  status: 'completed', key: 'phase4' },
  { phase: 5,  code: 'F5',  status: 'completed', key: 'phase5' },
  { phase: 6,  code: 'F6',  status: 'completed', key: 'phase6' },
  { phase: 7,  code: 'F7',  status: 'completed', key: 'phase7' },
  { phase: 8,  code: 'F8',  status: 'completed', key: 'phase8' },
  { phase: 9,  code: 'F9',  status: 'completed', key: 'phase9' },
  { phase: 10, code: 'F10', status: 'completed', key: 'phase10' },
  { phase: 11, code: 'F11', status: 'completed', key: 'phase11' },
  { phase: 12, code: 'F12', status: 'completed', key: 'phase12' },
  { phase: 13, code: 'F13', status: 'completed', key: 'phase13' },
  { phase: 14, code: 'F14', status: 'completed', key: 'phase14' },
  { phase: 15, code: 'F15', status: 'completed', key: 'phase15' }
]);

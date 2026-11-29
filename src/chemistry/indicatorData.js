/**
 * LAB QUEST 2.5D — Submódulo de Indicadores Ácido-Base y Viraje Cromático (Fase 8)
 * Capa: Datos Químicos e Interpolación Cromática (Desacoplada de UI y DOM)
 *
 * Responsabilidades:
 * - Intervalos de viraje estructurados y verificados para indicadores del catálogo:
 *   - Fenolftaleína (incoloro a pH < 8.2 → rosa/magenta a pH > 10.0).
 *   - Indicador Universal (Yamada: rojo a pH 1-3, naranja pH 4, amarillo pH 5-6, verde pH 7, azul pH 8-9, violeta pH 10-14).
 * - Derivación dinámica del color del líquido en función del pH actual y del indicador presente.
 * - Gradiente canónico Neo-Vintage Arcade Ink para la escala de pH 0–14.
 */

export const INDICATOR_PROFILES = Object.freeze({
  phenolphthalein: Object.freeze({
    id: 'phenolphthalein',
    names: Object.freeze({
      es: 'Fenolftaleína',
      en: 'Phenolphthalein'
    }),
    transitionRange: Object.freeze({
      minPh: 8.2,
      maxPh: 10.0
    }),
    colorAcid: '#F4EFE6',       // Incoloro didáctico en base de papel
    colorBase: '#FF1E8E',       // Neón magenta fucsia de la paleta canónica
    colorAcidNameEs: 'Incoloro (transparente)',
    colorBaseNameEs: 'Rosa fucsia / Magenta vivo',
    colorAcidNameEn: 'Colorless (transparent)',
    colorBaseNameEn: 'Fuchsia pink / Vivid magenta'
  }),

  universal_indicator: Object.freeze({
    id: 'universal_indicator',
    names: Object.freeze({
      es: 'Indicador Universal (Yamada)',
      en: 'Universal Indicator (Yamada)'
    }),
    transitionRange: Object.freeze({
      minPh: 1.0,
      maxPh: 14.0
    }),
    paletteMap: Object.freeze([
      { ph: 1.0,  hex: '#E03E3E', labelEs: 'Rojo ácido fuerte', labelEn: 'Strong acidic red' },
      { ph: 3.0,  hex: '#FF2A6D', labelEs: 'Rojo vivo',         labelEn: 'Vivid red' },
      { ph: 4.0,  hex: '#FF6E1E', labelEs: 'Naranja rojizo',    labelEn: 'Reddish orange' },
      { ph: 5.0,  hex: '#FFB300', labelEs: 'Naranja amarillento', labelEn: 'Yellowish orange' },
      { ph: 6.0,  hex: '#FFEE00', labelEs: 'Amarillo ácido débil', labelEn: 'Weak acidic yellow' },
      { ph: 7.0,  hex: '#00E676', labelEs: 'Verde neutro',      labelEn: 'Neutral green' },
      { ph: 8.0,  hex: '#00F0FF', labelEs: 'Cian / Azul verdoso', labelEn: 'Cyan / Greenish blue' },
      { ph: 9.0,  hex: '#00B0FF', labelEs: 'Azul claro',        labelEn: 'Light blue' },
      { ph: 10.0, hex: '#2979FF', labelEs: 'Azul básico',       labelEn: 'Basic blue' },
      { ph: 12.0, hex: '#9C27B0', labelEs: 'Morado / Púrpura',  labelEn: 'Purple' },
      { ph: 14.0, hex: '#6A1B9A', labelEs: 'Violeta alcalino extremo', labelEn: 'Extreme alkaline violet' }
    ])
  }),

  bromothymol_blue: Object.freeze({
    id: 'bromothymol_blue',
    names: Object.freeze({
      es: 'Azul de bromotimol',
      en: 'Bromothymol Blue'
    }),
    transitionRange: Object.freeze({
      minPh: 6.0,
      maxPh: 7.6
    }),
    colorAcid: '#FFEE00',       // Amarillo ácido
    colorBase: '#2979FF',       // Azul básico
    colorAcidNameEs: 'Amarillo ácido (pH ≤ 6.0)',
    colorBaseNameEs: 'Azul básico (pH ≥ 7.6)',
    colorAcidNameEn: 'Acidic yellow (pH ≤ 6.0)',
    colorBaseNameEn: 'Basic blue (pH ≥ 7.6)'
  }),

  methyl_orange: Object.freeze({
    id: 'methyl_orange',
    names: Object.freeze({
      es: 'Naranja de metilo',
      en: 'Methyl Orange'
    }),
    transitionRange: Object.freeze({
      minPh: 3.1,
      maxPh: 4.4
    }),
    colorAcid: '#E03E3E',       // Rojo ácido
    colorBase: '#FFEE00',       // Amarillo alcalino
    colorAcidNameEs: 'Rojo ácido (pH ≤ 3.1)',
    colorBaseNameEs: 'Amarillo básico (pH ≥ 4.4)',
    colorAcidNameEn: 'Acidic red (pH ≤ 3.1)',
    colorBaseNameEn: 'Basic yellow (pH ≥ 4.4)'
  })
});

/**
 * Convierte un color HEX de 6 caracteres en componentes RGB numéricos.
 * @param {string} hex
 * @returns {{ r: number, g: number, b: number }}
 */
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

/**
 * Convierte componentes RGB numéricos en cadena HEX.
 * @param {number} r
 * @param {number} g
 * @param {number} b
 * @returns {string}
 */
function rgbToHex(r, g, b) {
  const clampByte = (val) => Math.min(255, Math.max(0, Math.round(val)));
  const hexPart = (val) => clampByte(val).toString(16).padStart(2, '0').toUpperCase();
  return `#${hexPart(r)}${hexPart(g)}${hexPart(b)}`;
}

/**
 * Interpola linealmente entre dos colores HEX según un factor t en [0, 1].
 * @param {string} hexA
 * @param {string} hexB
 * @param {number} t
 * @returns {string}
 */
function interpolateHexColor(hexA, hexB, t) {
  const clampedT = Math.min(1, Math.max(0, t));
  const cA = hexToRgb(hexA);
  const cB = hexToRgb(hexB);
  const r = cA.r + (cB.r - cA.r) * clampedT;
  const g = cA.g + (cB.g - cA.g) * clampedT;
  const b = cA.b + (cB.b - cA.b) * clampedT;
  return rgbToHex(r, g, b);
}

/**
 * Calcula el color exacto resultante de un indicador a un pH determinado.
 * @param {string} indicatorId - 'phenolphthalein' | 'universal_indicator'
 * @param {number|null} phValue
 * @returns {string} Color hexadecimal
 */
export function getIndicatorColorForPh(indicatorId, phValue) {
  if (phValue === null || phValue === undefined || !Number.isFinite(Number(phValue))) {
    return '#8AB8CE'; // Color predeterminado neutro
  }

  const ph = Number(phValue);

  if (indicatorId === 'phenolphthalein') {
    const prof = INDICATOR_PROFILES.phenolphthalein;
    if (ph <= prof.transitionRange.minPh) {
      return prof.colorAcid; // Incoloro / blanco papel
    }
    if (ph >= prof.transitionRange.maxPh) {
      return prof.colorBase; // Magenta fucsia
    }
    // Interpolación continua en el rango 8.2 a 10.0
    const t = (ph - prof.transitionRange.minPh) / (prof.transitionRange.maxPh - prof.transitionRange.minPh);
    return interpolateHexColor(prof.colorAcid, prof.colorBase, t);
  }

  if (indicatorId === 'universal_indicator') {
    const prof = INDICATOR_PROFILES.universal_indicator;
    const map = prof.paletteMap;
    if (ph <= map[0].ph) return map[0].hex;
    if (ph >= map[map.length - 1].ph) return map[map.length - 1].hex;

    for (let i = 0; i < map.length - 1; i += 1) {
      const p1 = map[i];
      const p2 = map[i + 1];
      if (ph >= p1.ph && ph <= p2.ph) {
        const t = (ph - p1.ph) / (p2.ph - p1.ph);
        return interpolateHexColor(p1.hex, p2.hex, t);
      }
    }
    return '#00E676';
  }

  if (indicatorId === 'bromothymol_blue') {
    const prof = INDICATOR_PROFILES.bromothymol_blue;
    if (ph <= prof.transitionRange.minPh) {
      return prof.colorAcid; // Amarillo
    }
    if (ph >= prof.transitionRange.maxPh) {
      return prof.colorBase; // Azul
    }
    const t = (ph - prof.transitionRange.minPh) / (prof.transitionRange.maxPh - prof.transitionRange.minPh);
    return interpolateHexColor(prof.colorAcid, prof.colorBase, t);
  }

  if (indicatorId === 'methyl_orange') {
    const prof = INDICATOR_PROFILES.methyl_orange;
    if (ph <= prof.transitionRange.minPh) {
      return prof.colorAcid; // Rojo
    }
    if (ph >= prof.transitionRange.maxPh) {
      return prof.colorBase; // Amarillo
    }
    const t = (ph - prof.transitionRange.minPh) / (prof.transitionRange.maxPh - prof.transitionRange.minPh);
    return interpolateHexColor(prof.colorAcid, prof.colorBase, t);
  }

  return '#8AB8CE';
}

/**
 * Determina si hay algún indicador activo en los componentes del recipiente
 * y deriva dinámicamente el color cromático dominante del líquido según el pH actual.
 * @param {Array<object>} components
 * @param {number|null} currentPh
 * @returns {{ activeIndicator: object, colorHex: string, isTransformed: boolean } | null}
 */
export function resolveVesselIndicatorAppearance(components, currentPh) {
  if (!Array.isArray(components) || components.length === 0 || currentPh === null) {
    return null;
  }

  // Buscar si está presente cualquiera de los indicadores soportados
  // (Incluso si fue dosificado en gotas)
  const indicatorComp = components.find(
    (c) => c && Boolean(INDICATOR_PROFILES[c.substanceId])
  );

  if (!indicatorComp) {
    return null;
  }

  const indicatorId = indicatorComp.substanceId;
  const derivedHex = getIndicatorColorForPh(indicatorId, currentPh);
  const profile = INDICATOR_PROFILES[indicatorId];

  return Object.freeze({
    activeIndicator: {
      id: indicatorId,
      nameEs: profile.names.es,
      nameEn: profile.names.en,
      doseAmount: indicatorComp.amountInOriginalUnit ?? indicatorComp.amountInput,
      doseUnit: indicatorComp.unitUsed ?? indicatorComp.unit
    },
    colorHex: derivedHex,
    isTransformed: true
  });
}

/**
 * Devuelve el gradiente CSS para renderizar la barra continua de la escala de pH (0 a 14).
 * @returns {string}
 */
export function getPhScaleGradientCss() {
  const map = INDICATOR_PROFILES.universal_indicator.paletteMap;
  const stops = map.map((entry) => {
    const percent = Math.round((entry.ph / 14) * 100);
    return `${entry.hex} ${percent}%`;
  });
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

/**
 * LAB QUEST 2.5D — Datos y Lógica de Emisión Atómica en Ensayo a la Llama (Fase 9)
 * Capa: Lógica Química / Espectroscopia Didáctica (Desacoplada de UI)
 *
 * Responsabilidades:
 * - Datos estructurados y verificados de colores y longitudes de onda de emisión.
 * - Distinción explícita y rigurosa entre emisión atómica (desexcitación radiativa) y combustión.
 * - Resolución determinista de la coloración diagnóstica a partir de la composición de un recipiente.
 * - Etiquetas y descargos pedagógicos sobre modelos cuánticos y atómicos.
 */

import { findMasterSubstanceById } from './masterCatalogData.js';
import { findElementBySymbol } from './elementsData.js';

export const FLAME_TEST_EDUCATIONAL_DISCLAIMER = Object.freeze({
  es: 'REPRESENTACIÓN DIDÁCTICA (FÍSICA CUÁNTICA): La coloración observada en el ensayo a la llama se debe a la excitación térmica de electrones del catión metálico y su posterior desexcitación radiativa cuántica emitiendo fotones característicos (ΔE = h·ν = hc/λ). NO es una combustión de la sustancia.',
  en: 'EDUCATIONAL REPRESENTATION (QUANTUM PHYSICS): The flame coloration is due to thermal electronic excitation of the metal cation followed by radiative quantum de-excitation emitting characteristic photons (ΔE = h·ν = hc/λ). This is NOT salt combustion.'
});

export const FLAME_EMISSION_PROFILES = Object.freeze({
  na: Object.freeze({
    id: 'na',
    cationSymbol: 'Na+',
    displayCation: 'Na⁺',
    elementSymbol: 'Na',
    elementNameEs: 'Sodio',
    elementNameEn: 'Sodium',
    colorHex: '#FFEE00',
    secondaryColorHex: '#FFF176',
    wavelengthNm: 589.0,
    spectrumLabelEs: 'Doblete D del Sodio (589.0 nm / 589.6 nm)',
    spectrumLabelEn: 'Sodium D-line Doublet (589.0 nm / 589.6 nm)',
    descriptionEs: 'Coloración amarillo-dorada intensa y persistente debida a la transición 3p → 3s del catión Na⁺ excitado.',
    descriptionEn: 'Intense, persistent golden-yellow flame from the 3p → 3s transition in excited Na⁺ cations.',
    diagnostic: true,
    associatedSubstanceIds: Object.freeze(['nacl', 'naoh', 'nahco3'])
  }),

  cu: Object.freeze({
    id: 'cu',
    cationSymbol: 'Cu2+',
    displayCation: 'Cu²⁺',
    elementSymbol: 'Cu',
    elementNameEs: 'Cobre',
    elementNameEn: 'Copper',
    colorHex: '#00E676',
    secondaryColorHex: '#00F0FF',
    wavelengthNm: 510.5,
    spectrumLabelEs: 'Bandas atómicas y moleculares verdes (510.5 nm / 515–525 nm)',
    spectrumLabelEn: 'Green atomic and molecular bands (510.5 nm / 515–525 nm)',
    descriptionEs: 'Coloración verde esmeralda brillante con destellos azulados característica del cobre en llama oxidante.',
    descriptionEn: 'Bright emerald-green flame with blue-green flashes characteristic of copper in an oxidizing flame.',
    diagnostic: true,
    associatedSubstanceIds: Object.freeze(['cuso4', 'cuoh2'])
  }),

  li: Object.freeze({
    id: 'li',
    cationSymbol: 'Li+',
    displayCation: 'Li⁺',
    elementSymbol: 'Li',
    elementNameEs: 'Litio',
    elementNameEn: 'Lithium',
    colorHex: '#FF1744',
    secondaryColorHex: '#D50000',
    wavelengthNm: 670.8,
    spectrumLabelEs: 'Línea espectral roja carmesí del litio (670.8 nm)',
    spectrumLabelEn: 'Lithium carmine red spectral line (670.8 nm)',
    descriptionEs: 'Coloración rojo carmesí brillante muy intensa y persistente debida a la transición 2p → 2s del catión Li⁺.',
    descriptionEn: 'Brilliant, intense carmine-red flame characteristic of Li⁺ (2p → 2s transition).',
    diagnostic: true,
    associatedSubstanceIds: Object.freeze(['licl'])
  }),

  ca: Object.freeze({
    id: 'ca',
    cationSymbol: 'Ca2+',
    displayCation: 'Ca²⁺',
    elementSymbol: 'Ca',
    elementNameEs: 'Calcio',
    elementNameEn: 'Calcium',
    colorHex: '#FF6E1E',
    secondaryColorHex: '#FF9100',
    wavelengthNm: 622.0,
    spectrumLabelEs: 'Bandas moleculares CaOH naranja-rojizo ladrillo (622.0 nm / 554 nm)',
    spectrumLabelEn: 'Brick orange-red CaOH molecular bands (622.0 nm / 554 nm)',
    descriptionEs: 'Coloración rojo anaranjado ladrillo característica del calcio producida por bandas moleculares de CaOH.',
    descriptionEn: 'Brick orange-red flame characteristic of calcium from CaOH molecular bands.',
    diagnostic: true,
    associatedSubstanceIds: Object.freeze(['cacl2', 'caoh2', 'caco3'])
  }),

  ba: Object.freeze({
    id: 'ba',
    cationSymbol: 'Ba2+',
    displayCation: 'Ba²⁺',
    elementSymbol: 'Ba',
    elementNameEs: 'Bario',
    elementNameEn: 'Barium',
    colorHex: '#76FF03',
    secondaryColorHex: '#B2FF59',
    wavelengthNm: 524.2,
    spectrumLabelEs: 'Bandas atómicas y de BaOH verde manzana (524.2 nm / 513–553 nm)',
    spectrumLabelEn: 'Apple-green Ba/BaOH atomic and molecular bands (524.2 nm / 513–553 nm)',
    descriptionEs: 'Coloración verde manzana claro característica del bario producida por especies excitadas de Ba y BaOH.',
    descriptionEn: 'Apple-green flame characteristic of barium from excited Ba and BaOH species.',
    diagnostic: true,
    associatedSubstanceIds: Object.freeze(['bacl2', 'baso4'])
  }),

  k: Object.freeze({
    id: 'k',
    cationSymbol: 'K+',
    displayCation: 'K⁺',
    elementSymbol: 'K',
    elementNameEs: 'Potasio',
    elementNameEn: 'Potassium',
    colorHex: '#B388FF',
    secondaryColorHex: '#7E57C2',
    wavelengthNm: 766.5,
    spectrumLabelEs: 'Línea espectral violeta/lila (766.5 nm / 404.4 nm)',
    spectrumLabelEn: 'Violet/lilac spectral line (766.5 nm / 404.4 nm)',
    descriptionEs: 'Coloración violeta tenue característica del potasio (a menudo observada con filtro de vidrio de cobalto).',
    descriptionEn: 'Faint violet/lilac flame characteristic of potassium (often observed through cobalt glass).',
    diagnostic: true,
    associatedSubstanceIds: Object.freeze(['kcl', 'koh', 'ki', 'kno3'])
  })
});

export const NON_DIAGNOSTIC_EMISSION = Object.freeze({
  id: 'non_diagnostic',
  cationSymbol: null,
  elementSymbol: null,
  elementNameEs: 'Sin catión emisor en espectro visible',
  elementNameEn: 'No visible spectrum emitter cation',
  colorHex: null,
  secondaryColorHex: null,
  wavelengthNm: null,
  spectrumLabelEs: 'Sin líneas espectrales diagnósticas visibles',
  spectrumLabelEn: 'No visible diagnostic spectral lines',
  descriptionEs: 'La muestra no produce coloración diagnóstica en el espectro visible en llama Bunsen estándar (se observa únicamente la llama azul base del mechero).',
  descriptionEn: 'The sample produces no diagnostic color in the visible spectrum in a standard Bunsen flame (only base blue flame is seen).',
  diagnostic: false,
  associatedSubstanceIds: Object.freeze([
    'h2o', 'hcl', 'hno3', 'h2so4', 'ch3cooh', 'agno3', 'agcl', 'zn', 'zncl2', 'mg', 'co2', 'h2',
    'nh3_aq', 'nh4cl', 'pb_no3_2', 'pbi2', 'fecl3', 'feoh3',
    'phenolphthalein', 'universal_indicator', 'bromothymol_blue', 'methyl_orange'
  ])
});

/**
 * Resuelve el perfil espectral de emisión a la llama correspondiente a un recipiente o sustancia.
 * Prioriza cationes con emisión intensa (ej. Na+ o Cu2+) presentes en disolución.
 * @param {object} vessel
 * @returns {object}
 */
export function resolveVesselFlameEmission(vessel) {
  if (!vessel || !Array.isArray(vessel.components) || vessel.components.length === 0) {
    return NON_DIAGNOSTIC_EMISSION;
  }

  const presentSubstanceIds = new Set(
    vessel.components
      .filter((c) => {
        if (!c) return false;
        const hasMass = c.addedMassG !== undefined;
        const hasVol = c.occupiedVolumeMl !== undefined;
        const hasMoles = c.moles !== undefined;
        if (hasMass || hasVol || hasMoles) {
          return (Number(c.addedMassG) || 0) > 1e-6 ||
                 (Number(c.occupiedVolumeMl) || 0) > 1e-6 ||
                 (Number(c.moles) || 0) > 1e-8;
        }
        return Boolean(c.substanceId || c.formula);
      })
      .map((c) => String(c.substanceId || c.formula || '').toLowerCase().replace(/[^a-z0-9]/g, ''))
  );

  // 1. Cobre (Cu2+)
  if (presentSubstanceIds.has('cuso4') || presentSubstanceIds.has('cuoh2') || presentSubstanceIds.has('cu') || presentSubstanceIds.has('cucl2') || presentSubstanceIds.has('cuno32')) {
    return FLAME_EMISSION_PROFILES.cu;
  }

  // 2. Litio (Li+)
  if (presentSubstanceIds.has('licl') || presentSubstanceIds.has('li') || presentSubstanceIds.has('lioh') || presentSubstanceIds.has('li2co3')) {
    return FLAME_EMISSION_PROFILES.li;
  }

  // 3. Sodio (Na+)
  if (presentSubstanceIds.has('nacl') || presentSubstanceIds.has('naoh') || presentSubstanceIds.has('nahco3') || presentSubstanceIds.has('na2so4') || presentSubstanceIds.has('na') || presentSubstanceIds.has('na2co3') || presentSubstanceIds.has('nano3')) {
    return FLAME_EMISSION_PROFILES.na;
  }

  // 4. Calcio (Ca2+)
  if (presentSubstanceIds.has('cacl2') || presentSubstanceIds.has('caoh2') || presentSubstanceIds.has('caco3') || presentSubstanceIds.has('ca') || presentSubstanceIds.has('cano32')) {
    return FLAME_EMISSION_PROFILES.ca;
  }

  // 5. Bario (Ba2+)
  if (presentSubstanceIds.has('bacl2') || presentSubstanceIds.has('baso4') || presentSubstanceIds.has('ba') || presentSubstanceIds.has('bano32') || presentSubstanceIds.has('baoh2')) {
    return FLAME_EMISSION_PROFILES.ba;
  }

  // 6. Potasio (K+)
  if (presentSubstanceIds.has('kcl') || presentSubstanceIds.has('koh') || presentSubstanceIds.has('ki') || presentSubstanceIds.has('kno3') || presentSubstanceIds.has('k') || presentSubstanceIds.has('kmno4')) {
    return FLAME_EMISSION_PROFILES.k;
  }

  // 7. Búsqueda extendida en Catálogo Maestro (203 sustancias) y 118 Elementos (Sr, Rb, Cs, B, Pb, etc.)
  for (const comp of vessel.components) {
    const rawId = comp?.substanceId || comp?.formula;
    if (!rawId) continue;
    const master = findMasterSubstanceById(rawId) || findElementBySymbol(rawId);
    if (master && master.flameColor) {
      const sym = master.id || master.formula || String(rawId);
      const labelEs = master.flameName || `Emisión atómica característica (${sym})`;
      return Object.freeze({
        id: String(sym).toLowerCase(),
        cationSymbol: sym,
        displayCation: sym,
        elementSymbol: sym,
        elementNameEs: master.nameEs || master.name || sym,
        elementNameEn: master.nameEn || master.name || sym,
        colorHex: master.flameColor,
        secondaryColorHex: master.flameColor,
        wavelengthNm: 550.0,
        spectrumLabelEs: labelEs,
        spectrumLabelEn: labelEs,
        descriptionEs: `Emisión atómica característica de ${master.nameEs || master.name || sym}: ${labelEs}.`,
        descriptionEn: `Characteristic atomic emission of ${master.nameEn || master.name || sym}: ${labelEs}.`,
        diagnostic: true,
        associatedSubstanceIds: Object.freeze([String(rawId).toLowerCase()])
      });
    }
  }

  return NON_DIAGNOSTIC_EMISSION;
}

/**
 * Obtiene el perfil de emisión directa por símbolo de catión o elemento.
 * @param {string} cationOrElement
 * @returns {object}
 */
export function getFlameEmissionByCation(cationOrElement) {
  const key = String(cationOrElement || '').trim().toLowerCase().replace(/[+0-9]/g, '');
  return FLAME_EMISSION_PROFILES[key] || NON_DIAGNOSTIC_EMISSION;
}

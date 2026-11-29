/**
 * ScienceTIC 2.5D — Molecular Synthesizer Engine (Fase B)
 * Capa: Algoritmo Estequiométrico de Síntesis Molecular y Procedural (100% Desacoplado del DOM)
 *
 * Características:
 * - Ordenamiento estequiométrico Hill / Electronegatividad.
 * - Búsqueda determinista exacta en el Catálogo Maestro de 200 sustancias por receta atómica o fórmula.
 * - Clasificación procedural automática para compuestos teóricos inéditos (Ácido, Hidróxido, Óxido o Sal).
 * - Preservación estricta de `customCompounds` a través de explosiones y reinicios de laboratorio.
 */

import { ELEMENTS_BY_SYM } from './elementsData.js';
import { MASTER_SUBSTANCES_200 } from './masterCatalogData.js';

// Custom compounds storage (preserved across beaker resets and explosions)
let _customCompounds = [];

const SUB_MAP = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉'
};

const REV_SUB_MAP = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
};

function normalizeSlot(s) {
  if (!s) return null;
  const sym = s.sym || s.element || s.id || '';
  const count = Number(s.count) || 0;
  if (!sym || count <= 0) return null;
  return { ...s, sym, count, element: sym };
}

/**
 * Convierte un número o cadena numérica a subíndices químicos Unicode.
 */
export function formatSubscript(num) {
  if (num === 1 || num === '1' || num === '' || num == null) return '';
  return String(num).replace(/\d/g, (d) => SUB_MAP[d] || d);
}

/**
 * Normaliza subíndices a dígitos ASCII.
 */
export function normalizeSubscriptToAscii(str) {
  if (!str) return '';
  return String(str).replace(/[₀-₉]/g, (ch) => REV_SUB_MAP[ch] || ch);
}

/**
 * Ordena las ranuras del sintetizador según el sistema Hill:
 * 1. Si contiene Carbono: 'C' primero, luego 'H', y los demás en orden alfabético.
 * 2. Si no contiene Carbono: todos los elementos ordenados alfabéticamente.
 */
export function sortSlotsHill(slots) {
  if (!Array.isArray(slots)) return [];
  const list = slots.map(normalizeSlot).filter(Boolean);
  const hasCarbon = list.some((s) => s.sym === 'C');

  return [...list].sort((a, b) => {
    if (hasCarbon) {
      if (a.sym === 'C') return -1;
      if (b.sym === 'C') return 1;
      if (a.sym === 'H') return -1;
      if (b.sym === 'H') return 1;
    }
    return a.sym.localeCompare(b.sym);
  });
}

/**
 * Ordena las ranuras por electropositividad tradicional:
 * Metales / Cationes -> Hidrógeno -> No metales centrales -> Oxígeno / Halógenos.
 */
export function sortSlotsElectronegative(slots) {
  if (!Array.isArray(slots)) return [];
  const list = slots.map(normalizeSlot).filter(Boolean);

  function getPriority(sym) {
    const el = ELEMENTS_BY_SYM[sym] || ELEMENTS_BY_SYM[sym.toLowerCase()];
    if (!el) return 50;
    if (el.category === 'Metal Alcalino') return 10;
    if (el.category === 'Alcalinotérreo') return 15;
    if (el.category?.includes('Metal')) return 20;
    if (sym === 'H') return 25;
    if (sym === 'C' || sym === 'N' || sym === 'P' || sym === 'S' || sym === 'Si') return 30;
    if (sym === 'O') return 80;
    if (el.category === 'Halógeno') return 70;
    return 40;
  }

  return [...list].sort((a, b) => getPriority(a.sym) - getPriority(b.sym));
}

/**
 * Comprueba si dos recetas atómicas son idénticas elemento a elemento.
 */
export function areRecipesEqual(recipeA, recipeB) {
  if (!recipeA || !recipeB) return false;
  const keysA = Object.keys(recipeA).filter((k) => recipeA[k] > 0);
  const keysB = Object.keys(recipeB).filter((k) => recipeB[k] > 0);

  if (keysA.length !== keysB.length) return false;
  for (const k of keysA) {
    if (recipeA[k] !== recipeB[k]) return false;
  }
  return true;
}

/**
 * Algoritmo del Sintetizador Molecular (Capa 3).
 * Evalúa las ranuras de elementos seleccionados y busca o genera el compuesto resultante.
 *
 * @param {Array<{sym?: string, element?: string, count: number}>} synthSlots - Ranuras de síntesis
 * @param {Array} [masterCatalog] - Catálogo maestro de sustancias para búsqueda
 * @returns {Object|null} Objeto con `{ matched, source, substance }` y propiedades proxy
 */
export function evaluateSynthesizedCompound(synthSlots, masterCatalog = MASTER_SUBSTANCES_200) {
  if (!Array.isArray(synthSlots) || synthSlots.length === 0) return null;

  const validSlots = synthSlots.map(normalizeSlot).filter(Boolean);
  if (validSlots.length === 0) return null;

  // Agrupar conteos por elemento
  const currentRecipe = {};
  for (const slot of validSlots) {
    const el = ELEMENTS_BY_SYM[slot.sym] || ELEMENTS_BY_SYM[slot.sym.toLowerCase()];
    const sym = el ? el.id : slot.sym;
    currentRecipe[sym] = (currentRecipe[sym] || 0) + Number(slot.count);
  }

  const recipeKeys = Object.keys(currentRecipe);

  // Ordenar ranuras para construcción de fórmulas
  const orderedSlots = sortSlotsElectronegative(validSlots);
  const hillSlots = sortSlotsHill(validSlots);

  const rawId = orderedSlots.map((s) => s.sym + (s.count > 1 ? s.count : '')).join('');
  const prettyFormula = orderedSlots.map((s) => s.sym + formatSubscript(s.count)).join('');
  const hillRawId = hillSlots.map((s) => s.sym + (s.count > 1 ? s.count : '')).join('');
  const hillFormula = hillSlots.map((s) => s.sym + formatSubscript(s.count)).join('');

  // 1. Búsqueda exacta en compuestos sintetizados previamente por el usuario
  const customFound = _customCompounds.find(
    (c) =>
      (c.recetaSintesis && areRecipesEqual(c.recetaSintesis, currentRecipe)) ||
      c.id.toLowerCase() === rawId.toLowerCase() ||
      c.id.toLowerCase() === hillRawId.toLowerCase() ||
      c.formula === prettyFormula ||
      c.formula === hillFormula
  );
  if (customFound) {
    return wrapResult(true, 'custom', customFound);
  }

  // 2. Búsqueda exacta en el Catálogo Maestro de sustancias conocidas
  const catalogToSearch = Array.isArray(masterCatalog) && masterCatalog.length > 0
    ? masterCatalog
    : MASTER_SUBSTANCES_200;

  if (Array.isArray(catalogToSearch) && catalogToSearch.length > 0) {
    // Primero por receta atómica estricta
    const matchByRecipe = catalogToSearch.find(
      (c) => c.recetaSintesis && areRecipesEqual(c.recetaSintesis, currentRecipe)
    );
    if (matchByRecipe) {
      return wrapResult(true, 'catalog', matchByRecipe);
    }

    // Segundo por ID o fórmula normalizada
    const matchByFormula = catalogToSearch.find((c) => {
      const cFormulaAscii = normalizeSubscriptToAscii(c.formula || '').toLowerCase();
      const targetFormulaAscii = normalizeSubscriptToAscii(prettyFormula).toLowerCase();
      const targetHillAscii = normalizeSubscriptToAscii(hillFormula).toLowerCase();

      return (
        c.id?.toLowerCase() === rawId.toLowerCase() ||
        c.id?.toLowerCase() === hillRawId.toLowerCase() ||
        cFormulaAscii === targetFormulaAscii ||
        cFormulaAscii === targetHillAscii
      );
    });
    if (matchByFormula) {
      return wrapResult(true, 'catalog', matchByFormula);
    }
  }

  // 3. Generación procedural para compuesto teórico inédito (Capa 3 Procedural)
  let mass = 0;
  let hasAlkali = false;
  let hasMetal = false;
  let hasHydrogenFirst = orderedSlots[0].sym === 'H';
  let hasOH = currentRecipe['O'] > 0 && currentRecipe['H'] > 0;
  let flameColor = null;
  let flameName = null;

  for (const sym of recipeKeys) {
    const count = currentRecipe[sym];
    const el = ELEMENTS_BY_SYM[sym] || ELEMENTS_BY_SYM[sym.toLowerCase()];
    if (el) {
      mass += el.mass * count;
      if (el.category === 'Metal Alcalino' || el.category === 'Alcalinotérreo') hasAlkali = true;
      if (el.category?.includes('Metal')) hasMetal = true;
      if (el.flameColor && !flameColor) {
        flameColor = el.flameColor;
        flameName = el.flameName;
      }
    }
  }

  let group = 'sales';
  let pH = 7.0;
  let state = 'solido';
  let color = '#38bdf8';
  let typeLabel = 'Compuesto Sintetizado';
  const etiquetas = ['sintetizado', 'procedural'];

  if (hasHydrogenFirst && validSlots.length >= 2 && !hasMetal) {
    group = 'acidos';
    pH = 1.6;
    state = 'liquido';
    color = 'rgba(254, 202, 202, 0.42)';
    typeLabel = 'Ácido Sintetizado';
    etiquetas.push('acido_fuerte', 'acido');
  } else if (hasMetal && hasOH) {
    group = 'bases';
    pH = hasAlkali ? 13.5 : 11.8;
    state = 'liquido';
    color = 'rgba(199, 210, 254, 0.45)';
    typeLabel = 'Hidróxido / Base Sintetizada';
    etiquetas.push('base_fuerte', 'base');
  } else if (hasMetal && validSlots.length === 2 && currentRecipe['O'] > 0) {
    group = 'otros';
    pH = hasAlkali ? 11.5 : 8.0;
    state = 'solido';
    color = '#94a3b8';
    typeLabel = 'Óxido Metálico';
    etiquetas.push('oxido_metalico');
  } else {
    // Sal metálica o compuesta
    group = 'sales';
    pH = 7.0;
    state = 'solido';
    const firstEl = ELEMENTS_BY_SYM[orderedSlots[0].sym];
    color = firstEl && firstEl.flameColor ? firstEl.flameColor : '#a855f7';
    typeLabel = 'Sal Sintetizada';
    etiquetas.push('sal', 'sal_metalica');
  }

  const namesList = validSlots
    .map((s) => (ELEMENTS_BY_SYM[s.sym] ? ELEMENTS_BY_SYM[s.sym].name : s.sym))
    .join('-');

  const proceduralSubstance = Object.freeze({
    id: rawId,
    catalogId: `synth_${rawId.toLowerCase()}`,
    formula: prettyFormula,
    name: `${typeLabel} (${namesList})`,
    nameEs: `${typeLabel} (${namesList})`,
    nameEn: `Synthesized Compound (${prettyFormula})`,
    group,
    category: group === 'acidos' ? 'acid' : group === 'bases' ? 'base' : group === 'sales' ? 'salt' : 'oxide_peroxide',
    state,
    color,
    aqColor: state === 'solido' ? 'rgba(168, 85, 247, 0.45)' : color,
    pH,
    mass: Number(mass.toFixed(3)),
    recetaSintesis: { ...currentRecipe },
    flameColor,
    flameName,
    etiquetas,
    isCustom: true,
    desc: `Compuesto teórico sintetizado en laboratorio (${prettyFormula}) con masa molar ${mass.toFixed(3)} g/mol.`
  });

  // Guardar en custom compounds
  addCustomCompound(proceduralSubstance);

  return wrapResult(false, 'procedural', proceduralSubstance);
}

function wrapResult(matched, source, substance) {
  const normId = (substance.catalogId || substance.id || '').toLowerCase();
  const subClone = {
    ...substance,
    id: normId,
    catalogId: normId
  };
  return {
    matched,
    source,
    substance: subClone,
    ...subClone
  };
}

/**
 * Obtiene la lista actual de compuestos sintetizados personalizados.
 */
export function getCustomCompounds() {
  return [..._customCompounds];
}

/**
 * Añade un nuevo compuesto a la lista de compuestos personalizados del usuario
 * asegurando que no se dupliquen identificadores.
 */
export function addCustomCompound(compound) {
  if (!compound || !compound.id) return null;
  const existing = _customCompounds.find(
    (c) => c.id.toLowerCase() === compound.id.toLowerCase() || c.formula === compound.formula
  );
  if (existing) return existing;

  const newComp = Object.freeze({ ...compound, isCustom: true });
  _customCompounds.push(newComp);
  return newComp;
}

/**
 * Reinicia la lista de compuestos sintetizados (sólo por acción explícita del usuario).
 */
export function clearCustomCompounds() {
  _customCompounds = [];
}

/**
 * Almacén reactivo y persistente de compuestos sintetizados.
 */
export const customCompoundsStore = Object.freeze({
  getAll() {
    return getCustomCompounds();
  },
  get(id) {
    if (!id) return null;
    const q = String(id).toLowerCase();
    return (
      _customCompounds.find(
        (c) =>
          c.id?.toLowerCase() === q ||
          c.catalogId?.toLowerCase() === q ||
          c.formula?.toLowerCase() === q
      ) || null
    );
  },
  add(compound) {
    return addCustomCompound(compound);
  },
  clear() {
    clearCustomCompounds();
  }
});

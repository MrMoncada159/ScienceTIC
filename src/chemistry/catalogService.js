/**
 * LAB QUEST 2.5D — Chemical Catalog Query, Search & Extensible Data Loader Service (Fase 3)
 * Capa: Servicio de Dominio del Catálogo Químico (Desacoplado de la UI)
 *
 * Cumple Parte A y Parte B (Requisitos 5, 6, 8, 9, 10, 12):
 * - Búsqueda insensible a tildes y subíndices por nombre (ES/EN), fórmula (`H₂SO₄` o `H2SO4`),
 *   símbolo (`Zn`, `Mg`) y sinónimos (`sosa cáustica`, `vitriolo azul`, `baking soda`, etc.).
 * - Filtros combinados por categoría (`category`), estado de verificación (`verificationStatus`)
 *   y tipo de entidad (`entityKind`).
 * - Permite cargar nuevos registros desde archivos o paquetes de datos (`registerDataRecords`)
 *   sin editar la interfaz (`src/ui/views.js`).
 */

import { INITIAL_CATALOG_DATA } from './catalogData.js';
import { normalizeFormulaAscii, validateCatalogCollection } from './catalogSchema.js';
import { findMasterSubstanceById, MASTER_SUBSTANCES_200 } from './masterCatalogData.js';
import { findElementBySymbol, findElementByZ, ELEMENTS_LIST } from './elementsData.js';
import { customCompoundsStore } from './synthesizerEngine.js';

function adaptToCatalogRecord(chem) {
  if (!chem) return null;
  const isElement = Boolean(chem.isElement || chem.z);
  const state = chem.state || 'solido';
  const isLiquid = state === 'liquido';
  const isGas = state === 'gas';
  const defaultUnit = (isLiquid || isGas) ? 'mL' : 'g';
  const phase = isLiquid ? (isElement ? 'liquid' : 'liquid_aqueous') : (isGas ? 'gas' : 'solid_powder');
  const referenceState = isLiquid ? (isElement ? 'liquid' : 'aqueous') : (isGas ? 'gas' : 'solid');
  const formType = isLiquid ? (isElement ? 'pure_liquid' : 'aqueous_solution') : (isGas ? 'gas' : 'solid_powder');
  const mass = Number(chem.mass) || 1.0;
  const density = Number(chem.density) || (isLiquid ? 1.0 : (isGas ? 0.0012 : 2.5));
  const colorHex = chem.aqColor || chem.color || (isLiquid ? '#8AB8CE' : '#F5D033');

  return Object.freeze({
    id: chem.id,
    names: { es: chem.name, en: chem.nameEn || chem.name },
    formula: chem.formula || chem.id,
    entityKind: isElement ? 'element' : 'compound',
    category: chem.group || (isElement ? 'elements' : 'others'),
    referenceState,
    verificationStatus: 'verified',
    colorHex,
    molarMassGPerMol: mass,
    densityGPerMl: density,
    ph: typeof chem.pH === 'number' ? chem.pH : (typeof chem.ph === 'number' ? chem.ph : null),
    flameColor: chem.flameColor || null,
    flameName: chem.flameName || null,
    tags: Array.isArray(chem.etiquetas) ? [...chem.etiquetas] : [],
    presentations: Object.freeze([
      Object.freeze({
        id: 'standard',
        labelEs: isLiquid ? 'Disolución estándar' : (isGas ? 'Gas estándar' : 'Polvo analítico'),
        labelEn: isLiquid ? 'Standard solution' : (isGas ? 'Standard gas' : 'Analytical powder'),
        formType,
        physicalPhase: phase,
        defaultUnit,
        appearanceHex: colorHex,
        densityGPerMl: density,
        concentration: isLiquid ? Object.freeze({ value: 1.0, unit: 'M', status: 'calculated' }) : null
      }),
      Object.freeze({
        id: `${chem.id}_solid`,
        labelEs: 'Sólido analítico',
        labelEn: 'Analytical solid',
        formType: 'solid_powder',
        physicalPhase: 'solid_powder',
        defaultUnit: 'g',
        appearanceHex: colorHex,
        densityGPerMl: isLiquid || isGas ? 1.5 : density,
        concentration: null
      }),
      Object.freeze({
        id: `${chem.id}_liquid`,
        labelEs: 'Disolución acuosa 1.0 M',
        labelEn: '1.0 M aqueous solution',
        formType: 'aqueous_solution',
        physicalPhase: 'liquid_aqueous',
        defaultUnit: 'mL',
        appearanceHex: colorHex,
        densityGPerMl: isLiquid ? density : 1.05,
        concentration: Object.freeze({ value: 1.0, unit: 'M', status: 'calculated' })
      })
    ]),
    properties: Object.freeze({
      molarMass: Object.freeze({ value: mass, unit: 'g/mol', status: 'verified', usableForCriticalCalculations: true }),
      density: Object.freeze({ value: density, unit: 'g/mL', status: 'verified', usableForCriticalCalculations: true })
    })
  });
}

/**
 * Normaliza texto para búsqueda insensible a mayúsculas, tildes y subíndices químicos.
 */
export function normalizeSearchToken(text) {
  if (!text) return '';
  return normalizeFormulaAscii(String(text))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Determina si una propiedad de una sustancia es apta para cálculos científicos críticos
 * (Requisito 12: nunca usar propiedades en `pending_review`, `unknown` o `not_applicable`).
 */
export function isPropertyUsableForCriticalCalculation(substance, propKey) {
  const prop = substance?.properties?.[propKey];
  if (!prop) return false;
  return Boolean(prop.usableForCriticalCalculations);
}

/**
 * Crea un repositorio reactivo y validado para el catálogo químico.
 * @param {Array} [initialRecords]
 */
export function createCatalogRepository(initialRecords = INITIAL_CATALOG_DATA) {
  let rawSourceRecords = Array.isArray(initialRecords) ? [...initialRecords] : [];
  let validationReport = validateCatalogCollection(rawSourceRecords);
  const listeners = new Set();

  function notify() {
    for (const fn of listeners) {
      fn(validationReport);
    }
  }

  function getAllSubstances() {
    return validationReport.validRecords;
  }

  function getSubstanceById(id) {
    if (!id) return null;
    const rawTarget = String(id).trim();
    const target = rawTarget.toLowerCase();
    const found = validationReport.validRecords.find((item) =>
      (item.id && item.id.toLowerCase() === target) ||
      (item.formula && item.formula.toLowerCase() === target)
    );
    if (found) return found;

    // Priorizar símbolos IUPAC exactos de 2 letras (ej. 'Hf' Hafnio vs 'HF' Ácido Fluorhídrico, 'No' Nobelio vs 'NO' Óxido Nítrico)
    if (/^[A-Z][a-z]$/.test(rawTarget)) {
      const exactElem = ELEMENTS_LIST.find((e) => e.id === rawTarget);
      if (exactElem) return adaptToCatalogRecord(exactElem);
    }

    // Buscar en masterCatalogData (203 sustancias)
    const master = findMasterSubstanceById(id);
    if (master) return adaptToCatalogRecord(master);

    // Buscar en elementsData (118 elementos)
    const elem = findElementBySymbol(id) || findElementByZ(id);
    if (elem) return adaptToCatalogRecord(elem);

    // Buscar en customCompoundsStore
    if (customCompoundsStore && typeof customCompoundsStore.get === 'function') {
      const custom = customCompoundsStore.get(id);
      if (custom) return adaptToCatalogRecord(custom);
    }

    return null;
  }

  function getValidationReport() {
    return validationReport;
  }

  /**
   * Filtra y busca sustancias por texto (nombre, fórmula, símbolo, sinónimo),
   * categoría, estado de verificación y tipo de entidad.
   */
  function querySubstances({
    search = '',
    category = 'all',
    verificationStatus = 'all',
    entityKind = 'all'
  } = {}) {
    const q = normalizeSearchToken(search);

    return validationReport.validRecords.filter((item) => {
      if (category && category !== 'all' && item.category !== category) {
        return false;
      }
      if (verificationStatus && verificationStatus !== 'all' && item.verificationStatus !== verificationStatus) {
        return false;
      }
      if (entityKind && entityKind !== 'all' && item.entityKind !== entityKind) {
        return false;
      }
      if (!q) {
        return true;
      }

      const searchableFields = [
        item.id,
        item.names.es,
        item.names.en,
        item.formula || '',
        item.formulaAscii || '',
        item.symbol || '',
        ...item.synonyms.es,
        ...item.synonyms.en,
        ...item.tags
      ];

      return searchableFields.some((field) => normalizeSearchToken(field).includes(q));
    });
  }

  /**
   * Permite inyectar o cargar nuevos registros de datos en caliente sin tocar la UI (Requisito 8).
   * Valida toda la colección resultante para detectar IDs duplicados o errores de esquema.
   */
  function registerDataRecords(additionalRecords = []) {
    if (!Array.isArray(additionalRecords)) {
      return {
        ok: false,
        report: validationReport
      };
    }

    const combined = [...rawSourceRecords, ...additionalRecords];
    const nextReport = validateCatalogCollection(combined);
    rawSourceRecords = combined;
    validationReport = nextReport;
    notify();

    return {
      ok: nextReport.valid,
      report: nextReport
    };
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return Object.freeze({
    getAllSubstances,
    getMasterSubstances: () => MASTER_SUBSTANCES_200,
    getElementsList: () => ELEMENTS_LIST,
    getSubstanceById,
    getValidationReport,
    querySubstances,
    registerDataRecords,
    subscribe
  });
}

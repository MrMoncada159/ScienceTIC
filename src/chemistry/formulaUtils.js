/**
 * LAB QUEST 2.5D — Chemical Formula Utilities (Fase 5)
 * Capa: Lógica Química Pura (sin DOM)
 *
 * - Parser determinista de fórmulas ASCII (`H2SO4`, `Ca(OH)2`, `NaHCO3`) a recuento atómico.
 * - Masas molares CALCULADAS a partir de pesos atómicos estándar IUPAC (valores convencionales
 *   abreviados, CIAAW 2021). Usar una única tabla garantiza la conservación exacta de masa
 *   en ecuaciones balanceadas.
 * - Conversión ASCII → subíndices Unicode solo para presentación.
 */

import { ELEMENTS_LIST } from './elementsData.js';

/**
 * Pesos atómicos estándar abreviados (g/mol).
 * Fuente: IUPAC/CIAAW, "Standard atomic weights of the elements 2021" (Pure Appl. Chem. 2022),
 * valores convencionales/abreviados para los 118 elementos de la tabla periódica.
 */
export const ATOMIC_WEIGHTS = Object.freeze(
  ELEMENTS_LIST.reduce((acc, el) => {
    acc[el.id] = el.mass;
    return acc;
  }, {
    D: 2.014 // Deuterio para D2O
  })
);

export const ATOMIC_WEIGHTS_SOURCE = Object.freeze({
  sourceName: 'IUPAC/CIAAW — Standard Atomic Weights of the Elements 2021 (abridged)',
  versionOrDate: '2021 (publicado 2022)',
  status: 'verified'
});

const SUBSCRIPT_MAP = Object.freeze({
  0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉'
});

const UNICODE_TO_ASCII = Object.freeze({
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
});

/**
 * Convierte subíndices Unicode a dígitos ASCII.
 * @param {string} formula
 */
export function toAsciiFormula(formula) {
  if (typeof formula !== 'string') return '';
  return formula.replace(/[₀-₉]/g, (ch) => UNICODE_TO_ASCII[ch] || ch).trim();
}

/**
 * Convierte dígitos de una fórmula ASCII en subíndices Unicode (solo presentación).
 * @param {string} asciiFormula
 */
export function toDisplayFormula(asciiFormula) {
  if (typeof asciiFormula !== 'string') return '';
  return asciiFormula.replace(/\d/g, (d) => SUBSCRIPT_MAP[d]);
}

/**
 * Representa una carga iónica en superíndice (`+`, `2+`, `-`, `2-`).
 * @param {number} charge
 */
export function formatChargeSuperscript(charge) {
  if (!charge) return '';
  const sup = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const magnitude = Math.abs(charge);
  const sign = charge > 0 ? '⁺' : '⁻';
  return `${magnitude === 1 ? '' : String(magnitude).replace(/\d/g, (d) => sup[d])}${sign}`;
}

/**
 * Analiza una fórmula ASCII y devuelve el recuento atómico.
 * Devuelve `null` si la fórmula es sintácticamente inválida o contiene elementos desconocidos.
 * @param {string} formula
 * @returns {Record<string, number> | null}
 */
export function parseFormula(formula) {
  const ascii = toAsciiFormula(formula);
  if (!ascii || !/^[A-Za-z0-9()]+$/.test(ascii)) {
    return null;
  }

  let index = 0;

  function readNumber() {
    let digits = '';
    while (index < ascii.length && /\d/.test(ascii[index])) {
      digits += ascii[index];
      index += 1;
    }
    return digits.length > 0 ? Number(digits) : 1;
  }

  function parseGroup() {
    const counts = {};
    while (index < ascii.length) {
      const ch = ascii[index];
      if (ch === '(') {
        index += 1;
        const inner = parseGroup();
        if (inner === null || ascii[index] !== ')') return null;
        index += 1;
        const mult = readNumber();
        for (const [el, n] of Object.entries(inner)) {
          counts[el] = (counts[el] || 0) + n * mult;
        }
      } else if (ch === ')') {
        return counts;
      } else if (/[A-Z]/.test(ch)) {
        let symbol = ch;
        index += 1;
        if (index < ascii.length && /[a-z]/.test(ascii[index])) {
          symbol += ascii[index];
          index += 1;
        }
        if (!(symbol in ATOMIC_WEIGHTS)) return null;
        const n = readNumber();
        counts[symbol] = (counts[symbol] || 0) + n;
      } else {
        return null;
      }
    }
    return counts;
  }

  const result = parseGroup();
  if (result === null || index !== ascii.length || Object.keys(result).length === 0) {
    return null;
  }
  return result;
}

/**
 * Calcula la masa molar (g/mol) a partir de la fórmula y la tabla IUPAC.
 * @param {string} formula
 * @returns {number|null}
 */
export function computeMolarMass(formula) {
  const counts = parseFormula(formula);
  if (!counts) return null;
  let total = 0;
  for (const [el, n] of Object.entries(counts)) {
    total += ATOMIC_WEIGHTS[el] * n;
  }
  return Math.round(total * 100000) / 100000;
}

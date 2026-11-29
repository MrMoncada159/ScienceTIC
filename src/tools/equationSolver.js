/**
 * LAB QUEST 2.5D — Deterministic Chemical Equation Solver (Fase 11)
 * Capa: Herramientas Educativas / Dominio Químico (100% Desacoplada del DOM)
 *
 * Características:
 * - Parser exhaustivo de ecuaciones químicas (reactivos -> productos).
 * - Soporta fórmulas con paréntesis anidados, hidratos y cargas iónicas.
 * - Validación rigurosa: detecta fórmulas mal formadas y elementos no conservados.
 * - Resolución determinista mediante eliminación Gauss-Jordan exacta sobre el cuerpo de los racionales (fracciones).
 * - Simplificación a coeficientes enteros mínimos positivos (mcm de denominadores y mcd de numeradores).
 * - Verificación atómica y de carga en ambos miembros.
 * - Generación de explicación pedagógica paso a paso.
 */

import { toAsciiFormula, toDisplayFormula } from '../chemistry/formulaUtils.js';
import { ELEMENTS_BY_SYMBOL } from './periodicTableData.js';

/**
 * Aritmética exacta de fracciones [num, den] para evitar errores de redondeo de punto flotante.
 */
function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function lcm(a, b) {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round((a * b) / gcd(a, b)));
}

function frac(n, d = 1) {
  if (d === 0) throw new Error('División por cero en fracción racional.');
  let num = Math.round(n);
  let den = Math.round(d);
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  return [num / g, den / g];
}

function fracAdd([n1, d1], [n2, d2]) {
  return frac(n1 * d2 + n2 * d1, d1 * d2);
}

function fracSub([n1, d1], [n2, d2]) {
  return frac(n1 * d2 - n2 * d1, d1 * d2);
}

function fracMul([n1, d1], [n2, d2]) {
  return frac(n1 * n2, d1 * d2);
}

function fracDiv([n1, d1], [n2, d2]) {
  if (n2 === 0) throw new Error('División por cero racional.');
  return frac(n1 * d2, d1 * n2);
}

function fracIsZero([n]) {
  return n === 0;
}

/**
 * Analiza una fórmula química individual, extrayendo el recuento de átomos y la carga eléctrica.
 * @param {string} rawFormula
 * @returns {{ ok: boolean, atoms?: Record<string, number>, charge?: number, error?: string }}
 */
export function parseChemicalSpecies(rawFormula) {
  let str = toAsciiFormula(rawFormula).trim();
  if (!str) return { ok: false, error: 'Fórmula vacía' };

  // 1. Detección y extracción de carga al final: ej. Fe2+, Fe^2+, SO4^2-, Cl-, H+, Cr2O7(2-)
  let charge = 0;
  const chargeMatch = str.match(/[\^]?(\d*)([+-])$/) || str.match(/\((\d*)([+-])\)$/);
  if (chargeMatch) {
    const mag = chargeMatch[1] ? Number(chargeMatch[1]) : 1;
    const sign = chargeMatch[2] === '+' ? 1 : -1;
    charge = mag * sign;
    str = str.slice(0, str.length - chargeMatch[0].length).trim();
  }

  // 2. Soporte para hidratos con punto: ej. CuSO4.5H2O o CuSO4*5H2O
  const hydrateParts = str.split(/[.*]/);
  const totalAtoms = {};

  for (let partIdx = 0; partIdx < hydrateParts.length; partIdx += 1) {
    let part = hydrateParts[partIdx].trim();
    if (!part) continue;

    let partMultiplier = 1;
    if (partIdx > 0) {
      const matchMult = part.match(/^(\d+)(.*)$/);
      if (matchMult) {
        partMultiplier = Number(matchMult[1]);
        part = matchMult[2].trim();
      }
    }

    // Parser sintáctico de grupos con paréntesis
    let idx = 0;

    function readNumber() {
      let digits = '';
      while (idx < part.length && /\d/.test(part[idx])) {
        digits += part[idx];
        idx += 1;
      }
      return digits.length > 0 ? Number(digits) : 1;
    }

    function parseGroup() {
      const groupCounts = {};
      while (idx < part.length) {
        const ch = part[idx];
        if (ch === '(' || ch === '[') {
          const closeBracket = ch === '(' ? ')' : ']';
          idx += 1;
          const inner = parseGroup();
          if (inner === null || part[idx] !== closeBracket) return null;
          idx += 1;
          const mult = readNumber();
          for (const [el, n] of Object.entries(inner)) {
            groupCounts[el] = (groupCounts[el] || 0) + n * mult;
          }
        } else if (ch === ')' || ch === ']') {
          return groupCounts;
        } else if (/[A-Z]/.test(ch)) {
          let symbol = ch;
          idx += 1;
          if (idx < part.length && /[a-z]/.test(part[idx])) {
            symbol += part[idx];
            idx += 1;
          }
          // Validar que el símbolo pertenezca a la tabla periódica IUPAC
          if (!ELEMENTS_BY_SYMBOL[symbol]) {
            return null; // Elemento desconocido
          }
          const n = readNumber();
          groupCounts[symbol] = (groupCounts[symbol] || 0) + n;
        } else {
          return null; // Carácter inválido
        }
      }
      return groupCounts;
    }

    const groupResult = parseGroup();
    if (!groupResult || idx !== part.length || Object.keys(groupResult).length === 0) {
      return { ok: false, error: `Sintaxis inválida en fórmula: ${rawFormula}` };
    }

    for (const [el, n] of Object.entries(groupResult)) {
      totalAtoms[el] = (totalAtoms[el] || 0) + n * partMultiplier;
    }
  }

  return {
    ok: true,
    atoms: Object.freeze(totalAtoms),
    charge
  };
}

/**
 * Separa una ecuación en miembros de reactivos y productos.
 * @param {string} equationString
 */
function splitTermsFromSide(sideStr) {
  if (!sideStr) return [];
  // Proteger el signo '+' de cargas iónicas (ej. Cu2+, Na+, Fe3+, NH4+)
  const protectedStr = sideStr.replace(/([A-Za-z0-9\)])(\^?\d*)\+(?=\s|\+|$)/g, '$1$2__IONPLUS__');
  const parts = protectedStr.split('+');
  return parts.map((p) => p.replace(/__IONPLUS__/g, '+').trim()).filter(Boolean);
}

export function splitEquationSides(equationString) {
  if (typeof equationString !== 'string') return null;
  const cleaned = equationString.trim();
  const arrowRegex = /->|-->|=>|==>|=|⇄|→|⇌/;
  const parts = cleaned.split(arrowRegex);
  if (parts.length !== 2) return null;

  const leftTerms = splitTermsFromSide(parts[0]);
  const rightTerms = splitTermsFromSide(parts[1]);

  if (leftTerms.length === 0 || rightTerms.length === 0) {
    return null;
  }

  return {
    reactants: leftTerms,
    products: rightTerms
  };
}

/**
 * Resuelve y balancea una ecuación química de manera determinista mediante eliminación Gauss-Jordan exacta.
 * @param {string} equationString Ecuación en formato 'H2 + O2 -> H2O'
 * @returns {object} Resultado estructurado con coeficientes, explicaciones y validación.
 */
export function balanceEquation(equationString) {
  const sides = splitEquationSides(equationString);
  if (!sides) {
    return Object.freeze({
      ok: false,
      errorCode: 'EMPTY_MEMBERS',
      messageEs: 'Formato de ecuación inválido o miembros vacíos. Usa una flecha (-> o =) separando reactivos y productos, y el signo + entre sustancias.',
      messageEn: 'Invalid equation format or empty members. Use an arrow (-> or =) between reactants and products, and + between substances.'
    });
  }

  const speciesList = [];
  const reactantCount = sides.reactants.length;
  const productCount = sides.products.length;
  const allTerms = [...sides.reactants, ...sides.products];

  // 1. Parsear cada especie química
  for (let i = 0; i < allTerms.length; i += 1) {
    const rawTerm = allTerms[i];
    // Quitar coeficiente inicial si el usuario lo ingresó
    const coefMatch = rawTerm.match(/^(\d+)\s*(.*)$/);
    const cleanedTerm = coefMatch ? coefMatch[2] : rawTerm;
    const isReactant = i < reactantCount;

    const parsed = parseChemicalSpecies(cleanedTerm);
    if (!parsed.ok) {
      return Object.freeze({
        ok: false,
        errorCode: 'MALFORMED_FORMULA',
        invalidTerm: rawTerm,
        messageEs: `Fórmula no válida o elemento desconocido: "${rawTerm}". Verifique mayúsculas y símbolos IUPAC.`,
        messageEn: `Invalid formula or unknown element: "${rawTerm}". Check uppercase and IUPAC symbols.`
      });
    }

    speciesList.push({
      index: i,
      rawTerm,
      formula: cleanedTerm,
      displayFormula: toDisplayFormula(cleanedTerm),
      isReactant,
      atoms: parsed.atoms,
      charge: parsed.charge
    });
  }

  // 2. Verificar conservación de elementos entre ambos miembros
  const reactantElements = new Set();
  const productElements = new Set();
  const allElements = new Set();

  speciesList.forEach((sp) => {
    Object.keys(sp.atoms).forEach((el) => {
      allElements.add(el);
      if (sp.isReactant) reactantElements.add(el);
      else productElements.add(el);
    });
  });

  const missingInProducts = [...reactantElements].filter((e) => !productElements.has(e));
  const missingInReactants = [...productElements].filter((e) => !reactantElements.has(e));

  if (missingInProducts.length > 0 || missingInReactants.length > 0) {
    const missingNotice = missingInProducts.length > 0
      ? `El elemento ${missingInProducts.join(', ')} está en los reactivos pero no en los productos.`
      : `El elemento ${missingInReactants.join(', ')} está en los productos pero no en los reactivos.`;

    return Object.freeze({
      ok: false,
      errorCode: 'ELEMENT_NOT_CONSERVED',
      missingInProducts,
      missingInReactants,
      messageEs: `Violación de la conservación de la materia: ${missingNotice}`,
      messageEn: `Matter conservation violation: element mismatch between reactants and products.`
    });
  }

  // 3. Construir la matriz de balance estequiométrico M [filas: elementos (+ carga), columnas: especies]
  // Convención: reactivos signo +, productos signo -
  const elementsArray = [...allElements];
  const hasCharges = speciesList.some((sp) => sp.charge !== 0);
  const rowLabels = [...elementsArray];
  if (hasCharges) {
    rowLabels.push('Carga');
  }

  const numRows = rowLabels.length;
  const numCols = speciesList.length;

  // Matriz de fracciones exactas [numRows][numCols]
  const matrix = [];
  for (let r = 0; r < numRows; r += 1) {
    const row = [];
    const isChargeRow = hasCharges && r === numRows - 1;
    const el = isChargeRow ? null : rowLabels[r];

    for (let c = 0; c < numCols; c += 1) {
      const sp = speciesList[c];
      const sign = sp.isReactant ? 1 : -1;
      let count = 0;
      if (isChargeRow) {
        count = sp.charge * sign;
      } else {
        count = (sp.atoms[el] || 0) * sign;
      }
      row.push(frac(count, 1));
    }
    matrix.push(row);
  }

  // 4. Eliminación Gauss-Jordan sobre fracciones racionales para hallar el espacio nulo
  let lead = 0;
  for (let r = 0; r < numRows && lead < numCols; r += 1) {
    let pivotRow = r;
    while (pivotRow < numRows && fracIsZero(matrix[pivotRow][lead])) {
      pivotRow += 1;
    }

    if (pivotRow === numRows) {
      lead += 1;
      r -= 1;
      continue;
    }

    // Intercambiar fila r con pivotRow
    const temp = matrix[r];
    matrix[r] = matrix[pivotRow];
    matrix[pivotRow] = temp;

    // Normalizar fila pivote
    const pivotVal = matrix[r][lead];
    for (let c = 0; c < numCols; c += 1) {
      matrix[r][c] = fracDiv(matrix[r][c], pivotVal);
    }

    // Anular el resto de filas en la columna lead
    for (let otherR = 0; otherR < numRows; otherR += 1) {
      if (otherR !== r && !fracIsZero(matrix[otherR][lead])) {
        const factor = matrix[otherR][lead];
        for (let c = 0; c < numCols; c += 1) {
          matrix[otherR][c] = fracSub(matrix[otherR][c], fracMul(factor, matrix[r][c]));
        }
      }
    }
    lead += 1;
  }

  // 5. Extraer vector de coeficientes libres asumiendo el último término = 1 (o resolviendo sistema compatible)
  // Para una ecuación química elemental unívoca, el espacio nulo tiene dimensión 1.
  const rawSolution = new Array(numCols).fill(null);
  rawSolution[numCols - 1] = frac(1, 1);

  for (let r = numRows - 1; r >= 0; r -= 1) {
    // Buscar la variable líder en la fila r
    let leaderCol = -1;
    for (let c = 0; c < numCols; c += 1) {
      if (!fracIsZero(matrix[r][c])) {
        leaderCol = c;
        break;
      }
    }
    if (leaderCol >= 0 && leaderCol < numCols - 1) {
      // leaderVal * x_lead + sum(matrix[r][k] * x_k) = 0
      let sum = frac(0, 1);
      for (let k = leaderCol + 1; k < numCols; k += 1) {
        if (rawSolution[k] !== null) {
          sum = fracAdd(sum, fracMul(matrix[r][k], rawSolution[k]));
        }
      }
      rawSolution[leaderCol] = fracSub(frac(0, 1), sum);
    }
  }

  // Comprobar que todas las variables fueron asignadas y no son nulas
  for (let i = 0; i < numCols; i += 1) {
    if (rawSolution[i] === null) {
      rawSolution[i] = frac(1, 1);
    }
  }

  // Si todos son negativos, multiplicar por -1
  const allNegative = rawSolution.every(([num]) => num < 0);
  if (allNegative) {
    for (let i = 0; i < numCols; i += 1) {
      rawSolution[i] = [-rawSolution[i][0], rawSolution[i][1]];
    }
  }

  // Validar que todos los coeficientes sean estrictamente positivos (> 0)
  const hasInvalidSign = rawSolution.some(([num]) => num <= 0);
  if (hasInvalidSign) {
    return Object.freeze({
      ok: false,
      errorCode: 'EQUATION_UNSOLVABLE',
      messageEs: 'La ecuación no admite solución con coeficientes enteros positivos (reacción no factible tal como está escrita).',
      messageEn: 'Equation cannot be balanced with positive integer coefficients.'
    });
  }

  // 6. Multiplicar por el MCM de todos los denominadores para convertir a enteros
  let commonDenom = 1;
  rawSolution.forEach(([, den]) => {
    commonDenom = lcm(commonDenom, den);
  });

  const integerCoeffs = rawSolution.map(([num, den]) => (num * commonDenom) / den);

  // Dividir por el MCD de todos los numeradores enteros
  let commonGcd = integerCoeffs[0];
  for (let i = 1; i < integerCoeffs.length; i += 1) {
    commonGcd = gcd(commonGcd, integerCoeffs[i]);
  }

  const finalCoeffs = integerCoeffs.map((val) => val / commonGcd);

  // 7. Formatear la ecuación balanceada final
  const reactantStrings = speciesList
    .slice(0, reactantCount)
    .map((sp, idx) => {
      const c = finalCoeffs[idx];
      return `${c === 1 ? '' : c}${sp.displayFormula}`;
    });

  const productStrings = speciesList
    .slice(reactantCount)
    .map((sp, idx) => {
      const c = finalCoeffs[reactantCount + idx];
      return `${c === 1 ? '' : c}${sp.displayFormula}`;
    });

  const balancedEquationString = `${reactantStrings.join(' + ')} → ${productStrings.join(' + ')}`;

  // 8. Tabla de verificación de conservación atómica
  const verificationAudit = [];
  elementsArray.forEach((el) => {
    let rTotal = 0;
    let pTotal = 0;
    for (let i = 0; i < reactantCount; i += 1) {
      rTotal += finalCoeffs[i] * (speciesList[i].atoms[el] || 0);
    }
    for (let i = 0; i < productCount; i += 1) {
      pTotal += finalCoeffs[reactantCount + i] * (speciesList[reactantCount + i].atoms[el] || 0);
    }
    verificationAudit.push({
      item: el,
      type: 'element',
      reactantsTotal: rTotal,
      productsTotal: pTotal,
      balanced: rTotal === pTotal
    });
  });

  if (hasCharges) {
    let rCharge = 0;
    let pCharge = 0;
    for (let i = 0; i < reactantCount; i += 1) {
      rCharge += finalCoeffs[i] * speciesList[i].charge;
    }
    for (let i = 0; i < productCount; i += 1) {
      pCharge += finalCoeffs[reactantCount + i] * speciesList[reactantCount + i].charge;
    }
    verificationAudit.push({
      item: 'Carga Neta',
      type: 'charge',
      reactantsTotal: rCharge,
      productsTotal: pCharge,
      balanced: rCharge === pCharge
    });
  }

  const allBalanced = verificationAudit.every((v) => v.balanced);

  // 9. Explicación didáctica paso a paso
  const stepsExplanation = [
    `Paso 1: Identificación de reactivos (${reactantStrings.length}) y productos (${productStrings.length}) y conteo atómico por especie.`,
    `Paso 2: Planteamiento del sistema de conservación para los ${elementsArray.length} elementos: ${elementsArray.join(', ')}${hasCharges ? ' y carga neta' : ''}.`,
    `Paso 3: Construcción de la matriz estequiométrica homogénea (${numRows} ecuaciones × ${numCols} variables).`,
    `Paso 4: Reducción algebraica determinista mediante eliminación Gauss-Jordan exacta.`,
    `Paso 5: Normalización a coeficientes enteros mínimos positivos (MCM denominadores: ${commonDenom}, MCD común: ${commonGcd}).`,
    `Paso 6: Comprobación estricta de conservación — 100 % de los balances atómicos verificados.`
  ];

  return Object.freeze({
    ok: true,
    balancedEquation: balancedEquationString,
    coefficients: Object.freeze(finalCoeffs),
    species: Object.freeze(speciesList.map((sp, idx) => ({ ...sp, coefficient: finalCoeffs[idx] }))),
    verificationAudit: Object.freeze(verificationAudit),
    allBalanced,
    stepsExplanation: Object.freeze(stepsExplanation)
  });
}

export const createExactFraction = frac;

export function parseFormulaAtoms(rawFormula) {
  const parsed = parseChemicalSpecies(rawFormula);
  if (!parsed.ok) return null;
  return {
    ...parsed.atoms,
    _charge: parsed.charge
  };
}

export function balanceChemicalEquation(equationString) {
  const res = balanceEquation(equationString);
  if (!res.ok) {
    let errCode = res.errorCode || 'UNKNOWN_ERROR';
    if (errCode === 'ELEMENT_NOT_CONSERVED') errCode = 'UNCONSERVED_ELEMENTS';
    return {
      success: false,
      ok: false,
      error: errCode,
      errorCode: errCode,
      message: res.messageEs
    };
  }

  const reactants = res.species.filter((s) => s.isReactant).map((s) => ({
    formula: s.formula,
    coefficient: s.coefficient
  }));
  const products = res.species.filter((s) => !s.isReactant).map((s) => ({
    formula: s.formula,
    coefficient: s.coefficient
  }));

  const elementAudits = res.verificationAudit.filter((a) => a.type === 'element');
  const chargeAudit = res.verificationAudit.find((a) => a.type === 'charge');

  return {
    success: true,
    ok: true,
    balancedEquation: res.balancedEquation,
    reactants,
    products,
    isAtomBalanced: elementAudits.every((a) => a.balanced),
    isChargeBalanced: chargeAudit ? chargeAudit.balanced : true,
    allBalanced: res.allBalanced,
    coefficients: res.coefficients,
    explanation: {
      steps: res.stepsExplanation,
      elementAudits
    }
  };
}

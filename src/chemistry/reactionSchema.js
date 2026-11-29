/**
 * LAB QUEST 2.5D — Reaction Rule Schema & Equation Balance Validator (Fase 5)
 * Capa: Lógica Química Pura (sin DOM)
 *
 * Valida reglas declarativas de reacción:
 * - Campos obligatorios (ID, versión, reactivos, productos, condiciones, tipo, observables,
 *   requisitos cuantitativos, fuente, verificación y supuestos).
 * - Balance atómico y de carga de la ecuación molecular y de la iónica neta.
 * - Conservación de masa calculada con la tabla IUPAC de `formulaUtils.js`.
 */

import {
  parseFormula,
  computeMolarMass,
  toDisplayFormula,
  formatChargeSuperscript
} from './formulaUtils.js';

export const VALID_REACTION_TYPES = Object.freeze([
  'neutralization',
  'precipitation',
  'acid_carbonate',
  'redox',
  'decomposition'
]);

export const VALID_EQUATION_PHASES = Object.freeze(['s', 'l', 'g', 'aq']);
export const VALID_RESULT_PHASES = Object.freeze(['solid', 'liquid', 'gas', 'aqueous']);
export const VALID_PRODUCT_FATES = Object.freeze(['dissolved', 'solvent', 'precipitate', 'released_gas']);
export const VALID_RULE_VERIFICATION = Object.freeze(['verified', 'calculated', 'didactic_approximation', 'pending_review']);
export const VALID_CONFIDENCE_LEVELS = Object.freeze(['high', 'medium', 'low']);

const RULE_ID_PATTERN = /^rxn_[a-z0-9_]{3,60}$/;
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

const REQUIRED_RULE_FIELDS = Object.freeze([
  'id',
  'version',
  'reactionType',
  'priority',
  'names',
  'reactants',
  'products',
  'conditions',
  'observables',
  'quantitative',
  'sourceRecord',
  'verificationStatus',
  'confidence',
  'assumptionsEs',
  'assumptionsEn'
]);

const MASS_TOLERANCE_G_PER_MOL = 1e-6;

/**
 * Suma átomos, carga y masa molar ponderada de un lado de la ecuación.
 * @param {Array<{formula: string, coefficient: number, charge?: number}>} species
 */
export function computeSideTotals(species) {
  const atoms = {};
  let charge = 0;
  let mass = 0;
  let valid = true;

  for (const sp of species || []) {
    const counts = parseFormula(sp.formula);
    const molarMass = computeMolarMass(sp.formula);
    const coef = Number(sp.coefficient);
    if (!counts || molarMass === null || !Number.isFinite(coef) || coef <= 0) {
      valid = false;
      continue;
    }
    for (const [el, n] of Object.entries(counts)) {
      atoms[el] = (atoms[el] || 0) + n * coef;
    }
    charge += (Number(sp.charge) || 0) * coef;
    mass += molarMass * coef;
  }

  return { valid, atoms, charge, mass: Math.round(mass * 100000) / 100000 };
}

/**
 * Comprueba el balance atómico y de carga entre dos lados de una ecuación.
 */
export function checkEquationBalance(leftSpecies, rightSpecies) {
  const left = computeSideTotals(leftSpecies);
  const right = computeSideTotals(rightSpecies);
  const elements = new Set([...Object.keys(left.atoms), ...Object.keys(right.atoms)]);
  const atomMismatches = [];
  for (const el of [...elements].sort()) {
    const l = left.atoms[el] || 0;
    const r = right.atoms[el] || 0;
    if (l !== r) atomMismatches.push({ element: el, left: l, right: r });
  }
  return {
    valid: left.valid && right.valid,
    atomsBalanced: atomMismatches.length === 0,
    chargeBalanced: left.charge === right.charge,
    massConserved: Math.abs(left.mass - right.mass) <= MASS_TOLERANCE_G_PER_MOL,
    atomMismatches,
    leftCharge: left.charge,
    rightCharge: right.charge,
    leftMass: left.mass,
    rightMass: right.mass
  };
}

function formatSpecies(sp) {
  const coef = sp.coefficient === 1 ? '' : `${sp.coefficient} `;
  const charge = formatChargeSuperscript(Number(sp.charge) || 0);
  const phase = sp.equationPhase ? `(${sp.equationPhase})` : '';
  let marker = '';
  if (sp.fate === 'precipitate') marker = ' ↓';
  if (sp.fate === 'released_gas') marker = ' ↑';
  return `${coef}${toDisplayFormula(sp.formula)}${charge}${phase}${marker}`;
}

/**
 * Genera la cadena de la ecuación desde los datos estructurados (evita divergencias texto/datos).
 */
export function formatEquation(leftSpecies, rightSpecies) {
  const left = (leftSpecies || []).map(formatSpecies).join(' + ');
  const right = (rightSpecies || []).map(formatSpecies).join(' + ');
  return `${left} → ${right}`;
}

function validateRange(range, fieldName, errors) {
  if (range === null || range === undefined) return;
  const min = range.min;
  const max = range.max;
  const okMin = min === null || Number.isFinite(min);
  const okMax = max === null || Number.isFinite(max);
  if (!okMin || !okMax || (Number.isFinite(min) && Number.isFinite(max) && min > max)) {
    errors.push({ code: 'INVALID_CONDITION_RANGE', field: fieldName });
  }
}

/**
 * Valida una regla de reacción individual.
 * @param {object} rule
 * @returns {{ valid: boolean, errors: Array<{code: string, field?: string, detail?: any}>, balance?: object }}
 */
export function validateReactionRule(rule) {
  const errors = [];
  if (!rule || typeof rule !== 'object') {
    return { valid: false, errors: [{ code: 'INVALID_RULE_OBJECT' }] };
  }

  for (const field of REQUIRED_RULE_FIELDS) {
    if (rule[field] === undefined || rule[field] === null) {
      errors.push({ code: 'MISSING_RULE_FIELD', field });
    }
  }

  if (typeof rule.id !== 'string' || !RULE_ID_PATTERN.test(rule.id)) {
    errors.push({ code: 'INVALID_RULE_ID', field: 'id' });
  }
  if (typeof rule.version !== 'string' || !VERSION_PATTERN.test(rule.version)) {
    errors.push({ code: 'INVALID_RULE_VERSION', field: 'version' });
  }
  if (!VALID_REACTION_TYPES.includes(rule.reactionType)) {
    errors.push({ code: 'INVALID_REACTION_TYPE', field: 'reactionType' });
  }
  if (!Number.isFinite(rule.priority)) {
    errors.push({ code: 'INVALID_PRIORITY', field: 'priority' });
  }
  if (!VALID_RULE_VERIFICATION.includes(rule.verificationStatus)) {
    errors.push({ code: 'INVALID_VERIFICATION_STATUS', field: 'verificationStatus' });
  }
  if (!VALID_CONFIDENCE_LEVELS.includes(rule.confidence)) {
    errors.push({ code: 'INVALID_CONFIDENCE', field: 'confidence' });
  }

  const reactants = Array.isArray(rule.reactants) ? rule.reactants : [];
  const products = Array.isArray(rule.products) ? rule.products : [];
  if (reactants.length === 0) errors.push({ code: 'MISSING_REACTANTS', field: 'reactants' });
  if (products.length === 0) errors.push({ code: 'MISSING_PRODUCTS', field: 'products' });

  for (const r of reactants) {
    if (!r.substanceId || typeof r.substanceId !== 'string') {
      errors.push({ code: 'MISSING_SPECIES_ID', field: 'reactants' });
    }
    if (!parseFormula(r.formula)) {
      errors.push({ code: 'INVALID_SPECIES_FORMULA', field: 'reactants', detail: r.formula });
    }
    if (!Number.isInteger(r.coefficient) || r.coefficient <= 0) {
      errors.push({ code: 'INVALID_COEFFICIENT', field: 'reactants', detail: r.formula });
    }
    if (!Array.isArray(r.acceptedPhases) || r.acceptedPhases.length === 0 ||
        r.acceptedPhases.some((p) => !VALID_RESULT_PHASES.includes(p))) {
      errors.push({ code: 'INVALID_ACCEPTED_PHASES', field: 'reactants', detail: r.formula });
    }
    if (!VALID_EQUATION_PHASES.includes(r.equationPhase)) {
      errors.push({ code: 'INVALID_EQUATION_PHASE', field: 'reactants', detail: r.formula });
    }
  }

  for (const p of products) {
    if (!p.substanceId || typeof p.substanceId !== 'string') {
      errors.push({ code: 'MISSING_SPECIES_ID', field: 'products' });
    }
    if (!parseFormula(p.formula)) {
      errors.push({ code: 'INVALID_SPECIES_FORMULA', field: 'products', detail: p.formula });
    }
    if (!Number.isInteger(p.coefficient) || p.coefficient <= 0) {
      errors.push({ code: 'INVALID_COEFFICIENT', field: 'products', detail: p.formula });
    }
    if (!VALID_EQUATION_PHASES.includes(p.equationPhase) || !VALID_RESULT_PHASES.includes(p.resultPhase)) {
      errors.push({ code: 'INVALID_EQUATION_PHASE', field: 'products', detail: p.formula });
    }
    if (!VALID_PRODUCT_FATES.includes(p.fate)) {
      errors.push({ code: 'INVALID_PRODUCT_FATE', field: 'products', detail: p.formula });
    }
    if (!p.nameEs || !p.nameEn) {
      errors.push({ code: 'MISSING_PRODUCT_NAME', field: 'products', detail: p.formula });
    }
  }

  // Balance de la ecuación molecular (especies neutras)
  let balance = null;
  if (reactants.length > 0 && products.length > 0) {
    balance = checkEquationBalance(reactants, products);
    if (!balance.valid) {
      errors.push({ code: 'INVALID_SPECIES_FORMULA', field: 'equation' });
    } else {
      if (!balance.atomsBalanced) {
        errors.push({ code: 'UNBALANCED_EQUATION_ATOMS', field: 'equation', detail: balance.atomMismatches });
      }
      if (!balance.chargeBalanced) {
        errors.push({ code: 'UNBALANCED_EQUATION_CHARGE', field: 'equation' });
      }
      if (!balance.massConserved) {
        errors.push({ code: 'MASS_NOT_CONSERVED', field: 'equation' });
      }
    }
  }

  // Balance de la ecuación iónica neta (opcional)
  if (rule.netIonic) {
    const ni = checkEquationBalance(rule.netIonic.reactants, rule.netIonic.products);
    if (!ni.valid || !ni.atomsBalanced) {
      errors.push({ code: 'UNBALANCED_NET_IONIC_ATOMS', field: 'netIonic' });
    }
    if (!ni.chargeBalanced) {
      errors.push({ code: 'UNBALANCED_NET_IONIC_CHARGE', field: 'netIonic' });
    }
  }

  const cond = rule.conditions || {};
  validateRange(cond.temperatureC, 'conditions.temperatureC', errors);
  validateRange(cond.pressureAtm, 'conditions.pressureAtm', errors);
  if (cond.pHRange !== null && cond.pHRange !== undefined) {
    validateRange(cond.pHRange, 'conditions.pHRange', errors);
  }
  if (typeof cond.requiresAqueousMedium !== 'boolean') {
    errors.push({ code: 'INVALID_CONDITION_FLAG', field: 'conditions.requiresAqueousMedium' });
  }

  const quant = rule.quantitative || {};
  if (!Number.isFinite(quant.minimumMolesPerReactant) || quant.minimumMolesPerReactant <= 0) {
    errors.push({ code: 'INVALID_QUANTITATIVE_REQUIREMENT', field: 'quantitative.minimumMolesPerReactant' });
  }
  if (!Number.isInteger(quant.maxFiringsPerEvaluation) || quant.maxFiringsPerEvaluation < 1) {
    errors.push({ code: 'INVALID_QUANTITATIVE_REQUIREMENT', field: 'quantitative.maxFiringsPerEvaluation' });
  }

  const src = rule.sourceRecord || {};
  if (!src.sourceName || !src.versionOrDate || !src.referenceId) {
    errors.push({ code: 'MISSING_SOURCE_TRACEABILITY', field: 'sourceRecord' });
  }

  if (!Array.isArray(rule.observables)) {
    errors.push({ code: 'INVALID_OBSERVABLES', field: 'observables' });
  }
  if (!Array.isArray(rule.assumptionsEs) || !Array.isArray(rule.assumptionsEn) ||
      rule.assumptionsEs.length === 0 || rule.assumptionsEn.length === 0) {
    errors.push({ code: 'MISSING_ASSUMPTIONS', field: 'assumptions' });
  }

  return { valid: errors.length === 0, errors, balance };
}

/**
 * Valida un conjunto de reglas (incluye detección de IDs duplicados).
 * @param {Array<object>} rules
 */
export function validateReactionRuleset(rules) {
  const seen = new Set();
  const validRules = [];
  const errors = [];
  let rejectedCount = 0;

  for (const rule of Array.isArray(rules) ? rules : []) {
    const check = validateReactionRule(rule);
    const ruleErrors = [...check.errors];
    if (rule && seen.has(rule.id)) {
      ruleErrors.push({ code: 'DUPLICATE_RULE_ID', field: 'id' });
    }
    if (ruleErrors.length > 0) {
      rejectedCount += 1;
      errors.push(...ruleErrors.map((e) => ({ ...e, ruleId: rule?.id ?? null })));
    } else {
      seen.add(rule.id);
      validRules.push(rule);
    }
  }

  return {
    ok: rejectedCount === 0 && Array.isArray(rules) && rules.length > 0,
    valid: rejectedCount === 0,
    rulesetVersion: '1.0.0-phase5',
    ruleCount: validRules.length,
    validCount: validRules.length,
    rejectedCount,
    validRules: Object.freeze(validRules),
    errors
  };
}

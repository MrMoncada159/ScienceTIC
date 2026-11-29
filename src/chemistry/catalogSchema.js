/**
 * LAB QUEST 2.5D — Chemical Catalog Data Model & Schema Validator (Fase 3)
 * Capa: Lógica Química / Validación de Esquema de Datos
 *
 * Cumple Parte A y Parte B (Requisitos 1, 2, 3, 4, 9, 10, 12):
 * - Separa estrictamente `element`, `compound`, `mixture`, `solution` e `indicator`.
 * - Rechaza instrumentos u objetos no químicos dentro del catálogo (`FORBIDDEN_INSTRUMENT_IN_CATALOG`).
 * - Separa la sustancia química pura de sus presentaciones físicas y disoluciones (`presentations`).
 * - Prohibición de ceros silenciosos: propiedades desconocidas o no aplicables mantienen `value: null`
 *   con `status: 'unknown' | 'not_applicable' | 'pending_review'` y jamás se convierten en `0`.
 * - Propiedades en `pending_review` quedan marcadas con `usableForCriticalCalculations: false`.
 */

export const VALID_ENTITY_KINDS = Object.freeze([
  'element',
  'compound',
  'mixture',
  'solution',
  'indicator'
]);

export const FORBIDDEN_ENTITY_KINDS = Object.freeze([
  'instrument',
  'vessel',
  'glassware',
  'tool',
  'equipment'
]);

export const VALID_CATEGORIES = Object.freeze([
  'acid',
  'base',
  'salt',
  'element_metal',
  'element_nonmetal',
  'gas',
  'solvent',
  'indicator',
  'oxide_peroxide'
]);

export const VALID_REFERENCE_STATES = Object.freeze([
  'solid',
  'liquid',
  'gas',
  'aqueous'
]);

export const VALID_VERIFICATION_STATUSES = Object.freeze([
  'verified',
  'calculated',
  'didactic_approximation',
  'pending_review'
]);

export const VALID_PROPERTY_STATUSES = Object.freeze([
  'verified',
  'calculated',
  'didactic_approximation',
  'pending_review',
  'unknown',
  'not_applicable'
]);

export const VALID_PRESENTATION_FORMS = Object.freeze([
  'pure_liquid',
  'solid_powder',
  'solid_crystals',
  'solid_granules',
  'solid_ribbon',
  'gas',
  'aqueous_solution',
  'indicator_solution'
]);

export const REQUIRED_PROPERTY_KEYS = Object.freeze([
  'molarMass',
  'density',
  'meltingPoint',
  'boilingPoint',
  'solubilityWater20C',
  'acidBaseProfile',
  'flameColor'
]);

const ID_PATTERN = /^[a-z][a-z0-9_]{1,48}$/;
const ELEMENT_SYMBOL_PATTERN = /^[A-Z][a-z]?$/;

/**
 * Normaliza subíndices Unicode (`₀`..`₉`) a dígitos ASCII para validación sintáctica.
 */
export function normalizeFormulaAscii(formula) {
  if (typeof formula !== 'string') return '';
  const map = {
    '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
    '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9'
  };
  return formula.replace(/[₀-₉]/g, (ch) => map[ch] || ch).trim();
}

/**
 * Valida sintácticamente una fórmula química (Requisito 9).
 * Acepta elementos IUPAC (`[A-Z][a-z]?`), subíndices numéricos, paréntesis balanceados y punto de hidrato `·`.
 */
export function isValidChemicalFormula(formula) {
  if (typeof formula !== 'string') return false;
  const ascii = normalizeFormulaAscii(formula);
  if (ascii.length === 0 || ascii.length > 60) return false;

  // No permitir espacios internos ni caracteres ajenos a notación química
  if (!/^[A-Za-z0-9()·]+$/.test(ascii)) return false;

  // Verificar paréntesis balanceados y no vacíos
  let depth = 0;
  for (let i = 0; i < ascii.length; i += 1) {
    const ch = ascii[i];
    if (ch === '(') {
      depth += 1;
      if (ascii[i + 1] === ')') return false;
    } else if (ch === ')') {
      depth -= 1;
      if (depth < 0) return false;
    }
  }
  if (depth !== 0) return false;

  // Separar por punto de hidrato si existe
  const segments = ascii.split('·');
  for (const seg of segments) {
    if (!seg) return false;
    // Eliminar coeficiente estequiométrico inicial de hidrato (ej. 5H2O)
    const body = seg.replace(/^\d+/, '');
    if (!body) return false;
    // Debe componerse únicamente de tokens válidos: ( | )d* | [A-Z][a-z]?d*
    const stripped = body.replace(/\([A-Za-z0-9]+\)\d*/g, 'X').replace(/[A-Z][a-z]?\d*/g, '');
    if (stripped.replace(/X/g, '').length > 0) {
      return false;
    }
    // No permitir subíndice 0 aislado (ej. H0O)
    if (/[A-Za-z)]0(?!\d)/.test(body)) {
      return false;
    }
  }

  return true;
}

/**
 * Valida un descriptor de propiedad química individual asegurando que nunca se conviertan
 * valores desconocidos en cero silencioso y que las propiedades en revisión se marquen
 * como no aptas para cálculos críticos.
 */
export function validatePropertyDescriptor(propKey, propDesc) {
  const errors = [];
  if (!propDesc || typeof propDesc !== 'object' || Array.isArray(propDesc)) {
    errors.push({
      code: 'INVALID_PROPERTY_DESCRIPTOR',
      field: `properties.${propKey}`,
      message: `La propiedad "${propKey}" debe ser un objeto estructurado { value, unit, status }.`
    });
    return { valid: false, errors, normalized: null };
  }

  const { value, unit, status, noteEs = '', noteEn = '' } = propDesc;

  if (!VALID_PROPERTY_STATUSES.includes(status)) {
    errors.push({
      code: 'INVALID_PROPERTY_STATUS',
      field: `properties.${propKey}.status`,
      message: `Estado de propiedad inválido "${status}" en "${propKey}".`
    });
  }

  if (unit !== null && typeof unit !== 'string') {
    errors.push({
      code: 'INVALID_PROPERTY_UNIT',
      field: `properties.${propKey}.unit`,
      message: `La unidad de "${propKey}" debe ser string o null.`
    });
  }

  // Regla de prohibición de ceros silenciosos (Parte A.2 y Parte B.4)
  if (status === 'unknown' || status === 'not_applicable') {
    if (value !== null) {
      errors.push({
        code: 'SILENT_DEFAULT_OR_NON_NULL_UNKNOWN',
        field: `properties.${propKey}.value`,
        message: `La propiedad "${propKey}" con estado "${status}" debe tener value: null (prohibido usar 0 o valores por defecto silenciosos).`
      });
    }
  } else if (status === 'pending_review') {
    if (value !== null && typeof value !== 'number' && typeof value !== 'string') {
      errors.push({
        code: 'INVALID_PENDING_VALUE',
        field: `properties.${propKey}.value`,
        message: `Valor inválido en propiedad pendiente de revisión "${propKey}".`
      });
    }
  } else {
    // Estados confirmados: 'verified' | 'calculated' | 'didactic_approximation'
    if (value === null || value === undefined || value === '' || (typeof value === 'number' && !Number.isFinite(value))) {
      errors.push({
        code: 'MISSING_CONFIRMED_PROPERTY_VALUE',
        field: `properties.${propKey}.value`,
        message: `La propiedad "${propKey}" marcada como "${status}" requiere un valor explícito válido.`
      });
    }
    if ((propKey === 'molarMass' || propKey === 'density') && typeof value === 'number' && value <= 0) {
      errors.push({
        code: 'NON_POSITIVE_PHYSICAL_CONSTANT',
        field: `properties.${propKey}.value`,
        message: `La propiedad "${propKey}" debe ser estrictamente mayor que 0.`
      });
    }
  }

  const usableForCriticalCalculations =
    (status === 'verified' || status === 'calculated') &&
    value !== null &&
    value !== undefined;

  return {
    valid: errors.length === 0,
    errors,
    normalized: Object.freeze({
      value: value === undefined ? null : value,
      unit: unit ?? null,
      status,
      noteEs: String(noteEs || ''),
      noteEn: String(noteEn || ''),
      usableForCriticalCalculations
    })
  };
}

/**
 * Valida una presentación física o disolución asociada a una sustancia (Requisito 2).
 */
function validatePresentationItem(substanceId, item, index) {
  const errors = [];
  if (!item || typeof item !== 'object') {
    errors.push({
      code: 'INVALID_PRESENTATION_OBJECT',
      field: `presentations[${index}]`,
      message: `La presentación #${index} de "${substanceId}" no es un objeto válido.`
    });
    return { valid: false, errors, normalized: null };
  }

  if (!item.id || typeof item.id !== 'string') {
    errors.push({
      code: 'MISSING_PRESENTATION_ID',
      field: `presentations[${index}].id`,
      message: `Falta id estable en la presentación #${index} de "${substanceId}".`
    });
  }

  if (!VALID_PRESENTATION_FORMS.includes(item.formType)) {
    errors.push({
      code: 'INVALID_PRESENTATION_FORM',
      field: `presentations[${index}].formType`,
      message: `Forma física o disolución "${item.formType}" no reconocida en "${substanceId}".`
    });
  }

  if (!item.labelEs || !item.labelEn) {
    errors.push({
      code: 'MISSING_PRESENTATION_LABELS',
      field: `presentations[${index}].label`,
      message: `La presentación "${item.id}" requiere etiquetas labelEs y labelEn.`
    });
  }

  if (!item.defaultUnit || typeof item.defaultUnit !== 'string') {
    errors.push({
      code: 'MISSING_PRESENTATION_UNIT',
      field: `presentations[${index}].defaultUnit`,
      message: `La presentación "${item.id}" requiere defaultUnit explícita.`
    });
  }

  const conc = item.concentration || { value: null, unit: null, status: 'not_applicable' };
  if (item.formType === 'aqueous_solution' && (typeof conc.value !== 'number' || conc.value <= 0 || !conc.unit)) {
    errors.push({
      code: 'INVALID_SOLUTION_CONCENTRATION',
      field: `presentations[${index}].concentration`,
      message: `La disolución acuosa "${item.id}" requiere concentración positiva y unidad explícita.`
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: Object.freeze({
      id: String(item.id || ''),
      formType: item.formType,
      labelEs: String(item.labelEs || ''),
      labelEn: String(item.labelEn || ''),
      defaultUnit: String(item.defaultUnit || ''),
      concentration: Object.freeze({
        value: conc.value ?? null,
        unit: conc.unit ?? null,
        status: conc.status || 'not_applicable'
      }),
      appearanceHex: String(item.appearanceHex || '#F4EFE6')
    })
  };
}

/**
 * Valida un registro completo del catálogo químico (Requisitos 1, 2, 3, 4, 9, 12).
 */
export function validateSubstanceRecord(record) {
  const errors = [];

  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return {
      valid: false,
      errors: [{ code: 'INVALID_RECORD_TYPE', field: 'root', message: 'El registro debe ser un objeto.' }],
      normalizedRecord: null
    };
  }

  // 1. ID estable
  const id = typeof record.id === 'string' ? record.id.trim() : '';
  if (!ID_PATTERN.test(id)) {
    errors.push({
      code: 'INVALID_SUBSTANCE_ID',
      field: 'id',
      message: `ID de sustancia inválido "${record.id}". Debe cumplir ${ID_PATTERN}.`
    });
  }

  // 2. Separación conceptual estricta (prohibido meter instrumentos en el catálogo químico)
  if (FORBIDDEN_ENTITY_KINDS.includes(record.entityKind)) {
    errors.push({
      code: 'FORBIDDEN_INSTRUMENT_IN_CATALOG',
      field: 'entityKind',
      message: `Se rechazó "${record.entityKind}": los instrumentos o recipientes no pertenecen al catálogo de sustancias.`
    });
  } else if (!VALID_ENTITY_KINDS.includes(record.entityKind)) {
    errors.push({
      code: 'INVALID_ENTITY_KIND',
      field: 'entityKind',
      message: `Tipo de entidad "${record.entityKind}" inválido. Permitidos: ${VALID_ENTITY_KINDS.join(', ')}.`
    });
  }

  // 3. Categoría química
  if (!VALID_CATEGORIES.includes(record.category)) {
    errors.push({
      code: 'INVALID_CATEGORY',
      field: 'category',
      message: `Categoría química "${record.category}" inválida.`
    });
  }

  // 4. Nombres i18n (ES / EN)
  const nameEs = typeof record.names?.es === 'string' ? record.names.es.trim() : '';
  const nameEn = typeof record.names?.en === 'string' ? record.names.en.trim() : '';
  if (!nameEs || !nameEn) {
    errors.push({
      code: 'MISSING_LOCALIZED_NAMES',
      field: 'names',
      message: 'Toda sustancia requiere nombres en español (names.es) e inglés (names.en).'
    });
  }

  // 5. Fórmula y símbolo
  const formula = record.formula ?? null;
  if (record.entityKind !== 'mixture') {
    if (!formula || !isValidChemicalFormula(formula)) {
      errors.push({
        code: 'INVALID_CHEMICAL_FORMULA',
        field: 'formula',
        message: `Fórmula química inválida o ausente: "${formula}".`
      });
    }
  } else if (formula !== null && !isValidChemicalFormula(formula)) {
    errors.push({
      code: 'INVALID_CHEMICAL_FORMULA',
      field: 'formula',
      message: `Fórmula química inválida: "${formula}".`
    });
  }

  const symbol = record.symbol ?? null;
  if (record.entityKind === 'element') {
    if (!symbol || !ELEMENT_SYMBOL_PATTERN.test(symbol)) {
      errors.push({
        code: 'INVALID_ELEMENT_SYMBOL',
        field: 'symbol',
        message: `Un elemento químico requiere un símbolo IUPAC válido (ej. Zn, Mg), recibido: "${symbol}".`
      });
    }
  }

  // 6. Sinónimos
  const synEs = Array.isArray(record.synonyms?.es) ? record.synonyms.es.map((s) => String(s).trim()).filter(Boolean) : null;
  const synEn = Array.isArray(record.synonyms?.en) ? record.synonyms.en.map((s) => String(s).trim()).filter(Boolean) : null;
  if (!synEs || !synEn) {
    errors.push({
      code: 'INVALID_SYNONYMS',
      field: 'synonyms',
      message: 'El campo synonyms debe incluir listas { es: string[], en: string[] }.'
    });
  }

  // 7. Estado físico de referencia y estado de verificación global
  if (!VALID_REFERENCE_STATES.includes(record.referenceState)) {
    errors.push({
      code: 'INVALID_REFERENCE_STATE',
      field: 'referenceState',
      message: `Estado de referencia "${record.referenceState}" inválido.`
    });
  }

  if (!VALID_VERIFICATION_STATUSES.includes(record.verificationStatus)) {
    errors.push({
      code: 'INVALID_VERIFICATION_STATUS',
      field: 'verificationStatus',
      message: `Estado de verificación "${record.verificationStatus}" inválido.`
    });
  }

  // 8. Fuente científica y fecha/versión de fuente (Trazabilidad obligatoria)
  const src = record.sourceRecord;
  if (
    !src ||
    typeof src !== 'object' ||
    !String(src.sourceName || '').trim() ||
    !String(src.versionOrDate || '').trim() ||
    !String(src.referenceId || '').trim()
  ) {
    errors.push({
      code: 'MISSING_SOURCE_TRACEABILITY',
      field: 'sourceRecord',
      message: 'Todo registro requiere sourceRecord con sourceName, versionOrDate y referenceId.'
    });
  }

  // 9. Propiedades estructuradas
  const normalizedProps = {};
  if (!record.properties || typeof record.properties !== 'object') {
    errors.push({
      code: 'MISSING_PROPERTIES_OBJECT',
      field: 'properties',
      message: 'Falta el bloque estructurado de propiedades químicas.'
    });
  } else {
    for (const key of REQUIRED_PROPERTY_KEYS) {
      if (!(key in record.properties)) {
        errors.push({
          code: 'MISSING_REQUIRED_PROPERTY',
          field: `properties.${key}`,
          message: `Falta la propiedad "${key}" (si se desconoce, debe declararse con value: null y status: "unknown" o "not_applicable").`
        });
      } else {
        const propCheck = validatePropertyDescriptor(key, record.properties[key]);
        if (!propCheck.valid) {
          errors.push(...propCheck.errors);
        } else {
          normalizedProps[key] = propCheck.normalized;
        }
      }
    }
  }

  // 10. Presentaciones físicas y disoluciones de laboratorio
  const normalizedPresentations = [];
  if (!Array.isArray(record.presentations) || record.presentations.length === 0) {
    errors.push({
      code: 'MISSING_PRESENTATIONS',
      field: 'presentations',
      message: 'Toda sustancia debe declarar al menos una presentación física o disolución en presentations[].'
    });
  } else {
    record.presentations.forEach((p, idx) => {
      const pCheck = validatePresentationItem(id || 'unknown', p, idx);
      if (!pCheck.valid) {
        errors.push(...pCheck.errors);
      } else {
        normalizedPresentations.push(pCheck.normalized);
      }
    });
  }

  // 11. Etiquetas (tags)
  if (!Array.isArray(record.tags) || record.tags.length === 0) {
    errors.push({
      code: 'MISSING_TAGS',
      field: 'tags',
      message: 'El registro debe incluir al menos una etiqueta descriptiva en tags[].'
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors, normalizedRecord: null };
  }

  const normalizedRecord = Object.freeze({
    id,
    entityKind: record.entityKind,
    category: record.category,
    names: Object.freeze({ es: nameEs, en: nameEn }),
    formula: formula ? String(formula).trim() : null,
    formulaAscii: formula ? normalizeFormulaAscii(formula) : null,
    symbol: symbol ? String(symbol).trim() : null,
    synonyms: Object.freeze({
      es: Object.freeze([...synEs]),
      en: Object.freeze([...synEn])
    }),
    referenceState: record.referenceState,
    verificationStatus: record.verificationStatus,
    sourceRecord: Object.freeze({
      sourceName: String(src.sourceName).trim(),
      versionOrDate: String(src.versionOrDate).trim(),
      referenceId: String(src.referenceId).trim(),
      notesEs: String(src.notesEs || ''),
      notesEn: String(src.notesEn || '')
    }),
    properties: Object.freeze(normalizedProps),
    presentations: Object.freeze(normalizedPresentations),
    tags: Object.freeze(record.tags.map((t) => String(t).trim()).filter(Boolean))
  });

  return {
    valid: true,
    errors: [],
    normalizedRecord
  };
}

/**
 * Valida una colección de registros del catálogo, detectando IDs duplicados y devolviendo
 * un informe detallado de auditoría (Requisitos 9 y 10).
 */
export function validateCatalogCollection(records = []) {
  if (!Array.isArray(records)) {
    return Object.freeze({
      valid: false,
      totalSubmitted: 0,
      validCount: 0,
      rejectedCount: 0,
      validRecords: Object.freeze([]),
      rejectedRecords: Object.freeze([]),
      errors: Object.freeze([
        { code: 'COLLECTION_NOT_ARRAY', id: null, message: 'El catálogo suministrado no es un array.' }
      ])
    });
  }

  const seenIds = new Set();
  const validRecords = [];
  const rejectedRecords = [];
  const allErrors = [];

  records.forEach((rawRecord, index) => {
    const candidateId = typeof rawRecord?.id === 'string' ? rawRecord.id.trim() : `index_${index}`;

    if (rawRecord?.id && seenIds.has(candidateId)) {
      const dupErr = {
        code: 'DUPLICATE_SUBSTANCE_ID',
        field: 'id',
        id: candidateId,
        index,
        message: `ID de sustancia duplicado detectado y bloqueado: "${candidateId}".`
      };
      rejectedRecords.push(Object.freeze({ index, id: candidateId, errors: Object.freeze([dupErr]) }));
      allErrors.push(dupErr);
      return;
    }

    const check = validateSubstanceRecord(rawRecord);
    if (!check.valid) {
      const enrichedErrors = check.errors.map((e) => ({ ...e, id: candidateId, index }));
      rejectedRecords.push(Object.freeze({ index, id: candidateId, errors: Object.freeze(enrichedErrors) }));
      allErrors.push(...enrichedErrors);
      return;
    }

    seenIds.add(check.normalizedRecord.id);
    validRecords.push(check.normalizedRecord);
  });

  return Object.freeze({
    valid: allErrors.length === 0,
    totalSubmitted: records.length,
    validCount: validRecords.length,
    rejectedCount: rejectedRecords.length,
    validRecords: Object.freeze(validRecords),
    rejectedRecords: Object.freeze(rejectedRecords),
    errors: Object.freeze(allErrors)
  });
}

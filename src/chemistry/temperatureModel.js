/**
 * LAB QUEST 2.5D — Submódulo de Temperatura y Termodinámica Didáctica (Fase 8)
 * Capa: Lógica Química / Física Pura (Desacoplada de UI y DOM)
 *
 * Responsabilidades:
 * - Rango operativo seguro documentado y límites absolutos de simulación.
 * - Validación y normalización de temperaturas.
 * - Distinción explícita entre temperatura simulada (modelo) y medición experimental (sensor).
 * - Detección de cambios de fase física del disolvente (congelación/ebullición a 1 atm).
 * - Verificación de condiciones térmicas de activación de reglas de reacción.
 * - Registro inmutable del historial de modificaciones térmicas.
 */

export const TEMPERATURE_LIMITS = Object.freeze({
  ROOM_TEMPERATURE_C: 20.0,
  MIN_SAFE_TEMP_C: 0.0,
  MAX_SAFE_TEMP_C: 100.0,
  ABSOLUTE_MIN_TEMP_C: -20.0,
  ABSOLUTE_MAX_TEMP_C: 150.0,
  HEATER_MIN_TEMP_C: -40.0,
  HEATER_MAX_TEMP_C: 800.0,
  WATER_FREEZING_POINT_C: 0.0,
  WATER_BOILING_POINT_C: 100.0,
  SENSOR_PRECISION_C: 0.1
});

function roundDecimals(val, decimals = 1) {
  const factor = 10 ** decimals;
  return Math.round((Number(val) || 0) * factor) / factor;
}

/**
 * Limita una temperatura al rango físico absoluto permitido por el simulador.
 * @param {number} tempC
 * @returns {number}
 */
export function clampTemperature(tempC) {
  const num = Number(tempC);
  if (!Number.isFinite(num)) {
    return TEMPERATURE_LIMITS.ROOM_TEMPERATURE_C;
  }
  return Math.min(
    TEMPERATURE_LIMITS.ABSOLUTE_MAX_TEMP_C,
    Math.max(TEMPERATURE_LIMITS.ABSOLUTE_MIN_TEMP_C, num)
  );
}

/**
 * Limita una temperatura objetivo al rango del termostato del calentador (-40 °C a 800 °C).
 * @param {number} tempC
 * @returns {number}
 */
export function clampHeaterTemperature(tempC) {
  const num = Number(tempC);
  if (!Number.isFinite(num)) {
    return 25.0;
  }
  return Math.min(
    TEMPERATURE_LIMITS.HEATER_MAX_TEMP_C,
    Math.max(TEMPERATURE_LIMITS.HEATER_MIN_TEMP_C, num)
  );
}

/**
 * Valida la entrada de temperatura desde el usuario o controles experimentales.
 * Admite rango extendido de calentador/termostato de mesa (-40 °C a 800 °C).
 * @param {string|number} rawInput
 * @param {object} [options]
 * @returns {{ valid: boolean, value?: number, error?: string, messageEs?: string, messageEn?: string }}
 */
export function validateTemperatureInput(rawInput, options = {}) {
  if (rawInput === null || rawInput === undefined || String(rawInput).trim() === '') {
    return Object.freeze({
      valid: false,
      error: 'EMPTY_TEMPERATURE',
      messageEs: 'Debes especificar un valor de temperatura numérico.',
      messageEn: 'You must provide a numeric temperature value.'
    });
  }

  const trimmed = String(rawInput).trim();
  const pattern = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;
  if (!pattern.test(trimmed)) {
    return Object.freeze({
      valid: false,
      error: 'INVALID_TEMPERATURE_FORMAT',
      messageEs: 'El valor de temperatura debe ser estrictamente numérico (ej. 20.0, 65.5).',
      messageEn: 'Temperature value must be strictly numeric (e.g. 20.0, 65.5).'
    });
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return Object.freeze({
      valid: false,
      error: 'NON_FINITE_TEMPERATURE',
      messageEs: 'La temperatura no es un número finito.',
      messageEn: 'Temperature is not a finite number.'
    });
  }

  const minLimit = typeof options?.min === 'number' ? options.min : TEMPERATURE_LIMITS.HEATER_MIN_TEMP_C;
  const maxLimit = typeof options?.max === 'number' ? options.max : TEMPERATURE_LIMITS.HEATER_MAX_TEMP_C;

  if (parsed < minLimit || parsed > maxLimit) {
    return Object.freeze({
      valid: false,
      error: 'TEMPERATURE_OUT_OF_ABSOLUTE_RANGE',
      messageEs: `Temperatura fuera del rango del simulador (${minLimit} °C a ${maxLimit} °C).`,
      messageEn: `Temperature out of simulator range (${minLimit} °C to ${maxLimit} °C).`
    });
  }

  return Object.freeze({
    valid: true,
    value: parsed
  });
}

/**
 * Evalúa el estado térmico y fenomenológico del disolvente acuoso según la temperatura.
 * @param {number} tempC
 * @param {object} [context]
 * @returns {object}
 */
export function evaluateThermalState(tempC, context = {}) {
  const currentTemp = clampHeaterTemperature(tempC);
  const hasAqueousPhase = context.hasAqueousPhase !== false;

  let operatingStatus = 'normal';
  let isBoiling = false;
  let isFrozen = false;
  let noticeEs = null;
  let noticeEn = null;

  if (currentTemp <= TEMPERATURE_LIMITS.WATER_FREEZING_POINT_C) {
    isFrozen = true;
    operatingStatus = 'frozen';
    noticeEs = hasAqueousPhase
      ? 'Fase acuosa congelada (0.0 °C o inferior). Difusión iónica bloqueada.'
      : 'Baja temperatura sin fase líquida.';
    noticeEn = hasAqueousPhase
      ? 'Aqueous phase frozen (0.0 °C or below). Ionic diffusion blocked.'
      : 'Low temperature without liquid phase.';
  } else if (currentTemp >= TEMPERATURE_LIMITS.WATER_BOILING_POINT_C) {
    isBoiling = true;
    operatingStatus = 'boiling';
    noticeEs = hasAqueousPhase
      ? 'Fase acuosa en ebullición vigorosa (100.0 °C). Evaporación acelerada.'
      : 'Temperatura elevada en recipiente seco.';
    noticeEn = hasAqueousPhase
      ? 'Aqueous phase boiling vigorously (100.0 °C). Accelerated evaporation.'
      : 'Elevated temperature in dry vessel.';
  } else if (currentTemp >= 80.0) {
    operatingStatus = 'near_boiling';
    noticeEs = 'Líquido cercano al punto de ebullición. Convección térmica intensa.';
    noticeEn = 'Liquid near boiling point. Intense thermal convection.';
  } else if (currentTemp <= 5.0) {
    operatingStatus = 'near_freezing';
    noticeEs = 'Líquido cercano a la congelación. Cinética ralentizada.';
    noticeEn = 'Liquid near freezing point. Slowed kinetics.';
  }

  return Object.freeze({
    temperatureC: currentTemp,
    operatingStatus,
    isBoiling,
    isFrozen,
    isSafeOperatingRange: currentTemp >= TEMPERATURE_LIMITS.MIN_SAFE_TEMP_C && currentTemp <= TEMPERATURE_LIMITS.MAX_SAFE_TEMP_C,
    noticeEs,
    noticeEn
  });
}

/**
 * Diferencia explícita entre temperatura simulada (fijada en el modelo)
 * y medición experimental real proporcionada por el sensor del laboratorio.
 * @param {number} simulatedTempC
 * @param {object} [options]
 * @returns {object}
 */
export function simulateTemperatureMeasurement(simulatedTempC, options = {}) {
  const target = clampHeaterTemperature(simulatedTempC);
  const precision = options.precision ?? TEMPERATURE_LIMITS.SENSOR_PRECISION_C;

  // Medición experimental con resolución discreta de termómetro de laboratorio (±0.1 °C)
  const quantized = Math.round(target / precision) * precision;
  const roundedMeasured = Math.round((quantized + Number.EPSILON) * 10) / 10;

  return Object.freeze({
    simulatedTempC: target,
    measuredTempC: roundedMeasured,
    unit: '°C',
    accuracyC: precision,
    sensorType: 'digital_pt100_probe',
    provenance: 'sensor_measurement',
    formattedMeasured: `${roundedMeasured.toFixed(1)} °C`,
    formattedSimulated: `${target.toFixed(1)} °C`
  });
}

/**
 * Comprueba si una regla de reacción cumple los requisitos térmicos de activación.
 * @param {object} ruleConditions
 * @param {number} currentTempC
 * @returns {{ active: boolean, reason?: string, reasonEs?: string, reasonEn?: string }}
 */
export function isRuleThermallyActive(ruleConditions, currentTempC) {
  if (!ruleConditions) {
    return Object.freeze({ active: true });
  }

  const temp = clampHeaterTemperature(currentTempC);
  const minT = ruleConditions.minTemperatureC ?? ruleConditions.temperatureMinC;
  const maxT = ruleConditions.maxTemperatureC ?? ruleConditions.temperatureMaxC;

  if (typeof minT === 'number' && temp < minT) {
    return Object.freeze({
      active: false,
      reason: 'BELOW_MIN_TEMPERATURE',
      reasonEs: `Temperatura actual (${temp.toFixed(1)} °C) inferior a la mínima requerida (${minT.toFixed(1)} °C).`,
      reasonEn: `Current temperature (${temp.toFixed(1)} °C) below minimum required (${minT.toFixed(1)} °C).`
    });
  }

  if (typeof maxT === 'number' && temp > maxT) {
    return Object.freeze({
      active: false,
      reason: 'ABOVE_MAX_TEMPERATURE',
      reasonEs: `Temperatura actual (${temp.toFixed(1)} °C) superior a la máxima admisible (${maxT.toFixed(1)} °C).`,
      reasonEn: `Current temperature (${temp.toFixed(1)} °C) above maximum permissible (${maxT.toFixed(1)} °C).`
    });
  }

  return Object.freeze({ active: true });
}

/**
 * Crea una entrada estructurada e inmutable para el historial térmico del experimento.
 * Admite firma posicional (fromC, toC, reason, virtualTimeSeconds) o por objeto destructurado.
 * @param {object|number} paramOrFromC
 * @param {number} [toCArg]
 * @param {string} [reasonArg]
 * @param {number} [virtualTimeSecondsArg]
 * @returns {object}
 */
export function createThermalHistoryEntry(paramOrFromC, toCArg, reasonArg, virtualTimeSecondsArg = 0) {
  let fromVal;
  let toVal;
  let reasonVal;
  let timeVal = 0;

  if (typeof paramOrFromC === 'object' && paramOrFromC !== null) {
    fromVal = paramOrFromC.fromC ?? paramOrFromC.previousTempC ?? paramOrFromC.fromTempC ?? 20.0;
    toVal = paramOrFromC.toC ?? paramOrFromC.newTempC ?? paramOrFromC.toTempC ?? 20.0;
    reasonVal = paramOrFromC.reason;
    timeVal = paramOrFromC.virtualTimeSeconds ?? 0;
  } else {
    fromVal = paramOrFromC ?? 20.0;
    toVal = toCArg ?? 20.0;
    reasonVal = reasonArg;
    timeVal = virtualTimeSecondsArg ?? 0;
  }

  const fromClamped = clampHeaterTemperature(fromVal);
  const toClamped = clampHeaterTemperature(toVal);
  const delta = roundDecimals(toClamped - fromClamped, 1);

  return Object.freeze({
    timestamp: Date.now(),
    virtualTimeSeconds: Number(timeVal) || 0,
    fromTempC: fromClamped,
    toTempC: toClamped,
    previousTempC: fromClamped,
    newTempC: toClamped,
    deltaTempC: delta,
    reason: String(reasonVal || 'user_adjustment').slice(0, 80)
  });
}

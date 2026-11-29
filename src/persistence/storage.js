/**
 * LAB QUEST 2.5D — Safe Versioned Persistence Layer
 * Capa: Persistencia (separada de estado y presentación)
 */

import { APP_META } from '../config/defaults.js';

const memoryFallback = new Map();

/**
 * Comprueba si localStorage es accesible en el entorno actual.
 * @returns {boolean}
 */
export function isLocalStorageAvailable() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probeKey = '__labquest_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Guarda un registro versionado en almacenamiento persistente o memoria de respaldo.
 * @param {string} key
 * @param {unknown} data
 * @returns {{ ok: boolean, backend: 'localStorage'|'memory', errorCode?: string }}
 */
export function saveRecord(key, data) {
  const envelope = {
    schemaVersion: APP_META.schemaVersion,
    appVersion: APP_META.version,
    savedAt: new Date().toISOString(),
    data
  };
  const serialized = JSON.stringify(envelope);

  if (isLocalStorageAvailable()) {
    try {
      window.localStorage.setItem(key, serialized);
      memoryFallback.set(key, serialized);
      return { ok: true, backend: 'localStorage' };
    } catch {
      memoryFallback.set(key, serialized);
      return { ok: false, backend: 'memory', errorCode: 'STORAGE_WARNING' };
    }
  }

  memoryFallback.set(key, serialized);
  return { ok: true, backend: 'memory' };
}

/**
 * Carga un registro versionado validando el sobre JSON.
 * @param {string} key
 * @param {unknown} fallbackData
 * @returns {{ data: any, fromStorage: boolean, schemaVersion: number }}
 */
export function loadRecord(key, fallbackData) {
  let raw = null;
  if (isLocalStorageAvailable()) {
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      raw = memoryFallback.get(key) || null;
    }
  } else {
    raw = memoryFallback.get(key) || null;
  }

  if (!raw) {
    return { data: structuredCloneSafe(fallbackData), fromStorage: false, schemaVersion: APP_META.schemaVersion };
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== APP_META.schemaVersion || !('data' in parsed)) {
      return { data: structuredCloneSafe(fallbackData), fromStorage: false, schemaVersion: APP_META.schemaVersion };
    }
    return {
      data: parsed.data,
      fromStorage: true,
      schemaVersion: parsed.schemaVersion
    };
  } catch {
    return { data: structuredCloneSafe(fallbackData), fromStorage: false, schemaVersion: APP_META.schemaVersion };
  }
}

/**
 * Elimina una clave tanto de localStorage como del respaldo en memoria.
 * @param {string} key
 */
export function removeRecord(key) {
  memoryFallback.delete(key);
  if (isLocalStorageAvailable()) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignorar bloqueo externo de almacenamiento
    }
  }
}

function structuredCloneSafe(val) {
  if (val === null || typeof val !== 'object') return val;
  return JSON.parse(JSON.stringify(val));
}

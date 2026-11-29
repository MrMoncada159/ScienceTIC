/**
 * LAB QUEST 2.5D — User Preferences Storage (Decoupled Layer)
 * Capa: Almacenamiento y Persistencia (Fase 12)
 * 
 * Gestiona exclusivamente las preferencias de usuario (idioma, calidad visual,
 * efectos de shader, accesibilidad) de forma estrictamente desacoplada del
 * almacén de experimentos y sin interferir con el estado del laboratorio.
 */

import { APP_META, DEFAULT_SETTINGS } from '../config/defaults.js';
import { isLocalStorageAvailable } from '../persistence/storage.js';

const PREFERENCES_STORAGE_KEY = APP_META.storageKeys.settings;
const memoryPreferencesCache = new Map();

/**
 * Guarda las preferencias de usuario en almacenamiento persistente aislado.
 * @param {object} preferences
 * @returns {{ ok: boolean, backend: 'localStorage'|'memory' }}
 */
export function saveUserPreferences(preferences) {
  const envelope = {
    schemaVersion: APP_META.schemaVersion,
    appVersion: APP_META.version,
    savedAt: new Date().toISOString(),
    preferences: { ...preferences }
  };
  const serialized = JSON.stringify(envelope);
  memoryPreferencesCache.set(PREFERENCES_STORAGE_KEY, serialized);

  if (isLocalStorageAvailable()) {
    try {
      window.localStorage.setItem(PREFERENCES_STORAGE_KEY, serialized);
      return { ok: true, backend: 'localStorage' };
    } catch {
      return { ok: true, backend: 'memory' };
    }
  }

  return { ok: true, backend: 'memory' };
}

/**
 * Carga las preferencias de usuario aisladas, aplicando valores por defecto si no existen.
 * @param {object} [defaultPreferences]
 * @returns {{ preferences: object, fromStorage: boolean }}
 */
export function loadUserPreferences(defaultPreferences = DEFAULT_SETTINGS) {
  let raw = null;
  let fromStorage = false;

  if (isLocalStorageAvailable()) {
    try {
      raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
      if (raw) fromStorage = true;
    } catch {
      raw = memoryPreferencesCache.get(PREFERENCES_STORAGE_KEY) || null;
    }
  } else {
    raw = memoryPreferencesCache.get(PREFERENCES_STORAGE_KEY) || null;
  }

  if (!raw) {
    return {
      preferences: { ...defaultPreferences },
      fromStorage: false
    };
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { preferences: { ...defaultPreferences }, fromStorage: false };
    }
    const data = parsed.preferences || parsed.data;
    if (!data || typeof data !== 'object') {
      return { preferences: { ...defaultPreferences }, fromStorage: false };
    }

    return {
      preferences: { ...defaultPreferences, ...data },
      fromStorage
    };
  } catch {
    return {
      preferences: { ...defaultPreferences },
      fromStorage: false
    };
  }
}

/**
 * Borra exclusivamente las preferencias de usuario sin alterar los experimentos.
 */
export function clearUserPreferences() {
  memoryPreferencesCache.delete(PREFERENCES_STORAGE_KEY);
  if (isLocalStorageAvailable()) {
    try {
      window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
    } catch {
      // Ignorar bloqueo de almacenamiento
    }
  }
}

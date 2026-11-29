/**
 * LAB QUEST 2.5D — Comprehensible Error Handling System
 * Capa: Diagnóstico y Manejo de Errores (Objetivo 6)
 */

import { getDictionary } from '../i18n/messages.js';

let errorCounter = 0;

/**
 * Normaliza un código o excepción en un objeto de error comprensible para el usuario.
 * @param {string|Error|object} codeOrError
 * @param {string} lang
 * @param {object} [meta]
 */
export function createAppError(codeOrError, lang = 'es', meta = {}) {
  errorCounter += 1;
  const dict = getDictionary(lang).errors;

  let code = 'UNEXPECTED_RUNTIME';
  let detail = '';

  if (typeof codeOrError === 'string') {
    code = codeOrError;
  } else if (codeOrError && typeof codeOrError === 'object') {
    if (typeof codeOrError.code === 'string') {
      code = codeOrError.code;
    }
    if (typeof codeOrError.message === 'string') {
      detail = codeOrError.message;
    }
  }

  const message = dict[code] || dict.UNEXPECTED_RUNTIME;

  return Object.freeze({
    id: `err_${errorCounter}`,
    code,
    message,
    detail: detail && detail !== message ? detail : '',
    severity: meta.severity || 'warning',
    timestamp: new Date().toISOString()
  });
}

/**
 * Instala escuchadores globales de errores de ventana y promesas no capturadas,
 * redirigiéndolos al store de la aplicación sin colapsar la interfaz.
 * @param {{ reportError: (codeOrError: any, meta?: object) => void }} store
 */
export function attachGlobalErrorHandlers(store, signal = undefined) {
  if (typeof window === 'undefined') return;
  const opts = signal ? { signal } : undefined;

  window.addEventListener('error', (event) => {
    const msg = event?.message || '';
    if (/ResizeObserver loop/i.test(msg)) return;
    store.reportError(
      { code: 'UNEXPECTED_RUNTIME', message: msg },
      { severity: 'error' }
    );
  }, opts);

  window.addEventListener('unhandledrejection', (event) => {
    const reasonMsg = event?.reason?.message || String(event?.reason || '');
    store.reportError(
      { code: 'UNEXPECTED_RUNTIME', message: reasonMsg },
      { severity: 'error' }
    );
  }, opts);
}

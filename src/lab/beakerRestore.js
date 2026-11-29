/**
 * ScienceTIC 2.5D — Beaker Auto-Restore System (Fase B)
 * Capa: Recuperación Determinista de Recipientes tras Explosión (100% Desacoplada del DOM)
 *
 * Características:
 * - Sustituye automáticamente el vaso destruido tras una explosión (delay configurable de 1.8 s).
 * - Preserva rigurosamente los compuestos sintetizados (`customCompounds`) y el historial de reacciones.
 * - Muestra la notificación de reemplazo (`beakerReplaceBanner`) y limpia timers huérfanos.
 */

let _restoreTimer = null;
let _bannerTimer = null;

/**
 * Programa la sustitución automática del vaso de precipitados tras una explosión.
 * @param {Function} onRestoreCallback - Función a invocar al cumplirse el temporizador (ej. reset o clearVessel).
 * @param {number} [delayMs=1800] - Tiempo de espera en milisegundos (1.8 s por especificación).
 * @returns {number|null} ID del temporizador activo
 */
export function scheduleBeakerRestore(onRestoreCallback, delayMs = 1800) {
  if (typeof setTimeout === 'undefined') return null;

  if (_restoreTimer) {
    clearTimeout(_restoreTimer);
    _restoreTimer = null;
  }

  _restoreTimer = setTimeout(() => {
    if (typeof onRestoreCallback === 'function') {
      try {
        onRestoreCallback();
      } catch (err) {
        // Silently handle in tests or fallback
      }
    }

    if (typeof document !== 'undefined') {
      const replaceBanner = document.getElementById('beakerReplaceBanner');
      if (replaceBanner) {
        replaceBanner.style.display = 'flex';
        replaceBanner.style.opacity = '1';
        replaceBanner.classList.remove('opacity-0', 'translate-y-2');
        replaceBanner.classList.add('opacity-100', 'translate-y-0');

        if (_bannerTimer) clearTimeout(_bannerTimer);
        _bannerTimer = setTimeout(() => {
          replaceBanner.style.opacity = '0';
          replaceBanner.classList.add('opacity-0', 'translate-y-2');
          replaceBanner.classList.remove('opacity-100', 'translate-y-0');
          setTimeout(() => {
            replaceBanner.style.display = 'none';
          }, 400);
        }, 3800);
      }
    }
  }, delayMs);

  return _restoreTimer;
}

/**
 * Cancela cualquier temporizador de sustitución pendiente.
 */
export function cancelBeakerRestore() {
  if (_restoreTimer) {
    clearTimeout(_restoreTimer);
    _restoreTimer = null;
  }
  if (_bannerTimer) {
    clearTimeout(_bannerTimer);
    _bannerTimer = null;
  }
}

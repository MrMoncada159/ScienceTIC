/**
 * LAB QUEST 2.5D — Diagnostic and Test Plugins (Fase 10)
 * Módulos diseñados para verificar auditoría de recursos, dependencias y Sandbox / Error Boundary.
 */

/**
 * Plugin de diagnóstico que reserva recursos (listeners, timers) y permite auditar
 * que al desmontar queden exactamente 0 recursos activos.
 */
export const diagnosticProbePlugin = {
  id: 'diagnostic_probe',
  name: {
    es: 'Sonda de Diagnóstico y Telemetría',
    en: 'Diagnostic & Telemetry Probe'
  },
  version: '1.0.0',
  category: 'diagnostic',
  dependencies: [],
  description: {
    es: 'Módulo de telemetría y pruebas de ciclo de vida con seguimiento estricto de recursos.',
    en: 'Telemetry and lifecycle test probe with strict resource tracking.'
  },

  lifecycle: {
    init(context) {
      context._probeCount = 0;
    },

    mount(containerEl, context) {
      // 1. Reservar un temporizador repetitivo mediante context.setInterval
      context.setInterval(() => {
        context._probeCount = (context._probeCount || 0) + 1;
        const countEl = containerEl.querySelector('#diagnostic-tick-count');
        if (countEl) countEl.textContent = String(context._probeCount);
      }, 500);

      // 2. Renderizar contenido
      containerEl.innerHTML = `
        <div class="ink-card" id="diagnostic-probe-card" style="border:2px solid var(--ink-black); padding:0.75rem;">
          <h4 style="margin:0 0 0.5rem 0;">🔬 Sonda de Diagnóstico Activa</h4>
          <p style="font-size:var(--text-xs); margin-bottom:0.5rem;">
            Ticks acumulados: <strong id="diagnostic-tick-count">${context._probeCount || 0}</strong>
            · Pings emitidos: <strong id="diagnostic-ping-count">${context._pingCount || 0}</strong>
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
            <button
              type="button"
              class="btn btn-arcade"
              id="btn-diagnostic-ping"
              style="min-height:44px; min-width:44px;"
            >
              Emitir Ping
            </button>
            <button
              type="button"
              class="btn btn-danger"
              id="btn-diagnostic-trigger-error"
              style="min-height:44px; min-width:44px;"
            >
              Simular Fallo Controlado
            </button>
          </div>
        </div>
      `;

      // 3. Registrar listeners usando context.addEventListener (rastreados por el gestor)
      const pingBtn = containerEl.querySelector('#btn-diagnostic-ping');
      if (pingBtn) {
        context.addEventListener(pingBtn, 'click', () => {
          context._pingCount = (context._pingCount || 0) + 1;
          const pingEl = containerEl.querySelector('#diagnostic-ping-count');
          if (pingEl) pingEl.textContent = String(context._pingCount);
          context.emit('diagnostic:ping', { timestamp: Date.now(), count: context._pingCount });
        });
      }

      const errBtn = containerEl.querySelector('#btn-diagnostic-trigger-error');
      if (errBtn) {
        context.addEventListener(errBtn, 'click', () => {
          throw new Error('Fallo provocado intencionalmente dentro de un evento del módulo');
        });
      }
    },

    unmount(context) {
      // El unmount limpia automáticamente con context.cleanupAllResources()
      context._probeCount = 0;
    }
  }
};

/**
 * Plugin con fallo deliberado durante mount() para verificar el Error Boundary.
 */
export const faultyMountPlugin = {
  id: 'faulty_mount_plugin',
  name: {
    es: 'Módulo de Prueba con Excepción en Montaje',
    en: 'Faulty Mount Test Plugin'
  },
  version: '1.0.0',
  category: 'diagnostic',
  dependencies: [],
  description: {
    es: 'Plugin de prueba para verificar que excepciones durante mount() son capturadas sin derribar la aplicación.',
    en: 'Test plugin to verify mount() exceptions are safely trapped without crashing the app.'
  },

  lifecycle: {
    mount(containerEl, context) {
      throw new Error('Excepción simulada en mount() para verificar el Error Boundary de Fase 10');
    },
    unmount(context) {
      // No-op
    }
  }
};

/**
 * Plugin de prueba con dependencias insatisfechas.
 */
export const missingDependencySamplePlugin = {
  id: 'advanced_titration_analyzer',
  name: {
    es: 'Analizador Avanzado de Titulaciones',
    en: 'Advanced Titration Analyzer'
  },
  version: '1.0.0',
  category: 'educational_tool',
  dependencies: ['missing_spectrometer_hardware', 'high_precision_burette'],
  description: {
    es: 'Módulo didáctico que requiere hardware espectrométrico y bureta de alta precisión no presentes.',
    en: 'Educational module requiring missing hardware dependencies.'
  },

  lifecycle: {
    mount(containerEl, context) {
      containerEl.innerHTML = '<p>Montaje no permitido sin dependencias.</p>';
    },
    unmount(context) {
      // No-op
    }
  }
};

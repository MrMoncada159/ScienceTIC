/**
 * LAB QUEST 2.5D — Plugin Architecture & Lifecycle Manager (Fase 10)
 * Capa: Sistema de Plugins Internos, Sandbox y Aislamiento de Errores
 *
 * Principios Arquitectónicos:
 * 1. Desacoplamiento total: los plugins se registran mediante contratos declarativos uniformes.
 * 2. Error Boundary por módulo: fallos dentro de un plugin no derriban la aplicación principal.
 * 3. Seguimiento auditable de recursos (Resource Tracker): al desmontar un módulo se cancelan
 *    todos sus listeners, timers y animaciones, garantizando 0 recursos huérfanos.
 * 4. Invarianza del Laboratorio: jugar, pausar o cerrar plugins jamás altera el estado de #lab.
 * 5. Seguridad: prohibición absoluta de eval(), Function() o inyección de scripts externos.
 */

export const PLUGIN_CATEGORIES = Object.freeze([
  'minigame',
  'educational_tool',
  'tool',
  'utility',
  'diagnostic'
]);

export const PLUGIN_STATUSES = Object.freeze([
  'unregistered',
  'registered',
  'initialized',
  'active',
  'paused',
  'disabled',
  'error'
]);

/**
 * Validador estricto del contrato común de un plugin / minijuego.
 * @param {object} plugin
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validatePluginContract(plugin) {
  const errors = [];

  if (!plugin || typeof plugin !== 'object') {
    return { valid: false, errors: ['El plugin debe ser un objeto no nulo'] };
  }

  // 1. ID único del plugin
  if (typeof plugin.id !== 'string' || !/^[a-z0-9_-]{3,40}$/.test(plugin.id)) {
    errors.push('El campo "id" debe ser un string alfanumérico válido (3-40 caracteres: a-z, 0-9, _, -)');
  }

  // 2. Nombre del plugin (objeto bilingüe o string)
  if (!plugin.name) {
    errors.push('El campo "name" es obligatorio (string o { es: string, en: string })');
  } else if (typeof plugin.name === 'object') {
    if (!plugin.name.es || typeof plugin.name.es !== 'string') {
      errors.push('El campo "name.es" debe ser un string no vacío');
    }
  } else if (typeof plugin.name !== 'string') {
    errors.push('El campo "name" debe ser un string o un objeto { es, en }');
  }

  // 3. Versión semántica
  if (typeof plugin.version !== 'string' || !/^\d+\.\d+\.\d+.*$/.test(plugin.version)) {
    errors.push('El campo "version" debe ser un string semver válido (ej. "1.0.0")');
  }

  // 4. Categoría
  if (typeof plugin.category !== 'string' || !PLUGIN_CATEGORIES.includes(plugin.category)) {
    errors.push(`El campo "category" debe ser uno de: ${PLUGIN_CATEGORIES.join(', ')}`);
  }

  // 5. Dependencias (array de strings)
  if (!Array.isArray(plugin.dependencies)) {
    errors.push('El campo "dependencies" debe ser un array de strings (puede ser vacío [])');
  } else {
    for (const dep of plugin.dependencies) {
      if (typeof dep !== 'string' || dep.trim().length === 0) {
        errors.push('Todas las dependencias deben ser identificadores en formato string no vacío');
        break;
      }
    }
  }

  // 6. Métodos del ciclo de vida (lifecycle)
  if (!plugin.lifecycle || typeof plugin.lifecycle !== 'object') {
    errors.push('El objeto "lifecycle" es obligatorio con al menos los métodos mount y unmount');
  } else {
    if (typeof plugin.lifecycle.mount !== 'function') {
      errors.push('El método "lifecycle.mount(containerEl, context)" es obligatorio');
    }
    if (typeof plugin.lifecycle.unmount !== 'function') {
      errors.push('El método "lifecycle.unmount(context)" es obligatorio');
    }
    if (plugin.lifecycle.init && typeof plugin.lifecycle.init !== 'function') {
      errors.push('El método "lifecycle.init(context)" debe ser una función');
    }
    if (plugin.lifecycle.pause && typeof plugin.lifecycle.pause !== 'function') {
      errors.push('El método "lifecycle.pause(context)" debe ser una función');
    }
    if (plugin.lifecycle.resume && typeof plugin.lifecycle.resume !== 'function') {
      errors.push('El método "lifecycle.resume(context)" debe ser una función');
    }
    if (plugin.lifecycle.reset && typeof plugin.lifecycle.reset !== 'function') {
      errors.push('El método "lifecycle.reset(context)" debe ser una función');
    }
  }

  // 7. Seguridad: prohibición de código ejecutable como strings (sin eval ni Function)
  for (const key of Object.keys(plugin)) {
    if (typeof plugin[key] === 'string' && (plugin[key].includes('eval(') || plugin[key].includes('new Function'))) {
      errors.push('Código ejecutable en strings no permitido por regla de seguridad');
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Bus de eventos desacoplado para comunicación entre módulos e interfaz.
 */
export class PluginEventBus {
  constructor() {
    this._listeners = new Map();
  }

  on(eventName, handler) {
    if (typeof handler !== 'function') return () => {};
    if (!this._listeners.has(eventName)) {
      this._listeners.set(eventName, new Set());
    }
    this._listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    if (this._listeners.has(eventName)) {
      this._listeners.get(eventName).delete(handler);
    }
  }

  emit(eventName, detail) {
    if (this._listeners.has(eventName)) {
      for (const handler of Array.from(this._listeners.get(eventName))) {
        try {
          handler(detail);
        } catch (err) {
          console.error(`[PluginEventBus] Error en handler para evento "${eventName}":`, err);
        }
      }
    }
  }

  clear() {
    this._listeners.clear();
  }
}

/**
 * Contexto aislado de ejecución con seguimiento estricto de recursos (Resource Tracker).
 * Envuelve addEventListener, setTimeout, setInterval y requestAnimationFrame para
 * asegurar que al desmontar el módulo queden CERO recursos huérfanos.
 */
export function createPluginContext(pluginId, eventBus, hostApi = {}) {
  const activeListeners = new Set();
  const activeTimeouts = new Set();
  const activeIntervals = new Set();
  const activeAnimationFrames = new Set();
  const busSubscriptions = new Set();

  const context = {
    pluginId,

    // 1. Registro y seguimiento de Event Listeners
    addEventListener(target, type, listener, options) {
      if (!target || typeof target.addEventListener !== 'function' || typeof listener !== 'function') {
        return;
      }
      const wrappedListener = (event) => {
        try {
          return listener(event);
        } catch (err) {
          if (typeof context._onRuntimeError === 'function') {
            context._onRuntimeError(err, 'runtime_event_error');
            return undefined;
          }
          throw err;
        }
      };
      target.addEventListener(type, wrappedListener, options);
      const record = { target, type, listener, wrappedListener, options };
      activeListeners.add(record);
      return () => context.removeEventListener(target, type, listener, options);
    },

    removeEventListener(target, type, listener, options) {
      if (!target || typeof target.removeEventListener !== 'function') return;
      for (const record of activeListeners) {
        if (
          record.target === target &&
          record.type === type &&
          (record.listener === listener || record.wrappedListener === listener)
        ) {
          target.removeEventListener(type, record.wrappedListener, options);
          activeListeners.delete(record);
          break;
        }
      }
    },

    clearEventListeners() {
      for (const { target, type, wrappedListener, options } of activeListeners) {
        try {
          target.removeEventListener(type, wrappedListener, options);
        } catch {
          // Ignorar si el nodo ya no existe
        }
      }
      activeListeners.clear();
    },

    // 2. Registro y seguimiento de Temporizadores (setTimeout)
    setTimeout(callback, delay, ...args) {
      const id = setTimeout(() => {
        activeTimeouts.delete(id);
        callback(...args);
      }, delay);
      activeTimeouts.add(id);
      return id;
    },

    clearTimeout(id) {
      if (id !== undefined && id !== null) {
        clearTimeout(id);
        activeTimeouts.delete(id);
      }
    },

    // 3. Registro y seguimiento de Intervalos (setInterval)
    setInterval(callback, delay, ...args) {
      const id = setInterval(callback, delay, ...args);
      activeIntervals.add(id);
      return id;
    },

    clearInterval(id) {
      if (id !== undefined && id !== null) {
        clearInterval(id);
        activeIntervals.delete(id);
      }
    },

    // 4. Registro y seguimiento de Cuadros de Animación (requestAnimationFrame)
    requestAnimationFrame(callback) {
      const id = (typeof requestAnimationFrame !== 'undefined')
        ? requestAnimationFrame((ts) => {
            activeAnimationFrames.delete(id);
            callback(ts);
          })
        : context.setTimeout(callback, 16);
      activeAnimationFrames.add(id);
      return id;
    },

    cancelAnimationFrame(id) {
      if (id !== undefined && id !== null) {
        if (typeof cancelAnimationFrame !== 'undefined') {
          cancelAnimationFrame(id);
        } else {
          context.clearTimeout(id);
        }
        activeAnimationFrames.delete(id);
      }
    },

    // 5. Comunicación por bus de eventos documentado
    emit(eventName, detail) {
      if (eventBus) {
        eventBus.emit(eventName, { pluginId, ...detail });
      }
    },

    on(eventName, handler) {
      if (!eventBus) return () => {};
      const unsub = eventBus.on(eventName, handler);
      busSubscriptions.add(unsub);
      return () => {
        unsub();
        busSubscriptions.delete(unsub);
      };
    },

    // 6. Métricas de recursos activos para auditoría programática
    activeResources() {
      return {
        listenersCount: activeListeners.size,
        timeoutsCount: activeTimeouts.size,
        intervalsCount: activeIntervals.size,
        animationsCount: activeAnimationFrames.size,
        busSubscriptionsCount: busSubscriptions.size,
        total: activeListeners.size +
               activeTimeouts.size +
               activeIntervals.size +
               activeAnimationFrames.size +
               busSubscriptions.size
      };
    },

    // 7. Liberación exhaustiva e incondicional de todos los recursos
    cleanupAllResources() {
      // Remover listeners del DOM
      for (const { target, type, wrappedListener, listener, options } of activeListeners) {
        try {
          target.removeEventListener(type, wrappedListener || listener, options);
        } catch {
          // Ignorar si el nodo ya no existe
        }
      }
      activeListeners.clear();

      // Cancelar timeouts
      for (const id of activeTimeouts) {
        try {
          clearTimeout(id);
        } catch {
          // No-op
        }
      }
      activeTimeouts.clear();

      // Cancelar intervals
      for (const id of activeIntervals) {
        try {
          clearInterval(id);
        } catch {
          // No-op
        }
      }
      activeIntervals.clear();

      // Cancelar animation frames
      for (const id of activeAnimationFrames) {
        try {
          if (typeof cancelAnimationFrame !== 'undefined') {
            cancelAnimationFrame(id);
          } else {
            clearTimeout(id);
          }
        } catch {
          // No-op
        }
      }
      activeAnimationFrames.clear();

      // Cancelar suscripciones al bus
      for (const unsub of busSubscriptions) {
        try {
          unsub();
        } catch {
          // No-op
        }
      }
      busSubscriptions.clear();
    },

    // 8. Host API seguro y aislado (solo lectura, sin acceso a variables privadas)
    host: Object.freeze({
      language: hostApi.language || 'es',
      visualQuality: hostApi.visualQuality || 'high',
      reducedMotion: Boolean(hostApi.reducedMotion),
      get authUser() {
        return hostApi.authUser ? Object.freeze({ ...hostApi.authUser }) : null;
      }
    })
  };

  context.resources = context;
  context.eventBus = eventBus;

  return context;
}

/**
 * Crea una instancia del Gestor de Plugins / Minijuegos.
 * @param {object} [options]
 * @returns {object}
 */
export function createPluginManager(options = {}) {
  const registeredPlugins = new Map();
  const pluginStatuses = new Map();
  const pluginContexts = new Map();
  const pluginErrors = new Map();
  const eventBus = options.eventBus || new PluginEventBus();
  const hostApi = options.hostApi || {};

  let activePluginId = null;
  let activeContainer = null;

  /**
   * Registra un plugin en el sistema tras validar su contrato.
   * Detecta IDs duplicados y rechaza contratos inválidos.
   */
  function registerPlugin(plugin) {
    const contract = validatePluginContract(plugin);
    if (!contract.valid) {
      return {
        ok: false,
        error: 'INVALID_PLUGIN_CONTRACT',
        errors: contract.errors
      };
    }

    if (registeredPlugins.has(plugin.id)) {
      return {
        ok: false,
        error: 'DUPLICATE_PLUGIN_ID',
        errors: [`El plugin con ID "${plugin.id}" ya está registrado en el sistema`]
      };
    }

    // Congelar una copia inmutable de la definición para evitar manipulación externa
    const def = Object.freeze({
      ...plugin,
      lifecycle: Object.freeze({ ...plugin.lifecycle })
    });

    registeredPlugins.set(plugin.id, def);
    pluginStatuses.set(plugin.id, 'registered');
    pluginErrors.delete(plugin.id);

    eventBus.emit('plugin:registered', { pluginId: plugin.id });

    return {
      ok: true,
      pluginId: plugin.id
    };
  }

  /**
   * Desregistra un plugin, desmontándolo previamente si estaba activo.
   */
  function unregisterPlugin(pluginId) {
    if (!registeredPlugins.has(pluginId)) {
      return { ok: false, error: 'PLUGIN_NOT_FOUND' };
    }

    if (activePluginId === pluginId) {
      unmountPlugin(pluginId);
    }

    const ctx = pluginContexts.get(pluginId);
    if (ctx) {
      ctx.cleanupAllResources();
      pluginContexts.delete(pluginId);
    }

    registeredPlugins.delete(pluginId);
    pluginStatuses.delete(pluginId);
    pluginErrors.delete(pluginId);

    eventBus.emit('plugin:unregistered', { pluginId });
    return { ok: true };
  }

  /**
   * Comprueba si todas las dependencias declaradas de un plugin están presentes.
   */
  function checkDependencies(pluginId) {
    const plugin = registeredPlugins.get(pluginId);
    if (!plugin) {
      return { ok: false, missing: [`plugin_not_found:${pluginId}`] };
    }

    const missing = [];
    for (const dep of plugin.dependencies) {
      if (!registeredPlugins.has(dep)) {
        missing.push(dep);
      }
    }

    return {
      ok: missing.length === 0,
      missing
    };
  }

  /**
   * Obtiene la definición de un plugin registrado.
   */
  function getPlugin(pluginId) {
    return registeredPlugins.get(pluginId) || null;
  }

  /**
   * Lista todos los plugins con su estado y dependencias.
   */
  function listPlugins() {
    return Array.from(registeredPlugins.values()).map((p) => {
      const depCheck = checkDependencies(p.id);
      const name = typeof p.name === 'object' ? p.name.es : p.name;
      const status = pluginStatuses.get(p.id) || 'unregistered';
      return {
        id: p.id,
        name,
        nameEs: typeof p.name === 'object' ? p.name.es : p.name,
        nameEn: typeof p.name === 'object' ? (p.name.en || p.name.es) : p.name,
        version: p.version,
        category: p.category,
        status,
        dependencies: p.dependencies,
        dependenciesOk: depCheck.ok,
        missingDependencies: depCheck.missing,
        enabled: depCheck.ok && status !== 'disabled' && status !== 'error',
        descriptionEs: typeof p.description === 'object' ? p.description.es : (p.description || ''),
        descriptionEn: typeof p.description === 'object' ? (p.description.en || p.description.es) : (p.description || ''),
        error: pluginErrors.get(p.id) || null
      };
    });
  }

  /**
   * Inicializa un plugin llamando a su lifecycle.init() en un Sandbox/Error Boundary.
   */
  function initPlugin(pluginId) {
    const plugin = registeredPlugins.get(pluginId);
    if (!plugin) {
      return { ok: false, error: 'PLUGIN_NOT_FOUND' };
    }

    const depCheck = checkDependencies(pluginId);
    if (!depCheck.ok) {
      pluginStatuses.set(pluginId, 'disabled');
      const err = `Dependencias ausentes: ${depCheck.missing.join(', ')}`;
      pluginErrors.set(pluginId, err);
      return { ok: false, error: 'MISSING_DEPENDENCIES', missing: depCheck.missing };
    }

    let ctx = pluginContexts.get(pluginId);
    if (!ctx) {
      ctx = createPluginContext(pluginId, eventBus, hostApi);
      pluginContexts.set(pluginId, ctx);
    }

    if (plugin.lifecycle.init) {
      try {
        plugin.lifecycle.init(ctx);
      } catch (err) {
        pluginStatuses.set(pluginId, 'error');
        pluginErrors.set(pluginId, err.message || String(err));
        eventBus.emit('plugin:error', { pluginId, phase: 'init', error: err.message });
        return { ok: false, error: 'INIT_EXCEPTION', details: err.message };
      }
    }

    pluginStatuses.set(pluginId, 'initialized');
    return { ok: true };
  }

  /**
   * Monta un plugin en el contenedor DOM provisto con Sandbox / Error Boundary.
   * Si el plugin arroja una excepción, la app NO se cae; se muestra un banner comprensible.
   */
  function mountPlugin(pluginId, containerEl) {
    if (!containerEl) {
      return { ok: false, error: 'INVALID_CONTAINER' };
    }

    const plugin = registeredPlugins.get(pluginId);
    if (!plugin) {
      return { ok: false, error: 'PLUGIN_NOT_FOUND' };
    }

    // Comprobar dependencias antes de montar
    const depCheck = checkDependencies(pluginId);
    if (!depCheck.ok) {
      pluginStatuses.set(pluginId, 'disabled');
      const msg = `No se puede montar el módulo: faltan dependencias (${depCheck.missing.join(', ')})`;
      pluginErrors.set(pluginId, msg);
      renderPluginErrorNotice(containerEl, plugin, msg, 'missing_dependencies');
      return { ok: false, error: 'MISSING_DEPENDENCIES', missing: depCheck.missing };
    }

    // Desmontar plugin activo previo si es diferente
    if (activePluginId && activePluginId !== pluginId) {
      unmountPlugin(activePluginId);
    }

    let ctx = pluginContexts.get(pluginId);
    if (!ctx) {
      ctx = createPluginContext(pluginId, eventBus, hostApi);
      pluginContexts.set(pluginId, ctx);
    }

    ctx._onRuntimeError = (err, reasonCode = 'runtime_event_error') => {
      const msg = err?.message || String(err || 'Error de ejecución en módulo');
      pluginStatuses.set(pluginId, 'error');
      pluginErrors.set(pluginId, msg);
      ctx.cleanupAllResources();
      if (activeContainer && activePluginId === pluginId) {
        renderPluginErrorNotice(activeContainer, plugin, msg, reasonCode);
      }
      eventBus.emit('plugin:error', { pluginId, phase: 'runtime', error: msg });
    };

    // Si aún no se había inicializado, inicializarlo
    if (pluginStatuses.get(pluginId) === 'registered') {
      const initRes = initPlugin(pluginId);
      if (!initRes.ok) {
        renderPluginErrorNotice(containerEl, plugin, initRes.details || initRes.error, 'init_failed');
        return initRes;
      }
    }

    // ERROR BOUNDARY: Ejecución protegida de mount()
    try {
      containerEl.innerHTML = '';
      plugin.lifecycle.mount(containerEl, ctx);
      activePluginId = pluginId;
      activeContainer = containerEl;
      pluginStatuses.set(pluginId, 'active');
      pluginErrors.delete(pluginId);

      eventBus.emit('plugin:mounted', { pluginId });
      return { ok: true, pluginId };
    } catch (err) {
      pluginStatuses.set(pluginId, 'error');
      pluginErrors.set(pluginId, err.message || String(err));

      // Limpiar recursos que haya alcanzado a reservar antes del fallo
      ctx.cleanupAllResources();

      // Renderizar UI de error amigable en el contenedor sin cerrar la app
      renderPluginErrorNotice(containerEl, plugin, err.message || 'Error no especificado al montar el módulo', 'mount_error');

      eventBus.emit('plugin:error', { pluginId, phase: 'mount', error: err.message });
      return { ok: false, error: 'MOUNT_EXCEPTION', details: err.message };
    }
  }

  /**
   * Pausa el plugin activo de forma segura.
   */
  function pausePlugin(pluginId) {
    const id = pluginId || activePluginId;
    const plugin = registeredPlugins.get(id);
    if (!plugin) return { ok: false, error: 'PLUGIN_NOT_FOUND' };

    const ctx = pluginContexts.get(id);
    if (plugin.lifecycle.pause && ctx) {
      try {
        plugin.lifecycle.pause(ctx);
      } catch (err) {
        console.error(`[PluginManager] Error al pausar ${id}:`, err);
      }
    }

    pluginStatuses.set(id, 'paused');
    eventBus.emit('plugin:paused', { pluginId: id });
    return { ok: true };
  }

  /**
   * Reanuda el plugin pausado de forma segura.
   */
  function resumePlugin(pluginId) {
    const id = pluginId || activePluginId;
    const plugin = registeredPlugins.get(id);
    if (!plugin) return { ok: false, error: 'PLUGIN_NOT_FOUND' };

    const ctx = pluginContexts.get(id);
    if (plugin.lifecycle.resume && ctx) {
      try {
        plugin.lifecycle.resume(ctx);
      } catch (err) {
        console.error(`[PluginManager] Error al reanudar ${id}:`, err);
      }
    }

    pluginStatuses.set(id, 'active');
    eventBus.emit('plugin:resumed', { pluginId: id });
    return { ok: true };
  }

  /**
   * Reinicia el plugin de forma segura.
   */
  function resetPlugin(pluginId) {
    const id = pluginId || activePluginId;
    const plugin = registeredPlugins.get(id);
    if (!plugin) return { ok: false, error: 'PLUGIN_NOT_FOUND' };

    const ctx = pluginContexts.get(id);
    if (plugin.lifecycle.reset && ctx) {
      try {
        plugin.lifecycle.reset(ctx);
      } catch (err) {
        console.error(`[PluginManager] Error al reiniciar ${id}:`, err);
      }
    }

    eventBus.emit('plugin:reset', { pluginId: id });
    return { ok: true };
  }

  /**
   * Desmonta el plugin y libera 100% de sus recursos asociados.
   * Audita que activeResources().total quede en exactamente 0.
   */
  function unmountPlugin(pluginId) {
    const id = pluginId || activePluginId;
    if (!id) return { ok: true };

    const plugin = registeredPlugins.get(id);
    const ctx = pluginContexts.get(id);

    if (plugin && plugin.lifecycle.unmount && ctx) {
      try {
        plugin.lifecycle.unmount(ctx);
      } catch (err) {
        console.error(`[PluginManager] Error durante unmount() de ${id}:`, err);
      }
    }

    // Limpieza obligatoria de TODOS los recursos temporales y listeners
    if (ctx) {
      ctx.cleanupAllResources();
      const audited = ctx.activeResources();
      if (audited.total !== 0) {
        console.warn(`[PluginManager] Advertencia de fuga: ${id} tiene ${audited.total} recursos sin liberar`);
      }
    }

    if (activePluginId === id) {
      if (activeContainer) {
        activeContainer.innerHTML = '';
        activeContainer = null;
      }
      activePluginId = null;
    }

    pluginStatuses.set(id, 'initialized');
    eventBus.emit('plugin:unmounted', { pluginId: id });
    return { ok: true };
  }

  /**
   * Renderiza el banner del Error Boundary en caso de fallo dentro de un módulo.
   */
  function renderPluginErrorNotice(containerEl, plugin, errorMessage, reasonCode) {
    const pluginName = typeof plugin.name === 'object' ? plugin.name.es : plugin.name;
    containerEl.innerHTML = `
      <div
        class="plugin-error-boundary-box"
        id="plugin-error-boundary-${plugin.id}"
        role="alert"
        style="border:2px solid var(--neon-magenta, #FF1E8E); background:#FFF5FA; padding:1rem; border-radius:4px; box-shadow:3px 3px 0 var(--ink-black);"
      >
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.5rem;">
          <strong style="color:var(--neon-magenta, #FF1E8E); font-size:var(--text-sm); text-transform:uppercase;">
            ⚠️ Aislamiento de Fallos (Error Boundary): Módulo ${plugin.id}
          </strong>
          <span class="badge badge-verify" style="font-size:0.65rem;">ERROR AISLADO</span>
        </div>
        <p style="margin:0 0 0.5rem 0; font-size:var(--text-xs); color:var(--ink-black); line-height:1.4;">
          El módulo <strong>"${escapeHtml(pluginName)}"</strong> experimentó un error interno y fue detenido de forma segura para proteger la integridad de la sesión y del laboratorio.
        </p>
        <div style="background:var(--ink-black); color:var(--neon-cyan, #00F0FF); font-family:monospace; font-size:0.75rem; padding:0.4rem 0.6rem; border-radius:2px; margin-bottom:0.75rem; overflow-x:auto;">
          <code>[${escapeHtml(reasonCode)}] ${escapeHtml(errorMessage)}</code>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
          <button
            type="button"
            class="btn btn-arcade"
            id="btn-plugin-error-close-${plugin.id}"
            data-action="plugin-exit"
            style="min-height:44px; min-width:44px; font-weight:700;"
          >
            ← Volver a la Galería de Módulos
          </button>
        </div>
      </div>
    `;
  }

  return Object.freeze({
    registerPlugin,
    unregisterPlugin,
    checkDependencies,
    getPlugin,
    listPlugins,
    initPlugin,
    mountPlugin,
    pausePlugin,
    resumePlugin,
    resetPlugin,
    unmountPlugin,
    getActivePluginId: () => activePluginId,
    getActivePlugin: () => activePluginId ? registeredPlugins.get(activePluginId) : null,
    getPluginContext: (id) => pluginContexts.get(id) || null,
    getPluginStatus: (id) => pluginStatuses.get(id) || 'unregistered',
    getPluginError: (id) => pluginErrors.get(id) || null,
    getEventBus: () => eventBus
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

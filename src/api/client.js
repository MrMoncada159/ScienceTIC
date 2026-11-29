/**
 * ScienceTIC — Client API Layer with SQLite/PostgreSQL Backend & Silent Offline Fallback
 *
 * Consulta la API REST del backend (SQLite / PostgreSQL) para autenticación de usuarios,
 * sesiones, guardado de experimentos con bitácora, catálogo químico y asistente IA.
 * En caso de ejecución sin servidor (file:// o PWA offline), conmuta silenciosamente
 * a IndexedDB / almacenamiento local sin arrojar errores en la consola.
 */

import { INITIAL_CATALOG_DATA } from '../chemistry/catalogData.js';
import { MASTER_SUBSTANCES_200 } from '../chemistry/masterCatalogData.js';
import { ELEMENTS_LIST } from '../chemistry/elementsData.js';
import { PERIODIC_TABLE_ELEMENTS } from '../tools/periodicTableData.js';
import { INITIAL_REACTION_RULES, REACTION_DATABASE } from '../chemistry/reactionData.js';
import {
  DEMO_CREDENTIALS,
  PEDAGOGY_MODULES,
  PEDAGOGY_ACTIVITIES,
  DEFAULT_TEACHER_QUIZZES
} from '../pedagogy/pedagogyData.js';
import {
  generateLocalNewtOnQuestions,
  sanitizeGeneratedQuestions
} from '../pedagogy/newtOnQuizGenerator.js';

const DB_NAME = 'sciencetic_offline_db';
const DB_VERSION = 2;
const AUTH_TOKEN_KEY = 'sciencetic_auth_token_v1';
const AUTH_USER_KEY = 'sciencetic_auth_user_v1';
const OFFLINE_USERS_KEY = 'sciencetic_offline_users_v1';
const OFFLINE_PEDAGOGY_ATTEMPTS_KEY = 'sciencetic_offline_pedagogy_attempts_v1';
const OFFLINE_TEACHER_QUIZZES_KEY = 'sciencetic_offline_teacher_quizzes_v1';

const DEFAULT_GEMINI_API_KEY = '';
const GEMINI_MODELS_CASCADE = [
  'gemini-flash-lite-latest',
  'gemini-flash-latest'
];

let isServerAvailable = null;
let idbPromise = null;
let memoryAuthToken = null;
let memoryAuthUser = null;

const API_BASE_URL = typeof window !== 'undefined' && window.location?.origin?.startsWith('http')
  ? (window.__SCIENCETIC_API_URL__ || `${window.location.origin}/api`)
  : 'http://127.0.0.1:8080/api';

function toInternalEmailKey(username) {
  const clean = String(username || '').trim().toLowerCase();
  if (clean.includes('@') && clean.length >= 5) return clean;
  const slug = clean.replace(/[^a-z0-9._-]/g, '_') || 'user';
  return `${slug}@sciencetic.local`;
}

function getStoredAuthSession() {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const token = window.localStorage.getItem(AUTH_TOKEN_KEY) || memoryAuthToken || null;
      const rawUser = window.localStorage.getItem(AUTH_USER_KEY);
      const user = rawUser ? JSON.parse(rawUser) : (memoryAuthUser || null);
      if (token && user && typeof user === 'object' && (user.nombre || user.username || user.email)) {
        return { token, user };
      }
    } catch {
      // Fallback a memoria
    }
  }
  if (memoryAuthToken && memoryAuthUser) {
    return { token: memoryAuthToken, user: memoryAuthUser };
  }
  return { token: null, user: null };
}

function setStoredAuthSession(token, user) {
  memoryAuthToken = token || null;
  memoryAuthUser = user || null;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      if (token && user) {
        window.localStorage.setItem(AUTH_TOKEN_KEY, String(token));
        window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
      } else {
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
        window.localStorage.removeItem(AUTH_USER_KEY);
      }
    } catch {
      // Ignorar bloqueo de cuota
    }
  }
}

function getAuthHeaders(extraHeaders = {}) {
  const { token } = getStoredAuthSession();
  const headers = { ...extraHeaders };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Inicializa la base de datos local IndexedDB para funcionamiento 100% offline.
 */
function getOfflineDb() {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }

  if (idbPromise) return idbPromise;

  idbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('elementos')) {
          db.createObjectStore('elementos', { keyPath: 'simbolo' });
        }
        if (!db.objectStoreNames.contains('sustancias')) {
          db.createObjectStore('sustancias', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('reacciones')) {
          db.createObjectStore('reacciones', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('experimentos')) {
          db.createObjectStore('experimentos', { keyPath: 'uuid' });
        }
        if (!db.objectStoreNames.contains('usuarios')) {
          db.createObjectStore('usuarios', { keyPath: 'email' });
        }
      };

      request.onsuccess = (event) => {
        const db = event.target.result;
        seedIndexedDbIfEmpty(db);
        resolve(db);
      };

      request.onerror = () => {
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });

  return idbPromise;
}

/**
 * Precarga el almacén IndexedDB con los datos científicos verificados.
 */
function seedIndexedDbIfEmpty(db) {
  try {
    const tx = db.transaction(['sustancias', 'reacciones', 'elementos'], 'readwrite');
    const sustStore = tx.objectStore('sustancias');
    const countReq = sustStore.count();

    countReq.onsuccess = () => {
      if (countReq.result === 0) {
        for (const item of MASTER_SUBSTANCES_200) {
          try {
            sustStore.put({ ...item, id: item.id || `sub_${item.formula}` });
          } catch {}
        }
        const elemStore = tx.objectStore('elementos');
        for (const elem of ELEMENTS_LIST) {
          try {
            elemStore.put({ ...elem, simbolo: elem.id || elem.symbol || elem.sym || `E_${elem.z}` });
          } catch {}
        }
        const rxnStore = tx.objectStore('reacciones');
        for (let i = 0; i < REACTION_DATABASE.length; i++) {
          try {
            const rx = REACTION_DATABASE[i];
            rxnStore.put({ ...rx, id: rx.id || `rxn_${i}` });
          } catch {}
        }
      }
    };
  } catch {
    // Modo no bloqueante
  }
}

/**
 * Comprueba de forma no intrusiva si el backend está activo.
 */
export async function checkServerAvailability(forceCheck = false) {
  if (isServerAvailable !== null && !forceCheck) {
    return isServerAvailable;
  }

  if (typeof window === 'undefined' || !window.location || window.location.protocol === 'file:') {
    isServerAvailable = false;
    return false;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = setTimeout(() => {
    if (controller) controller.abort();
  }, 4500);

  try {
    const res = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: controller ? controller.signal : undefined
    });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json().catch(() => null);
      isServerAvailable = Boolean(data && data.status === 'ok');
      return isServerAvailable;
    }
    isServerAvailable = false;
    return false;
  } catch {
    clearTimeout(timeoutId);
    isServerAvailable = false;
    return false;
  }
}

/**
 * Cliente de consulta unificado: API remota (SQLite/PostgreSQL) -> IndexedDB -> memoria bundled.
 */
export const apiClient = Object.freeze({
  getStoredAuthSession,
  setStoredAuthSession,

  async getStatus() {
    const online = await checkServerAvailability();
    return {
      mode: online ? 'api' : 'offline_local',
      serverAvailable: online,
      apiUrl: API_BASE_URL,
      database: online ? 'SQLite / PostgreSQL' : 'IndexedDB / Local'
    };
  },

  /**
   * Registra un nuevo usuario por nombre de usuario en la base de datos y abre su sesión.
   */
  async registerUser({ username, nombre, email, password, rol = 'estudiante' } = {}) {
    const cleanUser = String(username || nombre || email || '').trim();
    const cleanPass = String(password || '');
    const cleanRol = ['estudiante', 'profesor', 'investigador', 'admin'].includes(String(rol || '').toLowerCase())
      ? String(rol).toLowerCase()
      : 'estudiante';

    if (cleanUser.length < 2) {
      return { ok: false, error: 'INVALID_USERNAME', message: 'El nombre de usuario debe tener al menos 2 caracteres.' };
    }
    if (cleanPass.length < 6) {
      return { ok: false, error: 'WEAK_PASSWORD', message: 'La contraseña debe tener al menos 6 caracteres.' };
    }
    const cleanEmail = toInternalEmailKey(cleanUser);

    const serverActive = await checkServerAvailability(true);
    if (serverActive) {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanUser, nombre: cleanUser, email: cleanEmail, password: cleanPass, rol: cleanRol })
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.ok && json.user && json.token) {
          setStoredAuthSession(json.token, json.user);
          return { ok: true, token: json.token, user: json.user, source: 'database' };
        }
        return {
          ok: false,
          error: json.error || 'REGISTER_FAILED',
          message: json.message || 'No se pudo registrar la cuenta.'
        };
      } catch (err) {
        return { ok: false, error: 'NETWORK_ERROR', message: err.message };
      }
    }

    // Fallback offline local (IndexedDB / localStorage) si no hay servidor HTTP
    try {
      const rawUsers = (typeof window !== 'undefined' && window.localStorage?.getItem(OFFLINE_USERS_KEY)) || '[]';
      const users = JSON.parse(rawUsers);
      const userLow = cleanUser.toLowerCase();
      if (users.some((u) =>
        String(u.nombre || '').toLowerCase() === userLow ||
        String(u.username || '').toLowerCase() === userLow ||
        String(u.email || '').toLowerCase() === cleanEmail
      )) {
        return {
          ok: false,
          error: 'USERNAME_ALREADY_REGISTERED',
          message: 'Este nombre de usuario ya está registrado. Elige otro o inicia sesión.'
        };
      }
      const newUser = {
        id: users.length + 1,
        username: cleanUser,
        nombre: cleanUser,
        email: cleanEmail,
        rol: cleanRol,
        creado_en: new Date().toISOString()
      };
      users.push({ ...newUser, password_plain_check: btoa(unescape(encodeURIComponent(cleanPass))) });
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(OFFLINE_USERS_KEY, JSON.stringify(users));
      }
      const token = `offline_tok_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      setStoredAuthSession(token, newUser);
      return { ok: true, token, user: newUser, source: 'offline_db' };
    } catch (err) {
      return { ok: false, error: 'STORAGE_ERROR', message: err.message };
    }
  },

  /**
   * Inicia sesión verificando nombre de usuario y contraseña contra la base de datos.
   */
  async loginUser({ username, email, password } = {}) {
    const cleanUser = String(username || email || '').trim();
    const cleanPass = String(password || '');
    if (!cleanUser || !cleanPass) {
      return { ok: false, error: 'MISSING_CREDENTIALS', message: 'Ingresa tu nombre de usuario y contraseña.' };
    }
    const cleanEmail = toInternalEmailKey(cleanUser);

    const serverActive = await checkServerAvailability(true);
    if (serverActive) {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanUser, email: cleanEmail, password: cleanPass })
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.ok && json.user && json.token) {
          setStoredAuthSession(json.token, json.user);
          return { ok: true, token: json.token, user: json.user, source: 'database' };
        }
        return {
          ok: false,
          error: json.error || 'INVALID_CREDENTIALS',
          message: json.message || 'Usuario o contraseña incorrectos.'
        };
      } catch (err) {
        return { ok: false, error: 'NETWORK_ERROR', message: err.message };
      }
    }

    // Fallback offline local
    try {
      const rawUsers = (typeof window !== 'undefined' && window.localStorage?.getItem(OFFLINE_USERS_KEY)) || '[]';
      const users = JSON.parse(rawUsers);
      const encoded = btoa(unescape(encodeURIComponent(cleanPass)));
      const userLow = cleanUser.toLowerCase();
      let found = users.find((u) =>
        (String(u.nombre || '').toLowerCase() === userLow ||
         String(u.username || '').toLowerCase() === userLow ||
         String(u.email || '').toLowerCase() === userLow ||
         String(u.email || '').toLowerCase() === cleanEmail) &&
        u.password_plain_check === encoded
      );
      if (!found) {
        const demoMatch = Object.values(DEMO_CREDENTIALS).find((d) =>
          (d.username.toLowerCase() === userLow || d.email.toLowerCase() === cleanEmail) &&
          d.password === cleanPass
        );
        if (demoMatch) {
          found = {
            id: demoMatch.rol === 'profesor' ? 2 : 1,
            username: demoMatch.username,
            nombre: demoMatch.username,
            email: demoMatch.email,
            rol: demoMatch.rol,
            creado_en: new Date().toISOString()
          };
        }
      }
      if (!found) {
        return { ok: false, error: 'INVALID_CREDENTIALS', message: 'Usuario o contraseña incorrectos.' };
      }
      const userObj = {
        id: found.id,
        username: found.username || found.nombre,
        nombre: found.nombre,
        email: found.email,
        rol: found.rol,
        creado_en: found.creado_en
      };
      const token = `offline_tok_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      setStoredAuthSession(token, userObj);
      return { ok: true, token, user: userObj, source: 'offline_db' };
    } catch (err) {
      return { ok: false, error: 'STORAGE_ERROR', message: err.message };
    }
  },

  /**
   * Cierra la sesión activa del usuario tanto en la base de datos como en el cliente.
   */
  async logoutUser() {
    const { token } = getStoredAuthSession();
    const serverActive = await checkServerAvailability();
    if (serverActive && token) {
      try {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' })
        });
      } catch {
        // Ignorar errores de red al cerrar sesión
      }
    }
    setStoredAuthSession(null, null);
    return { ok: true };
  },

  /**
   * Verifica la sesión activa contra la base de datos.
   */
  async getCurrentUser() {
    const { token, user } = getStoredAuthSession();
    if (!token || !user) {
      return { ok: false, user: null };
    }

    const serverActive = await checkServerAvailability();
    if (serverActive) {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/me`, {
          method: 'GET',
          headers: getAuthHeaders({ 'Accept': 'application/json' })
        });
        if (res.status === 401) {
          setStoredAuthSession(null, null);
          return { ok: false, user: null };
        }
        if (res.ok) {
          const json = await res.json();
          if (json.ok && json.user) {
            setStoredAuthSession(token, json.user);
            return { ok: true, user: json.user };
          }
        }
      } catch {
        // Conservar usuario en caché si hubo caída momentánea
      }
    }
    return { ok: true, user };
  },

  /**
   * Obtiene todos los experimentos guardados del usuario autenticado desde la base de datos.
   */
  async getUserExperiments() {
    const { token } = getStoredAuthSession();
    if (!token) {
      return { ok: false, error: 'AUTH_REQUIRED', data: [] };
    }

    const serverActive = await checkServerAvailability();
    if (serverActive) {
      try {
        const res = await fetch(`${API_BASE_URL}/experimentos`, {
          method: 'GET',
          headers: getAuthHeaders({ 'Accept': 'application/json' })
        });
        if (res.ok) {
          const json = await res.json();
          if (json.ok && Array.isArray(json.data)) {
            return { ok: true, data: json.data, source: 'database' };
          }
        }
      } catch {
        // Fallback silencioso
      }
    }
    return { ok: true, data: [], source: 'local' };
  },

  /**
   * Guarda un experimento completo (con recipientes, sustancias, reacciones y fichas de bitácora)
   * en la base de datos asociado al usuario autenticado.
   */
  async saveUserExperiment(envelope) {
    const { token, user } = getStoredAuthSession();
    if (!token || !user) {
      return {
        ok: false,
        error: 'AUTH_REQUIRED',
        message: 'Debes iniciar sesión o registrarte para guardar experimentos y la bitácora en la base de datos.'
      };
    }

    const serverActive = await checkServerAvailability();
    if (serverActive) {
      try {
        const res = await fetch(`${API_BASE_URL}/experimentos`, {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ envelope })
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.ok) {
          return { ok: true, source: 'database', data: json.data };
        }
        return {
          ok: false,
          error: json.error || 'SAVE_FAILED',
          message: json.message || 'No se pudo guardar el experimento en la base de datos.'
        };
      } catch (err) {
        return { ok: false, error: 'NETWORK_ERROR', message: err.message };
      }
    }

    return this.saveExperimento(envelope);
  },

  /**
   * Elimina un experimento del usuario autenticado en la base de datos.
   */
  async deleteUserExperiment(uuid) {
    const { token, user } = getStoredAuthSession();
    if (!token || !user) {
      return { ok: false, error: 'AUTH_REQUIRED' };
    }

    const serverActive = await checkServerAvailability();
    if (serverActive) {
      try {
        const res = await fetch(`${API_BASE_URL}/experimentos/${encodeURIComponent(uuid)}`, {
          method: 'DELETE',
          headers: getAuthHeaders({ 'Accept': 'application/json' })
        });
        if (res.ok) {
          const json = await res.json().catch(() => ({}));
          return { ok: true, deletedUuid: uuid, ...json };
        }
      } catch {
        // Ignorar
      }
    }
    return { ok: true, deletedUuid: uuid };
  },

  async getElementos(filter = {}) {
    const serverActive = await checkServerAvailability();
    if (serverActive) {
      try {
        const queryParams = new URLSearchParams(filter).toString();
        const res = await fetch(`${API_BASE_URL}/elementos?${queryParams}`);
        if (res.ok) {
          const json = await res.json();
          if (json.ok && Array.isArray(json.data) && json.data.length > 0) {
            return json.data;
          }
        }
      } catch {
        // Fallback silencioso
      }
    }

    let list = Array.isArray(ELEMENTS_LIST) ? [...ELEMENTS_LIST] : [...PERIODIC_TABLE_ELEMENTS];
    if (filter.search) {
      const q = String(filter.search).toLowerCase();
      list = list.filter((e) =>
        (e.name && e.name.toLowerCase().includes(q)) ||
        (e.symbol && e.symbol.toLowerCase().includes(q)) ||
        (e.id && e.id.toLowerCase().includes(q))
      );
    }
    return list;
  },

  async getSustancias(filter = {}) {
    const serverActive = await checkServerAvailability();
    if (serverActive) {
      try {
        const queryParams = new URLSearchParams(filter).toString();
        const res = await fetch(`${API_BASE_URL}/sustancias?${queryParams}`);
        if (res.ok) {
          const json = await res.json();
          if (json.ok && Array.isArray(json.data) && json.data.length > 0) {
            return json.data;
          }
        }
      } catch {
        // Fallback silencioso
      }
    }

    if (filter.catalog === 'legacy') {
      let list = [...INITIAL_CATALOG_DATA];
      if (filter.search) {
        const q = String(filter.search).toLowerCase();
        list = list.filter((s) =>
          (s.names && s.names.es && s.names.es.toLowerCase().includes(q)) ||
          (s.formula && s.formula.toLowerCase().includes(q)) ||
          (s.id && s.id.toLowerCase().includes(q))
        );
      }
      if (filter.grupo) {
        list = list.filter((s) => s.category === filter.grupo);
      }
      return list;
    }

    let list = [...MASTER_SUBSTANCES_200];
    if (filter.search) {
      const q = String(filter.search).toLowerCase();
      list = list.filter((s) =>
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.formula && s.formula.toLowerCase().includes(q)) ||
        (s.id && s.id.toLowerCase().includes(q))
      );
    }
    if (filter.grupo) {
      list = list.filter((s) => s.group === filter.grupo || s.category === filter.grupo);
    }
    return list;
  },

  async getMasterSustancias(filter = {}) {
    return this.getSustancias({ ...filter, catalog: 'master' });
  },

  async getReacciones(filter = {}) {
    const serverActive = await checkServerAvailability();
    if (serverActive) {
      try {
        const queryParams = new URLSearchParams(filter).toString();
        const res = await fetch(`${API_BASE_URL}/reacciones?${queryParams}`);
        if (res.ok) {
          const json = await res.json();
          if (json.ok && Array.isArray(json.data) && json.data.length > 0) {
            return json.data;
          }
        }
      } catch {
        // Fallback silencioso
      }
    }

    if (filter.catalog === 'legacy') {
      return [...INITIAL_REACTION_RULES];
    }
    return [...REACTION_DATABASE];
  },

  async saveExperimento(expData) {
    const serverActive = await checkServerAvailability();
    if (serverActive) {
      try {
        const res = await fetch(`${API_BASE_URL}/experimentos`, {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(expData)
        });
        if (res.ok) {
          const json = await res.json();
          if (json.ok) {
            return { ok: true, source: 'server', data: json.data };
          }
        }
      } catch {
        // Fallback silencioso
      }
    }

    const db = await getOfflineDb();
    if (db) {
      try {
        const tx = db.transaction(['experimentos'], 'readwrite');
        const store = tx.objectStore('experimentos');
        const expRecord = {
          uuid: expData.id || expData.uuid || `exp_local_${Date.now()}`,
          titulo: expData.title || expData.titulo || 'Experimento sin título',
          tipo: expData.tipo || 'quimica_mesa',
          temperatura_c: expData.temperatura_c || 20.0,
          volumen_total_ml: expData.volumen_total_ml || 0.0,
          ph_actual: expData.ph_actual || 7.0,
          parametros_json: expData.parametros_json || {},
          resultado_json: expData.resultado_json || {},
          creado_en: new Date().toISOString()
        };
        store.put(expRecord);
        return { ok: true, source: 'indexeddb', data: expRecord };
      } catch {
        // Continúa a fallback final
      }
    }

    return {
      ok: true,
      source: 'memory_fallback',
      data: { uuid: expData.id || expData.uuid || `exp_${Date.now()}`, titulo: expData.title || expData.titulo }
    };
  },

  /**
   * Consulta al Asistente Científico IA sobre una reacción química.
   * Conmuta transparentemente entre Gemini API (directa o backend) y el tutor offline didáctico.
   */
  async askChemistryAiTutor(questionOrPayload, reactionContextArg = {}) {
    const isObj = questionOrPayload && typeof questionOrPayload === 'object';
    const q = String(isObj ? (questionOrPayload.question || '') : (questionOrPayload || '')).trim();
    const reactionContext = isObj ? (questionOrPayload.reactionContext || {}) : (reactionContextArg || {});
    if (!q) return { ok: false, error: 'Pregunta vacía' };

    const isTestRunner = typeof window !== 'undefined' &&
      window.location?.pathname &&
      window.location.pathname.includes('tests.html');

    if (!isTestRunner) {
      const serverActive = await checkServerAvailability();
      if (serverActive) {
        try {
          const resp = await fetch(`${API_BASE_URL}/ai-chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: q, reactionContext })
          });
          if (resp.ok) {
            const data = await resp.json();
            if (data.answer) {
              return { ok: true, answer: data.answer, source: data.source || 'gemini_api' };
            }
          }
        } catch {
          // Continúa a llamada directa a Gemini API
        }
      }

      const apiKey = (typeof window !== 'undefined' && window.__SCIENCETIC_GEMINI_KEY__) || DEFAULT_GEMINI_API_KEY;
      if (apiKey && typeof fetch === 'function') {
        const compList = Array.isArray(reactionContext.vesselComponents) && reactionContext.vesselComponents.length
          ? reactionContext.vesselComponents.map((c) => `${c.formula || c.symbol || c.name} (${c.state || ''}, ${Number(c.moles || 0).toFixed(3)} mol)`).join(', ')
          : 'recipiente vacío';
        const prompt = `Eres Newt-ON, el Tutor Robot IA del laboratorio virtual ScienceTIC.
REGLAS ESTRICTAS:
1. Tu nombre es Newt-ON. Lee la pregunta exacta del estudiante y respóndela directamente sin respuestas genéricas ni plantillas fijas.
2. Usa los datos reales del recipiente y reacción abajo (reactivos, ecuación, limitante, exceso, temperatura, pH y ΔH).
3. Si no hay reacción activa aún, indica qué sustancias están presentes y qué falta para que ocurra o por qué pregunta el usuario.
4. Responde en español claro en máximo 120 palabras.

Contexto en vivo:
- Recipiente: ${reactionContext.vesselName || 'recipiente activo'}
- Sustancias presentes: ${compList}
- Temperatura: ${reactionContext.temperatureC ?? 25} °C | pH: ${reactionContext.phValue ?? 7}
- Reacción activa: ${reactionContext.name || 'Ninguna completada aún'} (${reactionContext.type || 'por determinar'})
- Ecuación: ${reactionContext.equation || 'Sin ecuación activa'}${reactionContext.netIonic ? ` | Iónica neta: ${reactionContext.netIonic}` : ''}
- ΔH: ${reactionContext.deltaH ?? 0} kJ/mol
- Limitante: ${reactionContext.limitingReactant || 'N/A'} | Productos: ${reactionContext.formedProducts || 'N/A'} | Exceso: ${reactionContext.excessReactants || 'N/A'}
- Observación: ${reactionContext.description || reactionContext.observation || 'Sin cambios registrados aún'}

Pregunta del estudiante: "${q}"`;

        for (const modelName of GEMINI_MODELS_CASCADE) {
          try {
            const geminiResp = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: prompt }] }],
                  generationConfig: { temperature: 0.35, maxOutputTokens: 420 }
                })
              }
            );
            if (geminiResp.ok) {
              const data = await geminiResp.json();
              const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
              if (aiText) {
                return { ok: true, answer: aiText.trim(), source: `gemini_api (${modelName})` };
              }
            }
          } catch {
            // Probar siguiente modelo en la cascada
          }
        }
      }
    }

    const answer = this.generateLocalChemistryExplanation(q, reactionContext);
    return { ok: true, answer, source: 'offline_local_tutor' };
  },

  async getPedagogyModules() {
    const serverActive = await checkServerAvailability();
    if (serverActive) {
      try {
        const res = await fetch(`${API_BASE_URL}/pedagogia/modulos`, {
          headers: getAuthHeaders({ Accept: 'application/json' })
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.ok && Array.isArray(json.data)) {
          return { ok: true, data: json.data, source: 'database' };
        }
      } catch {
        // Fallback offline
      }
    }
    return {
      ok: true,
      data: PEDAGOGY_MODULES.map((m) => ({
        ...m,
        actividades: PEDAGOGY_ACTIVITIES.filter((a) => a.moduloCodigo === m.codigo)
      })),
      source: 'offline_local'
    };
  },

  async recordPedagogyAttempt(attemptPayload = {}) {
    const { token, user } = getStoredAuthSession();
    const serverActive = await checkServerAvailability();
    const actCode = String(attemptPayload.actividad_codigo || attemptPayload.activityCode || 'eval_mod_01');
    const modCode = String(attemptPayload.modulo_codigo || attemptPayload.moduloCodigo || 'mod_01_fundamentos');
    const maxScore = Math.max(1, Number(attemptPayload.puntaje_maximo ?? attemptPayload.maxScore ?? 100));
    const score = Math.max(0, Math.min(Number(attemptPayload.puntaje_obtenido ?? attemptPayload.score ?? 0), maxScore));
    const pct = Math.max(0, Math.min(100, Number(attemptPayload.porcentaje ?? attemptPayload.percentage ?? ((score / maxScore) * 100).toFixed(2))));
    const grade5 = Number((pct / 20).toFixed(2));
    const passed = attemptPayload.aprobado !== undefined ? Boolean(attemptPayload.aprobado) : pct >= 60;
    const actMeta = PEDAGOGY_ACTIVITIES.find((a) => a.codigo === actCode);

    const normalized = {
      id: `loc_att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      usuario_id: user?.id || 0,
      usuario_nombre: user?.nombre || user?.username || 'invitado_local',
      usuario_rol: user?.rol || 'estudiante',
      actividad_codigo: actCode,
      actividad_titulo: attemptPayload.actividad_titulo || actMeta?.titulo || actCode,
      modulo_codigo: modCode,
      puntaje_obtenido: score,
      puntaje_maximo: maxScore,
      porcentaje: pct,
      calificacion_escala_5: grade5,
      aprobado: passed ? 1 : 0,
      retroalimentacion: String(attemptPayload.retroalimentacion || attemptPayload.overallFeedback || ''),
      respuestas_json: JSON.stringify(attemptPayload.respuestas || attemptPayload.respuestas_json || {}),
      duracion_seg: Math.max(0, Math.round(Number(attemptPayload.duracion_seg ?? attemptPayload.durationSec ?? 0))),
      creado_en: new Date().toISOString()
    };

    let savedRecord = normalized;
    let source = 'offline_local';

    if (serverActive && token) {
      try {
        const res = await fetch(`${API_BASE_URL}/pedagogia/intentos`, {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            actividad_codigo: actCode,
            modulo_codigo: modCode,
            puntaje_obtenido: score,
            puntaje_maximo: maxScore,
            porcentaje: pct,
            aprobado: passed,
            retroalimentacion: normalized.retroalimentacion,
            respuestas: attemptPayload.respuestas || {},
            duracion_seg: normalized.duracion_seg
          })
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.ok && json.data) {
          savedRecord = json.data;
          source = 'database';
        }
      } catch {
        // Persistir localmente como respaldo
      }
    }

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(OFFLINE_PEDAGOGY_ATTEMPTS_KEY) || '[]';
        const prev = JSON.parse(raw);
        const list = Array.isArray(prev) ? prev : [];
        list.unshift(savedRecord);
        window.localStorage.setItem(OFFLINE_PEDAGOGY_ATTEMPTS_KEY, JSON.stringify(list.slice(0, 120)));
      } catch {
        // Ignorar límite de cuota
      }
    }

    return { ok: true, data: savedRecord, source };
  },

  async getPedagogyAttempts({ scope = 'mine' } = {}) {
    const { token, user } = getStoredAuthSession();
    const serverActive = await checkServerAvailability();
    if (serverActive && token) {
      try {
        const res = await fetch(`${API_BASE_URL}/pedagogia/intentos?scope=${encodeURIComponent(scope)}`, {
          headers: getAuthHeaders({ Accept: 'application/json' })
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.ok) {
          return { ...json, source: 'database' };
        }
      } catch {
        // Fallback offline
      }
    }

    let list = [];
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const parsed = JSON.parse(window.localStorage.getItem(OFFLINE_PEDAGOGY_ATTEMPTS_KEY) || '[]');
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        list = [];
      }
    }
    const uName = String(user?.nombre || user?.username || '').toLowerCase();
    const mine = uName ? list.filter((r) => String(r.usuario_nombre || '').toLowerCase() === uName) : list;
    const summarize = (rows) => {
      if (!rows.length) return { totalAttempts: 0, passedCount: 0, avgPercentage: 0, avgGrade5: 0 };
      const passedCount = rows.filter((r) => Number(r.aprobado) === 1).length;
      const avgPercentage = Number((rows.reduce((s, r) => s + Number(r.porcentaje || 0), 0) / rows.length).toFixed(2));
      const avgGrade5 = Number((rows.reduce((s, r) => s + Number(r.calificacion_escala_5 || 0), 0) / rows.length).toFixed(2));
      return { totalAttempts: rows.length, passedCount, avgPercentage, avgGrade5 };
    };
    const out = {
      ok: true,
      userRole: user?.rol || 'estudiante',
      data: mine,
      summary: summarize(mine),
      source: 'offline_local'
    };
    if ((user?.rol === 'profesor' || user?.rol === 'admin') && scope === 'all') {
      out.courseAttempts = list;
      out.courseSummary = summarize(list);
    }
    return out;
  },

  async getTeacherQuizzes() {
    const serverActive = await checkServerAvailability();
    if (serverActive) {
      try {
        const res = await fetch(`${API_BASE_URL}/pedagogia/cuestionarios`, {
          headers: getAuthHeaders({ Accept: 'application/json' })
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.ok && Array.isArray(json.data)) {
          return { ok: true, data: json.data, source: 'database' };
        }
      } catch {
        // Fallback offline
      }
    }

    let list = [...DEFAULT_TEACHER_QUIZZES];
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(OFFLINE_TEACHER_QUIZZES_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            list = parsed;
          }
        }
      } catch {
        // Usar predeterminados
      }
    }
    return { ok: true, data: list, source: 'offline_local' };
  },

  async saveTeacherQuiz(quizPayload = {}, userOverride = null) {
    const session = getStoredAuthSession();
    const user = userOverride || session.user;
    const token = session.token;
    const role = String(user?.rol || '').toLowerCase();

    if (!user) {
      return { ok: false, status: 401, error: 'AUTH_REQUIRED', message: 'Debes iniciar sesión como docente para crear cuestionarios.' };
    }
    if (role !== 'profesor' && role !== 'admin') {
      return { ok: false, status: 403, error: 'FORBIDDEN_ROLE', message: 'Solo los docentes pueden crear o modificar cuestionarios.' };
    }

    const titulo = String(quizPayload.titulo || '').trim();
    if (titulo.length < 3) {
      return { ok: false, status: 400, error: 'INVALID_TITLE', message: 'El título debe tener al menos 3 caracteres.' };
    }
    const rawPreguntas = Array.isArray(quizPayload.preguntas) ? quizPayload.preguntas : [];
    const cleanPreguntas = rawPreguntas
      .map((p, idx) => {
        const opts = (Array.isArray(p?.opciones) ? p.opciones : [])
          .map((o, oIdx) => ({
            id: String(o?.id || String.fromCharCode(97 + oIdx)).trim(),
            label: String(o?.label || '').trim()
          }))
          .filter((o) => o.id && o.label);
        const correctId = opts.some((o) => o.id === p?.opcion_correcta)
          ? p.opcion_correcta
          : (opts[0]?.id || 'a');
        return {
          id: p?.id || `preg_${Date.now()}_${idx + 1}`,
          orden: idx + 1,
          enunciado: String(p?.enunciado || '').trim(),
          imagen_url: String(p?.imagen_url || '').trim(),
          imagen_alt: String(p?.imagen_alt || '').trim(),
          opciones: opts,
          opcion_correcta: correctId,
          retro_correcta: String(p?.retro_correcta || '').trim(),
          retro_incorrecta: String(p?.retro_incorrecta || '').trim()
        };
      })
      .filter((p) => p.enunciado.length >= 2 && p.opciones.length >= 2);

    if (cleanPreguntas.length === 0) {
      return { ok: false, status: 400, error: 'NO_QUESTIONS', message: 'Agrega al menos una pregunta con enunciado y 2 opciones.' };
    }

    const isLocalOfflineToken = !token || String(token).startsWith('offline_');
    const serverActive = await checkServerAvailability();
    if (serverActive && token && !isLocalOfflineToken) {
      try {
        const editKey = quizPayload.codigo || quizPayload.id || null;
        const endpoint = editKey
          ? `${API_BASE_URL}/pedagogia/cuestionarios/${encodeURIComponent(editKey)}`
          : `${API_BASE_URL}/pedagogia/cuestionarios`;
        const res = await fetch(endpoint, {
          method: editKey ? 'PUT' : 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            titulo,
            descripcion: String(quizPayload.descripcion || '').trim(),
            modulo_codigo: quizPayload.modulo_codigo || 'mod_01_fundamentos',
            preguntas: cleanPreguntas
          })
        });
        const json = await res.json().catch(() => null);
        if (res.status === 401 || res.status === 403 || res.status === 400) {
          return {
            ok: false,
            status: res.status,
            error: json?.error || 'REQUEST_REJECTED',
            message: json?.message || 'Operación rechazada por permisos o validación.'
          };
        }
        if (res.ok && json?.ok && json.data) {
          return { ok: true, status: res.status, data: json.data, source: 'database' };
        }
      } catch {
        // Fallback offline cuando no hay servidor alcanzable
      }
    }

    let currentList = [...DEFAULT_TEACHER_QUIZZES];
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const prev = JSON.parse(window.localStorage.getItem(OFFLINE_TEACHER_QUIZZES_KEY) || 'null');
        if (Array.isArray(prev)) currentList = prev;
      } catch {
        // Ignorar
      }
    }

    const nowIso = new Date().toISOString();
    const editCode = String(quizPayload.codigo || quizPayload.id || '').trim();
    const existingIdx = editCode
      ? currentList.findIndex((q) => String(q.codigo) === editCode || String(q.id) === editCode)
      : -1;

    const codigo = existingIdx >= 0
      ? currentList[existingIdx].codigo
      : `cuest_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;

    const record = {
      id: existingIdx >= 0 ? currentList[existingIdx].id : codigo,
      codigo,
      titulo,
      descripcion: String(quizPayload.descripcion || '').trim(),
      modulo_codigo: quizPayload.modulo_codigo || 'mod_01_fundamentos',
      actividad_codigo: `act_${codigo}`,
      autor_nombre: user.nombre || user.username || 'docente',
      publicado: 1,
      creado_en: existingIdx >= 0 ? (currentList[existingIdx].creado_en || nowIso) : nowIso,
      actualizado_en: nowIso,
      preguntas: cleanPreguntas
    };

    if (existingIdx >= 0) {
      currentList[existingIdx] = record;
    } else {
      currentList.unshift(record);
    }

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(OFFLINE_TEACHER_QUIZZES_KEY, JSON.stringify(currentList));
      } catch {
        // Ignorar cuota
      }
    }

    return { ok: true, status: existingIdx >= 0 ? 200 : 201, data: record, source: 'offline_local' };
  },

  async deleteTeacherQuiz(quizIdOrCode, userOverride = null) {
    const session = getStoredAuthSession();
    const user = userOverride || session.user;
    const token = session.token;
    const role = String(user?.rol || '').toLowerCase();

    if (!user) {
      return { ok: false, status: 401, error: 'AUTH_REQUIRED', message: 'Debes iniciar sesión.' };
    }
    if (role !== 'profesor' && role !== 'admin') {
      return { ok: false, status: 403, error: 'FORBIDDEN_ROLE', message: 'Solo los docentes pueden eliminar cuestionarios.' };
    }

    const targetKey = String(quizIdOrCode || '').trim();
    const isLocalOfflineToken = !token || String(token).startsWith('offline_');
    const serverActive = await checkServerAvailability();
    if (serverActive && token && !isLocalOfflineToken && targetKey) {
      try {
        const res = await fetch(`${API_BASE_URL}/pedagogia/cuestionarios/${encodeURIComponent(targetKey)}`, {
          method: 'DELETE',
          headers: getAuthHeaders({ Accept: 'application/json' })
        });
        const json = await res.json().catch(() => null);
        if (res.status === 401 || res.status === 403) {
          return { ok: false, status: res.status, error: json?.error || 'FORBIDDEN_ROLE', message: json?.message };
        }
        if (res.ok && json?.ok) {
          return { ok: true, deletedId: targetKey, source: 'database' };
        }
      } catch {
        // Fallback offline
      }
    }

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const prev = JSON.parse(window.localStorage.getItem(OFFLINE_TEACHER_QUIZZES_KEY) || 'null');
        const list = Array.isArray(prev) ? prev : [...DEFAULT_TEACHER_QUIZZES];
        const filtered = list.filter((q) => String(q.codigo) !== targetKey && String(q.id) !== targetKey);
        window.localStorage.setItem(OFFLINE_TEACHER_QUIZZES_KEY, JSON.stringify(filtered));
      } catch {
        // Ignorar
      }
    }
    return { ok: true, deletedId: targetKey, source: 'offline_local' };
  },

  /**
   * Genera preguntas de evaluación con Newt-ON (IA Gemini en servidor/navegador o motor químico determinista).
   * Control estricto de rol: solo 'profesor' / 'admin'.
   */
  async generateQuizQuestionsWithNewtOn(payload = {}, userOverride = null) {
    const session = getStoredAuthSession();
    const user = userOverride || session.user;
    const token = session.token;
    const role = String(user?.rol || '').toLowerCase();

    if (!user) {
      return { ok: false, status: 401, error: 'AUTH_REQUIRED', message: 'Debes iniciar sesión como docente para usar Newt-ON.' };
    }
    if (role !== 'profesor' && role !== 'admin') {
      return { ok: false, status: 403, error: 'FORBIDDEN_ROLE', message: 'Solo los docentes pueden generar preguntas con Newt-ON.' };
    }

    const reqBody = {
      topic: String(payload.topic || '').trim(),
      modulo_codigo: String(payload.modulo_codigo || 'mod_01_fundamentos').trim(),
      difficulty: String(payload.difficulty || 'intermedio').trim().toLowerCase(),
      count: Math.max(1, Math.min(5, Math.trunc(Number(payload.count) || 1))),
      include_image: payload.include_image !== false,
      existing_prompts: Array.isArray(payload.existing_prompts) ? payload.existing_prompts : []
    };

    const isTestRunner = typeof window !== 'undefined' &&
      window.location?.pathname &&
      window.location.pathname.includes('tests.html');
    const isLocalOfflineToken = !token || String(token).startsWith('offline_');

    if (!isTestRunner) {
      const serverActive = await checkServerAvailability();
      if (serverActive && token && !isLocalOfflineToken) {
        try {
          const res = await fetch(`${API_BASE_URL}/pedagogia/cuestionarios/generar-ia`, {
            method: 'POST',
            headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify(reqBody)
          });
          const json = await res.json().catch(() => null);
          if (res.status === 401 || res.status === 403) {
            return {
              ok: false,
              status: res.status,
              error: json?.error || 'FORBIDDEN_ROLE',
              message: json?.message || 'Permisos insuficientes para generar preguntas.'
            };
          }
          if (res.ok && json?.ok && Array.isArray(json.questions) && json.questions.length > 0) {
            return {
              ok: true,
              status: 200,
              questions: sanitizeGeneratedQuestions(json.questions, reqBody.include_image),
              source: json.source || 'gemini_api'
            };
          }
        } catch {
          // Fallback a Gemini directa o motor químico local
        }
      }

      const apiKey = (typeof window !== 'undefined' && window.__SCIENCETIC_GEMINI_KEY__) || DEFAULT_GEMINI_API_KEY;
      if (apiKey && typeof fetch === 'function') {
        const aiPrompt = `Eres Newt-ON, asistente pedagógico de química para docentes en ScienceTIC.
Genera EXACTAMENTE ${reqBody.count} pregunta(s) de opción múltiple en español sobre: "${reqBody.topic || 'química experimental'}", nivel "${reqBody.difficulty}", módulo "${reqBody.modulo_codigo}".
No uses formato LaTeX ($...$ ni _); escribe fórmulas en Unicode claro como H₂O, CuSO₄ o NaOH.
No repitas estas preguntas ya creadas: ${JSON.stringify(reqBody.existing_prompts.slice(0, 6))}.
Responde SOLO JSON válido con el esquema:
{"questions":[{"enunciado":"...","imagen_sugerida":"${reqBody.include_image ? 'ph_scale|flame_spectra|beaker_250|erlenmeyer_150|' : ''}","opciones":[{"id":"a","label":"..."},{"id":"b","label":"..."},{"id":"c","label":"..."},{"id":"d","label":"..."}],"opcion_correcta":"a","retro_correcta":"...","retro_incorrecta":"..."}]}`;

        for (const modelName of GEMINI_MODELS_CASCADE) {
          try {
            const gResp = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: aiPrompt }] }],
                  generationConfig: {
                    temperature: 0.45,
                    maxOutputTokens: 1200,
                    responseMimeType: 'application/json'
                  }
                })
              }
            );
            if (gResp.ok) {
              const raw = await gResp.json();
              const txt = raw?.candidates?.[0]?.content?.parts?.[0]?.text || '';
              const cleaned = txt.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
              const parsed = JSON.parse(cleaned);
              const sanitized = sanitizeGeneratedQuestions(parsed?.questions || parsed, reqBody.include_image);
              if (sanitized.length > 0) {
                return { ok: true, status: 200, questions: sanitized, source: `gemini_api (${modelName})` };
              }
            }
          } catch {
            // Probar siguiente modelo o fallback químico determinista
          }
        }
      }
    }

    const questions = generateLocalNewtOnQuestions(reqBody);
    return {
      ok: true,
      status: 200,
      questions,
      source: 'newt_on_chemistry_engine'
    };
  },

  generateLocalChemistryExplanation(q, rxn = {}) {
    const qRaw = String(q || '').trim();
    const lower = qRaw.toLowerCase();
    const eq = String(rxn.equation || '').trim();
    const netIonic = String(rxn.netIonic || '').trim();
    const name = String(rxn.name || '').trim();
    const rxnType = String(rxn.type || '').trim();
    const desc = String(rxn.description || rxn.observation || '').trim();
    const vesselName = String(rxn.vesselName || 'el recipiente activo').trim();
    const tempC = Number.isFinite(Number(rxn.temperatureC)) ? Number(rxn.temperatureC) : 25;
    const phVal = Number.isFinite(Number(rxn.phValue)) ? Number(rxn.phValue) : 7;
    const deltaH = Number.isFinite(Number(rxn.deltaH)) ? Number(rxn.deltaH) : 0;
    const limiting = String(rxn.limitingReactant || '').trim();
    const formed = String(rxn.formedProducts || '').trim();
    const excess = String(rxn.excessReactants || '').trim();
    const comps = Array.isArray(rxn.vesselComponents) ? rxn.vesselComponents : [];
    const compSummary = comps.length
      ? comps.slice(0, 8).map((c) => {
          const sym = c.formula || c.symbol || c.name || 'especie';
          const qty = c.moles > 0 ? `${Number(c.moles).toFixed(3)} mol` : (c.volumeMl > 0 ? `${Number(c.volumeMl).toFixed(1)} mL` : '');
          return qty ? `${sym} (${qty})` : sym;
        }).join(', ')
      : '';

    const arrow = eq.includes('→') ? '→' : (eq.includes('->') ? '->' : null);
    const [reactantsStr, productsStr] = arrow ? eq.split(arrow).map((s) => s.trim()) : [eq, ''];
    const hasRxn = Boolean(eq || formed || (name && !name.toLowerCase().includes('sin reacción')));

    if (!hasRxn) {
      if (!compSummary) {
        return `Sobre "${qRaw}": ${vesselName} está vacío ahora mismo (${tempC.toFixed(0)} °C, pH ${phVal.toFixed(1)}). Agrega reactivos desde el catálogo periódico y prueba mezclarlos o usar el mechero para analizar la reacción real.`;
      }
      const head = `Sobre "${qRaw}" con la mezcla actual en ${vesselName} (${compSummary}, T=${tempC.toFixed(0)} °C, pH ${phVal.toFixed(1)}): `;
      if (lower.includes('temper') || lower.includes('calor') || lower.includes('calent') || lower.includes('mechero') || lower.includes('frio') || lower.includes('frío')) {
        return `${head}aún no se registra una reacción; subir la temperatura con el mechero puede superar la energía de activación si las especies son compatibles.`;
      }
      if (lower.includes('ph') || lower.includes('ácid') || lower.includes('acid') || lower.includes('base') || lower.includes('alcalin')) {
        const medium = phVal < 6.5 ? 'medio ácido' : (phVal > 7.5 ? 'medio alcalino' : 'medio neutro');
        return `${head}el sistema está en ${medium} (pH ${phVal.toFixed(1)}); incorpora un ácido/base contrario o un indicador para provocar neutralización o cambio de color.`;
      }
      return `${head}las sustancias conviven sin formar producto nuevo todavía; revisa si falta un segundo reactivo compatible, disolvente acuoso o calentamiento.`;
    }

    const subject = name && eq ? `${name} (${eq})` : (eq || name);
    const parts = [`Sobre "${qRaw}" en ${subject}:`];
    let matchedSpecific = false;

    if (/(limitante|exceso|sobra|estequi|mol|cantidad|cuánto|cuanto|balance)/.test(lower)) {
      matchedSpecific = true;
      if (limiting) {
        parts.push(`El reactivo limitante es ${limiting}, ya que sus moles se consumen primero y fijan cuánto ${formed || productsStr || 'producto'} puede formarse.`);
      } else {
        parts.push(`La proporción molar entre ${reactantsStr || compSummary || 'los reactivos'} gobierna el rendimiento máximo de ${productsStr || formed || 'productos'}.`);
      }
      if (excess) parts.push(`Queda exceso de ${excess} sin reaccionar.`);
    }

    if (/(calor|exot|endot|entalp|delta|Δh|temperatura|calient|frio|frío|mechero|energ)/.test(lower)) {
      matchedSpecific = true;
      if (deltaH < -5) {
        parts.push(`Es exotérmica (ΔH ≈ ${deltaH.toFixed(1)} kJ/mol): libera calor al pasar de ${reactantsStr || 'los reactivos'} a ${productsStr || formed || 'productos'}, llevando el ensayo a ${tempC.toFixed(1)} °C.`);
      } else if (deltaH > 5) {
        parts.push(`Es endotérmica (ΔH ≈ +${deltaH.toFixed(1)} kJ/mol): absorbe energía térmica del sistema a ${tempC.toFixed(1)} °C para sostener la transformación.`);
      } else {
        parts.push(`Presenta ΔH ≈ ${deltaH.toFixed(1)} kJ/mol a ${tempC.toFixed(1)} °C; el efecto térmico depende principalmente de superar la energía de activación.`);
      }
    }

    if (/(color|precipit|sólid|solid|cristal|burbuja|gas|ves|visual|ocurr|pasa|pasó|paso|form|product)/.test(lower)) {
      matchedSpecific = true;
      if (formed) parts.push(`Se genera ${formed} desde ${reactantsStr || compSummary || 'los reactivos iniciales'}.`);
      if (desc) parts.push(`Evidencia en mesa: ${desc}.`);
    }

    if (/(ph|ácid|acid|base|hidr|ion|ión|electr|redox|oxid|reduc|mecanismo|por qué|porque|seguridad|peligro|guante|riesgo)/.test(lower)) {
      matchedSpecific = true;
      if (/(seguridad|peligro|guante|riesgo|protec)/.test(lower)) {
        parts.push(`Seguridad para ${subject} a ${tempC.toFixed(0)} °C y pH ${phVal.toFixed(1)}: usa gafas químicas, bata y guantes de nitrilo, cuidando ventilación si hay gas o exotermia.`);
      } else if (netIonic) {
        parts.push(`A nivel iónico opera ${netIonic} en ${vesselName} con pH actual ${phVal.toFixed(1)}.`);
      } else {
        parts.push(`Ocurre redistribución de enlaces/iones en esta reacción de ${rxnType || 'transformación química'} hasta estabilizar ${productsStr || formed || 'el producto'} (pH ${phVal.toFixed(1)}).`);
      }
    }

    if (!matchedSpecific) {
      if (desc) parts.push(`${desc}.`);
      if (formed) parts.push(`A partir de ${reactantsStr || compSummary || 'los reactivos'} se forma ${formed} en ${vesselName} (T=${tempC.toFixed(1)} °C, pH ${phVal.toFixed(1)}).`);
      else if (netIonic) parts.push(`Su ecuación iónica neta es ${netIonic} a ${tempC.toFixed(1)} °C y pH ${phVal.toFixed(1)}.`);
      if (limiting) parts.push(`Reactivo limitante detectado: ${limiting}.`);
    }

    return parts.join(' ');
  }
});

export default apiClient;

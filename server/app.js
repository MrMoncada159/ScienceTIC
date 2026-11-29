/**
 * ScienceTIC — API REST Backend Modular (Node.js + Express + SQLite / PostgreSQL)
 * Conexión directa a la base de datos relacional local (server/db/sciencetic.sqlite)
 * con soporte para autenticación de usuarios, sesiones, bitácora y experimentos.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pg from 'pg';

import { seedSqliteDatabase } from '../scripts/seed-database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 3000;
const SQLITE_DB_PATH = path.resolve(__dirname, 'db/sciencetic.sqlite');
const PBKDF2_ITERATIONS = 100000;
const VALID_ROLES = ['estudiante', 'profesor', 'investigador', 'admin'];

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '10mb' }));

// ------------------------------------------------------------------------------
// Inicialización automática de la Base de Datos Relacional SQLite
// ------------------------------------------------------------------------------
let sqliteDb = null;

function getSqliteDb() {
  if (sqliteDb) return sqliteDb;
  if (!fs.existsSync(SQLITE_DB_PATH)) {
    seedSqliteDatabase(SQLITE_DB_PATH);
  }
  sqliteDb = new DatabaseSync(SQLITE_DB_PATH);
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  const tableCheck = sqliteDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='intentos_actividad'").get();
  if (!tableCheck) {
    sqliteDb.close();
    sqliteDb = null;
    seedSqliteDatabase(SQLITE_DB_PATH);
    sqliteDb = new DatabaseSync(SQLITE_DB_PATH);
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
  }
  return sqliteDb;
}

getSqliteDb();

// Pool opcional de PostgreSQL si se configura externamente
const { Pool } = pg;
let pool = null;

// ------------------------------------------------------------------------------
// Utilidades Criptográficas de Autenticación (PBKDF2-HMAC-SHA256)
// ------------------------------------------------------------------------------
function hashPassword(password) {
  const saltHex = crypto.randomBytes(16).toString('hex');
  const derivedHex = crypto
    .pbkdf2Sync(password, Buffer.from(saltHex, 'hex'), PBKDF2_ITERATIONS, 32, 'sha256')
    .toString('hex');
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${saltHex}$${derivedHex}`;
}

function verifyPassword(password, storedHash) {
  try {
    const parts = String(storedHash || '').split('$');
    if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
    const iterations = Number(parts[1]);
    const saltHex = parts[2];
    const expectedHex = parts[3];
    const computedHex = crypto
      .pbkdf2Sync(password, Buffer.from(saltHex, 'hex'), iterations, 32, 'sha256')
      .toString('hex');
    return crypto.timingSafeEqual(Buffer.from(computedHex, 'hex'), Buffer.from(expectedHex, 'hex'));
  } catch {
    return false;
  }
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken), 'utf8').digest('hex');
}

function createSessionForUser(db, userId, userAgent = '') {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenH = hashToken(rawToken);
  const nowIso = new Date().toISOString();
  const expiresIso = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    'INSERT INTO sesiones (usuario_id, token_hash, user_agent, expira_en) VALUES (?, ?, ?, ?)'
  ).run(userId, tokenH, String(userAgent || '').slice(0, 250), expiresIso);
  db.prepare(
    'UPDATE usuarios SET ultimo_acceso_en = ?, actualizado_en = ? WHERE id = ?'
  ).run(nowIso, nowIso, userId);
  return rawToken;
}

function getAuthenticatedUser(db, req) {
  const authHeader = String(req.headers.authorization || '');
  let rawToken = '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    rawToken = authHeader.slice(7).trim();
  }
  if (!rawToken && req.headers['x-auth-token']) {
    rawToken = String(req.headers['x-auth-token']).trim();
  }
  if (!rawToken) return null;

  const tokenH = hashToken(rawToken);
  const row = db.prepare(`
    SELECT u.id, u.nombre, u.email, u.rol, u.creado_en, u.ultimo_acceso_en, s.expira_en
    FROM sesiones s
    JOIN usuarios u ON u.id = s.usuario_id
    WHERE s.token_hash = ? AND u.activo = 1
    LIMIT 1
  `).get(tokenH);

  if (!row) return null;
  if (row.expira_en && row.expira_en < new Date().toISOString()) {
    db.prepare('DELETE FROM sesiones WHERE token_hash = ?').run(tokenH);
    return null;
  }
  return { ...row, token_hash: tokenH };
}

function enrichExperimentFromDb(db, expRow) {
  const expId = expRow.id;
  let snapshot = {};
  try {
    snapshot = JSON.parse(expRow.snapshot_json || '{}');
  } catch {
    snapshot = {};
  }

  const fichasRows = db.prepare(`
    SELECT ficha_uid, titulo, texto, reacciones_ids_json, ecuaciones_json, orden, creado_en
    FROM bitacora_fichas
    WHERE experimento_id = ?
    ORDER BY orden ASC, id ASC
  `).all(expId);

  const typewriterCards = fichasRows.map((f) => {
    let rIds = [];
    let eqs = [];
    try { rIds = JSON.parse(f.reacciones_ids_json || '[]'); } catch {}
    try { eqs = JSON.parse(f.ecuaciones_json || '[]'); } catch {}
    return {
      id: f.ficha_uid || `twc_${expId}_${f.orden}`,
      title: f.titulo || `Ficha #${f.orden}`,
      text: f.texto || '',
      reactionIds: rIds,
      reactionEquations: eqs,
      verified: true,
      createdAt: f.creado_en
    };
  });

  const rxnRows = db.prepare(`
    SELECT reaccion_uid, nombre, ecuacion, ecuacion_ionica, tipo_resultado, delta_h, es_exotermica, descripcion
    FROM experimento_reacciones
    WHERE experimento_id = ?
    ORDER BY id ASC
  `).all(expId);

  const reactionLog = rxnRows.map((r) => ({
    id: r.reaccion_uid || `rxn_${expId}`,
    name: r.nombre || 'Reacción',
    equation: r.ecuacion || '',
    netIonic: r.ecuacion_ionica || '',
    outcomeType: r.tipo_resultado || 'reaction',
    deltaH: r.delta_h || '-55.8 kJ/mol',
    isExothermic: Boolean(r.es_exotermica),
    description: r.descripcion || ''
  }));

  const sustRows = db.prepare(`
    SELECT recipiente_id, sustancia_codigo, nombre, formula, cantidad, unidad, moles, masa_g, volumen_ml, fase_fisica
    FROM experimento_sustancias
    WHERE experimento_id = ?
    ORDER BY id ASC
  `).all(expId);

  const obsRows = db.prepare(`
    SELECT descripcion FROM eventos_simulacion
    WHERE experimento_id = ?
    ORDER BY orden ASC, id ASC
  `).all(expId);

  snapshot.id = expRow.uuid;
  snapshot.uuid = expRow.uuid;
  snapshot.dbId = expId;
  snapshot.userId = expRow.usuario_id;
  snapshot.title = expRow.titulo;
  snapshot.createdAt = snapshot.createdAt || expRow.creado_en;
  snapshot.updatedAt = expRow.actualizado_en || snapshot.updatedAt || expRow.creado_en;
  snapshot.schemaVersion = Number(expRow.version_esquema || snapshot.schemaVersion || 1);
  snapshot.engineVersion = expRow.version_motor || snapshot.engineVersion || '0.13.0-phase13';
  snapshot.catalogVersion = expRow.version_catalogo || snapshot.catalogVersion || '1.1.0';
  snapshot.rulesetVersion = expRow.version_reglas || snapshot.rulesetVersion || '1.1.0';

  if (typewriterCards.length > 0) snapshot.typewriterCards = typewriterCards;
  else if (!Array.isArray(snapshot.typewriterCards)) snapshot.typewriterCards = [];

  if (reactionLog.length > 0) snapshot.reactionLog = reactionLog;
  else if (!Array.isArray(snapshot.reactionLog)) snapshot.reactionLog = [];

  if (obsRows.length > 0 && !Array.isArray(snapshot.observations)) {
    snapshot.observations = obsRows.map((o) => o.descripcion).filter(Boolean);
  }

  snapshot.relationalSummary = {
    dbId: expId,
    usuarioId: expRow.usuario_id,
    sustanciasCount: sustRows.length,
    reaccionesCount: reactionLog.length,
    bitacoraFichasCount: typewriterCards.length,
    sustancias: sustRows
  };

  return snapshot;
}

// ------------------------------------------------------------------------------
// Endpoints de Salud y Metadatos
// ------------------------------------------------------------------------------
app.get('/api/health', (req, res) => {
  const db = getSqliteDb();
  const counts = {
    usuarios: db.prepare('SELECT COUNT(*) as c FROM usuarios').get().c,
    experimentos: db.prepare('SELECT COUNT(*) as c FROM experimentos').get().c,
    bitacora_fichas: db.prepare('SELECT COUNT(*) as c FROM bitacora_fichas').get().c,
    elementos: db.prepare('SELECT COUNT(*) as c FROM elementos_quimicos').get().c,
    sustancias: db.prepare('SELECT COUNT(*) as c FROM sustancias').get().c,
    reacciones: db.prepare('SELECT COUNT(*) as c FROM reacciones').get().c,
    modulos_pedagogicos: db.prepare('SELECT COUNT(*) as c FROM modulos_pedagogicos').get().c,
    actividades_evaluativas: db.prepare('SELECT COUNT(*) as c FROM actividades_evaluativas').get().c,
    intentos_actividad: db.prepare('SELECT COUNT(*) as c FROM intentos_actividad').get().c,
    cuestionarios_docente: db.prepare('SELECT COUNT(*) as c FROM cuestionarios_docente').get().c
  };
  res.json({
    ok: true,
    status: 'ok',
    service: 'ScienceTIC API',
    version: '1.0.0',
    database: 'sqlite_relational_active',
    dbPath: 'server/db/sciencetic.sqlite',
    counts,
    timestamp: new Date().toISOString()
  });
});

// ------------------------------------------------------------------------------
// Endpoints de Autenticación y Registro (/api/auth/*)
// ------------------------------------------------------------------------------
app.post('/api/auth/register', (req, res) => {
  const db = getSqliteDb();
  const username = String(req.body?.username || req.body?.nombre || req.body?.email || '').trim();
  const password = String(req.body?.password || '');
  let rol = String(req.body?.rol || 'estudiante').trim().toLowerCase();
  if (!VALID_ROLES.includes(rol)) rol = 'estudiante';

  if (username.length < 2 || username.length > 80) {
    return res.status(400).json({ ok: false, error: 'INVALID_USERNAME', message: 'El nombre de usuario debe tener entre 2 y 80 caracteres.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ ok: false, error: 'WEAK_PASSWORD', message: 'La contraseña debe tener al menos 6 caracteres.' });
  }

  const slug = username.toLowerCase().replace(/[^a-z0-9._-]/g, '_') || 'user';
  const email = (username.includes('@') && username.length >= 5) ? username.toLowerCase() : `${slug}@sciencetic.local`;

  const existing = db.prepare('SELECT id FROM usuarios WHERE LOWER(nombre) = LOWER(?) OR LOWER(email) = LOWER(?) LIMIT 1').get(username, email);
  if (existing) {
    return res.status(409).json({
      ok: false,
      error: 'USERNAME_ALREADY_REGISTERED',
      message: 'Este nombre de usuario ya está registrado. Inicia sesión o elige otro.'
    });
  }

  const pwHash = hashPassword(password);
  const nowIso = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO usuarios (nombre, email, password_hash, rol, activo, ultimo_acceso_en, creado_en, actualizado_en)
    VALUES (?, ?, ?, ?, 1, ?, ?, ?)
  `).run(username, email, pwHash, rol, nowIso, nowIso, nowIso);

  const userId = Number(info.lastInsertRowid);
  const token = createSessionForUser(db, userId, req.headers['user-agent'] || '');

  return res.status(201).json({
    ok: true,
    token,
    user: { id: userId, username, nombre: username, email, rol, creado_en: nowIso }
  });
});

app.post('/api/auth/login', (req, res) => {
  const db = getSqliteDb();
  const ident = String(req.body?.username || req.body?.email || '').trim();
  const password = String(req.body?.password || '');

  if (!ident || !password) {
    return res.status(400).json({ ok: false, error: 'MISSING_CREDENTIALS', message: 'Ingresa tu nombre de usuario y contraseña.' });
  }

  const slug = ident.toLowerCase().replace(/[^a-z0-9._-]/g, '_') || 'user';
  const synthEmail = `${slug}@sciencetic.local`;
  const row = db.prepare(
    'SELECT id, nombre, email, password_hash, rol, activo, creado_en FROM usuarios WHERE LOWER(nombre) = LOWER(?) OR LOWER(email) = LOWER(?) OR LOWER(email) = LOWER(?) LIMIT 1'
  ).get(ident, ident.toLowerCase(), synthEmail);

  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ ok: false, error: 'INVALID_CREDENTIALS', message: 'Usuario o contraseña incorrectos.' });
  }
  if (!row.activo) {
    return res.status(403).json({ ok: false, error: 'ACCOUNT_DISABLED', message: 'Esta cuenta está deshabilitada.' });
  }

  const token = createSessionForUser(db, row.id, req.headers['user-agent'] || '');
  return res.json({
    ok: true,
    token,
    user: { id: row.id, username: row.nombre, nombre: row.nombre, email: row.email, rol: row.rol, creado_en: row.creado_en }
  });
});

app.post('/api/auth/logout', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  if (user && user.token_hash) {
    db.prepare('DELETE FROM sesiones WHERE token_hash = ?').run(user.token_hash);
  }
  return res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  if (!user) {
    return res.status(401).json({ ok: false, error: 'AUTH_REQUIRED', message: 'Sesión no iniciada o expirada.' });
  }
  const expCount = db.prepare('SELECT COUNT(*) as c FROM experimentos WHERE usuario_id = ?').get(user.id).c;
  return res.json({
    ok: true,
    user: {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
      creado_en: user.creado_en,
      experimentos_guardados: expCount
    }
  });
});

// ------------------------------------------------------------------------------
// Endpoints: Elementos, Sustancias y Reacciones (Desde SQLite)
// ------------------------------------------------------------------------------
app.get('/api/elementos', (req, res) => {
  const db = getSqliteDb();
  const rows = db.prepare('SELECT * FROM elementos_quimicos ORDER BY numero_atomico ASC').all();
  return res.json({ ok: true, total: rows.length, data: rows });
});

app.get('/api/elementos/:simbolo', (req, res) => {
  const db = getSqliteDb();
  const row = db.prepare('SELECT * FROM elementos_quimicos WHERE LOWER(simbolo) = LOWER(?) LIMIT 1').get(req.params.simbolo);
  if (!row) return res.status(404).json({ ok: false, error: 'ELEMENTO_NO_ENCONTRADO' });
  return res.json({ ok: true, data: row });
});

app.get('/api/sustancias', (req, res) => {
  const db = getSqliteDb();
  const rows = db.prepare('SELECT * FROM sustancias ORDER BY nombre ASC').all();
  return res.json({ ok: true, total: rows.length, data: rows });
});

app.get('/api/sustancias/:codigo', (req, res) => {
  const db = getSqliteDb();
  const row = db.prepare('SELECT * FROM sustancias WHERE LOWER(codigo) = LOWER(?) LIMIT 1').get(req.params.codigo);
  if (!row) return res.status(404).json({ ok: false, error: 'SUSTANCIA_NO_ENCONTRADA' });
  return res.json({ ok: true, data: row });
});

app.get('/api/reacciones', (req, res) => {
  const db = getSqliteDb();
  const rows = db.prepare('SELECT * FROM reacciones ORDER BY prioridad DESC, id ASC').all();
  return res.json({ ok: true, total: rows.length, data: rows });
});

// ------------------------------------------------------------------------------
// Endpoints: Experimentos y Bitácora (Protegidos por Autenticación)
// ------------------------------------------------------------------------------
app.get('/api/experimentos', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  if (!user) {
    return res.status(401).json({
      ok: false,
      error: 'AUTH_REQUIRED',
      message: 'Debes iniciar sesión para consultar tus experimentos guardados.'
    });
  }

  const rows = db.prepare(
    'SELECT * FROM experimentos WHERE usuario_id = ? ORDER BY actualizado_en DESC, id DESC'
  ).all(user.id);
  const data = rows.map((r) => enrichExperimentFromDb(db, r));
  return res.json({ ok: true, total: data.length, data });
});

app.post('/api/experimentos', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  if (!user) {
    return res.status(401).json({
      ok: false,
      error: 'AUTH_REQUIRED',
      message: 'Debes iniciar sesión o registrarte para guardar experimentos y la bitácora en la base de datos.'
    });
  }

  const body = req.body || {};
  const envelope = (body.envelope && typeof body.envelope === 'object') ? body.envelope : body;
  const expUuid = String(envelope.id || envelope.uuid || body.uuid || `exp_${Date.now()}`).trim();
  const titulo = String(envelope.title || body.titulo || 'Experimento sin título').trim().slice(0, 180);
  const tipo = String(body.tipo || 'quimica_mesa').trim();

  const vesselState = (envelope.vesselState && typeof envelope.vesselState === 'object') ? envelope.vesselState : {};
  const activeVesselId = String(vesselState.activeVesselId || 'beaker_250');
  const vesselsDict = (vesselState.vessels && typeof vesselState.vessels === 'object') ? vesselState.vessels : {};
  const activeVessel = vesselsDict[activeVesselId] || {};
  const conditions = (envelope.conditions && typeof envelope.conditions === 'object') ? envelope.conditions : {};

  const tempC = Number(conditions.temperatureC ?? body.temperatura_c ?? 20.0);
  const volMl = Number(activeVessel.currentVolumeMl ?? body.volumen_total_ml ?? 0.0);
  const phVal = conditions.currentPh ?? body.ph_actual ?? null;
  const phNum = phVal !== null && phVal !== undefined ? Number(phVal) : null;

  const vSchema = String(envelope.schemaVersion || '1');
  const vEngine = String(envelope.engineVersion || '0.13.0-phase13');
  const vCatalog = String(envelope.catalogVersion || '1.1.0');
  const vRules = String(envelope.rulesetVersion || '1.1.0');
  const nowIso = new Date().toISOString();
  const snapshotStr = JSON.stringify(envelope);

  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare(`
      INSERT INTO experimentos (
        uuid, usuario_id, titulo, tipo, estado, recipiente_activo,
        temperatura_c, volumen_total_ml, ph_actual,
        version_esquema, version_motor, version_catalogo, version_reglas,
        snapshot_json, creado_en, actualizado_en
      )
      VALUES (?, ?, ?, ?, 'guardado', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(usuario_id, uuid) DO UPDATE SET
        titulo = excluded.titulo,
        recipiente_activo = excluded.recipiente_activo,
        temperatura_c = excluded.temperatura_c,
        volumen_total_ml = excluded.volumen_total_ml,
        ph_actual = excluded.ph_actual,
        version_esquema = excluded.version_esquema,
        version_motor = excluded.version_motor,
        version_catalogo = excluded.version_catalogo,
        version_reglas = excluded.version_reglas,
        snapshot_json = excluded.snapshot_json,
        actualizado_en = excluded.actualizado_en
    `).run(
      expUuid, user.id, titulo, tipo, activeVesselId,
      tempC, volMl, phNum,
      vSchema, vEngine, vCatalog, vRules,
      snapshotStr, nowIso, nowIso
    );

    const expRow = db.prepare('SELECT * FROM experimentos WHERE usuario_id = ? AND uuid = ? LIMIT 1').get(user.id, expUuid);
    const expDbId = expRow.id;

    db.prepare('DELETE FROM experimento_sustancias WHERE experimento_id = ?').run(expDbId);
    db.prepare('DELETE FROM experimento_reacciones WHERE experimento_id = ?').run(expDbId);
    db.prepare('DELETE FROM bitacora_fichas WHERE experimento_id = ?').run(expDbId);
    db.prepare('DELETE FROM eventos_simulacion WHERE experimento_id = ?').run(expDbId);

    const findSust = db.prepare('SELECT id FROM sustancias WHERE LOWER(codigo) = LOWER(?) LIMIT 1');
    const insSust = db.prepare(`
      INSERT INTO experimento_sustancias (
        experimento_id, recipiente_id, sustancia_codigo, sustancia_id,
        nombre, formula, cantidad, unidad, moles, masa_g, volumen_ml, fase_fisica
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const [vid, vdata] of Object.entries(vesselsDict)) {
      if (!vdata || typeof vdata !== 'object') continue;
      const comps = Array.isArray(vdata.components) ? vdata.components : [];
      for (const c of comps) {
        const subCode = String(c.substanceId || 'unknown');
        const subRow = findSust.get(subCode);
        insSust.run(
          expDbId,
          String(vid),
          subCode,
          subRow ? subRow.id : null,
          String(c.nameEs || subCode),
          String(c.formula || subCode),
          Number(c.amount || 0),
          String(c.unit || 'mL'),
          c.moles !== undefined && c.moles !== null ? Number(c.moles) : null,
          Number(c.addedMassG || 0),
          Number(c.occupiedVolumeMl || 0),
          String(c.physicalPhase || 'liquid')
        );
      }
    }

    const insRxn = db.prepare(`
      INSERT INTO experimento_reacciones (
        experimento_id, reaccion_uid, nombre, ecuacion, ecuacion_ionica,
        tipo_resultado, delta_h, es_exotermica, descripcion, ocurrido_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const rxnLog = Array.isArray(envelope.reactionLog) ? envelope.reactionLog : [];
    for (const rx of rxnLog) {
      insRxn.run(
        expDbId,
        String(rx.id || ''),
        String(rx.name || 'Reacción'),
        String(rx.equation || ''),
        String(rx.netIonic || ''),
        String(rx.outcomeType || 'reaction'),
        String(rx.deltaH || ''),
        rx.isExothermic === false ? 0 : 1,
        String(rx.description || ''),
        nowIso
      );
    }

    const insCard = db.prepare(`
      INSERT INTO bitacora_fichas (
        experimento_id, ficha_uid, titulo, texto,
        reacciones_ids_json, ecuaciones_json, orden, creado_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const twCards = Array.isArray(envelope.typewriterCards) ? envelope.typewriterCards : [];
    twCards.forEach((card, idx) => {
      insCard.run(
        expDbId,
        String(card.id || `twc_${idx + 1}`),
        String(card.title || `Ficha #${idx + 1}`),
        String(card.text || ''),
        JSON.stringify(card.reactionIds || []),
        JSON.stringify(card.reactionEquations || []),
        idx + 1,
        nowIso
      );
    });

    const insObs = db.prepare(`
      INSERT INTO eventos_simulacion (experimento_id, tipo_evento, descripcion, orden)
      VALUES (?, 'observacion', ?, ?)
    `);
    const obsList = Array.isArray(envelope.observations) ? envelope.observations : [];
    obsList.forEach((obs, idx) => {
      const obsText = typeof obs === 'string' ? obs : JSON.stringify(obs);
      insObs.run(expDbId, obsText.slice(0, 500), idx + 1);
    });

    db.exec('COMMIT');
    const refreshed = db.prepare('SELECT * FROM experimentos WHERE id = ?').get(expDbId);
    return res.status(201).json({ ok: true, data: enrichExperimentFromDb(db, refreshed) });
  } catch (err) {
    db.exec('ROLLBACK');
    return res.status(500).json({ ok: false, error: 'TRANSACTION_FAILED', message: err.message });
  }
});

app.delete('/api/experimentos/:uuid', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  if (!user) {
    return res.status(401).json({ ok: false, error: 'AUTH_REQUIRED', message: 'Debes iniciar sesión para eliminar experimentos.' });
  }
  const info = db.prepare('DELETE FROM experimentos WHERE usuario_id = ? AND uuid = ?').run(user.id, req.params.uuid);
  return res.json({ ok: true, deletedUuid: req.params.uuid, deletedCount: info.changes });
});

app.get('/api/assets', (req, res) => {
  const db = getSqliteDb();
  const rows = db.prepare('SELECT * FROM assets ORDER BY codigo ASC').all();
  return res.json({ ok: true, total: rows.length, data: rows });
});

// ------------------------------------------------------------------------------
// Endpoints: Trazabilidad del Módulo Pedagógico y Calificaciones (/api/pedagogia/*)
// ------------------------------------------------------------------------------
function summarizePedagogyAttempts(rows = []) {
  const total = rows.length;
  if (total === 0) return { totalAttempts: 0, passedCount: 0, avgPercentage: 0, avgGrade5: 0 };
  const passed = rows.filter((r) => Number(r.aprobado) === 1).length;
  const avgPct = Number((rows.reduce((acc, r) => acc + Number(r.porcentaje || 0), 0) / total).toFixed(2));
  const avgG5 = Number((rows.reduce((acc, r) => acc + Number(r.calificacion_escala_5 || 0), 0) / total).toFixed(2));
  return { totalAttempts: total, passedCount: passed, avgPercentage: avgPct, avgGrade5: avgG5 };
}

app.get('/api/pedagogia/modulos', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  const mods = db.prepare('SELECT * FROM modulos_pedagogicos WHERE activo = 1 ORDER BY orden ASC, id ASC').all();
  const acts = db.prepare('SELECT * FROM actividades_evaluativas ORDER BY id ASC').all();
  const attemptsMap = new Map();
  if (user) {
    const attRows = db.prepare(`
      SELECT actividad_codigo, MAX(calificacion_escala_5) AS mejor_nota, MAX(aprobado) AS alguna_aprobada, COUNT(*) AS intentos
      FROM intentos_actividad WHERE usuario_id = ? GROUP BY actividad_codigo
    `).all(user.id);
    attRows.forEach((r) => attemptsMap.set(r.actividad_codigo, r));
  }
  const data = mods.map((m) => ({
    ...m,
    objetivos: JSON.parse(m.objetivos_json || '[]'),
    contenidos: JSON.parse(m.contenidos_json || '[]'),
    actividades: acts
      .filter((a) => a.modulo_id === m.id)
      .map((a) => ({ ...a, progresoUsuario: attemptsMap.get(a.codigo) || null }))
  }));
  return res.json({ ok: true, total: data.length, data });
});

app.get('/api/pedagogia/intentos', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  if (!user) {
    return res.status(401).json({ ok: false, error: 'AUTH_REQUIRED', message: 'Debes iniciar sesión para consultar calificaciones.' });
  }
  const myRows = db.prepare(`
    SELECT i.*, a.titulo AS actividad_titulo, u.nombre AS usuario_nombre, u.rol AS usuario_rol
    FROM intentos_actividad i
    JOIN usuarios u ON u.id = i.usuario_id
    LEFT JOIN actividades_evaluativas a ON a.id = i.actividad_id
    WHERE i.usuario_id = ?
    ORDER BY i.creado_en DESC, i.id DESC
  `).all(user.id);
  const payload = {
    ok: true,
    userRole: user.rol,
    data: myRows,
    summary: summarizePedagogyAttempts(myRows)
  };
  if ((user.rol === 'profesor' || user.rol === 'admin') && req.query.scope === 'all') {
    const courseRows = db.prepare(`
      SELECT i.*, a.titulo AS actividad_titulo, u.nombre AS usuario_nombre, u.rol AS usuario_rol
      FROM intentos_actividad i
      JOIN usuarios u ON u.id = i.usuario_id
      LEFT JOIN actividades_evaluativas a ON a.id = i.actividad_id
      ORDER BY i.creado_en DESC, i.id DESC
      LIMIT 200
    `).all();
    payload.courseAttempts = courseRows;
    payload.courseSummary = summarizePedagogyAttempts(courseRows);
  }
  return res.json(payload);
});

app.post('/api/pedagogia/intentos', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  if (!user) {
    return res.status(401).json({ ok: false, error: 'AUTH_REQUIRED', message: 'Debes iniciar sesión para guardar tu evaluación en la BD.' });
  }
  const body = req.body || {};
  const actCode = String(body.actividad_codigo || body.activityCode || '').trim();
  const modCode = String(body.modulo_codigo || body.moduloCodigo || 'mod_01_fundamentos').trim();
  if (!actCode) {
    return res.status(400).json({ ok: false, error: 'MISSING_ACTIVITY_CODE', message: 'Falta el código de actividad.' });
  }
  const actRow = db.prepare('SELECT id, puntaje_maximo, nota_aprobacion FROM actividades_evaluativas WHERE codigo = ? LIMIT 1').get(actCode);
  const maxScore = Math.max(1, Number(body.puntaje_maximo ?? body.maxScore ?? actRow?.puntaje_maximo ?? 100));
  const rawScore = Number(body.puntaje_obtenido ?? body.score ?? 0);
  const score = Math.max(0, Math.min(rawScore, maxScore));
  const rawPct = body.porcentaje ?? body.percentage;
  const pct = Math.max(0, Math.min(100, rawPct !== undefined ? Number(rawPct) : Number(((score / maxScore) * 100).toFixed(2))));
  const grade5 = Math.max(0, Math.min(5, Number((pct / 20).toFixed(2))));
  const passMin = Number(actRow?.nota_aprobacion ?? 60);
  const passed = (body.aprobado !== undefined ? Boolean(body.aprobado) : pct >= passMin) ? 1 : 0;
  const feedback = String(body.retroalimentacion || body.overallFeedback || '').trim().slice(0, 1500);
  const answersJson = JSON.stringify(body.respuestas || body.respuestas_json || {});
  const durationSec = Math.max(0, Math.round(Number(body.duracion_seg || body.durationSec || 0)));
  const ts = new Date().toISOString();

  const info = db.prepare(`
    INSERT INTO intentos_actividad (
      usuario_id, actividad_id, actividad_codigo, modulo_codigo,
      puntaje_obtenido, puntaje_maximo, porcentaje, calificacion_escala_5,
      aprobado, retroalimentacion, respuestas_json, duracion_seg, creado_en
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(user.id, actRow?.id || null, actCode, modCode, score, maxScore, pct, grade5, passed, feedback, answersJson, durationSec, ts);

  const created = db.prepare(`
    SELECT i.*, a.titulo AS actividad_titulo, u.nombre AS usuario_nombre, u.rol AS usuario_rol
    FROM intentos_actividad i
    JOIN usuarios u ON u.id = i.usuario_id
    LEFT JOIN actividades_evaluativas a ON a.id = i.actividad_id
    WHERE i.id = ?
  `).get(info.lastInsertRowid);
  return res.status(201).json({ ok: true, data: created });
});

function fetchTeacherQuizzes(db) {
  const rows = db.prepare(`
    SELECT q.*, u.nombre AS autor_nombre, u.rol AS autor_rol
    FROM cuestionarios_docente q
    JOIN usuarios u ON u.id = q.creado_por_usuario_id
    ORDER BY q.actualizado_en DESC, q.id DESC
  `).all();
  const stmtPreg = db.prepare('SELECT * FROM cuestionario_preguntas WHERE cuestionario_id = ? ORDER BY orden ASC, id ASC');
  return rows.map((r) => ({
    ...r,
    preguntas: stmtPreg.all(r.id).map((p) => ({
      ...p,
      opciones: (() => {
        try { return JSON.parse(p.opciones_json || '[]'); } catch { return []; }
      })()
    }))
  }));
}

function validateAndSaveTeacherQuiz(db, user, body = {}, targetKey = null) {
  if (!user) {
    return { status: 401, payload: { ok: false, error: 'AUTH_REQUIRED', message: 'Debes iniciar sesión.' } };
  }
  if (!['profesor', 'admin'].includes(user.rol)) {
    return { status: 403, payload: { ok: false, error: 'FORBIDDEN_ROLE', message: 'Solo los docentes pueden crear o modificar cuestionarios.' } };
  }
  const titulo = String(body.titulo || '').trim().slice(0, 200);
  if (titulo.length < 3) {
    return { status: 400, payload: { ok: false, error: 'INVALID_TITLE', message: 'El título debe tener al menos 3 caracteres.' } };
  }
  const descripcion = String(body.descripcion || '').trim().slice(0, 800);
  let modCode = String(body.modulo_codigo || 'mod_01_fundamentos').trim();
  let modRow = db.prepare('SELECT id, codigo, nivel_dificultad FROM modulos_pedagogicos WHERE codigo = ? LIMIT 1').get(modCode);
  if (!modRow) {
    modRow = db.prepare('SELECT id, codigo, nivel_dificultad FROM modulos_pedagogicos ORDER BY orden ASC LIMIT 1').get();
    if (!modRow) return { status: 400, payload: { ok: false, error: 'INVALID_MODULE' } };
    modCode = modRow.codigo;
  }
  const rawPreguntas = Array.isArray(body.preguntas) ? body.preguntas : [];
  if (rawPreguntas.length === 0) {
    return { status: 400, payload: { ok: false, error: 'NO_QUESTIONS', message: 'Incluye al menos una pregunta.' } };
  }
  const cleanPreguntas = [];
  for (let i = 0; i < rawPreguntas.length; i++) {
    const p = rawPreguntas[i] || {};
    const enunciado = String(p.enunciado || '').trim().slice(0, 1200);
    if (enunciado.length < 2) {
      return { status: 400, payload: { ok: false, error: 'INVALID_QUESTION', message: `Pregunta ${i + 1} inválida.` } };
    }
    const imgUrl = String(p.imagen_url || '').trim();
    if (imgUrl.length > 650000) {
      return { status: 400, payload: { ok: false, error: 'IMAGE_TOO_LARGE', message: 'Imagen demasiado grande (máx 650 KB).' } };
    }
    const rawOpts = Array.isArray(p.opciones) ? p.opciones : [];
    const cleanOpts = rawOpts
      .map((o, idx) => ({
        id: String(o?.id || String.fromCharCode(97 + idx)).trim().slice(0, 16),
        label: String(o?.label || '').trim().slice(0, 300)
      }))
      .filter((o) => o.id && o.label);
    if (cleanOpts.length < 2) {
      return { status: 400, payload: { ok: false, error: 'INVALID_OPTIONS', message: `Pregunta ${i + 1} requiere mínimo 2 opciones.` } };
    }
    let correctId = String(p.opcion_correcta || cleanOpts[0].id).trim();
    if (!cleanOpts.some((o) => o.id === correctId)) correctId = cleanOpts[0].id;
    cleanPreguntas.push({
      orden: i + 1,
      enunciado,
      imagen_url: imgUrl,
      imagen_alt: String(p.imagen_alt || '').trim().slice(0, 240),
      opciones: cleanOpts,
      opcion_correcta: correctId,
      retro_correcta: String(p.retro_correcta || '').trim().slice(0, 600),
      retro_incorrecta: String(p.retro_incorrecta || '').trim().slice(0, 600)
    });
  }

  const ts = new Date().toISOString();
  const lookup = String(targetKey || body.codigo || body.id || '').trim();
  const existing = lookup
    ? db.prepare('SELECT * FROM cuestionarios_docente WHERE codigo = ? OR CAST(id AS TEXT) = ? LIMIT 1').get(lookup, lookup)
    : null;

  let quizDbId;
  let quizCode;
  let actCode;
  let statusCode;

  if (existing) {
    quizDbId = existing.id;
    quizCode = existing.codigo;
    actCode = existing.actividad_codigo;
    db.prepare('UPDATE cuestionarios_docente SET titulo = ?, descripcion = ?, modulo_codigo = ?, actualizado_en = ? WHERE id = ?')
      .run(titulo, descripcion, modCode, ts, quizDbId);
    db.prepare('DELETE FROM cuestionario_preguntas WHERE cuestionario_id = ?').run(quizDbId);
    statusCode = 200;
  } else {
    quizCode = String(body.codigo || `cuest_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 70);
    actCode = `act_${quizCode}`.slice(0, 78);
    const info = db.prepare(`
      INSERT INTO cuestionarios_docente
      (codigo, titulo, descripcion, modulo_codigo, actividad_codigo, creado_por_usuario_id, publicado, creado_en, actualizado_en)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(quizCode, titulo, descripcion, modCode, actCode, user.id, ts, ts);
    quizDbId = Number(info.lastInsertRowid);
    statusCode = 201;
  }

  const insP = db.prepare(`
    INSERT INTO cuestionario_preguntas
    (cuestionario_id, orden, enunciado, imagen_url, imagen_alt, opciones_json, opcion_correcta, retro_correcta, retro_incorrecta)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const pr of cleanPreguntas) {
    insP.run(quizDbId, pr.orden, pr.enunciado, pr.imagen_url, pr.imagen_alt, JSON.stringify(pr.opciones), pr.opcion_correcta, pr.retro_correcta, pr.retro_incorrecta);
  }

  db.prepare(`
    INSERT INTO actividades_evaluativas (modulo_id, codigo, tipo, titulo, puntaje_maximo, nota_aprobacion, dificultad, config_json)
    VALUES (?, ?, 'cuestionario', ?, 100, 60, ?, ?)
    ON CONFLICT(codigo) DO UPDATE SET modulo_id = excluded.modulo_id, titulo = excluded.titulo, dificultad = excluded.dificultad, config_json = excluded.config_json
  `).run(modRow.id, actCode, titulo, modRow.nivel_dificultad, JSON.stringify({ cuestionarioCodigo: quizCode }));

  const data = fetchTeacherQuizzes(db).find((q) => q.id === quizDbId) || null;
  return { status: statusCode, payload: { ok: true, data } };
}

app.get('/api/pedagogia/cuestionarios', (req, res) => {
  const db = getSqliteDb();
  const quizzes = fetchTeacherQuizzes(db);
  return res.json({ ok: true, total: quizzes.length, data: quizzes });
});

app.post('/api/pedagogia/cuestionarios', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  const { status, payload } = validateAndSaveTeacherQuiz(db, user, req.body || {}, null);
  return res.status(status).json(payload);
});

app.put('/api/pedagogia/cuestionarios/:id', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  const { status, payload } = validateAndSaveTeacherQuiz(db, user, req.body || {}, req.params.id);
  return res.status(status).json(payload);
});

app.delete('/api/pedagogia/cuestionarios/:id', (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  if (!user) return res.status(401).json({ ok: false, error: 'AUTH_REQUIRED' });
  if (!['profesor', 'admin'].includes(user.rol)) {
    return res.status(403).json({ ok: false, error: 'FORBIDDEN_ROLE', message: 'Solo los docentes pueden eliminar cuestionarios.' });
  }
  const target = String(req.params.id || '').trim();
  const info = db.prepare('DELETE FROM cuestionarios_docente WHERE codigo = ? OR CAST(id AS TEXT) = ?').run(target, target);
  return res.json({ ok: true, deletedId: target, deletedCount: info.changes });
});

app.post('/api/pedagogia/cuestionarios/generar-ia', async (req, res) => {
  const db = getSqliteDb();
  const user = getAuthenticatedUser(db, req);
  if (!user) {
    return res.status(401).json({ ok: false, error: 'AUTH_REQUIRED', message: 'Debes iniciar sesión como docente para usar Newt-ON.' });
  }
  if (!['profesor', 'admin'].includes(String(user.rol || '').toLowerCase())) {
    return res.status(403).json({ ok: false, error: 'FORBIDDEN_ROLE', message: 'Solo los docentes pueden usar Newt-ON para generar preguntas.' });
  }

  const body = req.body || {};
  const topic = String(body.topic || '').trim();
  const moduloCodigo = String(body.modulo_codigo || 'mod_01_fundamentos').trim();
  const difficulty = String(body.difficulty || 'intermedio').toLowerCase().trim();
  const count = Math.max(1, Math.min(5, Math.trunc(Number(body.count) || 1)));
  const includeImage = body.include_image !== false;
  const existingPrompts = Array.isArray(body.existing_prompts) ? body.existing_prompts : [];

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  const modelsCascade = ['gemini-flash-lite-latest', 'gemini-flash-latest'];
  const diagramMap = {
    ph_scale: './assets/images/textures/diagram_ph_universal_scale.svg',
    flame_spectra: './assets/images/textures/diagram_flame_spectra_guide.svg',
    beaker_250: './assets/images/instruments/inst_beaker_250ml_empty.svg',
    erlenmeyer_150: './assets/images/instruments/inst_erlenmeyer_flask_250ml.svg'
  };

  const sanitizeList = (list) => {
    const optIds = ['a', 'b', 'c', 'd'];
    return (Array.isArray(list) ? list : [])
      .map((item, idx) => {
        const prompt = String(item?.enunciado || item?.question || '').trim();
        if (prompt.length < 6) return null;
        const rawOpts = Array.isArray(item?.opciones) ? item.opciones : [];
        const opts = rawOpts.slice(0, 4).map((o, oIdx) => ({
          id: optIds[oIdx],
          label: typeof o === 'string' ? o.trim() : String(o?.label || '').trim()
        })).filter((o) => o.label);
        if (opts.length < 2) return null;
        const corr = opts.some((o) => o.id === String(item?.opcion_correcta || '').toLowerCase()) ? String(item.opcion_correcta).toLowerCase() : opts[0].id;
        const hint = String(item?.imagen_url || item?.imagen_sugerida || '').trim();
        const imgUrl = includeImage ? (diagramMap[hint] || (hint.startsWith('./assets/') ? hint : '')) : '';
        return {
          id: String(item?.id || `newt_${Date.now()}_${idx + 1}`),
          enunciado: prompt,
          imagen_url: imgUrl,
          imagen_alt: includeImage ? String(item?.imagen_alt || (imgUrl ? 'Diagrama científico Newt-ON' : '')).trim() : '',
          opciones: opts,
          opcion_correcta: corr,
          retro_correcta: String(item?.retro_correcta || '¡Correcto! Coincide con la evidencia experimental.').trim(),
          retro_incorrecta: String(item?.retro_incorrecta || 'Repasa las variables del ensayo e inténtalo de nuevo.').trim()
        };
      })
      .filter(Boolean);
  };

  if (apiKey) {
    const prompt = `Eres Newt-ON, asistente pedagógico de química para docentes en ScienceTIC.
Genera EXACTAMENTE ${count} pregunta(s) de opción múltiple en español sobre "${topic || moduloCodigo}", nivel "${difficulty}".
No repitas: ${JSON.stringify(existingPrompts.slice(0, 6))}.
Devuelve SOLO JSON válido: {"questions":[{"enunciado":"...","imagen_sugerida":"${includeImage ? 'ph_scale|flame_spectra|beaker_250|erlenmeyer_150|' : ''}","opciones":[{"id":"a","label":"..."},{"id":"b","label":"..."},{"id":"c","label":"..."},{"id":"d","label":"..."}],"opcion_correcta":"a","retro_correcta":"...","retro_incorrecta":"..."}]}`;
    for (const modelName of modelsCascade) {
      try {
        const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.45, maxOutputTokens: 1200, responseMimeType: 'application/json' }
          })
        });
        if (gRes.ok) {
          const raw = await gRes.json();
          const txt = String(raw?.candidates?.[0]?.content?.parts?.[0]?.text || '').replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
          const parsed = JSON.parse(txt);
          const clean = sanitizeList(parsed?.questions || parsed);
          if (clean.length > 0) {
            return res.json({ ok: true, questions: clean.slice(0, count), source: `gemini_api (${modelName})` });
          }
        }
      } catch {
        // Siguiente modelo o motor SQLite
      }
    }
  }

  const rxnRow = topic
    ? db.prepare('SELECT nombre, ecuacion_texto, tipo, descripcion FROM reacciones WHERE LOWER(nombre) LIKE ? OR LOWER(ecuacion_texto) LIKE ? LIMIT 1').get(`%${topic.toLowerCase()}%`, `%${topic.toLowerCase()}%`)
    : null;
  const fallbackPool = [
    rxnRow ? {
      enunciado: `En "${rxnRow.nombre}" (${rxnRow.ecuacion_texto}), ¿qué describe correctamente esta transformación?`,
      imagen_sugerida: includeImage ? 'beaker_250' : '',
      opciones: [
        { id: 'a', label: `Es de tipo "${rxnRow.tipo}" con conservación estricta de masa entre reactivos y productos.` },
        { id: 'b', label: 'No produce especies nuevas ni respeta estequiometría.' },
        { id: 'c', label: 'Elimina toda la masa del recipiente en cero segundos.' },
        { id: 'd', label: 'Ocurre únicamente sin presencia de átomos.' }
      ],
      opcion_correcta: 'a',
      retro_correcta: `¡Exacto! ${rxnRow.descripcion || rxnRow.ecuacion_texto}`,
      retro_incorrecta: `Revisa la ecuación balanceada: ${rxnRow.ecuacion_texto}.`
    } : {
      enunciado: `Respecto a "${topic || 'química experimental'}" en ScienceTIC (nivel ${difficulty}), ¿qué controla la formación de productos y la disolución en el vaso?`,
      imagen_sugerida: includeImage ? (moduloCodigo === 'mod_03_acido_base_analisis' ? 'ph_scale' : 'beaker_250') : '',
      opciones: [
        { id: 'a', label: 'La estequiometría determinista, la curva de solubilidad S(T), la temperatura y el pH del medio.' },
        { id: 'b', label: 'El azar puro sin considerar reactivos ni temperatura.' },
        { id: 'c', label: 'La conversión de propiedades desconocidas a cero silencioso.' },
        { id: 'd', label: 'La destrucción automática de protones al agitar.' }
      ],
      opcion_correcta: 'a',
      retro_correcta: '¡Correcto! Todas las simulaciones aplican estequiometría, S(T) y variables reales de laboratorio.',
      retro_incorrecta: 'Recuerda revisar temperatura, S(T), pH y reactivo limitante.'
    }
  ];
  return res.json({ ok: true, questions: sanitizeList(fallbackPool).slice(0, count), source: 'newt_on_chemistry_engine' });
});

// ------------------------------------------------------------------------------
// Endpoint: Asistente Científico IA (Gemini API con Fallback Didáctico)
// ------------------------------------------------------------------------------
app.post('/api/ai-chat', async (req, res) => {
  const { question, reactionContext } = req.body || {};
  const q = String(question || '').trim();
  const rxn = reactionContext || {};

  if (!q) {
    return res.status(400).json({ ok: false, error: 'MISSING_QUESTION' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  const modelsCascade = [
    'gemini-flash-lite-latest',
    'gemini-flash-latest'
  ];

  if (apiKey) {
    const compList = Array.isArray(rxn.vesselComponents) && rxn.vesselComponents.length
      ? rxn.vesselComponents.map((c) => `${c.formula || c.symbol || c.name} (${c.state || ''}, ${Number(c.moles || 0).toFixed(3)} mol)`).join(', ')
      : 'recipiente vacío';
    const prompt = `Eres Newt-ON, el Tutor Robot IA del laboratorio virtual ScienceTIC.
REGLAS ESTRICTAS:
1. Tu nombre es Newt-ON. Lee la pregunta exacta del estudiante y respóndela directamente sin respuestas genéricas ni plantillas fijas.
2. Usa los datos reales del recipiente y reacción abajo (reactivos, ecuación, limitante, exceso, temperatura, pH y ΔH).
3. Si no hay reacción activa aún, indica qué sustancias están presentes y qué falta para que ocurra.
4. Responde en español claro en máximo 120 palabras.

Contexto en vivo:
- Recipiente: ${rxn.vesselName || 'recipiente activo'}
- Sustancias presentes: ${compList}
- Temperatura: ${rxn.temperatureC ?? 25} °C | pH: ${rxn.phValue ?? 7}
- Reacción activa: ${rxn.name || 'Ninguna completada aún'} (${rxn.type || 'por determinar'})
- Ecuación: ${rxn.equation || 'Sin ecuación activa'}${rxn.netIonic ? ` | Iónica neta: ${rxn.netIonic}` : ''}
- ΔH: ${rxn.deltaH ?? 0} kJ/mol
- Limitante: ${rxn.limitingReactant || 'N/A'} | Productos: ${rxn.formedProducts || 'N/A'} | Exceso: ${rxn.excessReactants || 'N/A'}
- Observación: ${rxn.description || rxn.observation || 'Sin cambios registrados aún'}

Pregunta del estudiante: "${q}"`;

    for (const modelName of modelsCascade) {
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.35, maxOutputTokens: 420 }
          })
        });

        if (response.ok) {
          const data = await response.json();
          const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (aiText) {
            return res.json({ ok: true, answer: aiText.trim(), source: `gemini_api (${modelName})` });
          }
        }
      } catch (err) {
        console.warn(`[ScienceTIC AI Tutor] Error al consultar ${modelName}:`, err.message);
      }
    }
  }

  const answer = generateOfflineExplanation(q, rxn);
  return res.json({ ok: true, answer, source: 'offline_expert_tutor' });
});

function generateOfflineExplanation(q, rxn = {}) {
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
      return `Sobre "${qRaw}": ${vesselName} está vacío ahora (${tempC.toFixed(0)} °C, pH ${phVal.toFixed(1)}). Agrega reactivos y realiza una mezcla o calentamiento para analizar su mecanismo.`;
    }
    return `Sobre "${qRaw}" con la mezcla actual en ${vesselName} (${compSummary}, T=${tempC.toFixed(0)} °C, pH ${phVal.toFixed(1)}): las sustancias aún coexisten sin producir una reacción neta registrada.`;
  }

  const subject = name && eq ? `${name} (${eq})` : (eq || name);
  const parts = [`Sobre "${qRaw}" en ${subject}:`];
  let matched = false;
  if (/(limitante|exceso|sobra|estequi|mol|cantidad|balance)/.test(lower)) {
    matched = true;
    parts.push(limiting
      ? `El reactivo limitante es ${limiting} y fija el rendimiento de ${formed || productsStr || 'productos'}${excess ? `, quedando exceso de ${excess}` : ''}.`
      : `La estequiometría entre ${reactantsStr || compSummary} fija los moles de ${productsStr || formed}.`);
  }
  if (/(calor|exot|endot|entalp|delta|temperatura|calient|frio|frío|mechero)/.test(lower)) {
    matched = true;
    parts.push(`Balance térmico: ΔH ≈ ${deltaH.toFixed(1)} kJ/mol a ${tempC.toFixed(1)} °C.`);
  }
  if (/(color|precipit|sólid|burbuja|gas|visual|ocurr|pasa|form|product)/.test(lower)) {
    matched = true;
    if (formed) parts.push(`Productos formados: ${formed}.`);
    if (desc) parts.push(`Evidencia visual: ${desc}.`);
  }
  if (!matched) {
    if (desc) parts.push(`${desc}.`);
    if (netIonic) parts.push(`Ecuación iónica neta: ${netIonic} (T=${tempC.toFixed(1)} °C, pH ${phVal.toFixed(1)}).`);
    else parts.push(`Ocurre por transformación de tipo ${rxnType || 'química'} hasta ${productsStr || formed || 'el producto final'} (T=${tempC.toFixed(1)} °C, pH ${phVal.toFixed(1)}).`);
  }
  return parts.join(' ');
}

app.use((err, req, res, next) => {
  console.error('[ScienceTIC API Error]:', err.stack);
  res.status(500).json({ ok: false, error: 'INTERNAL_SERVER_ERROR', message: err.message });
});

if (process.argv[1] === __filename) {
  app.listen(PORT, () => {
    console.log(`[ScienceTIC Backend] Servidor activo en http://127.0.0.1:${PORT}`);
    console.log(`[ScienceTIC Backend] Base de Datos Relacional Activa: ${SQLITE_DB_PATH}`);
  });
}

export default app;
export { pool, getSqliteDb };

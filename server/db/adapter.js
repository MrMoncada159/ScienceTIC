/**
 * ScienceTIC 2.5D — Unified Async Database Adapter (PostgreSQL Cloud + SQLite Local Fallback)
 * Prioriza PostgreSQL cuando DATABASE_URL / POSTGRES_URL / DB_HOST está configurado
 * (ideal para Vercel Serverless + Neon/Supabase con persistencia compartida entre dispositivos).
 * Si no hay PostgreSQL configurado y no se ejecuta en Vercel, recurre dinámicamente a SQLite local.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

import { ensurePostgresBootstrapped } from './postgresBootstrap.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');
const SERVER_DIR = path.resolve(__dirname, '..');
const SQLITE_DB_PATH = path.join(__dirname, 'sciencetic.sqlite');

// Carga variables locales de raíz (.env) y de server/.env sin fallar si no existen
for (const envPath of [path.join(SERVER_DIR, '.env'), path.join(ROOT_DIR, '.env')]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, quiet: true });
  }
}

const { Pool } = pg;

if (!globalThis.__scienceticDbState) {
  globalThis.__scienceticDbState = {
    pool: null,
    poolConnStr: '',
    bootstrapPromise: null,
    sqliteDb: null,
    sqliteInitPromise: null,
    sqliteWriteChain: Promise.resolve()
  };
}

const state = globalThis.__scienceticDbState;

/**
 * Resuelve la cadena de conexión PostgreSQL desde variables estándar de Vercel/Neon/Supabase/Docker.
 */
export function getPostgresConnectionString() {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL_NON_POOLING
  ];
  for (const val of candidates) {
    if (val && String(val).trim()) {
      return String(val).trim();
    }
  }

  if (process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER) {
    const user = encodeURIComponent(process.env.DB_USER);
    const pass = encodeURIComponent(process.env.DB_PASSWORD || '');
    const host = process.env.DB_HOST;
    const port = process.env.DB_PORT || '5432';
    const db = encodeURIComponent(process.env.DB_NAME);
    return `postgresql://${user}:${pass}@${host}:${port}/${db}`;
  }

  if (process.env.PGHOST && process.env.PGDATABASE && process.env.PGUSER) {
    const user = encodeURIComponent(process.env.PGUSER);
    const pass = encodeURIComponent(process.env.PGPASSWORD || '');
    const host = process.env.PGHOST;
    const port = process.env.PGPORT || '5432';
    const db = encodeURIComponent(process.env.PGDATABASE);
    return `postgresql://${user}:${pass}@${host}:${port}/${db}`;
  }

  return '';
}

/**
 * Convierte placeholders posicionales `?` al estilo PostgreSQL `$1, $2, ...`,
 * respetando literales entre comillas simples y comentarios SQL.
 */
export function toPgSql(sql) {
  let out = '';
  let paramIdx = 1;
  let inSingleQuote = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (inLineComment) {
      out += ch;
      if (ch === '\n') inLineComment = false;
      continue;
    }

    if (inBlockComment) {
      out += ch;
      if (ch === '*' && next === '/') {
        out += '/';
        i++;
        inBlockComment = false;
      }
      continue;
    }

    if (inSingleQuote) {
      out += ch;
      if (ch === "'" && next === "'") {
        out += "'";
        i++;
      } else if (ch === "'") {
        inSingleQuote = false;
      }
      continue;
    }

    if (ch === '-' && next === '-') {
      out += '--';
      i++;
      inLineComment = true;
      continue;
    }

    if (ch === '/' && next === '*') {
      out += '/*';
      i++;
      inBlockComment = true;
      continue;
    }

    if (ch === "'") {
      out += ch;
      inSingleQuote = true;
      continue;
    }

    if (ch === '?') {
      out += `$${paramIdx++}`;
      continue;
    }

    out += ch;
  }

  return out;
}

function appendReturningId(sql) {
  const trimmed = String(sql).trim();
  if (/\bRETURNING\b/i.test(trimmed)) return trimmed;
  const noSemi = trimmed.endsWith(';') ? trimmed.slice(0, -1) : trimmed;
  return `${noSemi} RETURNING id`;
}

/**
 * Normaliza valores JSONB (ya parseados por node-postgres) o TEXT JSON (SQLite).
 */
export function parseJsonValue(val, fallback) {
  if (val === undefined || val === null) return fallback;
  if (typeof val === 'object') return val;
  if (typeof val === 'string') {
    if (!val.trim()) return fallback;
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function resolveSslConfig(connStr) {
  if (process.env.DB_SSL === 'false') return false;
  if (process.env.DB_SSL === 'true') return { rejectUnauthorized: false };
  const isLocal =
    /@(localhost|127\.0\.0\.1|\[::1\]|::1)(:|\/|$)/i.test(connStr) ||
    /[?&]sslmode=disable/i.test(connStr);
  return isLocal ? false : { rejectUnauthorized: false };
}

function normalizePgParams(params = []) {
  return params.map((v) => (v === undefined ? null : v));
}

function createPgExecutor(queryable, poolRef) {
  return {
    isPg: true,
    dialect: 'postgres',
    TRUE_SQL: 'TRUE',
    FALSE_SQL: 'FALSE',
    pool: poolRef,

    boolParam(v) {
      return Boolean(v);
    },

    jsonParam(v, fallbackStr = '{}') {
      if (v === undefined || v === null) return fallbackStr;
      return typeof v === 'string' ? v : JSON.stringify(v);
    },

    async all(sql, params = []) {
      const res = await queryable.query(toPgSql(sql), normalizePgParams(params));
      return res.rows || [];
    },

    async get(sql, params = []) {
      const res = await queryable.query(toPgSql(sql), normalizePgParams(params));
      return (res.rows && res.rows[0]) || null;
    },

    async run(sql, params = []) {
      const res = await queryable.query(toPgSql(sql), normalizePgParams(params));
      return { rowCount: res.rowCount || 0 };
    },

    async insert(sql, params = []) {
      const pgSql = toPgSql(appendReturningId(sql));
      const res = await queryable.query(pgSql, normalizePgParams(params));
      const row = (res.rows && res.rows[0]) || null;
      return {
        id: row && row.id !== undefined ? Number(row.id) : null,
        rowCount: res.rowCount || 0,
        row
      };
    },

    async transaction(fn) {
      const client = await poolRef.connect();
      const txExec = createPgExecutor(client, poolRef);
      try {
        await client.query('BEGIN');
        const result = await fn(txExec);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        try {
          await client.query('ROLLBACK');
        } catch {}
        throw err;
      } finally {
        client.release();
      }
    }
  };
}

function normalizeSqliteParams(params = []) {
  return params.map((v) => {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    return v;
  });
}

function createSqliteExecutor(sqliteDb, dbPath) {
  const exec = {
    isPg: false,
    dialect: 'sqlite',
    TRUE_SQL: '1',
    FALSE_SQL: '0',
    dbPath,

    boolParam(v) {
      return v ? 1 : 0;
    },

    jsonParam(v, fallbackStr = '{}') {
      if (v === undefined || v === null) return fallbackStr;
      return typeof v === 'string' ? v : JSON.stringify(v);
    },

    async all(sql, params = []) {
      return sqliteDb.prepare(sql).all(...normalizeSqliteParams(params));
    },

    async get(sql, params = []) {
      return sqliteDb.prepare(sql).get(...normalizeSqliteParams(params)) || null;
    },

    async run(sql, params = []) {
      const info = sqliteDb.prepare(sql).run(...normalizeSqliteParams(params));
      return { rowCount: Number(info.changes || 0) };
    },

    async insert(sql, params = []) {
      const info = sqliteDb.prepare(sql).run(...normalizeSqliteParams(params));
      return {
        id: info.lastInsertRowid !== undefined && info.lastInsertRowid !== null ? Number(info.lastInsertRowid) : null,
        rowCount: Number(info.changes || 0),
        row: null
      };
    },

    async transaction(fn) {
      const runTx = async () => {
        sqliteDb.exec('BEGIN TRANSACTION');
        try {
          const result = await fn(exec);
          sqliteDb.exec('COMMIT');
          return result;
        } catch (err) {
          try {
            sqliteDb.exec('ROLLBACK');
          } catch {}
          throw err;
        }
      };
      const next = state.sqliteWriteChain.then(runTx, runTx);
      state.sqliteWriteChain = next.catch(() => {});
      return next;
    }
  };

  return exec;
}

async function getSqliteExecutor() {
  if (!state.sqliteInitPromise) {
    state.sqliteInitPromise = (async () => {
      const { DatabaseSync } = await import('node:sqlite');
      const { seedSqliteDatabase } = await import('../../scripts/seed-database.js');

      let needsSeed = !fs.existsSync(SQLITE_DB_PATH);
      if (!needsSeed) {
        const probe = new DatabaseSync(SQLITE_DB_PATH);
        try {
          const tableCheck = probe
            .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='intentos_actividad'")
            .get();
          const quizCheck = probe
            .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='cuestionarios_docente'")
            .get();
          const elemCheck = probe.prepare('SELECT COUNT(*) as c FROM elementos_quimicos').get();
          if (!tableCheck || !quizCheck || !elemCheck || elemCheck.c === 0) {
            needsSeed = true;
          }
        } catch {
          needsSeed = true;
        } finally {
          probe.close();
        }
      }

      if (needsSeed) {
        seedSqliteDatabase(SQLITE_DB_PATH);
      }

      const db = new DatabaseSync(SQLITE_DB_PATH);
      db.exec('PRAGMA foreign_keys = ON;');
      state.sqliteDb = db;
      return db;
    })().catch((err) => {
      state.sqliteInitPromise = null;
      throw err;
    });
  }

  const db = await state.sqliteInitPromise;
  return createSqliteExecutor(db, SQLITE_DB_PATH);
}

/**
 * Devuelve un ejecutor de base de datos listo para operar.
 * En Vercel o cuando exista DATABASE_URL/POSTGRES_URL utiliza PostgreSQL inicializado.
 */
export async function getDatabase() {
  const connStr = getPostgresConnectionString();

  if (connStr) {
    if (!state.pool || state.poolConnStr !== connStr) {
      if (state.pool) {
        try {
          await state.pool.end();
        } catch {}
      }
      state.poolConnStr = connStr;
      state.pool = new Pool({
        connectionString: connStr,
        ssl: resolveSslConfig(connStr),
        max: Number(process.env.DB_POOL_MAX || (process.env.VERCEL ? 5 : 10)),
        idleTimeoutMillis: Number(process.env.DB_IDLE_TIMEOUT_MS || 20000),
        connectionTimeoutMillis: Number(process.env.DB_CONNECT_TIMEOUT_MS || 10000)
      });
      state.pool.on('error', (err) => {
        console.error('[ScienceTIC PostgreSQL Pool Error]:', err.message);
      });
      state.bootstrapPromise = null;
    }

    if (!state.bootstrapPromise) {
      state.bootstrapPromise = ensurePostgresBootstrapped(state.pool).catch((err) => {
        state.bootstrapPromise = null;
        throw err;
      });
    }

    await state.bootstrapPromise;
    return createPgExecutor(state.pool, state.pool);
  }

  if (process.env.VERCEL) {
    const err = new Error(
      'Falta configurar DATABASE_URL o POSTGRES_URL en las Variables de Entorno de Vercel.'
    );
    err.code = 'POSTGRES_NOT_CONFIGURED';
    throw err;
  }

  return getSqliteExecutor();
}

export function getDbStatusInfo() {
  const connStr = getPostgresConnectionString();
  if (connStr) {
    return {
      engine: 'postgresql',
      mode: 'cloud_shared',
      serverless: Boolean(process.env.VERCEL)
    };
  }
  return {
    engine: process.env.VERCEL ? 'unconfigured' : 'sqlite_local',
    mode: process.env.VERCEL ? 'missing_database_url' : 'local_fallback',
    serverless: Boolean(process.env.VERCEL),
    sqlitePath: process.env.VERCEL ? null : SQLITE_DB_PATH
  };
}

export async function closeDatabase() {
  if (state.pool) {
    try {
      await state.pool.end();
    } catch {}
    state.pool = null;
    state.bootstrapPromise = null;
  }
  if (state.sqliteDb) {
    try {
      state.sqliteDb.close();
    } catch {}
    state.sqliteDb = null;
    state.sqliteInitPromise = null;
  }
}

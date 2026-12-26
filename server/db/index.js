require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { createClient } = require('@libsql/client');

let client = null;
let initPromise = null;

const isServerless = () => Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

function getDbConfig() {
  const rawUrl = (process.env.DATABASE_URL || '').trim();
  const authToken = (process.env.TURSO_AUTH_TOKEN || '').trim() || undefined;

  if (!rawUrl) {
    if (isServerless()) {
      const err = new Error(
        'DATABASE_URL is not configured on Vercel. Create a Turso/libSQL database, set DATABASE_URL and TURSO_AUTH_TOKEN in Vercel Environment Variables, then run `npm run db:setup`.'
      );
      err.status = 503;
      err.code = 'DB_NOT_CONFIGURED';
      throw err;
    }
    const resolved = path.resolve(process.cwd(), 'data/vsh.db');
    const dir = path.dirname(resolved);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return { url: `file:${resolved.replace(/\\/g, '/')}`, authToken: undefined };
  }

  if (rawUrl.startsWith('file:')) {
    if (isServerless()) {
      const err = new Error(
        'Local file SQLite (DATABASE_URL=file:...) is not persistent on Vercel serverless functions. Use a remote Turso/libSQL URL (libsql://...) in Vercel Environment Variables.'
      );
      err.status = 503;
      err.code = 'DB_NOT_PERSISTENT';
      throw err;
    }
    const filePart = rawUrl.slice(5);
    const resolved = path.isAbsolute(filePart)
      ? filePart
      : path.resolve(process.cwd(), filePart);
    const dir = path.dirname(resolved);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return { url: `file:${resolved.replace(/\\/g, '/')}`, authToken };
  }

  return { url: rawUrl, authToken };
}

function getDbStatus() {
  const rawUrl = (process.env.DATABASE_URL || '').trim();
  if (!rawUrl) {
    return {
      configured: !isServerless(),
      mode: isServerless() ? 'missing-turso-env' : 'local-sqlite-default',
      persistent: !isServerless(),
    };
  }
  const isRemote = rawUrl.startsWith('libsql://') || rawUrl.startsWith('https://') || rawUrl.startsWith('http://');
  return {
    configured: isRemote || !isServerless(),
    mode: isRemote ? 'turso-libsql' : 'local-sqlite',
    persistent: isRemote || !isServerless(),
  };
}

function getClient() {
  if (!client) {
    const cfg = getDbConfig();
    client = createClient(cfg);
  }
  return client;
}

async function query(sql, args = []) {
  const db = getClient();
  const res = await db.execute({ sql, args });
  return res.rows.map((row) => ({ ...row }));
}

async function queryOne(sql, args = []) {
  const rows = await query(sql, args);
  return rows[0] || null;
}

async function execute(sql, args = []) {
  const db = getClient();
  const res = await db.execute({ sql, args });
  return {
    rowsAffected: res.rowsAffected || 0,
    lastInsertRowid: res.lastInsertRowid != null ? Number(res.lastInsertRowid) : null,
  };
}

async function batch(statements) {
  const db = getClient();
  return db.batch(statements, 'write');
}

async function transaction(fn) {
  const db = getClient();
  const tx = await db.transaction('write');
  const wrapped = {
    query: async (sql, args = []) => {
      const r = await tx.execute({ sql, args });
      return r.rows.map((row) => ({ ...row }));
    },
    queryOne: async (sql, args = []) => {
      const r = await tx.execute({ sql, args });
      return r.rows[0] ? { ...r.rows[0] } : null;
    },
    execute: async (sql, args = []) => {
      const r = await tx.execute({ sql, args });
      return {
        rowsAffected: r.rowsAffected || 0,
        lastInsertRowid: r.lastInsertRowid != null ? Number(r.lastInsertRowid) : null,
      };
    },
  };
  try {
    const result = await fn(wrapped);
    await tx.commit();
    return result;
  } catch (err) {
    try { await tx.rollback(); } catch (_) {}
    throw err;
  }
}

async function ensureForeignKeys() {
  try {
    const db = getClient();
    await db.execute('PRAGMA foreign_keys = ON');
  } catch (err) {
    // Some serverless Turso/HTTP proxies reject standalone PRAGMA; queries remain safe.
    console.warn('[db] PRAGMA foreign_keys warning:', err.message);
  }
}

async function ensureDbReady() {
  if (!initPromise) {
    initPromise = (async () => {
      await ensureForeignKeys();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

module.exports = {
  getClient,
  getDbStatus,
  query,
  queryOne,
  execute,
  batch,
  transaction,
  ensureForeignKeys,
  ensureDbReady,
};

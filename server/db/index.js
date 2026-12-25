require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { createClient } = require('@libsql/client');

let client = null;
let initPromise = null;

function getDbConfig() {
  const url = process.env.DATABASE_URL || 'file:./data/vsh.db';
  const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

  if (url.startsWith('file:')) {
    const filePart = url.slice(5);
    const resolved = path.isAbsolute(filePart)
      ? filePart
      : path.resolve(process.cwd(), filePart);
    const dir = path.dirname(resolved);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return { url: `file:${resolved.replace(/\\/g, '/')}`, authToken };
  }
  return { url, authToken };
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
  const db = getClient();
  await db.execute('PRAGMA foreign_keys = ON');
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
  query,
  queryOne,
  execute,
  batch,
  transaction,
  ensureForeignKeys,
  ensureDbReady,
};

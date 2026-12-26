const { queryOne, execute } = require('../db');
const {
  generateOpaqueToken,
  signCookieValue,
  verifySignedCookie,
  getSessionSecret,
} = require('../utils/security');

const isProd = () => process.env.NODE_ENV === 'production';

// Use __Host- prefix in production HTTPS; plain names on local HTTP
const getUserCookieName = () => (isProd() ? '__Host-vsh_user' : 'vsh_user');
const getAdminCookieName = () => (isProd() ? '__Host-vsh_admin' : 'vsh_admin');

function getCookieOptions(maxAgeMs = 7 * 24 * 60 * 60 * 1000) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd(),
    path: '/',
    maxAge: maxAgeMs,
  };
}

async function createSession({ principalType, principalId, data = {}, ttlHours = 168 }) {
  const token = generateOpaqueToken(32);
  const expiresAt = new Date(Date.now() + ttlHours * 3600 * 1000).toISOString();
  await execute(
    `INSERT INTO sessions (id, principal_type, principal_id, data, expires_at)
     VALUES (?, ?, ?, ?, ?)`,
    [token, principalType, principalId, JSON.stringify(data), expiresAt]
  );
  // Best-effort opportunistic cleanup of expired sessions
  if (Math.random() < 0.05) {
    execute(`DELETE FROM sessions WHERE expires_at < ?`, [new Date().toISOString()]).catch(() => {});
  }
  return { token, expiresAt };
}

function setSessionCookie(res, cookieName, token, ttlHours = 168) {
  const signed = signCookieValue(token, getSessionSecret());
  res.cookie(cookieName, signed, getCookieOptions(ttlHours * 3600 * 1000));
}

function clearSessionCookie(res, cookieName) {
  res.clearCookie(cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd(),
    path: '/',
  });
}

async function readSession(req, cookieName, expectedType) {
  const raw = req.cookies?.[cookieName];
  if (!raw) return null;
  const token = verifySignedCookie(raw, getSessionSecret());
  if (!token) return null;
  const row = await queryOne(
    `SELECT id, principal_type, principal_id, data, expires_at
     FROM sessions WHERE id = ? AND principal_type = ?`,
    [token, expectedType]
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await execute(`DELETE FROM sessions WHERE id = ?`, [token]).catch(() => {});
    return null;
  }
  return row;
}

async function destroySession(req, cookieName, expectedType) {
  const raw = req.cookies?.[cookieName];
  if (!raw) return;
  const token = verifySignedCookie(raw, getSessionSecret());
  if (!token) return;
  await execute(`DELETE FROM sessions WHERE id = ? AND principal_type = ?`, [token, expectedType]).catch(() => {});
}

async function attachUser(req, _res, next) {
  try {
    const sess = await readSession(req, getUserCookieName(), 'user');
    if (!sess) {
      req.user = null;
      return next();
    }
    const user = await queryOne(
      `SELECT id, full_name, email, phone, address, status, avatar_url, created_at
       FROM users WHERE id = ?`,
      [sess.principal_id]
    );
    if (!user || user.status === 'suspended') {
      req.user = null;
      return next();
    }
    req.user = user;
    req.userSessionId = sess.id;
    next();
  } catch (err) {
    next(err);
  }
}

async function requireAuth(req, res, next) {
  try {
    if (!req.user) {
      await attachUser(req, res, () => {});
    }
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required. Please log in to continue.' });
    }
    next();
  } catch (err) {
    next(err);
  }
}

async function attachAdmin(req, _res, next) {
  try {
    const sess = await readSession(req, getAdminCookieName(), 'admin');
    if (!sess) {
      req.admin = null;
      return next();
    }
    const admin = await queryOne(
      `SELECT id, full_name, email, role, must_change_password, last_login_at, created_at
       FROM admins WHERE id = ?`,
      [sess.principal_id]
    );
    req.admin = admin || null;
    req.adminSessionId = sess.id;
    next();
  } catch (err) {
    next(err);
  }
}

async function requireAdmin(req, res, next) {
  try {
    if (req.admin === undefined) {
      await new Promise((resolve, reject) => {
        attachAdmin(req, res, (err) => (err ? reject(err) : resolve()));
      });
    }
    if (!req.admin) {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    // Enforce first-login password change gate on all admin APIs except auth/change-password/me/logout
    const allowedWhileMustChange = ['/me', '/change-password', '/logout'];
    if (req.admin.must_change_password && !allowedWhileMustChange.includes(req.path)) {
      return res.status(403).json({
        error: 'Password change required before accessing the admin portal.',
        code: 'PASSWORD_CHANGE_REQUIRED',
      });
    }
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Lightweight Origin/Referer CSRF defense for state-changing API calls.
 */
function csrfOriginCheck(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  const secFetchSite = req.get('sec-fetch-site');

  if (secFetchSite && secFetchSite === 'cross-site') {
    return res.status(403).json({ error: 'Cross-site request blocked for security.' });
  }

  if (origin) {
    const allowed = new Set(
      (process.env.ALLOWED_ORIGINS || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
    const proto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
    const host = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    if (host) {
      allowed.add(`${proto}://${host}`);
      allowed.add(`https://${host}`);
    }
    if (process.env.VERCEL_URL) allowed.add(`https://${process.env.VERCEL_URL.replace(/\/$/, '')}`);
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
      allowed.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/\/$/, '')}`);
    }
    if (process.env.RENDER_EXTERNAL_URL) {
      allowed.add(process.env.RENDER_EXTERNAL_URL.replace(/\/$/, ''));
    }
    if (process.env.SITE_URL) allowed.add(process.env.SITE_URL.replace(/\/$/, ''));
    if (!isProd()) {
      allowed.add('http://localhost:3000');
      allowed.add('http://127.0.0.1:3000');
    }
    if (!allowed.has(origin.replace(/\/$/, ''))) {
      return res.status(403).json({ error: 'Request origin not permitted.' });
    }
  }
  next();
}

module.exports = {
  getUserCookieName,
  getAdminCookieName,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  destroySession,
  attachUser,
  requireAuth,
  attachAdmin,
  requireAdmin,
  csrfOriginCheck,
};

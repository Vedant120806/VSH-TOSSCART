const express = require('express');
const rateLimit = require('express-rate-limit');
const { query, queryOne, execute } = require('../db');
const {
  hashPassword,
  verifyPassword,
  generateOpaqueToken,
  sha256Hex,
} = require('../utils/security');
const {
  registerSchema,
  loginSchema,
  addressSchema,
  passwordSchema,
  indianPhoneSchema,
  formatZodError,
} = require('../utils/validators');
const {
  getUserCookieName,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  destroySession,
  attachUser,
  requireAuth,
} = require('../middleware/auth');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 35,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

// POST /api/auth/register
router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    const { full_name, email, phone, address, password } = parsed.data;
    const existing = await queryOne('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await hashPassword(password);
    const result = await execute(
      `INSERT INTO users (full_name, email, phone, address, password_hash, status)
       VALUES (?, ?, ?, ?, ?, 'active')`,
      [full_name, email, phone, address, passwordHash]
    );
    const userId = result.lastInsertRowid;

    // Seed an initial cart, wishlist & default address
    await execute('INSERT OR IGNORE INTO carts (user_id) VALUES (?)', [userId]);
    await execute('INSERT OR IGNORE INTO wishlists (user_id) VALUES (?)', [userId]);
    const pinMatch = address.match(/\b(\d{6})\b/);
    await execute(
      `INSERT INTO addresses (user_id, label, recipient_name, phone, line1, city, state, postal_code, is_default)
       VALUES (?, 'Home', ?, ?, ?, 'India', 'India', ?, 1)`,
      [userId, full_name, phone, address.slice(0, 195), pinMatch ? pinMatch[1] : '560001']
    );

    const { token } = await createSession({ principalType: 'user', principalId: userId });
    setSessionCookie(res, getUserCookieName(), token);

    const user = await queryOne(
      'SELECT id, full_name, email, phone, address, status, created_at FROM users WHERE id = ?',
      [userId]
    );
    res.status(201).json({ user, message: 'Welcome to VSH! Your account has been created.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    const { email, password } = parsed.data;
    const user = await queryOne('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Your account has been suspended. Please contact VSH support.' });
    }
    const ok = await verifyPassword(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { token } = await createSession({ principalType: 'user', principalId: user.id });
    setSessionCookie(res, getUserCookieName(), token);

    res.json({
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        status: user.status,
        created_at: user.created_at,
      },
      message: 'Signed in successfully.',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res, next) => {
  try {
    await destroySession(req, getUserCookieName(), 'user');
    clearSessionCookie(res, getUserCookieName());
    res.setHeader('Clear-Site-Data', '"cache"');
    res.json({ message: 'Signed out successfully.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', attachUser, async (req, res, next) => {
  try {
    if (!req.user) {
      return res.json({ user: null, cartCount: 0, wishlistCount: 0 });
    }
    const cartRow = await queryOne(
      `SELECT COALESCE(SUM(ci.quantity), 0) AS cnt
       FROM carts c LEFT JOIN cart_items ci ON ci.cart_id = c.id
       WHERE c.user_id = ?`,
      [req.user.id]
    );
    const wishRow = await queryOne(
      `SELECT COUNT(wi.id) AS cnt
       FROM wishlists w LEFT JOIN wishlist_items wi ON wi.wishlist_id = w.id
       WHERE w.user_id = ?`,
      [req.user.id]
    );
    res.json({
      user: req.user,
      cartCount: Number(cartRow?.cnt || 0),
      wishlistCount: Number(wishRow?.cnt || 0),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', authLimiter, async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    const user = await queryOne('SELECT id, email FROM users WHERE email = ?', [email]);
    let devResetLink = null;
    if (user) {
      const rawToken = generateOpaqueToken(24);
      const tokenHash = sha256Hex(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      await execute(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)`,
        [user.id, tokenHash, expiresAt]
      );
      if (process.env.NODE_ENV !== 'production') {
        devResetLink = `/reset-password?token=${rawToken}`;
      }
      // Production note: Send email via SMTP / Resend / Postmark here using env config.
    }
    res.json({
      message: 'If an account matches that email, a password reset link has been generated (valid for 1 hour).',
      ...(devResetLink ? { devResetLink } : {}),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', authLimiter, async (req, res, next) => {
  try {
    const token = String(req.body?.token || '').trim();
    const password = String(req.body?.password || '');
    const confirm = String(req.body?.confirm_password || '');
    if (!token) return res.status(400).json({ error: 'Reset token is missing.' });
    const pwCheck = passwordSchema.safeParse(password);
    if (!pwCheck.success) return res.status(400).json({ error: formatZodError(pwCheck.error) });
    if (password !== confirm) return res.status(400).json({ error: 'Passwords do not match.' });

    const tokenHash = sha256Hex(token);
    const row = await queryOne(
      `SELECT * FROM password_reset_tokens WHERE token_hash = ? AND used = 0`,
      [tokenHash]
    );
    if (!row || new Date(row.expires_at).getTime() <= Date.now()) {
      return res.status(400).json({ error: 'This reset link is invalid or has expired.' });
    }
    const newHash = await hashPassword(password);
    await execute(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`, [newHash, row.user_id]);
    await execute(`UPDATE password_reset_tokens SET used = 1 WHERE id = ?`, [row.id]);
    await execute(`DELETE FROM sessions WHERE principal_type = 'user' AND principal_id = ?`, [row.user_id]);
    res.json({ message: 'Your password has been reset. Please log in with your new password.' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/profile
router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const fullName = String(req.body?.full_name || '').trim();
    const address = String(req.body?.address || '').trim();
    const phoneCheck = indianPhoneSchema.safeParse(String(req.body?.phone || ''));
    if (fullName.length < 2) return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    if (!phoneCheck.success) return res.status(400).json({ error: formatZodError(phoneCheck.error) });

    await execute(
      `UPDATE users SET full_name = ?, phone = ?, address = ?, updated_at = datetime('now') WHERE id = ?`,
      [fullName.slice(0, 100), phoneCheck.data, address.slice(0, 400), req.user.id]
    );
    const user = await queryOne(
      'SELECT id, full_name, email, phone, address, status, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ user, message: 'Profile updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/password
router.put('/password', requireAuth, async (req, res, next) => {
  try {
    const { current_password, new_password, confirm_password } = req.body || {};
    const pwCheck = passwordSchema.safeParse(String(new_password || ''));
    if (!pwCheck.success) return res.status(400).json({ error: formatZodError(pwCheck.error) });
    if (new_password !== confirm_password) return res.status(400).json({ error: 'Passwords do not match.' });

    const user = await queryOne('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    const ok = await verifyPassword(current_password, user?.password_hash);
    if (!ok) return res.status(400).json({ error: 'Current password is incorrect.' });

    const newHash = await hashPassword(new_password);
    await execute(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`, [newHash, req.user.id]);
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// Addresses CRUD
router.get('/addresses', requireAuth, async (req, res, next) => {
  try {
    const addresses = await query(
      `SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`,
      [req.user.id]
    );
    res.json({ addresses });
  } catch (err) {
    next(err);
  }
});

router.post('/addresses', requireAuth, async (req, res, next) => {
  try {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const d = parsed.data;
    if (d.is_default) {
      await execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }
    const existingCnt = (await queryOne('SELECT COUNT(*) AS cnt FROM addresses WHERE user_id = ?', [req.user.id]))?.cnt || 0;
    const isDefault = d.is_default || existingCnt === 0 ? 1 : 0;
    const r = await execute(
      `INSERT INTO addresses (user_id, label, recipient_name, phone, line1, line2, city, state, postal_code, country, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, d.label, d.recipient_name, d.phone, d.line1, d.line2 || '', d.city, d.state, d.postal_code, d.country || 'India', isDefault]
    );
    const address = await queryOne('SELECT * FROM addresses WHERE id = ?', [r.lastInsertRowid]);
    res.status(201).json({ address, message: 'Address saved.' });
  } catch (err) {
    next(err);
  }
});

router.put('/addresses/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id FROM addresses WHERE id = ? AND user_id = ?', [id, req.user.id]);
    if (!existing) return res.status(404).json({ error: 'Address not found.' });
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const d = parsed.data;
    if (d.is_default) {
      await execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }
    await execute(
      `UPDATE addresses SET label = ?, recipient_name = ?, phone = ?, line1 = ?, line2 = ?, city = ?, state = ?, postal_code = ?, is_default = ?, updated_at = datetime('now')
       WHERE id = ? AND user_id = ?`,
      [d.label, d.recipient_name, d.phone, d.line1, d.line2 || '', d.city, d.state, d.postal_code, d.is_default ? 1 : 0, id, req.user.id]
    );
    const address = await queryOne('SELECT * FROM addresses WHERE id = ?', [id]);
    res.json({ address, message: 'Address updated.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/addresses/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await execute('DELETE FROM addresses WHERE id = ? AND user_id = ?', [id, req.user.id]);
    res.json({ message: 'Address removed.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { ensureDbReady, getDbStatus } = require('./db');
const { csrfOriginCheck } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const catalogRoutes = require('./routes/catalog');
const shopRoutes = require('./routes/shop');
const adminRoutes = require('./routes/admin');
const { seoRouter, buildRouteSeo } = require('./routes/seo');

const app = express();
const PUBLIC_DIR = fs.existsSync(path.resolve(process.cwd(), 'public'))
  ? path.resolve(process.cwd(), 'public')
  : path.resolve(__dirname, '..', 'public');

// Trust Vercel / reverse proxy headers for secure cookies & rate limiting
app.set('trust proxy', 1);

// Security Headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://unpkg.com', 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
        connectSrc: ["'self'", 'https:'],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// Additional companion headers
app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=()');
  next();
});

// CORS (strict origin list)
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (process.env.NODE_ENV !== 'production') return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      if (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`) return cb(null, true);
      if (process.env.VERCEL_PROJECT_PRODUCTION_URL && origin === `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) return cb(null, true);
      if (process.env.RENDER_EXTERNAL_URL && origin === process.env.RENDER_EXTERNAL_URL.replace(/\/$/, '')) return cb(null, true);
      if (process.env.SITE_URL && origin === process.env.SITE_URL.replace(/\/$/, '')) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// Health endpoint (runs BEFORE DB guard so diagnostics work even if Turso env is missing)
app.get('/api/health', (_req, res) => {
  const db = getDbStatus();
  const ok = db.configured;
  res.status(ok ? 200 : 503).json({
    ok,
    service: 'VSH Marketplace API',
    env: process.env.NODE_ENV || 'development',
    platform: process.env.VERCEL ? 'vercel' : process.env.RENDER ? 'render' : 'node',
    vercel: Boolean(process.env.VERCEL),
    render: Boolean(process.env.RENDER),
    database: db,
    sessionSecretConfigured: Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16),
    timestamp: new Date().toISOString(),
  });
});

// Ensure DB pragma / readiness on cold start (serverless-safe)
app.use(async (req, _res, next) => {
  if (/\.(css|js|jpg|jpeg|png|webp|svg|ico|json|woff2?)$/i.test(req.path)) return next();
  try {
    await ensureDbReady();
    next();
  } catch (err) {
    next(err);
  }
});

// Global API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Please slow down and try again shortly.' },
});

// API Routes with CSRF Origin defense
app.use('/api', apiLimiter, csrfOriginCheck);
app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes);
app.use('/api', shopRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler for unknown API routes
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// SEO endpoints (/sitemap.xml, /robots.txt)
app.use('/', seoRouter);

// Static assets
app.use(
  express.static(PUBLIC_DIR, {
    index: false,
    maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
  })
);

// Admin Portal shell routes
const adminHtmlPath = path.join(PUBLIC_DIR, 'admin.html');
app.get(['/admin', '/admin/*'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(adminHtmlPath);
});

// Cache storefront template
let indexTemplateCache = null;
function getIndexTemplate() {
  if (process.env.NODE_ENV !== 'production' || !indexTemplateCache) {
    indexTemplateCache = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  }
  return indexTemplateCache;
}

// Known SPA storefront routes
const KNOWN_STORE_PATTERNS = [
  /^\/$/,
  /^\/products\/?$/,
  /^\/product\/[^/]+\/?$/,
  /^\/categories\/?$/,
  /^\/category\/[^/]+\/?$/,
  /^\/search\/?$/,
  /^\/cart\/?$/,
  /^\/wishlist\/?$/,
  /^\/checkout\/?$/,
  /^\/login\/?$/,
  /^\/register\/?$/,
  /^\/forgot-password\/?$/,
  /^\/reset-password\/?$/,
  /^\/profile\/?$/,
  /^\/orders\/?$/,
  /^\/order\/[^/]+\/?$/,
  /^\/about\/?$/,
  /^\/contact\/?$/,
  /^\/faqs\/?$/,
  /^\/privacy\/?$/,
  /^\/terms\/?$/,
  /^\/returns\/?$/,
  /^\/shipping\/?$/,
  /^\/blog\/?$/,
  /^\/blog\/[^/]+\/?$/,
  /^\/compare\/?$/,
  /^\/404\/?$/,
];

// Serve Storefront HTML with per-route SSR SEO & JSON-LD injection
app.get('*', async (req, res, next) => {
  try {
    const isKnown = KNOWN_STORE_PATTERNS.some((re) => re.test(req.path));
    const { metaHtml, statusCode } = await buildRouteSeo(req);
    const tpl = getIndexTemplate();
    const html = tpl.replace(/<!--SSR_SEO_HEAD_START-->[\s\S]*?<!--SSR_SEO_HEAD_END-->/, metaHtml);
    res.status(isKnown ? statusCode : 404).type('html').send(html);
  } catch (err) {
    next(err);
  }
});

// Central error handler (never leaks stack traces in production)
app.use((err, _req, res, _next) => {
  console.error('[server error]', err);
  const status = err.status || 500;
  const safeConfigCodes = new Set(['DB_NOT_CONFIGURED', 'DB_NOT_PERSISTENT']);
  const exposeMessage = process.env.NODE_ENV !== 'production' || status < 500 || safeConfigCodes.has(err.code);
  res.status(status).json({
    error: exposeMessage ? err.message || 'Server error.' : 'An unexpected server error occurred.',
    ...(safeConfigCodes.has(err.code) ? { code: err.code } : {}),
  });
});

module.exports = app;

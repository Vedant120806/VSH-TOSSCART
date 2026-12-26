require('dotenv').config();
const crypto = require('crypto');
const app = require('./app');
const { queryOne } = require('./db');
const { migrate } = require('./db/migrate');
const { seed } = require('./db/seed');

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

async function ensureInitialData() {
  await migrate();
  const catRow = await queryOne('SELECT COUNT(*) AS cnt FROM categories');
  const prodRow = await queryOne('SELECT COUNT(*) AS cnt FROM products');
  if (Number(catRow?.cnt || 0) === 0 || Number(prodRow?.cnt || 0) === 0) {
    console.log('[startup] Empty database detected — running automatic initial seed...');
    if (process.env.NODE_ENV === 'production' && !process.env.ADMIN_PASSWORD) {
      const tempPassword = `Vsh#${crypto.randomBytes(6).toString('base64url')}9`;
      process.env.ADMIN_PASSWORD = tempPassword;
      console.warn(
        `[startup] ADMIN_PASSWORD was not set in env. Generated a one-time initial admin password (change immediately on first login): ${tempPassword}`
      );
    }
    await seed();
  }
}

async function start() {
  await ensureInitialData();
  app.listen(PORT, HOST, () => {
    const publicUrl = process.env.RENDER_EXTERNAL_URL || process.env.SITE_URL || `http://localhost:${PORT}`;
    console.log(`\n  ✦ VSH Futuristic E-Commerce Marketplace`);
    console.log(`  → Storefront : ${publicUrl}`);
    console.log(`  → Admin Panel: ${publicUrl}/admin`);
    console.log(`  → API Health : ${publicUrl}/api/health\n`);
  });
}

start().catch((err) => {
  console.error('[startup failed]', err);
  process.exit(1);
});

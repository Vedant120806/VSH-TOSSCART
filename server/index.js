require('dotenv').config();
const app = require('./app');
const { migrate } = require('./db/migrate');

const PORT = Number(process.env.PORT || 3000);

async function start() {
  await migrate();
  app.listen(PORT, () => {
    console.log(`\n  ✦ VSH Futuristic E-Commerce Marketplace`);
    console.log(`  → Storefront : http://localhost:${PORT}`);
    console.log(`  → Admin Panel: http://localhost:${PORT}/admin`);
    console.log(`  → API Health : http://localhost:${PORT}/api/health\n`);
  });
}

start().catch((err) => {
  console.error('[startup failed]', err);
  process.exit(1);
});

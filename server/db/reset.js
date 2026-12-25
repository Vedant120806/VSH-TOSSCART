require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getClient } = require('./index');
const { migrate } = require('./migrate');
const { seed } = require('./seed');

const DROP_TABLES = [
  'contact_messages',
  'search_queries',
  'website_settings',
  'newsletter_subscribers',
  'homepage_banners',
  'inventory_logs',
  'blogs',
  'blog_categories',
  'reviews',
  'discounts',
  'coupons',
  'payments',
  'order_items',
  'orders',
  'wishlist_items',
  'wishlists',
  'cart_items',
  'carts',
  'product_specifications',
  'product_images',
  'products',
  'categories',
  'addresses',
  'password_reset_tokens',
  'sessions',
  'admins',
  'users',
];

async function reset() {
  const url = process.env.DATABASE_URL || 'file:./data/vsh.db';
  if (url.startsWith('file:')) {
    const filePart = url.slice(5);
    const resolved = path.isAbsolute(filePart) ? filePart : path.resolve(process.cwd(), filePart);
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
      console.log(`[reset] Removed local SQLite file: ${resolved}`);
    }
    ['-wal', '-shm', '-journal'].forEach((suffix) => {
      if (fs.existsSync(resolved + suffix)) fs.unlinkSync(resolved + suffix);
    });
  } else {
    const db = getClient();
    await db.execute('PRAGMA foreign_keys = OFF');
    for (const tbl of DROP_TABLES) {
      await db.execute(`DROP TABLE IF EXISTS ${tbl}`);
    }
    await db.execute('PRAGMA foreign_keys = ON');
    console.log('[reset] Dropped all tables on remote libSQL database.');
  }

  await migrate();
  await seed();
  console.log('[reset] Database reset, migrated, and seeded cleanly.');
}

if (require.main === module) {
  reset()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[reset] Error:', err);
      process.exit(1);
    });
}

module.exports = { reset };

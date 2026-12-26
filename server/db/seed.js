require('dotenv').config();
const { queryOne, query, execute, batch } = require('./index');
const { migrate } = require('./migrate');
const { hashPassword, formatOrderNumber } = require('../utils/security');
const {
  CATEGORIES,
  BLOG_CATEGORIES,
  BLOGS,
  BANNERS,
  COUPONS,
  DISCOUNTS,
  DEFAULT_SETTINGS,
  generateProducts,
} = require('./seed-data');

async function seed() {
  await migrate();

  // 1. Seed default Admin (env-overridable, forced password change on first login!)
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@gmail.com').toLowerCase();
  const adminPass = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'Admin@123');
  if (!adminPass) {
    throw new Error('ADMIN_PASSWORD must be explicitly set via environment variable when seeding in production.');
  }
  const adminName = process.env.ADMIN_NAME || 'VSH Super Admin';
  const existingAdmin = await queryOne('SELECT id FROM admins WHERE email = ?', [adminEmail]);
  let adminId = existingAdmin?.id;
  if (!adminId) {
    const hash = await hashPassword(adminPass);
    const res = await execute(
      `INSERT INTO admins (full_name, email, password_hash, role, must_change_password)
       VALUES (?, ?, ?, 'super_admin', 1)`,
      [adminName, adminEmail, hash]
    );
    adminId = res.lastInsertRowid;
    console.log(`[seed] Created default admin: ${adminEmail} (must_change_password = 1)`);
  } else {
    console.log(`[seed] Admin already exists: ${adminEmail}`);
  }

  // 2. Seed sample customers (idempotent)
  const sampleCustomers = [
    { full_name: 'Aarav Mehta', email: 'aarav.mehta@example.in', phone: '9876543210', address: '42 Indiranagar 12th Main, Bengaluru, Karnataka 560038' },
    { full_name: 'Diya Sharma', email: 'diya.sharma@example.in', phone: '9820123456', address: '18 Bandra West, Pali Hill, Mumbai, Maharashtra 400050' },
    { full_name: 'Rohan Kulkarni', email: 'rohan.k@example.in', phone: '9765432109', address: '7 Koregaon Park Lane 5, Pune, Maharashtra 411001' },
    { full_name: 'Ananya Nair', email: 'ananya.nair@example.in', phone: '9845012345', address: '29 Panampilly Nagar, Kochi, Kerala 682036' },
    { full_name: 'Kabir Verma', email: 'kabir.verma@example.in', phone: '9811223344', address: '114 Greater Kailash II, New Delhi 110048' },
  ];
  const customerPassHash = await hashPassword('Customer@123');
  const customerIds = [];
  for (const c of sampleCustomers) {
    let row = await queryOne('SELECT id FROM users WHERE email = ?', [c.email]);
    if (!row) {
      const r = await execute(
        'INSERT INTO users (full_name, email, phone, address, password_hash, status) VALUES (?, ?, ?, ?, ?, ?)',
        [c.full_name, c.email, c.phone, c.address, customerPassHash, 'active']
      );
      customerIds.push({ id: r.lastInsertRowid, ...c });
      await execute(
        `INSERT INTO addresses (user_id, label, recipient_name, phone, line1, city, state, postal_code, is_default)
         VALUES (?, 'Home', ?, ?, ?, ?, ?, ?, 1)`,
        [
          r.lastInsertRowid,
          c.full_name,
          c.phone,
          c.address.split(',')[0],
          c.address.includes('Bengaluru') ? 'Bengaluru' : c.address.includes('Mumbai') ? 'Mumbai' : c.address.includes('Pune') ? 'Pune' : c.address.includes('Kochi') ? 'Kochi' : 'New Delhi',
          c.address.includes('Karnataka') ? 'Karnataka' : c.address.includes('Maharashtra') ? 'Maharashtra' : c.address.includes('Kerala') ? 'Kerala' : 'Delhi',
          (c.address.match(/\d{6}/) || ['560038'])[0],
        ]
      );
    } else {
      customerIds.push({ id: row.id, ...c });
    }
  }

  // 3. Seed Categories
  const categoryMap = new Map();
  for (let i = 0; i < CATEGORIES.length; i++) {
    const cat = CATEGORIES[i];
    let row = await queryOne('SELECT id FROM categories WHERE slug = ?', [cat.slug]);
    if (!row) {
      const res = await execute(
        `INSERT INTO categories (name, slug, description, image_url, icon, display_order, is_featured, seo_title, seo_description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          cat.name,
          cat.slug,
          cat.description,
          cat.image_url,
          cat.icon,
          i + 1,
          cat.is_featured,
          `${cat.name} — Shop Online in India | VSH`,
          cat.description,
        ]
      );
      categoryMap.set(cat.slug, res.lastInsertRowid);
    } else {
      categoryMap.set(cat.slug, row.id);
    }
  }
  console.log(`[seed] Categories ready: ${categoryMap.size}`);

  // 4. Seed 323+ Products
  const existingProductsCount = (await queryOne('SELECT COUNT(*) AS cnt FROM products'))?.cnt || 0;
  if (existingProductsCount === 0) {
    const products = generateProducts();
    for (const p of products) {
      const categoryId = categoryMap.get(p.category_slug);
      const res = await execute(
        `INSERT INTO products (
          name, slug, category_id, brand, short_description, description,
          original_price, selling_price, discount_percentage, stock_quantity, sku,
          rating_avg, rating_count, is_featured, is_bestseller, is_new_arrival, is_flash_sale,
          is_active, sales_count, seo_title, seo_description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        [
          p.name, p.slug, categoryId, p.brand, p.short_description, p.description,
          p.original_price, p.selling_price, p.discount_percentage, p.stock_quantity, p.sku,
          p.rating_avg, p.rating_count, p.is_featured, p.is_bestseller, p.is_new_arrival, p.is_flash_sale,
          p.sales_count, p.seo_title, p.seo_description,
        ]
      );
      const productId = res.lastInsertRowid;

      const childStatements = [];
      for (let imgIdx = 0; imgIdx < p.images.length; imgIdx++) {
        const img = p.images[imgIdx];
        childStatements.push({
          sql: `INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary) VALUES (?, ?, ?, ?, ?)`,
          args: [productId, img.url, img.alt, imgIdx, img.is_primary],
        });
      }

      for (let sIdx = 0; sIdx < p.specs.length; sIdx++) {
        const sp = p.specs[sIdx];
        childStatements.push({
          sql: `INSERT INTO product_specifications (product_id, spec_key, spec_value, sort_order) VALUES (?, ?, ?, ?)`,
          args: [productId, sp.spec_key, sp.spec_value, sIdx],
        });
      }

      for (const rev of p.reviews) {
        childStatements.push({
          sql: `INSERT INTO reviews (product_id, user_id, reviewer_name, rating, title, comment, is_verified_purchase, is_approved) VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
          args: [productId, customerIds[0]?.id || null, rev.reviewer_name, rev.rating, rev.title, rev.comment, rev.is_verified_purchase],
        });
      }

      childStatements.push({
        sql: `INSERT INTO inventory_logs (product_id, change_amount, previous_stock, new_stock, reason, admin_id) VALUES (?, ?, 0, ?, 'Initial catalog seed', ?)`,
        args: [productId, p.stock_quantity, p.stock_quantity, adminId],
      });

      await batch(childStatements);
    }
    console.log(`[seed] Seeded ${products.length} products with images, specs, reviews & inventory logs.`);
  } else {
    console.log(`[seed] Products already present (${existingProductsCount}). Skipping product insert.`);
  }

  // 5. Seed Blog Categories & 3 Original Technical Blogs
  const blogCatMap = new Map();
  for (const bc of BLOG_CATEGORIES) {
    let row = await queryOne('SELECT id FROM blog_categories WHERE slug = ?', [bc.slug]);
    if (!row) {
      const r = await execute(
        'INSERT INTO blog_categories (name, slug, description) VALUES (?, ?, ?)',
        [bc.name, bc.slug, bc.description]
      );
      blogCatMap.set(bc.slug, r.lastInsertRowid);
    } else {
      blogCatMap.set(bc.slug, row.id);
    }
  }
  for (let i = 0; i < BLOGS.length; i++) {
    const b = BLOGS[i];
    const exists = await queryOne('SELECT id FROM blogs WHERE slug = ?', [b.slug]);
    if (!exists) {
      const publishedDate = new Date(Date.now() - (i * 5 + 1) * 86400 * 1000).toISOString();
      await execute(
        `INSERT INTO blogs (
          title, slug, excerpt, content_html, toc_json, featured_image,
          author_name, author_role, reading_time_min, blog_category_id, tags,
          status, views_count, seo_title, seo_description, published_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?)`,
        [
          b.title, b.slug, b.excerpt, b.content_html, b.toc_json, b.featured_image,
          b.author_name, b.author_role, b.reading_time_min, blogCatMap.get(b.category_slug) || null, b.tags,
          340 + (3 - i) * 185, b.seo_title, b.seo_description, publishedDate,
        ]
      );
    }
  }
  console.log(`[seed] Seeded ${BLOGS.length} original technical blog articles.`);

  // 6. Seed Banners
  const existingBanners = (await queryOne('SELECT COUNT(*) AS cnt FROM homepage_banners'))?.cnt || 0;
  if (existingBanners === 0) {
    for (const b of BANNERS) {
      await execute(
        `INSERT INTO homepage_banners (
          title, subtitle, badge_text, cta_label, cta_link, secondary_cta_label, secondary_cta_link,
          image_url, theme, sort_order, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          b.title, b.subtitle, b.badge_text, b.cta_label, b.cta_link,
          b.secondary_cta_label, b.secondary_cta_link, b.image_url, b.theme, b.sort_order, b.is_active,
        ]
      );
    }
    console.log(`[seed] Seeded ${BANNERS.length} homepage banners.`);
  }

  // 7. Seed Coupons
  for (const c of COUPONS) {
    const exists = await queryOne('SELECT id FROM coupons WHERE code = ?', [c.code]);
    if (!exists) {
      const expires = new Date(Date.now() + 120 * 86400 * 1000).toISOString();
      await execute(
        `INSERT INTO coupons (code, description, discount_type, discount_value, min_order_value, max_discount, usage_limit, used_count, starts_at, expires_at, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, 1)`,
        [c.code, c.description, c.discount_type, c.discount_value, c.min_order_value, c.max_discount, c.usage_limit, Math.floor(Math.random() * 18), expires]
      );
    }
  }

  // 8. Seed Discounts
  const existingDiscounts = (await queryOne('SELECT COUNT(*) AS cnt FROM discounts'))?.cnt || 0;
  if (existingDiscounts === 0) {
    for (const d of DISCOUNTS) {
      const ends = new Date(Date.now() + 45 * 86400 * 1000).toISOString();
      await execute(
        `INSERT INTO discounts (title, description, discount_type, discount_value, min_purchase, max_discount, category_id, starts_at, ends_at, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, 1)`,
        [d.title, d.description, d.discount_type, d.discount_value, d.min_purchase, d.max_discount, categoryMap.get(d.category_slug) || null, ends]
      );
    }
  }

  // 9. Seed Historical Orders (for real DB-backed analytics in Admin Dashboard!)
  const existingOrders = (await queryOne('SELECT COUNT(*) AS cnt FROM orders'))?.cnt || 0;
  if (existingOrders === 0 && customerIds.length > 0) {
    const featuredProducts = await query(
      `SELECT p.id, p.name, p.sku, p.selling_price, p.original_price,
              (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
       FROM products p WHERE p.is_active = 1 ORDER BY p.sales_count DESC LIMIT 24`
    );
    const statuses = [
      'Delivered', 'Delivered', 'Delivered', 'Delivered', 'Delivered',
      'Delivered', 'Delivered', 'Delivered', 'Shipped', 'Out for Delivery',
      'Processing', 'Confirmed', 'Pending', 'Pending', 'Delivered',
      'Shipped', 'Delivered', 'Cancelled',
    ];
    for (let i = 0; i < statuses.length; i++) {
      const cust = customerIds[i % customerIds.length];
      const p1 = featuredProducts[i % featuredProducts.length];
      const p2 = featuredProducts[(i + 5) % featuredProducts.length];
      const qty1 = (i % 2) + 1;
      const items = [
        { p: p1, qty: qty1 },
        ...(i % 3 === 0 ? [{ p: p2, qty: 1 }] : []),
      ];
      const subtotal = items.reduce((acc, it) => acc + it.p.selling_price * it.qty, 0);
      const shipping = subtotal >= 999 ? 0 : 79;
      const discount = i % 4 === 0 ? Math.min(500, Math.round(subtotal * 0.08)) : 0;
      const total = subtotal + shipping - discount;
      const status = statuses[i];
      const payStatus = status === 'Delivered' ? 'paid' : status === 'Cancelled' ? 'refunded' : 'pending';
      // Spread across last 5 months
      const daysAgo = Math.floor((i / statuses.length) * 150) + (i % 7);
      const createdAt = new Date(Date.now() - daysAgo * 86400 * 1000).toISOString().replace('T', ' ').slice(0, 19);
      const orderNum = `VSH-26${String(1000 + i * 37)}`;

      const orderRes = await execute(
        `INSERT INTO orders (
          order_number, user_id, shipping_address_snapshot, subtotal, shipping_charge,
          discount_amount, coupon_code, total_amount, payment_method, payment_status,
          order_status, tracking_number, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'COD', ?, ?, ?, ?, ?)`,
        [
          orderNum,
          cust.id,
          JSON.stringify({ recipient_name: cust.full_name, phone: cust.phone, line1: cust.address }),
          subtotal, shipping, discount, discount > 0 ? 'VSHWELCOME' : null, total,
          payStatus, status,
          status !== 'Pending' && status !== 'Cancelled' ? `TRK${780000 + i * 191}` : null,
          createdAt, createdAt,
        ]
      );

      for (const it of items) {
        await execute(
          `INSERT INTO order_items (order_id, product_id, product_name, product_sku, product_image, unit_price, original_price, quantity, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [orderRes.lastInsertRowid, it.p.id, it.p.name, it.p.sku, it.p.image_url, it.p.selling_price, it.p.original_price, it.qty, it.p.selling_price * it.qty]
        );
      }

      await execute(
        `INSERT INTO payments (order_id, provider, amount, currency, status, created_at, updated_at)
         VALUES (?, 'COD', ?, 'INR', ?, ?, ?)`,
        [orderRes.lastInsertRowid, total, payStatus === 'paid' ? 'captured' : payStatus === 'refunded' ? 'refunded' : 'pending', createdAt, createdAt]
      );
    }
    console.log(`[seed] Seeded ${statuses.length} historical orders for live analytics.`);
  }

  // 10. Seed Website Settings
  for (const s of DEFAULT_SETTINGS) {
    await execute(
      `INSERT OR IGNORE INTO website_settings (setting_key, setting_value, group_name) VALUES (?, ?, ?)`,
      [s.key, s.value, s.group]
    );
  }

  // 11. Seed Newsletter subscribers & popular searches
  const subEmails = ['aarav.mehta@example.in', 'diya.sharma@example.in', 'tech.reader@example.in'];
  for (const e of subEmails) {
    await execute('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)', [e]);
  }
  const existingQueries = (await queryOne('SELECT COUNT(*) AS cnt FROM search_queries'))?.cnt || 0;
  if (existingQueries === 0) {
    for (const q of ['AMOLED 5G Phone', 'ANC Headphones', 'Mechanical Keyboard', 'OLED Laptop', 'Smartwatch', 'Standing Desk', 'Air Fryer', 'Minimalist Sneakers']) {
      await execute('INSERT INTO search_queries (query, results_count) VALUES (?, ?)', [q, 12]);
    }
  }

  console.log('[seed] All VSH seed data is ready!');
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[seed] Error:', err);
      process.exit(1);
    });
}

module.exports = { seed };

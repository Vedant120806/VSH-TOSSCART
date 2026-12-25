const express = require('express');
const rateLimit = require('express-rate-limit');
const { query, queryOne, execute, transaction } = require('../db');
const {
  hashPassword,
  verifyPassword,
  slugify,
  sanitizeImageUrl,
} = require('../utils/security');
const {
  loginSchema,
  passwordSchema,
  productWriteSchema,
  categoryWriteSchema,
  couponWriteSchema,
  discountWriteSchema,
  blogWriteSchema,
  ORDER_STATUSES,
  formatZodError,
} = require('../utils/validators');
const { uploadImageDataUrl } = require('../utils/storage');
const {
  getAdminCookieName,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  destroySession,
  requireAdmin,
} = require('../middleware/auth');

const router = express.Router();

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many admin login attempts. Please wait 15 minutes.' },
});

// ---------- ADMIN AUTH ----------
router.post('/login', adminLoginLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const { email, password } = parsed.data;

    const admin = await queryOne('SELECT * FROM admins WHERE email = ?', [email]);
    if (!admin) return res.status(401).json({ error: 'Invalid administrator credentials.' });

    const ok = await verifyPassword(password, admin.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid administrator credentials.' });

    await execute(`UPDATE admins SET last_login_at = datetime('now') WHERE id = ?`, [admin.id]);
    const { token } = await createSession({ principalType: 'admin', principalId: admin.id, ttlHours: 24 });
    setSessionCookie(res, getAdminCookieName(), token, 24);

    res.json({
      admin: {
        id: admin.id,
        full_name: admin.full_name,
        email: admin.email,
        role: admin.role,
        must_change_password: Boolean(admin.must_change_password),
      },
      message: admin.must_change_password
        ? 'Login successful. Please set a new password before continuing.'
        : 'Welcome back to VSH Admin Console.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    await destroySession(req, getAdminCookieName(), 'admin');
    clearSessionCookie(res, getAdminCookieName());
    res.setHeader('Clear-Site-Data', '"cache"');
    res.json({ message: 'Signed out of Admin Console.' });
  } catch (err) {
    next(err);
  }
});

// All routes below require valid server-side Admin session!
router.use(requireAdmin);

router.get('/me', async (req, res) => {
  res.json({
    admin: {
      ...req.admin,
      must_change_password: Boolean(req.admin.must_change_password),
    },
  });
});

router.post('/change-password', async (req, res, next) => {
  try {
    const { current_password, new_password, confirm_password } = req.body || {};
    const pwCheck = passwordSchema.safeParse(String(new_password || ''));
    if (!pwCheck.success) return res.status(400).json({ error: formatZodError(pwCheck.error) });
    if (new_password !== confirm_password) return res.status(400).json({ error: 'Passwords do not match.' });

    const admin = await queryOne('SELECT password_hash FROM admins WHERE id = ?', [req.admin.id]);
    const ok = await verifyPassword(current_password, admin?.password_hash);
    if (!ok) return res.status(400).json({ error: 'Current password is incorrect.' });
    if (current_password === new_password) {
      return res.status(400).json({ error: 'New password must be different from your current password.' });
    }

    const newHash = await hashPassword(new_password);
    await execute(
      `UPDATE admins SET password_hash = ?, must_change_password = 0, updated_at = datetime('now') WHERE id = ?`,
      [newHash, req.admin.id]
    );
    res.json({ message: 'Admin password updated successfully. Full portal access unlocked.' });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', async (req, res, next) => {
  try {
    const fullName = String(req.body?.full_name || '').trim();
    if (fullName.length < 2) return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    await execute(`UPDATE admins SET full_name = ?, updated_at = datetime('now') WHERE id = ?`, [fullName.slice(0, 100), req.admin.id]);
    const admin = await queryOne('SELECT id, full_name, email, role, must_change_password, last_login_at, created_at FROM admins WHERE id = ?', [req.admin.id]);
    res.json({ admin, message: 'Admin profile updated.' });
  } catch (err) {
    next(err);
  }
});

// ---------- IMAGE UPLOAD ----------
router.post('/uploads', async (req, res, next) => {
  try {
    const result = await uploadImageDataUrl({
      dataUrl: req.body?.dataUrl,
      filename: req.body?.filename || 'image.png',
      folder: req.body?.folder || 'vsh',
    });
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- DASHBOARD ANALYTICS (100% REAL DB QUERIES) ----------
router.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      revRow,
      orderStats,
      customerCount,
      productStats,
      lowStockList,
      recentOrders,
      bestsellers,
      monthlyRevenue,
      categorySales,
    ] = await Promise.all([
      queryOne(`SELECT COALESCE(SUM(total_amount), 0) AS total_revenue FROM orders WHERE order_status NOT IN ('Cancelled', 'Returned')`),
      queryOne(`
        SELECT COUNT(*) AS total_orders,
               SUM(CASE WHEN order_status = 'Pending' THEN 1 ELSE 0 END) AS pending_orders,
               SUM(CASE WHEN order_status = 'Delivered' THEN 1 ELSE 0 END) AS delivered_orders,
               SUM(CASE WHEN order_status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_orders
        FROM orders
      `),
      queryOne(`SELECT COUNT(*) AS total_customers FROM users`),
      queryOne(`
        SELECT COUNT(*) AS total_products,
               SUM(CASE WHEN stock_quantity > 0 AND stock_quantity <= 5 THEN 1 ELSE 0 END) AS low_stock,
               SUM(CASE WHEN stock_quantity = 0 THEN 1 ELSE 0 END) AS out_of_stock
        FROM products
      `),
      query(`
        SELECT p.id, p.name, p.sku, p.stock_quantity, p.selling_price, c.name AS category_name
        FROM products p JOIN categories c ON c.id = p.category_id
        WHERE p.stock_quantity <= 5 ORDER BY p.stock_quantity ASC, p.sales_count DESC LIMIT 10
      `),
      query(`
        SELECT o.id, o.order_number, o.total_amount, o.order_status, o.payment_status, o.payment_method, o.created_at, u.full_name AS customer_name
        FROM orders o JOIN users u ON u.id = o.user_id
        ORDER BY o.created_at DESC, o.id DESC LIMIT 10
      `),
      query(`
        SELECT p.id, p.name, p.sku, p.brand, p.selling_price, p.sales_count, p.stock_quantity,
               (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
        FROM products p ORDER BY p.sales_count DESC LIMIT 6
      `),
      query(`
        SELECT strftime('%Y-%m', created_at) AS month,
               COUNT(*) AS orders,
               ROUND(SUM(total_amount), 0) AS revenue
        FROM orders WHERE order_status NOT IN ('Cancelled', 'Returned')
        GROUP BY month ORDER BY month ASC LIMIT 12
      `),
      query(`
        SELECT c.name AS category, COUNT(p.id) AS product_count, SUM(p.sales_count) AS units_sold,
               ROUND(COALESCE(SUM(oi.line_total), 0), 0) AS order_revenue
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id
        LEFT JOIN order_items oi ON oi.product_id = p.id
        GROUP BY c.id ORDER BY units_sold DESC LIMIT 8
      `),
    ]);

    res.json({
      kpis: {
        totalRevenue: Number(revRow?.total_revenue || 0),
        totalOrders: Number(orderStats?.total_orders || 0),
        pendingOrders: Number(orderStats?.pending_orders || 0),
        deliveredOrders: Number(orderStats?.delivered_orders || 0),
        totalCustomers: Number(customerCount?.total_customers || 0),
        totalProducts: Number(productStats?.total_products || 0),
        lowStockCount: Number(productStats?.low_stock || 0),
        outOfStockCount: Number(productStats?.out_of_stock || 0),
      },
      lowStockList,
      recentOrders,
      bestsellers,
      monthlyRevenue,
      categorySales,
    });
  } catch (err) {
    next(err);
  }
});

// ---------- PRODUCTS CRUD ----------
router.get('/products', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const category = String(req.query.category || '').trim();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const offset = (page - 1) * limit;

    const where = ['1=1'];
    const args = [];
    if (q) {
      where.push('(p.name LIKE ? OR p.sku LIKE ? OR p.brand LIKE ?)');
      args.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (category) {
      where.push('c.id = ?');
      args.push(Number(category));
    }
    const whereSql = where.join(' AND ');
    const total = Number((await queryOne(`SELECT COUNT(*) AS cnt FROM products p JOIN categories c ON c.id = p.category_id WHERE ${whereSql}`, args))?.cnt || 0);
    const items = await query(
      `SELECT p.*, c.name AS category_name,
              (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE ${whereSql} ORDER BY p.id DESC LIMIT ? OFFSET ?`,
      [...args, limit, offset]
    );
    res.json({ items, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const product = await queryOne('SELECT * FROM products WHERE id = ?', [id]);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    const images = await query('SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC', [id]);
    const specifications = await query('SELECT spec_key, spec_value FROM product_specifications WHERE product_id = ? ORDER BY sort_order ASC', [id]);
    res.json({ product: { ...product, images, specifications } });
  } catch (err) {
    next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const parsed = productWriteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const d = parsed.data;
    const slug = slugify(d.slug || d.name) + '-' + Date.now().toString(36).slice(-4);
    const discountPct = d.original_price > 0
      ? Math.max(0, Math.round(((d.original_price - d.selling_price) / d.original_price) * 100))
      : 0;

    const productId = await transaction(async (tx) => {
      const r = await tx.execute(
        `INSERT INTO products (
          name, slug, category_id, brand, short_description, description,
          original_price, selling_price, discount_percentage, stock_quantity, sku,
          is_featured, is_bestseller, is_new_arrival, is_flash_sale, is_active,
          seo_title, seo_description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          d.name, slug, d.category_id, d.brand, d.short_description || d.description.slice(0, 160), d.description,
          d.original_price, d.selling_price, discountPct, d.stock_quantity, d.sku.toUpperCase(),
          d.is_featured ? 1 : 0, d.is_bestseller ? 1 : 0, d.is_new_arrival ? 1 : 0, d.is_flash_sale ? 1 : 0, d.is_active ? 1 : 0,
          d.seo_title || `${d.name} | VSH`, d.seo_description || d.short_description || d.description.slice(0, 155),
        ]
      );
      const pid = r.lastInsertRowid;
      const imgs = (d.images || []).map(sanitizeImageUrl).filter(Boolean);
      for (let i = 0; i < imgs.length; i++) {
        await tx.execute(
          `INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary) VALUES (?, ?, ?, ?, ?)`,
          [pid, imgs[i], d.name, i, i === 0 ? 1 : 0]
        );
      }
      const specs = d.specifications || [];
      for (let i = 0; i < specs.length; i++) {
        await tx.execute(
          `INSERT INTO product_specifications (product_id, spec_key, spec_value, sort_order) VALUES (?, ?, ?, ?)`,
          [pid, specs[i].spec_key, specs[i].spec_value, i]
        );
      }
      await tx.execute(
        `INSERT INTO inventory_logs (product_id, change_amount, previous_stock, new_stock, reason, admin_id)
         VALUES (?, ?, 0, ?, 'Product created by admin', ?)`,
        [pid, d.stock_quantity, d.stock_quantity, req.admin.id]
      );
      return pid;
    });

    const created = await queryOne('SELECT * FROM products WHERE id = ?', [productId]);
    res.status(201).json({ product: created, message: 'Product added to catalogue.' });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'A product with that SKU or slug already exists.' });
    }
    next(err);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT * FROM products WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });

    const parsed = productWriteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const d = parsed.data;
    const discountPct = d.original_price > 0
      ? Math.max(0, Math.round(((d.original_price - d.selling_price) / d.original_price) * 100))
      : 0;

    await transaction(async (tx) => {
      await tx.execute(
        `UPDATE products SET
          name = ?, category_id = ?, brand = ?, short_description = ?, description = ?,
          original_price = ?, selling_price = ?, discount_percentage = ?, stock_quantity = ?, sku = ?,
          is_featured = ?, is_bestseller = ?, is_new_arrival = ?, is_flash_sale = ?, is_active = ?,
          seo_title = ?, seo_description = ?, updated_at = datetime('now')
         WHERE id = ?`,
        [
          d.name, d.category_id, d.brand, d.short_description || d.description.slice(0, 160), d.description,
          d.original_price, d.selling_price, discountPct, d.stock_quantity, d.sku.toUpperCase(),
          d.is_featured ? 1 : 0, d.is_bestseller ? 1 : 0, d.is_new_arrival ? 1 : 0, d.is_flash_sale ? 1 : 0, d.is_active ? 1 : 0,
          d.seo_title || `${d.name} | VSH`, d.seo_description || d.short_description || '', id,
        ]
      );
      if (d.images) {
        await tx.execute('DELETE FROM product_images WHERE product_id = ?', [id]);
        const imgs = d.images.map(sanitizeImageUrl).filter(Boolean);
        for (let i = 0; i < imgs.length; i++) {
          await tx.execute(
            `INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary) VALUES (?, ?, ?, ?, ?)`,
            [id, imgs[i], d.name, i, i === 0 ? 1 : 0]
          );
        }
      }
      if (d.specifications) {
        await tx.execute('DELETE FROM product_specifications WHERE product_id = ?', [id]);
        for (let i = 0; i < d.specifications.length; i++) {
          await tx.execute(
            `INSERT INTO product_specifications (product_id, spec_key, spec_value, sort_order) VALUES (?, ?, ?, ?)`,
            [id, d.specifications[i].spec_key, d.specifications[i].spec_value, i]
          );
        }
      }
      if (d.stock_quantity !== existing.stock_quantity) {
        await tx.execute(
          `INSERT INTO inventory_logs (product_id, change_amount, previous_stock, new_stock, reason, admin_id)
           VALUES (?, ?, ?, ?, 'Manual stock edit via admin', ?)`,
          [id, d.stock_quantity - existing.stock_quantity, existing.stock_quantity, d.stock_quantity, req.admin.id]
        );
      }
    });

    res.json({ message: 'Product updated successfully.' });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Duplicate SKU detected.' });
    }
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    await execute('DELETE FROM products WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Product deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---------- CATEGORIES CRUD ----------
router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await query(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
       FROM categories c ORDER BY c.display_order ASC, c.name ASC`
    );
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const parsed = categoryWriteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const d = parsed.data;
    const slug = slugify(d.slug || d.name);
    const r = await execute(
      `INSERT INTO categories (name, slug, description, image_url, icon, display_order, is_featured, seo_title, seo_description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [d.name, slug, d.description, sanitizeImageUrl(d.image_url), d.icon, d.display_order, d.is_featured ? 1 : 0, d.seo_title || `${d.name} | VSH`, d.seo_description || d.description]
    );
    res.status(201).json({ id: r.lastInsertRowid, message: 'Category created.' });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) return res.status(409).json({ error: 'Category name or slug already exists.' });
    next(err);
  }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = categoryWriteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const d = parsed.data;
    const slug = slugify(d.slug || d.name);
    await execute(
      `UPDATE categories SET name = ?, slug = ?, description = ?, image_url = ?, icon = ?, display_order = ?, is_featured = ?, seo_title = ?, seo_description = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [d.name, slug, d.description, sanitizeImageUrl(d.image_url), d.icon, d.display_order, d.is_featured ? 1 : 0, d.seo_title, d.seo_description, id]
    );
    res.json({ message: 'Category updated.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    const cnt = Number((await queryOne('SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?', [Number(req.params.id)]))?.cnt || 0);
    if (cnt > 0) return res.status(400).json({ error: `Cannot delete category while ${cnt} product(s) are assigned to it.` });
    await execute('DELETE FROM categories WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---------- ORDERS MANAGEMENT ----------
router.get('/orders', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const status = String(req.query.status || '').trim();
    const where = ['1=1'];
    const args = [];
    if (q) {
      where.push('(o.order_number LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)');
      args.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (status && ORDER_STATUSES.includes(status)) {
      where.push('o.order_status = ?');
      args.push(status);
    }
    const orders = await query(
      `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM orders o JOIN users u ON u.id = o.user_id
       WHERE ${where.join(' AND ')} ORDER BY o.created_at DESC, o.id DESC LIMIT 100`,
      args
    );
    res.json({ orders, statuses: ORDER_STATUSES });
  } catch (err) {
    next(err);
  }
});

router.get('/orders/:id', async (req, res, next) => {
  try {
    const order = await queryOne(
      `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
       FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`,
      [Number(req.params.id)]
    );
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    const items = await query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    let shipping_address = {};
    try { shipping_address = JSON.parse(order.shipping_address_snapshot); } catch (_) {}
    res.json({ order: { ...order, shipping_address }, items });
  } catch (err) {
    next(err);
  }
});

router.put('/orders/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { order_status, payment_status, tracking_number } = req.body || {};
    if (!ORDER_STATUSES.includes(order_status)) {
      return res.status(400).json({ error: 'Invalid order status.' });
    }
    const existing = await queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Order not found.' });

    const nextPayStatus = payment_status || (order_status === 'Delivered' ? 'paid' : ['Cancelled', 'Returned'].includes(order_status) ? 'refunded' : existing.payment_status);
    await execute(
      `UPDATE orders SET order_status = ?, payment_status = ?, tracking_number = COALESCE(?, tracking_number), updated_at = datetime('now') WHERE id = ?`,
      [order_status, nextPayStatus, tracking_number != null ? String(tracking_number).slice(0, 80) : null, id]
    );
    res.json({ message: `Order ${existing.order_number} updated to ${order_status}.` });
  } catch (err) {
    next(err);
  }
});

// ---------- CUSTOMERS MANAGEMENT ----------
router.get('/customers', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const where = ['1=1'];
    const args = [];
    if (q) {
      where.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
      args.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    const customers = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.address, u.status, u.created_at,
              COUNT(o.id) AS order_count,
              COALESCE(SUM(CASE WHEN o.order_status NOT IN ('Cancelled', 'Returned') THEN o.total_amount ELSE 0 END), 0) AS total_spent
       FROM users u LEFT JOIN orders o ON o.user_id = u.id
       WHERE ${where.join(' AND ')}
       GROUP BY u.id ORDER BY u.id DESC LIMIT 100`,
      args
    );
    res.json({ customers });
  } catch (err) {
    next(err);
  }
});

router.get('/customers/:id/orders', async (req, res, next) => {
  try {
    const orders = await query(
      'SELECT order_number, total_amount, order_status, payment_status, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC',
      [Number(req.params.id)]
    );
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.put('/customers/:id/status', async (req, res, next) => {
  try {
    const status = req.body?.status === 'suspended' ? 'suspended' : 'active';
    const id = Number(req.params.id);
    await execute(`UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?`, [status, id]);
    if (status === 'suspended') {
      await execute(`DELETE FROM sessions WHERE principal_type = 'user' AND principal_id = ?`, [id]);
    }
    res.json({ message: `Customer account marked as ${status}.` });
  } catch (err) {
    next(err);
  }
});

// ---------- DISCOUNTS CRUD ----------
router.get('/discounts', async (_req, res, next) => {
  try {
    const discounts = await query(
      `SELECT d.*, c.name AS category_name FROM discounts d LEFT JOIN categories c ON c.id = d.category_id ORDER BY d.id DESC`
    );
    res.json({ discounts });
  } catch (err) { next(err); }
});

router.post('/discounts', async (req, res, next) => {
  try {
    const parsed = discountWriteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const d = parsed.data;
    await execute(
      `INSERT INTO discounts (title, description, discount_type, discount_value, min_purchase, max_discount, category_id, starts_at, ends_at, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [d.title, d.description, d.discount_type, d.discount_value, d.min_purchase, d.max_discount ?? null, d.category_id ?? null, d.starts_at || null, d.ends_at || null, d.is_active ? 1 : 0]
    );
    res.status(201).json({ message: 'Discount campaign created.' });
  } catch (err) { next(err); }
});

router.put('/discounts/:id/toggle', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await execute(`UPDATE discounts SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END, updated_at = datetime('now') WHERE id = ?`, [id]);
    res.json({ message: 'Discount status updated.' });
  } catch (err) { next(err); }
});

router.delete('/discounts/:id', async (req, res, next) => {
  try {
    await execute('DELETE FROM discounts WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Discount deleted.' });
  } catch (err) { next(err); }
});

// ---------- COUPONS CRUD ----------
router.get('/coupons', async (_req, res, next) => {
  try {
    const coupons = await query('SELECT * FROM coupons ORDER BY id DESC');
    res.json({ coupons });
  } catch (err) { next(err); }
});

router.post('/coupons', async (req, res, next) => {
  try {
    const parsed = couponWriteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const d = parsed.data;
    await execute(
      `INSERT INTO coupons (code, description, discount_type, discount_value, min_order_value, max_discount, usage_limit, starts_at, expires_at, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [d.code, d.description, d.discount_type, d.discount_value, d.min_order_value, d.max_discount ?? null, d.usage_limit ?? null, d.starts_at || null, d.expires_at || null, d.is_active ? 1 : 0]
    );
    res.status(201).json({ message: `Coupon ${d.code} created.` });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) return res.status(409).json({ error: 'Coupon code already exists.' });
    next(err);
  }
});

router.put('/coupons/:id/toggle', async (req, res, next) => {
  try {
    await execute(`UPDATE coupons SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END, updated_at = datetime('now') WHERE id = ?`, [Number(req.params.id)]);
    res.json({ message: 'Coupon status toggled.' });
  } catch (err) { next(err); }
});

router.delete('/coupons/:id', async (req, res, next) => {
  try {
    await execute('DELETE FROM coupons WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Coupon deleted.' });
  } catch (err) { next(err); }
});

// ---------- INVENTORY ----------
router.get('/inventory', async (req, res, next) => {
  try {
    const filter = String(req.query.filter || 'all');
    const where = filter === 'low' ? 'p.stock_quantity > 0 AND p.stock_quantity <= 5'
      : filter === 'out' ? 'p.stock_quantity = 0'
      : '1=1';
    const [items, logs] = await Promise.all([
      query(
        `SELECT p.id, p.name, p.sku, p.brand, p.stock_quantity, p.selling_price, c.name AS category_name
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE ${where} ORDER BY p.stock_quantity ASC, p.sales_count DESC LIMIT 100`
      ),
      query(
        `SELECT il.*, p.name AS product_name, p.sku, a.full_name AS admin_name
         FROM inventory_logs il
         JOIN products p ON p.id = il.product_id
         LEFT JOIN admins a ON a.id = il.admin_id
         ORDER BY il.id DESC LIMIT 40`
      ),
    ]);
    res.json({ items, logs });
  } catch (err) { next(err); }
});

router.put('/inventory/:productId', async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    const newStock = parseInt(req.body?.stock_quantity, 10);
    const reason = String(req.body?.reason || 'Manual stock adjustment').slice(0, 200);
    if (Number.isNaN(newStock) || newStock < 0) return res.status(400).json({ error: 'Stock must be a non-negative integer.' });
    const existing = await queryOne('SELECT stock_quantity FROM products WHERE id = ?', [productId]);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });

    await execute(`UPDATE products SET stock_quantity = ?, updated_at = datetime('now') WHERE id = ?`, [newStock, productId]);
    await execute(
      `INSERT INTO inventory_logs (product_id, change_amount, previous_stock, new_stock, reason, admin_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [productId, newStock - existing.stock_quantity, existing.stock_quantity, newStock, reason, req.admin.id]
    );
    res.json({ message: 'Inventory updated.' });
  } catch (err) { next(err); }
});

// ---------- BLOGS CRUD ----------
router.get('/blogs', async (_req, res, next) => {
  try {
    const [blogs, categories] = await Promise.all([
      query(`SELECT b.*, bc.name AS category_name FROM blogs b LEFT JOIN blog_categories bc ON bc.id = b.blog_category_id ORDER BY b.id DESC`),
      query('SELECT * FROM blog_categories ORDER BY name ASC'),
    ]);
    res.json({ blogs, categories });
  } catch (err) { next(err); }
});

router.post('/blogs', async (req, res, next) => {
  try {
    const parsed = blogWriteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const d = parsed.data;
    const slug = slugify(d.slug || d.title);
    await execute(
      `INSERT INTO blogs (title, slug, excerpt, content_html, featured_image, author_name, author_role, reading_time_min, blog_category_id, tags, status, seo_title, seo_description, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
      [d.title, slug, d.excerpt, d.content_html, sanitizeImageUrl(d.featured_image), d.author_name, d.author_role, d.reading_time_min, d.blog_category_id ?? null, d.tags, d.status, d.seo_title || d.title, d.seo_description || d.excerpt]
    );
    res.status(201).json({ message: 'Blog article created.' });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) return res.status(409).json({ error: 'A blog article with that slug already exists.' });
    next(err);
  }
});

router.put('/blogs/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = blogWriteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });
    const d = parsed.data;
    const slug = slugify(d.slug || d.title);
    await execute(
      `UPDATE blogs SET title = ?, slug = ?, excerpt = ?, content_html = ?, featured_image = ?, author_name = ?, author_role = ?, reading_time_min = ?, blog_category_id = ?, tags = ?, status = ?, seo_title = ?, seo_description = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [d.title, slug, d.excerpt, d.content_html, sanitizeImageUrl(d.featured_image), d.author_name, d.author_role, d.reading_time_min, d.blog_category_id ?? null, d.tags, d.status, d.seo_title, d.seo_description, id]
    );
    res.json({ message: 'Blog article updated.' });
  } catch (err) { next(err); }
});

router.delete('/blogs/:id', async (req, res, next) => {
  try {
    await execute('DELETE FROM blogs WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Blog article deleted.' });
  } catch (err) { next(err); }
});

// ---------- REVIEWS MODERATION ----------
router.get('/reviews', async (_req, res, next) => {
  try {
    const reviews = await query(
      `SELECT r.*, p.name AS product_name, p.slug AS product_slug
       FROM reviews r JOIN products p ON p.id = r.product_id
       ORDER BY r.id DESC LIMIT 100`
    );
    res.json({ reviews });
  } catch (err) { next(err); }
});

router.put('/reviews/:id/toggle', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const rev = await queryOne('SELECT product_id FROM reviews WHERE id = ?', [id]);
    if (!rev) return res.status(404).json({ error: 'Review not found.' });
    await execute(`UPDATE reviews SET is_approved = CASE WHEN is_approved = 1 THEN 0 ELSE 1 END WHERE id = ?`, [id]);
    const agg = await queryOne(`SELECT AVG(rating) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ? AND is_approved = 1`, [rev.product_id]);
    await execute(`UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?`, [Number(Number(agg?.avg_rating || 0).toFixed(1)), Number(agg?.cnt || 0), rev.product_id]);
    res.json({ message: 'Review visibility updated.' });
  } catch (err) { next(err); }
});

router.delete('/reviews/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const rev = await queryOne('SELECT product_id FROM reviews WHERE id = ?', [id]);
    await execute('DELETE FROM reviews WHERE id = ?', [id]);
    if (rev) {
      const agg = await queryOne(`SELECT AVG(rating) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ? AND is_approved = 1`, [rev.product_id]);
      await execute(`UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?`, [Number(Number(agg?.avg_rating || 0).toFixed(1)), Number(agg?.cnt || 0), rev.product_id]);
    }
    res.json({ message: 'Review deleted.' });
  } catch (err) { next(err); }
});

// ---------- BANNERS & SETTINGS & SEO ----------
router.get('/banners', async (_req, res, next) => {
  try {
    const banners = await query('SELECT * FROM homepage_banners ORDER BY sort_order ASC, id ASC');
    res.json({ banners });
  } catch (err) { next(err); }
});

router.post('/banners', async (req, res, next) => {
  try {
    const b = req.body || {};
    if (!b.title || !b.image_url) return res.status(400).json({ error: 'Title and image URL are required.' });
    await execute(
      `INSERT INTO homepage_banners (title, subtitle, badge_text, cta_label, cta_link, secondary_cta_label, secondary_cta_link, image_url, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [b.title, b.subtitle || '', b.badge_text || '', b.cta_label || 'Shop Now', b.cta_link || '/products', b.secondary_cta_label || '', b.secondary_cta_link || '', sanitizeImageUrl(b.image_url), Number(b.sort_order || 1), b.is_active ? 1 : 0]
    );
    res.status(201).json({ message: 'Banner added.' });
  } catch (err) { next(err); }
});

router.delete('/banners/:id', async (req, res, next) => {
  try {
    await execute('DELETE FROM homepage_banners WHERE id = ?', [Number(req.params.id)]);
    res.json({ message: 'Banner deleted.' });
  } catch (err) { next(err); }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const rows = await query('SELECT * FROM website_settings ORDER BY group_name ASC, setting_key ASC');
    const settings = {};
    for (const r of rows) settings[r.setting_key] = r.setting_value;
    const [newsletterCount, messageCount, messages] = await Promise.all([
      queryOne('SELECT COUNT(*) AS cnt FROM newsletter_subscribers WHERE is_active = 1'),
      queryOne('SELECT COUNT(*) AS cnt FROM contact_messages'),
      query('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 20'),
    ]);
    res.json({ settings, rows, newsletterCount: Number(newsletterCount?.cnt || 0), messageCount: Number(messageCount?.cnt || 0), messages });
  } catch (err) { next(err); }
});

router.put('/settings', async (req, res, next) => {
  try {
    const updates = req.body?.settings;
    if (!updates || typeof updates !== 'object') {
      return res.status(400).json({ error: 'Settings payload required.' });
    }
    for (const [key, value] of Object.entries(updates)) {
      if (!/^[a-z0-9_]{2,60}$/.test(key)) continue;
      await execute(
        `INSERT INTO website_settings (setting_key, setting_value, group_name, updated_at)
         VALUES (?, ?, 'general', datetime('now'))
         ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = datetime('now')`,
        [key, String(value ?? '').slice(0, 1000)]
      );
    }
    res.json({ message: 'Settings saved successfully.' });
  } catch (err) { next(err); }
});

// SEO quick bulk view & update
router.get('/seo', async (_req, res, next) => {
  try {
    const [settingsRows, products, blogs, categories] = await Promise.all([
      query(`SELECT setting_key, setting_value FROM website_settings WHERE group_name = 'seo'`),
      query(`SELECT id, name, slug, seo_title, seo_description FROM products ORDER BY sales_count DESC LIMIT 50`),
      query(`SELECT id, title, slug, seo_title, seo_description FROM blogs ORDER BY id DESC`),
      query(`SELECT id, name, slug, seo_title, seo_description FROM categories ORDER BY display_order ASC`),
    ]);
    const seoSettings = {};
    for (const r of settingsRows) seoSettings[r.setting_key] = r.setting_value;
    res.json({ seoSettings, products, blogs, categories });
  } catch (err) { next(err); }
});

router.put('/seo/product/:id', async (req, res, next) => {
  try {
    await execute(
      `UPDATE products SET seo_title = ?, seo_description = ?, updated_at = datetime('now') WHERE id = ?`,
      [String(req.body?.seo_title || '').slice(0, 160), String(req.body?.seo_description || '').slice(0, 320), Number(req.params.id)]
    );
    res.json({ message: 'Product SEO updated.' });
  } catch (err) { next(err); }
});

router.put('/seo/blog/:id', async (req, res, next) => {
  try {
    await execute(
      `UPDATE blogs SET seo_title = ?, seo_description = ?, updated_at = datetime('now') WHERE id = ?`,
      [String(req.body?.seo_title || '').slice(0, 160), String(req.body?.seo_description || '').slice(0, 320), Number(req.params.id)]
    );
    res.json({ message: 'Blog SEO updated.' });
  } catch (err) { next(err); }
});

module.exports = router;

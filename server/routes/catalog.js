const express = require('express');
const { query, queryOne, execute } = require('../db');
const { attachUser, requireAuth } = require('../middleware/auth');
const { reviewSchema, formatZodError } = require('../utils/validators');

const router = express.Router();

const PRODUCT_SELECT = `
  SELECT p.id, p.name, p.slug, p.category_id, p.brand, p.short_description,
         p.original_price, p.selling_price, p.discount_percentage, p.stock_quantity,
         p.sku, p.rating_avg, p.rating_count, p.is_featured, p.is_bestseller,
         p.is_new_arrival, p.is_flash_sale, p.sales_count, p.created_at,
         c.name AS category_name, c.slug AS category_slug,
         (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
  FROM products p
  JOIN categories c ON c.id = p.category_id
`;

async function getSettingsMap() {
  const rows = await query('SELECT setting_key, setting_value FROM website_settings');
  const map = {};
  for (const r of rows) map[r.setting_key] = r.setting_value;
  return map;
}

// GET /api/settings/public
router.get('/settings/public', async (_req, res, next) => {
  try {
    const settings = await getSettingsMap();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

// GET /api/home — Full homepage payload in one fast roundtrip
router.get('/home', async (_req, res, next) => {
  try {
    const [
      banners,
      categories,
      bestsellers,
      flashSales,
      todaysDeals,
      newArrivals,
      recommended,
      topRated,
      premium,
      blogs,
      activeCoupons,
      activeDiscounts,
      settings,
    ] = await Promise.all([
      query(`SELECT * FROM homepage_banners WHERE is_active = 1 ORDER BY sort_order ASC, id ASC`),
      query(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
             FROM categories c ORDER BY c.is_featured DESC, c.display_order ASC, c.name ASC`),
      query(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.is_bestseller = 1 ORDER BY p.sales_count DESC LIMIT 8`),
      query(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.is_flash_sale = 1 ORDER BY p.discount_percentage DESC, p.sales_count DESC LIMIT 8`),
      query(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.discount_percentage >= 25 ORDER BY p.discount_percentage DESC, p.rating_avg DESC LIMIT 8`),
      query(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.is_new_arrival = 1 ORDER BY p.id DESC LIMIT 8`),
      query(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.is_featured = 1 ORDER BY p.rating_avg DESC, p.sales_count DESC LIMIT 8`),
      query(`${PRODUCT_SELECT} WHERE p.is_active = 1 ORDER BY p.rating_avg DESC, p.rating_count DESC LIMIT 8`),
      query(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.selling_price >= 15000 ORDER BY p.rating_avg DESC, p.selling_price DESC LIMIT 6`),
      query(`SELECT b.id, b.title, b.slug, b.excerpt, b.featured_image, b.author_name, b.reading_time_min, b.published_at, bc.name AS category_name, bc.slug AS category_slug
             FROM blogs b LEFT JOIN blog_categories bc ON bc.id = b.blog_category_id
             WHERE b.status = 'published' ORDER BY b.published_at DESC LIMIT 3`),
      query(`SELECT code, description, discount_type, discount_value, min_order_value, max_discount, expires_at
             FROM coupons WHERE is_active = 1 ORDER BY id ASC LIMIT 4`),
      query(`SELECT title, description, discount_type, discount_value, min_purchase, ends_at
             FROM discounts WHERE is_active = 1 ORDER BY id ASC LIMIT 4`),
      getSettingsMap(),
    ]);

    const testimonials = await query(
      `SELECT r.reviewer_name, r.rating, r.title, r.comment, p.name AS product_name, p.slug AS product_slug
       FROM reviews r JOIN products p ON p.id = r.product_id
       WHERE r.is_approved = 1 AND r.rating = 5
       ORDER BY r.id ASC LIMIT 6`
    );

    res.json({
      banners,
      categories,
      bestsellers,
      flashSales,
      todaysDeals,
      newArrivals,
      recommended,
      topRated,
      premium,
      blogs,
      activeCoupons,
      activeDiscounts,
      testimonials,
      settings,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/categories
router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await query(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
       FROM categories c ORDER BY c.display_order ASC, c.name ASC`
    );
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

// GET /api/categories/:slug
router.get('/categories/:slug', async (req, res, next) => {
  try {
    const category = await queryOne(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
       FROM categories c WHERE c.slug = ?`,
      [req.params.slug]
    );
    if (!category) return res.status(404).json({ error: 'Category not found.' });
    res.json({ category });
  } catch (err) {
    next(err);
  }
});

// GET /api/products — Advanced search, multi-facet filtering, sorting & pagination
router.get('/products', attachUser, async (req, res, next) => {
  try {
    const {
      q = '',
      category = '',
      brand = '',
      minPrice = '',
      maxPrice = '',
      minRating = '',
      minDiscount = '',
      inStock = '',
      featured = '',
      bestseller = '',
      newArrival = '',
      flashSale = '',
      sort = 'popularity',
      page = '1',
      limit = '24',
    } = req.query;

    const where = ['p.is_active = 1'];
    const args = [];

    const trimmedQ = String(q).trim();
    if (trimmedQ) {
      where.push('(p.name LIKE ? OR p.brand LIKE ? OR c.name LIKE ? OR p.short_description LIKE ? OR p.sku LIKE ?)');
      const like = `%${trimmedQ}%`;
      args.push(like, like, like, like, like);
    }

    if (category) {
      const slugs = String(category).split(',').map((s) => s.trim()).filter(Boolean);
      if (slugs.length === 1) {
        where.push('c.slug = ?');
        args.push(slugs[0]);
      } else if (slugs.length > 1) {
        where.push(`c.slug IN (${slugs.map(() => '?').join(',')})`);
        args.push(...slugs);
      }
    }

    if (brand) {
      const brands = String(brand).split(',').map((s) => s.trim()).filter(Boolean);
      if (brands.length > 0) {
        where.push(`p.brand IN (${brands.map(() => '?').join(',')})`);
        args.push(...brands);
      }
    }

    if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
      where.push('p.selling_price >= ?');
      args.push(Number(minPrice));
    }
    if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      where.push('p.selling_price <= ?');
      args.push(Number(maxPrice));
    }
    if (minRating !== '' && !Number.isNaN(Number(minRating))) {
      where.push('p.rating_avg >= ?');
      args.push(Number(minRating));
    }
    if (minDiscount !== '' && !Number.isNaN(Number(minDiscount))) {
      where.push('p.discount_percentage >= ?');
      args.push(Number(minDiscount));
    }
    if (inStock === '1' || inStock === 'true') where.push('p.stock_quantity > 0');
    if (featured === '1' || featured === 'true') where.push('p.is_featured = 1');
    if (bestseller === '1' || bestseller === 'true') where.push('p.is_bestseller = 1');
    if (newArrival === '1' || newArrival === 'true') where.push('p.is_new_arrival = 1');
    if (flashSale === '1' || flashSale === 'true') where.push('p.is_flash_sale = 1');

    const sortMap = {
      popularity: 'p.sales_count DESC, p.rating_avg DESC',
      price_asc: 'p.selling_price ASC',
      price_desc: 'p.selling_price DESC',
      newest: 'p.id DESC',
      rating: 'p.rating_avg DESC, p.rating_count DESC',
      discount: 'p.discount_percentage DESC, p.sales_count DESC',
    };
    const orderBy = sortMap[sort] || sortMap.popularity;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(48, Math.max(1, parseInt(limit, 10) || 24));
    const offset = (pageNum - 1) * pageSize;

    const whereSql = where.join(' AND ');
    const countRow = await queryOne(
      `SELECT COUNT(*) AS total FROM products p JOIN categories c ON c.id = p.category_id WHERE ${whereSql}`,
      args
    );
    const total = Number(countRow?.total || 0);

    const items = await query(
      `${PRODUCT_SELECT} WHERE ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...args, pageSize, offset]
    );

    // Log search query (non-blocking)
    if (trimmedQ && pageNum === 1) {
      execute(
        'INSERT INTO search_queries (query, user_id, results_count) VALUES (?, ?, ?)',
        [trimmedQ.slice(0, 120), req.user?.id || null, total]
      ).catch(() => {});
    }

    // Return facet options (brands & price bounds) for current category filter
    const facetWhere = ['p.is_active = 1'];
    const facetArgs = [];
    if (category) {
      facetWhere.push('c.slug = ?');
      facetArgs.push(String(category).split(',')[0].trim());
    }
    const [brands, bounds] = await Promise.all([
      query(
        `SELECT DISTINCT p.brand FROM products p JOIN categories c ON c.id = p.category_id
         WHERE ${facetWhere.join(' AND ')} ORDER BY p.brand ASC LIMIT 80`,
        facetArgs
      ),
      queryOne(
        `SELECT MIN(p.selling_price) AS min_price, MAX(p.selling_price) AS max_price
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE ${facetWhere.join(' AND ')}`,
        facetArgs
      ),
    ]);

    res.json({
      items,
      pagination: {
        page: pageNum,
        limit: pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      facets: {
        brands: brands.map((b) => b.brand),
        minPrice: Number(bounds?.min_price || 0),
        maxPrice: Number(bounds?.max_price || 200000),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/search/suggest
router.get('/search/suggest', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const popularRows = await query(
      `SELECT query, COUNT(*) AS hits FROM search_queries
       GROUP BY LOWER(query) ORDER BY hits DESC, MAX(id) DESC LIMIT 8`
    );
    const popular = popularRows.map((r) => r.query);

    if (!q || q.length < 1) {
      return res.json({ suggestions: [], categories: [], brands: [], popular });
    }
    const like = `%${q}%`;
    const [products, categories, brands] = await Promise.all([
      query(
        `SELECT p.id, p.name, p.slug, p.brand, p.selling_price, p.discount_percentage, c.name AS category_name,
                (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.is_active = 1 AND (p.name LIKE ? OR p.brand LIKE ? OR c.name LIKE ?)
         ORDER BY p.sales_count DESC LIMIT 6`,
        [like, like, like]
      ),
      query(
        `SELECT name, slug FROM categories WHERE name LIKE ? ORDER BY display_order ASC LIMIT 4`,
        [like]
      ),
      query(
        `SELECT DISTINCT brand FROM products WHERE is_active = 1 AND brand LIKE ? ORDER BY brand ASC LIMIT 4`,
        [like]
      ),
    ]);
    res.json({
      suggestions: products,
      categories,
      brands: brands.map((b) => b.brand),
      popular,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/compare?ids=1,2,3
router.get('/compare', async (req, res, next) => {
  try {
    const ids = String(req.query.ids || '')
      .split(',')
      .map((n) => parseInt(n, 10))
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 4);
    if (ids.length === 0) return res.json({ products: [] });
    const products = await query(
      `${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.id IN (${ids.map(() => '?').join(',')})`,
      ids
    );
    for (const p of products) {
      p.specifications = await query(
        'SELECT spec_key, spec_value FROM product_specifications WHERE product_id = ? ORDER BY sort_order ASC',
        [p.id]
      );
    }
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:slug
router.get('/products/:slug', async (req, res, next) => {
  try {
    const product = await queryOne(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? AND p.is_active = 1`,
      [req.params.slug]
    );
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    const [images, specifications, reviews, related, boughtTogether] = await Promise.all([
      query(
        `SELECT id, image_url, alt_text, sort_order, is_primary FROM product_images
         WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC`,
        [product.id]
      ),
      query(
        `SELECT spec_key, spec_value FROM product_specifications
         WHERE product_id = ? ORDER BY sort_order ASC`,
        [product.id]
      ),
      query(
        `SELECT id, reviewer_name, rating, title, comment, is_verified_purchase, created_at
         FROM reviews WHERE product_id = ? AND is_approved = 1 ORDER BY id DESC LIMIT 30`,
        [product.id]
      ),
      query(
        `${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.category_id = ? AND p.id != ?
         ORDER BY p.sales_count DESC LIMIT 8`,
        [product.category_id, product.id]
      ),
      query(
        `${PRODUCT_SELECT} WHERE p.is_active = 1 AND p.id != ? AND p.stock_quantity > 0
         ORDER BY CASE WHEN p.category_id != ? THEN 0 ELSE 1 END, p.sales_count DESC LIMIT 3`,
        [product.id, product.category_id]
      ),
    ]);

    execute('UPDATE products SET views_count = views_count + 1 WHERE id = ?', [product.id]).catch(() => {});

    res.json({
      product: { ...product, images, specifications },
      reviews,
      related,
      boughtTogether,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/products/:id/reviews
router.post('/products/:id/reviews', requireAuth, async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    const product = await queryOne('SELECT id FROM products WHERE id = ? AND is_active = 1', [productId]);
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: formatZodError(parsed.error) });

    // Check if verified purchase
    const purchased = await queryOne(
      `SELECT oi.id FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE o.user_id = ? AND oi.product_id = ? AND o.order_status != 'Cancelled' LIMIT 1`,
      [req.user.id, productId]
    );

    await execute(
      `INSERT INTO reviews (product_id, user_id, reviewer_name, rating, title, comment, is_verified_purchase, is_approved)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [productId, req.user.id, req.user.full_name, parsed.data.rating, parsed.data.title || '', parsed.data.comment, purchased ? 1 : 0]
    );

    const agg = await queryOne(
      `SELECT AVG(rating) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ? AND is_approved = 1`,
      [productId]
    );
    await execute(
      `UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?`,
      [Number(Number(agg?.avg_rating || 0).toFixed(1)), Number(agg?.cnt || 0), productId]
    );

    res.status(201).json({ message: 'Thank you for sharing your review!' });
  } catch (err) {
    next(err);
  }
});

// GET /api/blogs
router.get('/blogs', async (req, res, next) => {
  try {
    const category = String(req.query.category || '').trim();
    const where = [`b.status = 'published'`];
    const args = [];
    if (category) {
      where.push('bc.slug = ?');
      args.push(category);
    }
    const [blogs, categories] = await Promise.all([
      query(
        `SELECT b.id, b.title, b.slug, b.excerpt, b.featured_image, b.author_name, b.author_role,
                b.reading_time_min, b.tags, b.views_count, b.published_at,
                bc.name AS category_name, bc.slug AS category_slug
         FROM blogs b LEFT JOIN blog_categories bc ON bc.id = b.blog_category_id
         WHERE ${where.join(' AND ')} ORDER BY b.published_at DESC`,
        args
      ),
      query('SELECT * FROM blog_categories ORDER BY name ASC'),
    ]);
    res.json({ blogs, categories });
  } catch (err) {
    next(err);
  }
});

// GET /api/blogs/:slug
router.get('/blogs/:slug', async (req, res, next) => {
  try {
    const blog = await queryOne(
      `SELECT b.*, bc.name AS category_name, bc.slug AS category_slug
       FROM blogs b LEFT JOIN blog_categories bc ON bc.id = b.blog_category_id
       WHERE b.slug = ? AND b.status = 'published'`,
      [req.params.slug]
    );
    if (!blog) return res.status(404).json({ error: 'Article not found.' });

    const related = await query(
      `SELECT id, title, slug, excerpt, featured_image, author_name, reading_time_min, published_at
       FROM blogs WHERE status = 'published' AND id != ? ORDER BY published_at DESC LIMIT 3`,
      [blog.id]
    );
    execute('UPDATE blogs SET views_count = views_count + 1 WHERE id = ?', [blog.id]).catch(() => {});
    res.json({ blog, related });
  } catch (err) {
    next(err);
  }
});

// POST /api/newsletter
router.post('/newsletter', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    await execute(
      `INSERT INTO newsletter_subscribers (email, is_active) VALUES (?, 1)
       ON CONFLICT(email) DO UPDATE SET is_active = 1`,
      [email]
    );
    res.status(201).json({ message: 'Subscribed! Welcome to VSH early drops and insights.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/contact
router.post('/contact', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const subject = String(req.body?.subject || '').trim();
    const message = String(req.body?.message || '').trim();
    if (name.length < 2 || !email.includes('@') || subject.length < 3 || message.length < 10) {
      return res.status(400).json({ error: 'Please complete all fields with valid details.' });
    }
    await execute(
      `INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)`,
      [name.slice(0, 120), email.slice(0, 160), subject.slice(0, 200), message.slice(0, 3000)]
    );
    res.status(201).json({ message: 'Thank you for reaching out. Our concierge team will respond within 24 hours.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

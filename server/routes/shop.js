const express = require('express');
const { query, queryOne, execute, transaction } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { formatOrderNumber } = require('../utils/security');

const router = express.Router();

async function ensureCart(userId) {
  let cart = await queryOne('SELECT id FROM carts WHERE user_id = ?', [userId]);
  if (!cart) {
    const r = await execute('INSERT INTO carts (user_id) VALUES (?)', [userId]);
    cart = { id: r.lastInsertRowid };
  }
  return cart.id;
}

async function ensureWishlist(userId) {
  let wl = await queryOne('SELECT id FROM wishlists WHERE user_id = ?', [userId]);
  if (!wl) {
    const r = await execute('INSERT INTO wishlists (user_id) VALUES (?)', [userId]);
    wl = { id: r.lastInsertRowid };
  }
  return wl.id;
}

async function getShippingConfig() {
  const rows = await query(
    `SELECT setting_key, setting_value FROM website_settings
     WHERE setting_key IN ('free_shipping_threshold', 'default_shipping_charge')`
  );
  const map = Object.fromEntries(rows.map((r) => [r.setting_key, Number(r.setting_value)]));
  return {
    freeThreshold: Number.isFinite(map.free_shipping_threshold) ? map.free_shipping_threshold : 999,
    defaultCharge: Number.isFinite(map.default_shipping_charge) ? map.default_shipping_charge : 79,
  };
}

async function computeCartPayload(userId) {
  const cartId = await ensureCart(userId);
  const items = await query(
    `SELECT ci.id AS cart_item_id, ci.quantity, p.id AS product_id, p.name, p.slug, p.brand,
            p.original_price, p.selling_price, p.discount_percentage, p.stock_quantity, p.sku,
            (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.cart_id = ? AND p.is_active = 1
     ORDER BY ci.id DESC`,
    [cartId]
  );

  const subtotal = items.reduce((sum, it) => sum + Number(it.selling_price) * Number(it.quantity), 0);
  const mrpTotal = items.reduce((sum, it) => sum + Number(it.original_price) * Number(it.quantity), 0);
  const itemCount = items.reduce((sum, it) => sum + Number(it.quantity), 0);
  const { freeThreshold, defaultCharge } = await getShippingConfig();
  const shippingCharge = items.length === 0 ? 0 : subtotal >= freeThreshold ? 0 : defaultCharge;

  return {
    items,
    summary: {
      itemCount,
      mrpTotal,
      subtotal,
      productSavings: Math.max(0, mrpTotal - subtotal),
      shippingCharge,
      freeShippingThreshold: freeThreshold,
      estimatedTotal: subtotal + shippingCharge,
    },
  };
}

async function evaluateCoupon(code, subtotal) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return { valid: false, error: 'Enter a coupon code.' };
  const coupon = await queryOne('SELECT * FROM coupons WHERE UPPER(code) = ?', [normalized]);
  if (!coupon || !coupon.is_active) {
    return { valid: false, error: 'Coupon code is invalid or inactive.' };
  }
  const now = Date.now();
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) {
    return { valid: false, error: 'This coupon is not active yet.' };
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) {
    return { valid: false, error: 'This coupon has expired.' };
  }
  if (coupon.usage_limit != null && Number(coupon.used_count) >= Number(coupon.usage_limit)) {
    return { valid: false, error: 'This coupon has reached its usage limit.' };
  }
  if (subtotal < Number(coupon.min_order_value || 0)) {
    return {
      valid: false,
      error: `Minimum order value of ₹${Number(coupon.min_order_value).toLocaleString('en-IN')} required for ${coupon.code}.`,
    };
  }
  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = Math.round((subtotal * Number(coupon.discount_value)) / 100);
    if (coupon.max_discount != null && Number(coupon.max_discount) > 0) {
      discount = Math.min(discount, Number(coupon.max_discount));
    }
  } else {
    discount = Math.round(Number(coupon.discount_value));
  }
  discount = Math.min(discount, subtotal);
  return {
    valid: true,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      description: coupon.description,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      discount_amount: discount,
    },
  };
}

// ---------- CART ----------
router.get('/cart', requireAuth, async (req, res, next) => {
  try {
    res.json(await computeCartPayload(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.post('/cart/items', requireAuth, async (req, res, next) => {
  try {
    const productId = Number(req.body?.product_id);
    const qty = Math.max(1, Math.min(20, parseInt(req.body?.quantity, 10) || 1));
    const product = await queryOne('SELECT id, name, stock_quantity, is_active FROM products WHERE id = ?', [productId]);
    if (!product || !product.is_active) return res.status(404).json({ error: 'Product not found.' });
    if (product.stock_quantity < 1) return res.status(400).json({ error: 'This product is currently out of stock.' });

    const cartId = await ensureCart(req.user.id);
    const existing = await queryOne('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?', [cartId, productId]);
    const targetQty = Math.min(product.stock_quantity, (existing?.quantity || 0) + qty);

    if (existing) {
      await execute(`UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?`, [targetQty, existing.id]);
    } else {
      await execute(`INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)`, [cartId, productId, targetQty]);
    }
    const payload = await computeCartPayload(req.user.id);
    res.status(201).json({ ...payload, message: `Added ${product.name} to cart.` });
  } catch (err) {
    next(err);
  }
});

router.put('/cart/items/:productId', requireAuth, async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    const qty = parseInt(req.body?.quantity, 10);
    const cartId = await ensureCart(req.user.id);

    if (!qty || qty <= 0) {
      await execute('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?', [cartId, productId]);
      return res.json({ ...(await computeCartPayload(req.user.id)), message: 'Item removed from cart.' });
    }

    const product = await queryOne('SELECT stock_quantity FROM products WHERE id = ?', [productId]);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    if (qty > product.stock_quantity) {
      return res.status(400).json({ error: `Only ${product.stock_quantity} unit(s) available in stock.` });
    }
    await execute(`UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE cart_id = ? AND product_id = ?`, [qty, cartId, productId]);
    res.json(await computeCartPayload(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.delete('/cart/items/:productId', requireAuth, async (req, res, next) => {
  try {
    const cartId = await ensureCart(req.user.id);
    await execute('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?', [cartId, Number(req.params.productId)]);
    res.json({ ...(await computeCartPayload(req.user.id)), message: 'Item removed from cart.' });
  } catch (err) {
    next(err);
  }
});

router.delete('/cart', requireAuth, async (req, res, next) => {
  try {
    const cartId = await ensureCart(req.user.id);
    await execute('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
    res.json(await computeCartPayload(req.user.id));
  } catch (err) {
    next(err);
  }
});

// ---------- WISHLIST ----------
router.get('/wishlist', requireAuth, async (req, res, next) => {
  try {
    const wishlistId = await ensureWishlist(req.user.id);
    const items = await query(
      `SELECT wi.id AS wishlist_item_id, p.id AS product_id, p.name, p.slug, p.brand,
              p.original_price, p.selling_price, p.discount_percentage, p.stock_quantity,
              p.rating_avg, p.rating_count,
              (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
       FROM wishlist_items wi
       JOIN products p ON p.id = wi.product_id
       WHERE wi.wishlist_id = ? AND p.is_active = 1
       ORDER BY wi.id DESC`,
      [wishlistId]
    );
    res.json({ items, count: items.length });
  } catch (err) {
    next(err);
  }
});

router.post('/wishlist/toggle', requireAuth, async (req, res, next) => {
  try {
    const productId = Number(req.body?.product_id);
    const product = await queryOne('SELECT id, name FROM products WHERE id = ? AND is_active = 1', [productId]);
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    const wishlistId = await ensureWishlist(req.user.id);
    const existing = await queryOne(
      'SELECT id FROM wishlist_items WHERE wishlist_id = ? AND product_id = ?',
      [wishlistId, productId]
    );
    let saved = false;
    if (existing) {
      await execute('DELETE FROM wishlist_items WHERE id = ?', [existing.id]);
    } else {
      await execute('INSERT INTO wishlist_items (wishlist_id, product_id) VALUES (?, ?)', [wishlistId, productId]);
      saved = true;
    }
    const cntRow = await queryOne('SELECT COUNT(*) AS cnt FROM wishlist_items WHERE wishlist_id = ?', [wishlistId]);
    res.json({
      saved,
      count: Number(cntRow?.cnt || 0),
      message: saved ? `Saved ${product.name} to wishlist.` : `Removed ${product.name} from wishlist.`,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/wishlist/:productId/move-to-cart', requireAuth, async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    const product = await queryOne('SELECT id, name, stock_quantity FROM products WHERE id = ? AND is_active = 1', [productId]);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    if (product.stock_quantity < 1) return res.status(400).json({ error: 'Product is currently out of stock.' });

    const wishlistId = await ensureWishlist(req.user.id);
    const cartId = await ensureCart(req.user.id);

    const existing = await queryOne('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?', [cartId, productId]);
    if (existing) {
      await execute(`UPDATE cart_items SET quantity = MIN(?, quantity + 1) WHERE id = ?`, [product.stock_quantity, existing.id]);
    } else {
      await execute(`INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, 1)`, [cartId, productId]);
    }
    await execute('DELETE FROM wishlist_items WHERE wishlist_id = ? AND product_id = ?', [wishlistId, productId]);

    const cart = await computeCartPayload(req.user.id);
    const cntRow = await queryOne('SELECT COUNT(*) AS cnt FROM wishlist_items WHERE wishlist_id = ?', [wishlistId]);
    res.json({ message: `Moved ${product.name} to cart.`, cart, wishlistCount: Number(cntRow?.cnt || 0) });
  } catch (err) {
    next(err);
  }
});

// ---------- COUPONS ----------
router.post('/coupons/validate', requireAuth, async (req, res, next) => {
  try {
    const cart = await computeCartPayload(req.user.id);
    const result = await evaluateCoupon(req.body?.code, cart.summary.subtotal);
    if (!result.valid) return res.status(400).json({ error: result.error });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ---------- CHECKOUT & ORDERS ----------
router.post('/orders', requireAuth, async (req, res, next) => {
  try {
    const { address_id, payment_method = 'COD', coupon_code = '', notes = '' } = req.body || {};
    if (payment_method !== 'COD') {
      return res.status(400).json({
        error: 'Online payment gateway (Razorpay) is configured for future activation. Please choose Cash on Delivery.',
      });
    }

    const address = address_id
      ? await queryOne('SELECT * FROM addresses WHERE id = ? AND user_id = ?', [Number(address_id), req.user.id])
      : await queryOne('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC LIMIT 1', [req.user.id]);

    if (!address) {
      return res.status(400).json({ error: 'Please add and select a delivery address before placing your order.' });
    }

    const orderResult = await transaction(async (tx) => {
      const cart = await tx.queryOne('SELECT id FROM carts WHERE user_id = ?', [req.user.id]);
      if (!cart) throw Object.assign(new Error('Your cart is empty.'), { status: 400 });

      const items = await tx.query(
        `SELECT ci.quantity, p.id AS product_id, p.name, p.sku, p.selling_price, p.original_price, p.stock_quantity, p.is_active,
                (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
         FROM cart_items ci JOIN products p ON p.id = ci.product_id
         WHERE ci.cart_id = ?`,
        [cart.id]
      );
      if (items.length === 0) {
        throw Object.assign(new Error('Your cart is empty.'), { status: 400 });
      }

      // Verify stock atomically
      for (const it of items) {
        if (!it.is_active) throw Object.assign(new Error(`${it.name} is no longer available.`), { status: 400 });
        if (it.stock_quantity < it.quantity) {
          throw Object.assign(new Error(`Insufficient stock for ${it.name}. Available: ${it.stock_quantity}.`), { status: 400 });
        }
      }

      const subtotal = items.reduce((sum, it) => sum + Number(it.selling_price) * Number(it.quantity), 0);
      const shippingCfg = await getShippingConfig();
      const shippingCharge = subtotal >= shippingCfg.freeThreshold ? 0 : shippingCfg.defaultCharge;

      let discountAmount = 0;
      let appliedCoupon = null;
      if (coupon_code) {
        const evalRes = await evaluateCoupon(coupon_code, subtotal);
        if (!evalRes.valid) throw Object.assign(new Error(evalRes.error), { status: 400 });
        discountAmount = evalRes.coupon.discount_amount;
        appliedCoupon = evalRes.coupon.code;
        await tx.execute('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [evalRes.coupon.id]);
      }

      const totalAmount = Math.max(0, subtotal + shippingCharge - discountAmount);
      const orderNumber = formatOrderNumber();
      const addressSnapshot = JSON.stringify({
        label: address.label,
        recipient_name: address.recipient_name,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2 || '',
        city: address.city,
        state: address.state,
        postal_code: address.postal_code,
        country: address.country || 'India',
      });

      const orderInsert = await tx.execute(
        `INSERT INTO orders (
          order_number, user_id, shipping_address_snapshot, subtotal, shipping_charge,
          discount_amount, coupon_code, total_amount, payment_method, payment_status,
          order_status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'COD', 'pending', 'Pending', ?)`,
        [orderNumber, req.user.id, addressSnapshot, subtotal, shippingCharge, discountAmount, appliedCoupon, totalAmount, String(notes || '').slice(0, 500)]
      );
      const orderId = orderInsert.lastInsertRowid;

      for (const it of items) {
        await tx.execute(
          `INSERT INTO order_items (order_id, product_id, product_name, product_sku, product_image, unit_price, original_price, quantity, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [orderId, it.product_id, it.name, it.sku, it.image_url, it.selling_price, it.original_price, it.quantity, Number(it.selling_price) * Number(it.quantity)]
        );
        const newStock = it.stock_quantity - it.quantity;
        await tx.execute(
          `UPDATE products SET stock_quantity = ?, sales_count = sales_count + ?, updated_at = datetime('now') WHERE id = ?`,
          [newStock, it.quantity, it.product_id]
        );
        await tx.execute(
          `INSERT INTO inventory_logs (product_id, change_amount, previous_stock, new_stock, reason, reference_id)
           VALUES (?, ?, ?, ?, 'Customer order placed', ?)`,
          [it.product_id, -it.quantity, it.stock_quantity, newStock, orderNumber]
        );
      }

      // Never store card details — payment metadata stays strictly provider-abstracted
      await tx.execute(
        `INSERT INTO payments (order_id, provider, amount, currency, status) VALUES (?, 'COD', ?, 'INR', 'pending')`,
        [orderId, totalAmount]
      );

      await tx.execute('DELETE FROM cart_items WHERE cart_id = ?', [cart.id]);

      return { id: orderId, order_number: orderNumber, total_amount: totalAmount };
    });

    res.status(201).json({
      order: orderResult,
      message: `Order ${orderResult.order_number} placed successfully!`,
    });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

router.get('/orders', requireAuth, async (req, res, next) => {
  try {
    const orders = await query(
      `SELECT o.*,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count,
              (SELECT product_image FROM order_items oi WHERE oi.order_id = o.id LIMIT 1) AS preview_image,
              (SELECT product_name FROM order_items oi WHERE oi.order_id = o.id LIMIT 1) AS preview_name
       FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC, o.id DESC`,
      [req.user.id]
    );
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get('/orders/:orderNumber', requireAuth, async (req, res, next) => {
  try {
    const order = await queryOne(
      `SELECT * FROM orders WHERE order_number = ? AND user_id = ?`,
      [req.params.orderNumber, req.user.id]
    );
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    const items = await query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    const payment = await queryOne('SELECT provider, amount, currency, status, updated_at FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1', [order.id]);
    let shippingAddress = {};
    try { shippingAddress = JSON.parse(order.shipping_address_snapshot); } catch (_) {}
    res.json({ order: { ...order, shipping_address: shippingAddress }, items, payment });
  } catch (err) {
    next(err);
  }
});

router.post('/orders/:orderNumber/cancel', requireAuth, async (req, res, next) => {
  try {
    const order = await queryOne(
      `SELECT * FROM orders WHERE order_number = ? AND user_id = ?`,
      [req.params.orderNumber, req.user.id]
    );
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (!['Pending', 'Confirmed'].includes(order.order_status)) {
      return res.status(400).json({ error: 'Only Pending or Confirmed orders can be cancelled.' });
    }
    await transaction(async (tx) => {
      await tx.execute(
        `UPDATE orders SET order_status = 'Cancelled', payment_status = 'refunded', updated_at = datetime('now') WHERE id = ?`,
        [order.id]
      );
      const items = await tx.query('SELECT product_id, quantity FROM order_items WHERE order_id = ?', [order.id]);
      for (const it of items) {
        if (!it.product_id) continue;
        const p = await tx.queryOne('SELECT stock_quantity FROM products WHERE id = ?', [it.product_id]);
        if (!p) continue;
        const newStock = p.stock_quantity + it.quantity;
        await tx.execute(`UPDATE products SET stock_quantity = ? WHERE id = ?`, [newStock, it.product_id]);
        await tx.execute(
          `INSERT INTO inventory_logs (product_id, change_amount, previous_stock, new_stock, reason, reference_id)
           VALUES (?, ?, ?, ?, 'Order cancelled by customer', ?)`,
          [it.product_id, it.quantity, p.stock_quantity, newStock, order.order_number]
        );
      }
    });
    res.json({ message: `Order ${order.order_number} has been cancelled.` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

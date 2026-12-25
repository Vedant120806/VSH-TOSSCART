require('dotenv').config();
const assert = require('assert');
const http = require('http');
const app = require('../server/app');
const { execute } = require('../server/db');

function makeJar() {
  const cookies = new Map();
  return {
    save(res) {
      const sc = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
      for (const line of sc) {
        const pair = line.split(';')[0];
        const eq = pair.indexOf('=');
        if (eq > 0) {
          const k = pair.slice(0, eq).trim();
          const v = pair.slice(eq + 1).trim();
          if (v === '') cookies.delete(k);
          else cookies.set(k, v);
        }
      }
    },
    header() {
      return Array.from(cookies.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
    },
  };
}

async function req(baseUrl, path, { method = 'GET', body, jar } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (jar) {
    const ch = jar.header();
    if (ch) headers.Cookie = ch;
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  if (jar) jar.save(res);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, headers: res.headers, text, json };
}

(async () => {
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const results = [];
  const testEmail = `test_${Date.now()}@example.in`;
  const customerJar = makeJar();
  const adminJar = makeJar();

  async function check(name, fn) {
    try {
      await fn();
      results.push({ name, ok: true });
      console.log(`  ✓ ${name}`);
    } catch (err) {
      results.push({ name, ok: false, error: err.message });
      console.error(`  ✗ ${name}: ${err.message}`);
    }
  }

  console.log('\nRunning VSH Marketplace End-to-End Test Suite...\n');

  await check('Health check & security headers', async () => {
    const r = await req(baseUrl, '/api/health');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.json.ok, true);
    assert.strictEqual(r.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(r.headers.get('content-security-policy'));
  });

  await check('Homepage API returns banners, 19 categories, products & 3 blogs', async () => {
    const r = await req(baseUrl, '/api/home');
    assert.strictEqual(r.status, 200);
    assert.ok(r.json.banners.length >= 3);
    assert.strictEqual(r.json.categories.length, 19);
    assert.ok(r.json.bestsellers.length >= 4);
    assert.strictEqual(r.json.blogs.length, 3);
  });

  await check('Product catalogue has 300+ products with filtering & sorting', async () => {
    const r = await req(baseUrl, '/api/products?limit=24&sort=price_asc');
    assert.strictEqual(r.status, 200);
    assert.ok(r.json.pagination.total >= 300, `Expected 300+ products, got ${r.json.pagination.total}`);
    assert.ok(r.json.items[0].selling_price <= r.json.items[r.json.items.length - 1].selling_price);
  });

  await check('Search autocomplete returns matches & popular queries', async () => {
    const r = await req(baseUrl, '/api/search/suggest?q=laptop');
    assert.strictEqual(r.status, 200);
    assert.ok(r.json.suggestions.length >= 1);
    assert.ok(Array.isArray(r.json.popular));
  });

  await check('SEO endpoints: /sitemap.xml, /robots.txt & Product JSON-LD SSR', async () => {
    const sm = await req(baseUrl, '/sitemap.xml');
    assert.strictEqual(sm.status, 200);
    assert.ok(sm.text.includes('<urlset'));
    assert.ok(sm.text.includes('/product/'));

    const rb = await req(baseUrl, '/robots.txt');
    assert.strictEqual(rb.status, 200);
    assert.ok(rb.text.includes('Disallow: /admin'));

    const prodList = await req(baseUrl, '/api/products?limit=1');
    const slug = prodList.json.items[0].slug;
    const htmlRes = await req(baseUrl, `/product/${slug}`);
    assert.strictEqual(htmlRes.status, 200);
    assert.ok(htmlRes.text.includes('"@type":"Product"'));
    assert.ok(htmlRes.text.includes('rel="canonical"'));
  });

  await check('Customer registration validation rejects invalid phone & weak password', async () => {
    const bad = await req(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { full_name: 'Bad', email: 'bad@example.in', phone: '123', address: 'Test Street', password: 'abc', confirm_password: 'abc' },
    });
    assert.strictEqual(bad.status, 400);
  });

  let createdOrderNumber = null;
  await check('Customer register -> cart -> wishlist -> coupon -> checkout -> track -> cancel', async () => {
    const reg = await req(baseUrl, '/api/auth/register', {
      method: 'POST',
      jar: customerJar,
      body: {
        full_name: 'Test Shopper',
        email: testEmail,
        phone: '9876501234',
        address: '101 MG Road, Bengaluru, Karnataka 560001',
        password: 'TestUser@2026',
        confirm_password: 'TestUser@2026',
      },
    });
    assert.strictEqual(reg.status, 201);

    // Duplicate email prevention
    const dup = await req(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        full_name: 'Dup User', email: testEmail, phone: '9876501234',
        address: '101 MG Road, Bengaluru 560001', password: 'TestUser@2026', confirm_password: 'TestUser@2026',
      },
    });
    assert.strictEqual(dup.status, 409);

    // Pick an in-stock product priced >= 999
    const pRes = await req(baseUrl, '/api/products?inStock=1&minPrice=1500&limit=1');
    const product = pRes.json.items[0];
    assert.ok(product);

    // Wishlist toggle
    const wl = await req(baseUrl, '/api/wishlist/toggle', { method: 'POST', jar: customerJar, body: { product_id: product.id } });
    assert.strictEqual(wl.status, 200);
    assert.strictEqual(wl.json.saved, true);

    // Add to cart
    const cartAdd = await req(baseUrl, '/api/cart/items', { method: 'POST', jar: customerJar, body: { product_id: product.id, quantity: 1 } });
    assert.strictEqual(cartAdd.status, 201);
    assert.strictEqual(cartAdd.json.summary.itemCount, 1);

    // Apply coupon
    const cpn = await req(baseUrl, '/api/coupons/validate', { method: 'POST', jar: customerJar, body: { code: 'VSHWELCOME' } });
    assert.strictEqual(cpn.status, 200);
    assert.ok(cpn.json.coupon.discount_amount > 0);

    // Checkout (COD)
    const ord = await req(baseUrl, '/api/orders', { method: 'POST', jar: customerJar, body: { payment_method: 'COD', coupon_code: 'VSHWELCOME' } });
    assert.strictEqual(ord.status, 201);
    createdOrderNumber = ord.json.order.order_number;
    assert.ok(createdOrderNumber.startsWith('VSH-'));

    // Track order
    const trk = await req(baseUrl, `/api/orders/${createdOrderNumber}`, { jar: customerJar });
    assert.strictEqual(trk.status, 200);
    assert.strictEqual(trk.json.order.order_status, 'Pending');

    // Cancel order (restores stock!)
    const can = await req(baseUrl, `/api/orders/${createdOrderNumber}/cancel`, { method: 'POST', jar: customerJar });
    assert.strictEqual(can.status, 200);
  });

  await check('RBAC: Unauthenticated & customer cookies rejected on /api/admin/dashboard', async () => {
    const anon = await req(baseUrl, '/api/admin/dashboard');
    assert.strictEqual(anon.status, 401);
    const cust = await req(baseUrl, '/api/admin/dashboard', { jar: customerJar });
    assert.strictEqual(cust.status, 401);
  });

  await check('Admin login works & enforces first-login password change gate', async () => {
    const login = await req(baseUrl, '/api/admin/login', {
      method: 'POST',
      jar: adminJar,
      body: { email: process.env.ADMIN_EMAIL || 'admin@gmail.com', password: process.env.ADMIN_PASSWORD || 'Admin@123' },
    });
    assert.strictEqual(login.status, 200);
    assert.strictEqual(login.json.admin.must_change_password, true);

    const gated = await req(baseUrl, '/api/admin/dashboard', { jar: adminJar });
    assert.strictEqual(gated.status, 403);
    assert.strictEqual(gated.json.code, 'PASSWORD_CHANGE_REQUIRED');

    // Temporarily flip flag in test to verify dashboard returns real SQL data, then restore flag!
    await execute(`UPDATE admins SET must_change_password = 0 WHERE email = ?`, [process.env.ADMIN_EMAIL || 'admin@gmail.com']);
    const dash = await req(baseUrl, '/api/admin/dashboard', { jar: adminJar });
    assert.strictEqual(dash.status, 200);
    assert.ok(dash.json.kpis.totalProducts >= 300);
    assert.ok(dash.json.kpis.totalRevenue > 0);
    await execute(`UPDATE admins SET must_change_password = 1 WHERE email = ?`, [process.env.ADMIN_EMAIL || 'admin@gmail.com']);
  });

  // Clean up test shopper & test order cleanly so DB stays pristine
  await execute(`DELETE FROM orders WHERE order_number = ?`, [createdOrderNumber || 'NONE']);
  await execute(`DELETE FROM users WHERE email = ?`, [testEmail]);
  await execute(`DELETE FROM sessions WHERE id NOT IN ('keep') AND principal_type = 'admin'`);

  server.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} tests passed.\n`);
  process.exit(failed.length ? 1 : 0);
})();

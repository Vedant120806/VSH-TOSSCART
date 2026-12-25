import {
  api,
  escapeHtml,
  safeUrl,
  formatINR,
  formatDate,
  brandLogoSvg,
  refreshIcons,
  showToast,
  toggleTheme,
  FALLBACK_IMG,
} from './core.js';

const root = document.getElementById('admin-root');
let currentAdmin = null;
let currentSection = 'dashboard';
let cachedCategories = [];

const NAV_ITEMS = [
  ['dashboard', 'layout-dashboard', 'Dashboard'],
  ['products', 'package', 'Products'],
  ['categories', 'folder-tree', 'Categories'],
  ['orders', 'shopping-cart', 'Orders'],
  ['customers', 'users', 'Customers'],
  ['discounts', 'percent', 'Discounts'],
  ['coupons', 'ticket', 'Coupons'],
  ['inventory', 'boxes', 'Inventory'],
  ['blogs', 'file-text', 'Blogs'],
  ['reviews', 'message-square', 'Reviews'],
  ['settings', 'settings', 'Settings & Banners'],
  ['seo', 'search', 'SEO Manager'],
  ['profile', 'user-cog', 'Admin Profile'],
];

const STATUS_BADGE = {
  Pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  Confirmed: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
  Processing: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
  Shipped: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  'Out for Delivery': 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
  Delivered: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  Cancelled: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  Returned: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
};

function renderLoginScreen(message = '') {
  root.className = 'min-h-screen flex items-center justify-center p-4 vsh-mesh-bg';
  root.innerHTML = `
    <div class="w-full max-w-md vsh-card p-8 sm:p-10 space-y-6">
      <div class="flex flex-col items-center text-center gap-3">
        ${brandLogoSvg({ size: 42 })}
        <div class="mt-2">
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-[0.2em] vsh-badge-accent font-semibold">Restricted Access · RBAC</span>
          <h1 class="font-display font-bold text-2xl mt-2">Admin Console Sign In</h1>
          <p class="text-xs text-[var(--text-muted)] mt-1">Separate server-side administrator authentication.</p>
        </div>
      </div>
      ${message ? `<div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300">${escapeHtml(message)}</div>` : ''}
      <form id="admin-login-form" class="space-y-4">
        <div>
          <label class="text-xs font-semibold block mb-1.5" for="adm-email">Administrator Email</label>
          <input id="adm-email" type="email" name="email" required autocomplete="username" placeholder="admin@gmail.com" class="w-full vsh-input">
        </div>
        <div>
          <label class="text-xs font-semibold block mb-1.5" for="adm-pass">Password</label>
          <input id="adm-pass" type="password" name="password" required autocomplete="current-password" placeholder="••••••••" class="w-full vsh-input">
        </div>
        <div id="adm-err" class="hidden text-xs text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2.5"></div>
        <button type="submit" class="w-full h-12 rounded-full vsh-btn-primary text-sm font-semibold">Sign In to Console</button>
      </form>
      <div class="text-center pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-subtle)]">
        <a href="/" class="hover:text-blue-600">← Back to Storefront</a>
        <button id="adm-theme-btn" type="button" class="hover:text-[var(--text)]">Toggle Theme</button>
      </div>
    </div>`;
  root.querySelector('#adm-theme-btn')?.addEventListener('click', toggleTheme);
  root.querySelector('#admin-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = root.querySelector('#adm-err');
    errBox.classList.add('hidden');
    try {
      const res = await api('/api/admin/login', {
        method: 'POST',
        body: { email: e.target.email.value, password: e.target.password.value },
      });
      currentAdmin = res.admin;
      showToast(res.message, 'success');
      if (currentAdmin.must_change_password) renderForcePasswordChange();
      else renderShell();
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    }
  });
  refreshIcons();
}

function renderForcePasswordChange() {
  root.className = 'min-h-screen flex items-center justify-center p-4 vsh-mesh-bg';
  root.innerHTML = `
    <div class="w-full max-w-md vsh-card p-8 sm:p-10 space-y-6">
      <div class="text-center space-y-2">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center"><i data-lucide="shield-alert" class="w-6 h-6"></i></div>
        <h1 class="font-display font-bold text-2xl">Password Change Required</h1>
        <p class="text-sm text-[var(--text-muted)]">For production security, please replace the initial seeded administrator password before accessing the dashboard.</p>
      </div>
      <form id="force-pw-form" class="space-y-4">
        <input type="password" name="current_password" required placeholder="Current Initial Password" class="w-full vsh-input text-sm">
        <input type="password" name="new_password" required minlength="8" placeholder="New Strong Password (8+ chars, letters & numbers)" class="w-full vsh-input text-sm">
        <input type="password" name="confirm_password" required minlength="8" placeholder="Confirm New Password" class="w-full vsh-input text-sm">
        <div id="fpw-err" class="hidden text-xs text-rose-600 bg-rose-500/10 rounded-xl p-3"></div>
        <button type="submit" class="w-full h-12 rounded-full vsh-btn-primary text-sm font-semibold">Update Password & Enter Console</button>
      </form>
      <button id="fpw-logout" type="button" class="w-full text-xs text-[var(--text-subtle)] hover:text-rose-600">Sign Out</button>
    </div>`;
  root.querySelector('#force-pw-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = root.querySelector('#fpw-err');
    errBox.classList.add('hidden');
    try {
      const r = await api('/api/admin/change-password', {
        method: 'POST',
        body: Object.fromEntries(new FormData(e.target).entries()),
      });
      currentAdmin.must_change_password = false;
      showToast(r.message, 'success');
      renderShell();
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    }
  });
  root.querySelector('#fpw-logout')?.addEventListener('click', adminLogout);
  refreshIcons();
}

async function adminLogout() {
  try { await api('/api/admin/logout', { method: 'POST' }); } catch {}
  currentAdmin = null;
  renderLoginScreen();
}

function renderShell() {
  root.className = 'min-h-screen flex bg-[var(--bg)]';
  root.innerHTML = `
    <!-- Sidebar -->
    <aside id="admin-sidebar" class="hidden lg:flex flex-col w-64 shrink-0 bg-[var(--surface)] border-r border-[var(--border)] sticky top-0 h-screen">
      <div class="p-5 border-b border-[var(--border)] flex items-center justify-between">
        <a href="/admin" class="flex items-center">${brandLogoSvg({ size: 30 })}</a>
      </div>
      <nav class="flex-1 overflow-y-auto p-3 space-y-0.5 text-sm" id="admin-nav">
        ${NAV_ITEMS.map(([key, icon, label]) => `
          <button type="button" data-nav="${key}" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-medium transition ${currentSection === key ? 'bg-blue-600 text-white shadow-sm' : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'}">
            <i data-lucide="${icon}" class="w-4 h-4 shrink-0"></i><span>${label}</span>
          </button>
        `).join('')}
      </nav>
      <div class="p-4 border-t border-[var(--border)] space-y-2">
        <div class="text-xs px-1">
          <div class="font-semibold truncate">${escapeHtml(currentAdmin?.full_name || 'Admin')}</div>
          <div class="text-[var(--text-subtle)] truncate font-mono text-[10px]">${escapeHtml(currentAdmin?.email || '')}</div>
        </div>
        <div class="flex gap-2">
          <a href="/" class="flex-1 h-8 rounded-lg vsh-btn-secondary text-xs font-medium flex items-center justify-center">Storefront</a>
          <button id="admin-logout-btn" type="button" class="flex-1 h-8 rounded-lg border border-rose-500/30 text-rose-600 text-xs font-medium hover:bg-rose-500/10">Logout</button>
        </div>
      </div>
    </aside>

    <!-- Main Panel -->
    <div class="flex-1 flex flex-col min-w-0">
      <header class="h-16 sticky top-0 z-30 vsh-glass border-b border-[var(--border)] px-4 sm:px-6 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <button id="admin-mobile-toggle" type="button" class="lg:hidden p-2 rounded-xl hover:bg-[var(--surface-muted)]"><i data-lucide="menu" class="w-5 h-5"></i></button>
          <h1 id="admin-page-title" class="font-display font-bold text-lg sm:text-xl capitalize">Dashboard</h1>
        </div>
        <div class="flex items-center gap-2">
          <button id="admin-theme-btn" type="button" aria-label="Toggle theme" class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--surface-muted)]"><i data-lucide="moon" class="w-4 h-4 dark:hidden"></i><i data-lucide="sun" class="w-4 h-4 hidden dark:block text-amber-300"></i></button>
          <a href="/" class="hidden sm:inline-flex h-9 px-3.5 rounded-full vsh-btn-secondary text-xs font-semibold items-center gap-1.5">View Live Store <i data-lucide="external-link" class="w-3.5 h-3.5"></i></a>
        </div>
      </header>
      <main id="admin-main" class="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto"></main>
    </div>`;

  root.querySelector('#admin-theme-btn')?.addEventListener('click', toggleTheme);
  root.querySelector('#admin-logout-btn')?.addEventListener('click', adminLogout);
  root.querySelector('#admin-mobile-toggle')?.addEventListener('click', () => {
    const sb = root.querySelector('#admin-sidebar');
    sb.classList.toggle('hidden');
    sb.classList.toggle('fixed');
    sb.classList.toggle('inset-y-0');
    sb.classList.toggle('left-0');
    sb.classList.toggle('z-50');
  });
  root.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchSection(btn.dataset.nav);
      const sb = root.querySelector('#admin-sidebar');
      if (sb.classList.contains('fixed')) {
        sb.classList.add('hidden');
        sb.classList.remove('fixed', 'inset-y-0', 'left-0', 'z-50');
      }
    });
  });

  switchSection(currentSection);
}

async function switchSection(section) {
  currentSection = section;
  root.querySelectorAll('[data-nav]').forEach((b) => {
    const active = b.dataset.nav === section;
    b.className = `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-medium transition ${active ? 'bg-blue-600 text-white shadow-sm' : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'}`;
  });
  const navEntry = NAV_ITEMS.find((n) => n[0] === section);
  const titleEl = root.querySelector('#admin-page-title');
  if (titleEl) titleEl.textContent = navEntry?.[2] || section;

  const main = root.querySelector('#admin-main');
  main.innerHTML = `<div class="grid grid-cols-2 lg:grid-cols-4 gap-4"><div class="vsh-skeleton h-28"></div><div class="vsh-skeleton h-28"></div><div class="vsh-skeleton h-28"></div><div class="vsh-skeleton h-28"></div></div>`;

  try {
    if (section === 'dashboard') await renderDashboard(main);
    else if (section === 'products') await renderProductsAdmin(main);
    else if (section === 'categories') await renderCategoriesAdmin(main);
    else if (section === 'orders') await renderOrdersAdmin(main);
    else if (section === 'customers') await renderCustomersAdmin(main);
    else if (section === 'discounts') await renderDiscountsAdmin(main);
    else if (section === 'coupons') await renderCouponsAdmin(main);
    else if (section === 'inventory') await renderInventoryAdmin(main);
    else if (section === 'blogs') await renderBlogsAdmin(main);
    else if (section === 'reviews') await renderReviewsAdmin(main);
    else if (section === 'settings') await renderSettingsAdmin(main);
    else if (section === 'seo') await renderSeoAdmin(main);
    else if (section === 'profile') await renderProfileAdmin(main);
  } catch (err) {
    if (err.code === 'PASSWORD_CHANGE_REQUIRED') return renderForcePasswordChange();
    if (err.status === 401) return renderLoginScreen('Your session expired. Please sign in again.');
    main.innerHTML = `<div class="vsh-card p-6 text-sm text-rose-600">${escapeHtml(err.message)}</div>`;
  }
  refreshIcons();
}

// ---------- 1. DASHBOARD (100% REAL SQL ANALYTICS) ----------
async function renderDashboard(el) {
  const d = await api('/api/admin/dashboard');
  const k = d.kpis;
  const maxRev = Math.max(1, ...d.monthlyRevenue.map((m) => Number(m.revenue || 0)));
  const maxUnits = Math.max(1, ...d.categorySales.map((c) => Number(c.units_sold || 0)));

  el.innerHTML = `
    <div class="space-y-6">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        ${[
          ['Total Revenue', formatINR(k.totalRevenue), 'indian-rupee', 'text-emerald-600 bg-emerald-500/12'],
          ['Total Orders', k.totalOrders.toLocaleString('en-IN'), 'shopping-bag', 'text-blue-600 bg-blue-500/12'],
          ['Customers', k.totalCustomers.toLocaleString('en-IN'), 'users', 'text-violet-600 bg-violet-500/12'],
          ['Active Products', k.totalProducts.toLocaleString('en-IN'), 'package', 'text-cyan-600 bg-cyan-500/12'],
          ['Pending Orders', k.pendingOrders, 'clock', 'text-amber-600 bg-amber-500/12'],
          ['Delivered Orders', k.deliveredOrders, 'check-circle-2', 'text-emerald-600 bg-emerald-500/12'],
          ['Low Stock SKUs (≤5)', k.lowStockCount, 'alert-triangle', 'text-orange-600 bg-orange-500/12'],
          ['Out of Stock', k.outOfStockCount, 'x-circle', 'text-rose-600 bg-rose-500/12'],
        ].map(([label, val, icon, cls]) => `
          <div class="vsh-card p-5 flex items-start justify-between gap-2">
            <div>
              <div class="text-xs text-[var(--text-subtle)] font-medium">${label}</div>
              <div class="font-display font-bold text-2xl sm:text-3xl mt-1.5 tabular-nums">${val}</div>
            </div>
            <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cls}"><i data-lucide="${icon}" class="w-5 h-5"></i></div>
          </div>`).join('')}
      </div>

      <!-- Charts Row (Crisp Responsive SVG/Bar Charts from live DB) -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-7 vsh-card p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="font-display font-bold text-lg">Monthly Revenue (Live DB)</h2>
            <span class="text-xs font-mono text-[var(--text-subtle)]">INR</span>
          </div>
          <div class="h-56 flex items-end justify-around gap-3 pt-4 border-b border-[var(--border)]">
            ${d.monthlyRevenue.map((m) => {
              const pct = Math.max(8, Math.round((Number(m.revenue || 0) / maxRev) * 100));
              return `
                <div class="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <div class="text-[10px] font-mono text-[var(--text-subtle)] tabular-nums">${formatINR(m.revenue)}</div>
                  <div class="w-full max-w-[54px] rounded-t-xl bg-gradient-to-t from-blue-600 to-violet-500 transition-all duration-500 group-hover:brightness-110" style="height:${pct}%"></div>
                  <div class="text-[11px] font-mono text-[var(--text-muted)] pb-2">${escapeHtml(m.month)}</div>
                </div>`;
            }).join('') || '<p class="text-sm text-[var(--text-muted)] self-center">No order revenue yet.</p>'}
          </div>
        </div>

        <div class="lg:col-span-5 vsh-card p-6 space-y-4">
          <h2 class="font-display font-bold text-lg">Category Sales Breakdown</h2>
          <div class="space-y-3">
            ${d.categorySales.map((c) => {
              const pct = Math.max(4, Math.round((Number(c.units_sold || 0) / maxUnits) * 100));
              return `
                <div class="space-y-1">
                  <div class="flex justify-between text-xs">
                    <span class="font-medium truncate">${escapeHtml(c.category)}</span>
                    <span class="font-mono text-[var(--text-subtle)] tabular-nums">${Number(c.units_sold || 0).toLocaleString('en-IN')} units</span>
                  </div>
                  <div class="h-2 rounded-full vsh-surface-muted overflow-hidden">
                    <div class="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" style="width:${pct}%"></div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- Recent Orders & Low Stock -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-7 vsh-card p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="font-display font-bold text-lg">Recent Transactions</h2>
            <button type="button" data-go="orders" class="text-xs font-semibold text-blue-600 hover:underline">Manage Orders →</button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-xs sm:text-sm min-w-[480px]">
              <thead class="text-[var(--text-subtle)] border-b border-[var(--border)]">
                <tr><th class="py-2 text-left">Order</th><th class="py-2 text-left">Customer</th><th class="py-2 text-left">Status</th><th class="py-2 text-right">Amount</th></tr>
              </thead>
              <tbody class="divide-y divide-[var(--border)]">
                ${d.recentOrders.map((o) => `
                  <tr>
                    <td class="py-2.5 font-mono font-semibold">${escapeHtml(o.order_number)}</td>
                    <td class="py-2.5">${escapeHtml(o.customer_name)}</td>
                    <td class="py-2.5"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_BADGE[o.order_status] || ''}">${escapeHtml(o.order_status)}</span></td>
                    <td class="py-2.5 text-right font-semibold tabular-nums">${formatINR(o.total_amount)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="lg:col-span-5 vsh-card p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="font-display font-bold text-lg">Low-Stock Alerts</h2>
            <button type="button" data-go="inventory" class="text-xs font-semibold text-blue-600 hover:underline">Restock →</button>
          </div>
          <div class="space-y-2.5">
            ${d.lowStockList.slice(0, 7).map((p) => `
              <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl vsh-surface-muted text-xs">
                <div class="min-w-0">
                  <div class="font-semibold truncate">${escapeHtml(p.name)}</div>
                  <div class="text-[var(--text-subtle)] font-mono">${escapeHtml(p.sku)}</div>
                </div>
                <span class="px-2.5 py-0.5 rounded-full font-bold shrink-0 ${p.stock_quantity === 0 ? 'bg-rose-500/15 text-rose-600' : 'bg-amber-500/15 text-amber-600'}">${p.stock_quantity === 0 ? 'OUT' : `${p.stock_quantity} left`}</span>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <!-- Bestsellers -->
      <div class="vsh-card p-6 space-y-4">
        <h2 class="font-display font-bold text-lg">Top Bestselling Products</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${d.bestsellers.map((p) => `
            <div class="flex items-center gap-3 p-3 rounded-2xl border border-[var(--border)]">
              <img src="${escapeHtml(safeUrl(p.image_url))}" alt="" onerror="this.src='${FALLBACK_IMG}'" class="w-14 h-14 rounded-xl object-cover shrink-0 bg-[var(--surface-muted)]">
              <div class="min-w-0 flex-1">
                <div class="font-semibold text-sm truncate">${escapeHtml(p.name)}</div>
                <div class="text-xs text-[var(--text-subtle)] tabular-nums">${formatINR(p.selling_price)} · ${p.sales_count} sold</div>
              </div>
            </div>`).join('')}
        </div>
      </div>
    </div>`;

  el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => switchSection(b.dataset.go)));
}

// ---------- 2. PRODUCTS CRUD ----------
async function ensureCats() {
  const res = await api('/api/admin/categories');
  cachedCategories = res.categories || [];
  return cachedCategories;
}

async function renderProductsAdmin(el, q = '', page = 1) {
  await ensureCats();
  const res = await api(`/api/admin/products?q=${encodeURIComponent(q)}&page=${page}&limit=20`);
  el.innerHTML = `
    <div class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <form id="prod-search-form" class="flex gap-2 flex-1 max-w-md">
          <input name="q" value="${escapeHtml(q)}" placeholder="Search by name, SKU, or brand..." class="flex-1 vsh-input text-sm">
          <button type="submit" class="px-4 rounded-xl vsh-btn-secondary text-sm font-medium">Search</button>
        </form>
        <button id="add-prod-btn" type="button" class="h-10 px-5 rounded-full vsh-btn-primary text-sm font-semibold inline-flex items-center gap-2 shrink-0"><i data-lucide="plus" class="w-4 h-4"></i> Add Product</button>
      </div>
      <div id="prod-editor-wrap" class="hidden"></div>
      <div class="vsh-card overflow-x-auto">
        <table class="w-full text-xs sm:text-sm min-w-[740px]">
          <thead class="text-[var(--text-subtle)] border-b border-[var(--border)] bg-[var(--surface-muted)]/50">
            <tr><th class="p-3.5 text-left">Product</th><th class="p-3.5 text-left">SKU</th><th class="p-3.5 text-left">Category</th><th class="p-3.5 text-right">Price</th><th class="p-3.5 text-center">Stock</th><th class="p-3.5 text-right">Actions</th></tr>
          </thead>
          <tbody class="divide-y divide-[var(--border)]">
            ${res.items.map((p) => `
              <tr>
                <td class="p-3.5 flex items-center gap-3">
                  <img src="${escapeHtml(safeUrl(p.image_url))}" alt="" onerror="this.src='${FALLBACK_IMG}'" class="w-10 h-10 rounded-lg object-cover bg-[var(--surface-muted)] shrink-0">
                  <div class="min-w-0"><div class="font-semibold truncate max-w-[240px]">${escapeHtml(p.name)}</div><div class="text-[11px] text-[var(--text-subtle)]">${escapeHtml(p.brand)}</div></div>
                </td>
                <td class="p-3.5 font-mono text-xs">${escapeHtml(p.sku)}</td>
                <td class="p-3.5 text-[var(--text-muted)]">${escapeHtml(p.category_name)}</td>
                <td class="p-3.5 text-right font-semibold tabular-nums">${formatINR(p.selling_price)}</td>
                <td class="p-3.5 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${p.stock_quantity === 0 ? 'bg-rose-500/15 text-rose-600' : p.stock_quantity <= 5 ? 'bg-amber-500/15 text-amber-600' : 'bg-emerald-500/15 text-emerald-700'}">${p.stock_quantity}</span></td>
                <td class="p-3.5 text-right space-x-2 whitespace-nowrap">
                  <button type="button" data-edit-prod="${p.id}" class="text-xs font-semibold text-blue-600 hover:underline">Edit</button>
                  <button type="button" data-del-prod="${p.id}" class="text-xs font-semibold text-rose-600 hover:underline">Delete</button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>Showing page ${res.pagination.page} of ${res.pagination.totalPages} (${res.pagination.total} products)</span>
        <div class="flex gap-2">
          ${page > 1 ? `<button type="button" data-p-page="${page - 1}" class="px-3 py-1.5 rounded-lg vsh-btn-secondary">← Prev</button>` : ''}
          ${page < res.pagination.totalPages ? `<button type="button" data-p-page="${page + 1}" class="px-3 py-1.5 rounded-lg vsh-btn-secondary">Next →</button>` : ''}
        </div>
      </div>
    </div>`;

  const openEditor = async (productId = null) => {
    let p = { name: '', brand: '', sku: `VSH-${Date.now().toString().slice(-5)}`, category_id: cachedCategories[0]?.id, original_price: 1999, selling_price: 1499, stock_quantity: 20, short_description: '', description: '', seo_title: '', seo_description: '', is_featured: 0, is_bestseller: 0, is_new_arrival: 1, is_flash_sale: 0, is_active: 1, images: [], specifications: [] };
    if (productId) {
      const r = await api(`/api/admin/products/${productId}`);
      p = r.product;
    }
    const wrap = el.querySelector('#prod-editor-wrap');
    wrap.classList.remove('hidden');
    wrap.innerHTML = `
      <form id="prod-save-form" class="vsh-card p-6 space-y-4 border-2 border-blue-600/30">
        <div class="flex items-center justify-between">
          <h2 class="font-display font-bold text-lg">${productId ? 'Edit Product' : 'Add New Product'}</h2>
          <button type="button" id="cancel-prod-editor" class="text-xs text-[var(--text-subtle)] hover:text-rose-600">Cancel</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input name="name" required placeholder="Product Name" value="${escapeHtml(p.name)}" class="vsh-input text-sm md:col-span-2">
          <input name="sku" required placeholder="SKU" value="${escapeHtml(p.sku)}" class="vsh-input text-sm font-mono uppercase">
          <select name="category_id" class="vsh-input text-sm">${cachedCategories.map((c) => `<option value="${c.id}" ${Number(c.id) === Number(p.category_id) ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}</select>
          <input name="brand" required placeholder="Brand Name" value="${escapeHtml(p.brand)}" class="vsh-input text-sm">
          <input name="stock_quantity" type="number" min="0" required placeholder="Stock Qty" value="${p.stock_quantity}" class="vsh-input text-sm">
          <input name="original_price" type="number" min="0" required placeholder="Original Price (₹)" value="${p.original_price}" class="vsh-input text-sm">
          <input name="selling_price" type="number" min="0" required placeholder="Selling Price (₹)" value="${p.selling_price}" class="vsh-input text-sm">
          <div>
            <label class="block text-[11px] font-semibold text-[var(--text-subtle)] mb-1">Upload Image (Optional)</label>
            <input id="prod-img-file" type="file" accept="image/*" class="text-xs w-full">
          </div>
        </div>
        <textarea name="short_description" rows="2" placeholder="Short summary" class="w-full vsh-input text-sm">${escapeHtml(p.short_description || '')}</textarea>
        <textarea name="description" required rows="4" placeholder="Full product description" class="w-full vsh-input text-sm">${escapeHtml(p.description || '')}</textarea>
        <textarea name="images_text" rows="2" placeholder="Image URLs (one per line, HTTPS or uploaded)" class="w-full vsh-input text-xs font-mono">${escapeHtml((p.images || []).map((i) => i.image_url).join('\n'))}</textarea>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input name="seo_title" placeholder="SEO Title" value="${escapeHtml(p.seo_title || '')}" class="vsh-input text-sm">
          <input name="seo_description" placeholder="SEO Meta Description" value="${escapeHtml(p.seo_description || '')}" class="vsh-input text-sm">
        </div>
        <div class="flex flex-wrap gap-4 text-xs font-medium">
          <label class="flex items-center gap-1.5"><input type="checkbox" name="is_featured" ${p.is_featured ? 'checked' : ''} class="accent-blue-600"> Featured</label>
          <label class="flex items-center gap-1.5"><input type="checkbox" name="is_bestseller" ${p.is_bestseller ? 'checked' : ''} class="accent-blue-600"> Bestseller</label>
          <label class="flex items-center gap-1.5"><input type="checkbox" name="is_new_arrival" ${p.is_new_arrival ? 'checked' : ''} class="accent-blue-600"> New Arrival</label>
          <label class="flex items-center gap-1.5"><input type="checkbox" name="is_flash_sale" ${p.is_flash_sale ? 'checked' : ''} class="accent-blue-600"> Flash Sale</label>
          <label class="flex items-center gap-1.5"><input type="checkbox" name="is_active" ${p.is_active !== 0 ? 'checked' : ''} class="accent-blue-600"> Active</label>
        </div>
        <button type="submit" class="h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold">${productId ? 'Save Changes' : 'Create Product'}</button>
      </form>`;

    wrap.querySelector('#cancel-prod-editor').addEventListener('click', () => wrap.classList.add('hidden'));
    wrap.querySelector('#prod-img-file').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const up = await api('/api/admin/uploads', { method: 'POST', body: { dataUrl: reader.result, filename: file.name, folder: 'products' } });
          const ta = wrap.querySelector('[name="images_text"]');
          ta.value = [ta.value.trim(), up.url].filter(Boolean).join('\n');
          showToast(`Image uploaded (${up.provider}).`, 'success');
        } catch (err) { showToast(err.message, 'error'); }
      };
      reader.readAsDataURL(file);
    });
    wrap.querySelector('#prod-save-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const images = String(fd.get('images_text') || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const body = {
        name: fd.get('name'),
        sku: fd.get('sku'),
        category_id: Number(fd.get('category_id')),
        brand: fd.get('brand'),
        stock_quantity: Number(fd.get('stock_quantity')),
        original_price: Number(fd.get('original_price')),
        selling_price: Number(fd.get('selling_price')),
        short_description: fd.get('short_description'),
        description: fd.get('description'),
        seo_title: fd.get('seo_title'),
        seo_description: fd.get('seo_description'),
        is_featured: fd.has('is_featured'),
        is_bestseller: fd.has('is_bestseller'),
        is_new_arrival: fd.has('is_new_arrival'),
        is_flash_sale: fd.has('is_flash_sale'),
        is_active: fd.has('is_active'),
        images: images.length ? images : ['https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80'],
      };
      try {
        if (productId) await api(`/api/admin/products/${productId}`, { method: 'PUT', body });
        else await api('/api/admin/products', { method: 'POST', body });
        showToast(productId ? 'Product updated!' : 'Product created!', 'success');
        renderProductsAdmin(el, q, page);
      } catch (err) { showToast(err.message, 'error'); }
    });
    wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  el.querySelector('#add-prod-btn')?.addEventListener('click', () => openEditor(null));
  el.querySelector('#prod-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    renderProductsAdmin(el, e.target.q.value.trim(), 1);
  });
  el.querySelectorAll('[data-edit-prod]').forEach((b) => b.addEventListener('click', () => openEditor(Number(b.dataset.editProd))));
  el.querySelectorAll('[data-del-prod]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Delete this product permanently?')) return;
    await api(`/api/admin/products/${b.dataset.delProd}`, { method: 'DELETE' });
    showToast('Product deleted.', 'info');
    renderProductsAdmin(el, q, page);
  }));
  el.querySelectorAll('[data-p-page]').forEach((b) => b.addEventListener('click', () => renderProductsAdmin(el, q, Number(b.dataset.pPage))));
}

// ---------- 3. CATEGORIES ----------
async function renderCategoriesAdmin(el) {
  const cats = await ensureCats();
  el.innerHTML = `
    <div class="space-y-6">
      <form id="cat-add-form" class="vsh-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <input name="name" required placeholder="New Category Name" class="vsh-input text-sm">
        <input name="image_url" placeholder="Image URL (HTTPS)" class="vsh-input text-sm">
        <input name="description" placeholder="Short description" class="vsh-input text-sm">
        <button type="submit" class="h-10 rounded-full vsh-btn-primary text-sm font-semibold">Add Category</button>
      </form>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${cats.map((c) => `
          <div class="vsh-card p-4 flex items-center gap-3">
            <img src="${escapeHtml(safeUrl(c.image_url))}" alt="" onerror="this.src='${FALLBACK_IMG}'" class="w-14 h-14 rounded-xl object-cover shrink-0 bg-[var(--surface-muted)]">
            <div class="flex-1 min-w-0">
              <div class="font-semibold truncate">${escapeHtml(c.name)}</div>
              <div class="text-xs text-[var(--text-subtle)]">${c.product_count} products · /${escapeHtml(c.slug)}</div>
            </div>
            <button type="button" data-del-cat="${c.id}" class="text-xs text-rose-600 hover:underline">Delete</button>
          </div>`).join('')}
      </div>
    </div>`;
  el.querySelector('#cat-add-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/admin/categories', { method: 'POST', body: Object.fromEntries(new FormData(e.target).entries()) });
      showToast('Category added!', 'success');
      renderCategoriesAdmin(el);
    } catch (err) { showToast(err.message, 'error'); }
  });
  el.querySelectorAll('[data-del-cat]').forEach((b) => b.addEventListener('click', async () => {
    try {
      await api(`/api/admin/categories/${b.dataset.delCat}`, { method: 'DELETE' });
      showToast('Category deleted.', 'info');
      renderCategoriesAdmin(el);
    } catch (err) { showToast(err.message, 'error'); }
  }));
}

// ---------- 4. ORDERS ----------
async function renderOrdersAdmin(el, q = '', status = '') {
  const { orders, statuses } = await api(`/api/admin/orders?q=${encodeURIComponent(q)}&status=${encodeURIComponent(status)}`);
  el.innerHTML = `
    <div class="space-y-5">
      <form id="ord-filter-form" class="flex flex-wrap gap-2.5">
        <input name="q" value="${escapeHtml(q)}" placeholder="Search order ID, customer, email..." class="vsh-input text-sm flex-1 min-w-[220px]">
        <select name="status" class="vsh-input text-sm">
          <option value="">All Statuses</option>
          ${statuses.map((s) => `<option value="${s}" ${status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <button type="submit" class="px-5 rounded-full vsh-btn-primary text-sm font-semibold">Filter</button>
      </form>
      <div class="vsh-card overflow-x-auto">
        <table class="w-full text-xs sm:text-sm min-w-[820px]">
          <thead class="text-[var(--text-subtle)] border-b border-[var(--border)] bg-[var(--surface-muted)]/50">
            <tr><th class="p-3.5 text-left">Order #</th><th class="p-3.5 text-left">Customer</th><th class="p-3.5 text-left">Date</th><th class="p-3.5 text-right">Total</th><th class="p-3.5 text-left">Status</th><th class="p-3.5 text-left">Update</th></tr>
          </thead>
          <tbody class="divide-y divide-[var(--border)]">
            ${orders.map((o) => `
              <tr>
                <td class="p-3.5 font-mono font-bold">${escapeHtml(o.order_number)}</td>
                <td class="p-3.5"><div>${escapeHtml(o.customer_name)}</div><div class="text-[11px] text-[var(--text-subtle)]">${escapeHtml(o.customer_email)}</div></td>
                <td class="p-3.5 text-[var(--text-muted)]">${formatDate(o.created_at)}</td>
                <td class="p-3.5 text-right font-bold tabular-nums">${formatINR(o.total_amount)}</td>
                <td class="p-3.5"><span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_BADGE[o.order_status] || ''}">${escapeHtml(o.order_status)}</span></td>
                <td class="p-3.5">
                  <select data-ord-status="${o.id}" class="vsh-input py-1 px-2 text-xs">
                    ${statuses.map((s) => `<option value="${s}" ${o.order_status === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
  el.querySelector('#ord-filter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    renderOrdersAdmin(el, e.target.q.value.trim(), e.target.status.value);
  });
  el.querySelectorAll('[data-ord-status]').forEach((sel) => sel.addEventListener('change', async () => {
    try {
      const r = await api(`/api/admin/orders/${sel.dataset.ordStatus}/status`, { method: 'PUT', body: { order_status: sel.value } });
      showToast(r.message, 'success');
      renderOrdersAdmin(el, q, status);
    } catch (err) { showToast(err.message, 'error'); }
  }));
}

// ---------- 5. CUSTOMERS ----------
async function renderCustomersAdmin(el, q = '') {
  const { customers } = await api(`/api/admin/customers?q=${encodeURIComponent(q)}`);
  el.innerHTML = `
    <div class="space-y-5">
      <form id="cust-search-form" class="flex gap-2 max-w-md">
        <input name="q" value="${escapeHtml(q)}" placeholder="Search customer name, email, phone..." class="flex-1 vsh-input text-sm">
        <button type="submit" class="px-4 rounded-xl vsh-btn-secondary text-sm">Search</button>
      </form>
      <div class="vsh-card overflow-x-auto">
        <table class="w-full text-xs sm:text-sm min-w-[740px]">
          <thead class="text-[var(--text-subtle)] border-b border-[var(--border)] bg-[var(--surface-muted)]/50">
            <tr><th class="p-3.5 text-left">Customer</th><th class="p-3.5 text-left">Phone</th><th class="p-3.5 text-center">Orders</th><th class="p-3.5 text-right">Spent</th><th class="p-3.5 text-center">Status</th><th class="p-3.5 text-right">Action</th></tr>
          </thead>
          <tbody class="divide-y divide-[var(--border)]">
            ${customers.map((c) => `
              <tr>
                <td class="p-3.5"><div class="font-semibold">${escapeHtml(c.full_name)}</div><div class="text-[11px] text-[var(--text-subtle)]">${escapeHtml(c.email)}</div></td>
                <td class="p-3.5 font-mono text-xs">${escapeHtml(c.phone)}</td>
                <td class="p-3.5 text-center tabular-nums">${c.order_count}</td>
                <td class="p-3.5 text-right font-semibold tabular-nums">${formatINR(c.total_spent)}</td>
                <td class="p-3.5 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${c.status === 'active' ? 'bg-emerald-500/15 text-emerald-700' : 'bg-rose-500/15 text-rose-600'}">${escapeHtml(c.status)}</span></td>
                <td class="p-3.5 text-right">
                  <button type="button" data-toggle-cust="${c.id}" data-next="${c.status === 'active' ? 'suspended' : 'active'}" class="text-xs font-semibold ${c.status === 'active' ? 'text-rose-600' : 'text-emerald-600'} hover:underline">${c.status === 'active' ? 'Suspend' : 'Activate'}</button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
  el.querySelector('#cust-search-form')?.addEventListener('submit', (e) => { e.preventDefault(); renderCustomersAdmin(el, e.target.q.value.trim()); });
  el.querySelectorAll('[data-toggle-cust]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/api/admin/customers/${b.dataset.toggleCust}/status`, { method: 'PUT', body: { status: b.dataset.next } });
    showToast('Customer status updated.', 'success');
    renderCustomersAdmin(el, q);
  }));
}

// ---------- 6. DISCOUNTS ----------
async function renderDiscountsAdmin(el) {
  await ensureCats();
  const { discounts } = await api('/api/admin/discounts');
  el.innerHTML = `
    <div class="space-y-6">
      <form id="disc-form" class="vsh-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input name="title" required placeholder="Campaign Title" class="vsh-input text-sm lg:col-span-2">
        <select name="discount_type" class="vsh-input text-sm"><option value="percentage">Percentage (%)</option><option value="fixed">Fixed Amount (₹)</option></select>
        <input name="discount_value" type="number" required placeholder="Value" class="vsh-input text-sm">
        <input name="min_purchase" type="number" value="0" placeholder="Min Purchase (₹)" class="vsh-input text-sm">
        <input name="max_discount" type="number" placeholder="Max Discount (₹)" class="vsh-input text-sm">
        <select name="category_id" class="vsh-input text-sm"><option value="">All Categories</option>${cachedCategories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}</select>
        <button type="submit" class="h-10 rounded-full vsh-btn-primary text-sm font-semibold">Create Discount</button>
      </form>
      <div class="vsh-card divide-y divide-[var(--border)]">
        ${discounts.map((d) => `
          <div class="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="font-semibold text-sm">${escapeHtml(d.title)} <span class="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${d.is_active ? 'bg-emerald-500/15 text-emerald-700' : 'bg-slate-500/15 text-slate-600'}">${d.is_active ? 'ACTIVE' : 'PAUSED'}</span></div>
              <div class="text-xs text-[var(--text-subtle)]">${d.discount_type === 'percentage' ? `${d.discount_value}%` : formatINR(d.discount_value)} off · Min ${formatINR(d.min_purchase)} ${d.category_name ? `· ${escapeHtml(d.category_name)}` : ''}</div>
            </div>
            <div class="flex gap-3 text-xs font-semibold">
              <button type="button" data-tog-disc="${d.id}" class="text-blue-600 hover:underline">${d.is_active ? 'Deactivate' : 'Activate'}</button>
              <button type="button" data-del-disc="${d.id}" class="text-rose-600 hover:underline">Delete</button>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
  el.querySelector('#disc-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api('/api/admin/discounts', {
      method: 'POST',
      body: {
        title: fd.get('title'),
        discount_type: fd.get('discount_type'),
        discount_value: Number(fd.get('discount_value')),
        min_purchase: Number(fd.get('min_purchase') || 0),
        max_discount: fd.get('max_discount') ? Number(fd.get('max_discount')) : null,
        category_id: fd.get('category_id') ? Number(fd.get('category_id')) : null,
      },
    });
    showToast('Discount campaign created!', 'success');
    renderDiscountsAdmin(el);
  });
  el.querySelectorAll('[data-tog-disc]').forEach((b) => b.addEventListener('click', async () => { await api(`/api/admin/discounts/${b.dataset.togDisc}/toggle`, { method: 'PUT' }); renderDiscountsAdmin(el); }));
  el.querySelectorAll('[data-del-disc]').forEach((b) => b.addEventListener('click', async () => { await api(`/api/admin/discounts/${b.dataset.delDisc}`, { method: 'DELETE' }); renderDiscountsAdmin(el); }));
}

// ---------- 7. COUPONS ----------
async function renderCouponsAdmin(el) {
  const { coupons } = await api('/api/admin/coupons');
  el.innerHTML = `
    <div class="space-y-6">
      <form id="coupon-add-form" class="vsh-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input name="code" required placeholder="CODE (e.g. DIWALI25)" class="vsh-input text-sm font-mono uppercase">
        <select name="discount_type" class="vsh-input text-sm"><option value="percentage">Percentage (%)</option><option value="fixed">Fixed (₹)</option></select>
        <input name="discount_value" type="number" required placeholder="Value" class="vsh-input text-sm">
        <input name="min_order_value" type="number" value="999" placeholder="Min Order (₹)" class="vsh-input text-sm">
        <input name="max_discount" type="number" placeholder="Max Cap (₹)" class="vsh-input text-sm">
        <input name="usage_limit" type="number" placeholder="Usage Limit" class="vsh-input text-sm">
        <input name="description" placeholder="Short description" class="vsh-input text-sm">
        <button type="submit" class="h-10 rounded-full vsh-btn-primary text-sm font-semibold">Create Coupon</button>
      </form>
      <div class="vsh-card overflow-x-auto">
        <table class="w-full text-xs sm:text-sm min-w-[680px]">
          <thead class="text-[var(--text-subtle)] border-b border-[var(--border)] bg-[var(--surface-muted)]/50">
            <tr><th class="p-3.5 text-left">Code</th><th class="p-3.5 text-left">Offer</th><th class="p-3.5 text-center">Usage</th><th class="p-3.5 text-center">Status</th><th class="p-3.5 text-right">Actions</th></tr>
          </thead>
          <tbody class="divide-y divide-[var(--border)]">
            ${coupons.map((c) => `
              <tr>
                <td class="p-3.5 font-mono font-bold">${escapeHtml(c.code)}</td>
                <td class="p-3.5">${c.discount_type === 'percentage' ? `${c.discount_value}%` : formatINR(c.discount_value)} off · min ${formatINR(c.min_order_value)}</td>
                <td class="p-3.5 text-center tabular-nums">${c.used_count} / ${c.usage_limit ?? '∞'}</td>
                <td class="p-3.5 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${c.is_active ? 'bg-emerald-500/15 text-emerald-700' : 'bg-slate-500/15 text-slate-600'}">${c.is_active ? 'Active' : 'Inactive'}</span></td>
                <td class="p-3.5 text-right space-x-2">
                  <button type="button" data-tog-cpn="${c.id}" class="text-xs font-semibold text-blue-600 hover:underline">Toggle</button>
                  <button type="button" data-del-cpn="${c.id}" class="text-xs font-semibold text-rose-600 hover:underline">Delete</button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
  el.querySelector('#coupon-add-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api('/api/admin/coupons', {
        method: 'POST',
        body: {
          code: fd.get('code'),
          description: fd.get('description'),
          discount_type: fd.get('discount_type'),
          discount_value: Number(fd.get('discount_value')),
          min_order_value: Number(fd.get('min_order_value') || 0),
          max_discount: fd.get('max_discount') ? Number(fd.get('max_discount')) : null,
          usage_limit: fd.get('usage_limit') ? Number(fd.get('usage_limit')) : null,
        },
      });
      showToast('Coupon created!', 'success');
      renderCouponsAdmin(el);
    } catch (err) { showToast(err.message, 'error'); }
  });
  el.querySelectorAll('[data-tog-cpn]').forEach((b) => b.addEventListener('click', async () => { await api(`/api/admin/coupons/${b.dataset.togCpn}/toggle`, { method: 'PUT' }); renderCouponsAdmin(el); }));
  el.querySelectorAll('[data-del-cpn]').forEach((b) => b.addEventListener('click', async () => { await api(`/api/admin/coupons/${b.dataset.delCpn}`, { method: 'DELETE' }); renderCouponsAdmin(el); }));
}

// ---------- 8. INVENTORY ----------
async function renderInventoryAdmin(el, filter = 'low') {
  const { items, logs } = await api(`/api/admin/inventory?filter=${filter}`);
  el.innerHTML = `
    <div class="space-y-6">
      <div class="flex gap-2">
        ${[['low', 'Low Stock (≤5)'], ['out', 'Out of Stock'], ['all', 'All SKUs']].map(([k, lbl]) => `
          <button type="button" data-inv-f="${k}" class="px-4 py-1.5 rounded-full text-xs font-semibold ${filter === k ? 'vsh-btn-primary' : 'vsh-btn-secondary'}">${lbl}</button>
        `).join('')}
      </div>
      <div class="vsh-card overflow-x-auto">
        <table class="w-full text-xs sm:text-sm min-w-[680px]">
          <thead class="text-[var(--text-subtle)] border-b border-[var(--border)] bg-[var(--surface-muted)]/50">
            <tr><th class="p-3.5 text-left">Product</th><th class="p-3.5 text-left">SKU</th><th class="p-3.5 text-center">Current Stock</th><th class="p-3.5 text-right">Quick Restock</th></tr>
          </thead>
          <tbody class="divide-y divide-[var(--border)]">
            ${items.map((p) => `
              <tr>
                <td class="p-3.5 font-medium">${escapeHtml(p.name)}</td>
                <td class="p-3.5 font-mono text-xs">${escapeHtml(p.sku)}</td>
                <td class="p-3.5 text-center font-bold tabular-nums">${p.stock_quantity}</td>
                <td class="p-3.5 text-right">
                  <div class="inline-flex items-center gap-1.5">
                    <input type="number" min="0" value="${p.stock_quantity}" data-inv-input="${p.id}" class="w-20 vsh-input py-1 px-2 text-xs text-center">
                    <button type="button" data-inv-save="${p.id}" class="px-3 py-1 rounded-lg vsh-btn-primary text-xs font-semibold">Save</button>
                  </div>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="vsh-card p-5 space-y-3">
        <h2 class="font-display font-bold text-base">Recent Inventory Audit Logs</h2>
        <div class="space-y-2 max-h-64 overflow-y-auto text-xs">
          ${logs.map((l) => `
            <div class="flex items-center justify-between gap-2 py-2 border-b border-[var(--border)] last:border-0">
              <div><strong>${escapeHtml(l.product_name)}</strong> · <span class="text-[var(--text-muted)]">${escapeHtml(l.reason)}</span></div>
              <div class="font-mono shrink-0 ${l.change_amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${l.change_amount >= 0 ? '+' : ''}${l.change_amount} (${l.previous_stock} → ${l.new_stock})</div>
            </div>`).join('')}
        </div>
      </div>
    </div>`;
  el.querySelectorAll('[data-inv-f]').forEach((b) => b.addEventListener('click', () => renderInventoryAdmin(el, b.dataset.invF)));
  el.querySelectorAll('[data-inv-save]').forEach((b) => b.addEventListener('click', async () => {
    const pid = b.dataset.invSave;
    const val = Number(el.querySelector(`[data-inv-input="${pid}"]`).value);
    await api(`/api/admin/inventory/${pid}`, { method: 'PUT', body: { stock_quantity: val, reason: 'Admin inventory update' } });
    showToast('Stock updated & logged.', 'success');
    renderInventoryAdmin(el, filter);
  }));
}

// ---------- 9. BLOGS ----------
async function renderBlogsAdmin(el) {
  const { blogs, categories } = await api('/api/admin/blogs');
  el.innerHTML = `
    <div class="space-y-6">
      <div class="flex justify-end"><button id="new-blog-btn" type="button" class="h-10 px-5 rounded-full vsh-btn-primary text-sm font-semibold">+ Write New Article</button></div>
      <div id="blog-editor-wrap" class="hidden"></div>
      <div class="vsh-card divide-y divide-[var(--border)]">
        ${blogs.map((b) => `
          <div class="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <img src="${escapeHtml(safeUrl(b.featured_image))}" alt="" class="w-24 h-16 rounded-xl object-cover shrink-0 bg-[var(--surface-muted)]">
            <div class="flex-1 min-w-0">
              <div class="font-semibold truncate">${escapeHtml(b.title)}</div>
              <div class="text-xs text-[var(--text-subtle)]">${escapeHtml(b.author_name)} · ${escapeHtml(b.status)} · ${b.views_count} views</div>
            </div>
            <div class="flex gap-3 text-xs font-semibold">
              <a href="/blog/${encodeURIComponent(b.slug)}" target="_blank" class="text-[var(--text-muted)] hover:underline">View</a>
              <button type="button" data-del-blog="${b.id}" class="text-rose-600 hover:underline">Delete</button>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
  el.querySelector('#new-blog-btn')?.addEventListener('click', () => {
    const wrap = el.querySelector('#blog-editor-wrap');
    wrap.classList.remove('hidden');
    wrap.innerHTML = `
      <form id="blog-save-form" class="vsh-card p-6 space-y-3 border-2 border-blue-600/30">
        <h2 class="font-display font-bold text-lg">Publish New Blog Article</h2>
        <input name="title" required placeholder="Article Title" class="w-full vsh-input text-sm">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input name="author_name" value="VSH Editorial" required placeholder="Author" class="vsh-input text-sm">
          <select name="blog_category_id" class="vsh-input text-sm">${categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}</select>
          <select name="status" class="vsh-input text-sm"><option value="published">Published</option><option value="draft">Draft</option></select>
        </div>
        <input name="featured_image" placeholder="Featured Image URL (HTTPS or /images/...)" value="/images/blog-ai-shopping.jpg" class="w-full vsh-input text-sm">
        <textarea name="excerpt" required rows="2" placeholder="Article Excerpt" class="w-full vsh-input text-sm"></textarea>
        <textarea name="content_html" required rows="6" placeholder="Article HTML Content (<p>...</p><h2>...</h2>)" class="w-full vsh-input text-xs font-mono"></textarea>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input name="seo_title" placeholder="SEO Title" class="vsh-input text-sm">
          <input name="seo_description" placeholder="SEO Meta Description" class="vsh-input text-sm">
        </div>
        <button type="submit" class="h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold">Publish Article</button>
      </form>`;
    wrap.querySelector('#blog-save-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/admin/blogs', { method: 'POST', body: Object.fromEntries(new FormData(e.target).entries()) });
        showToast('Blog article published!', 'success');
        renderBlogsAdmin(el);
      } catch (err) { showToast(err.message, 'error'); }
    });
  });
  el.querySelectorAll('[data-del-blog]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Delete this article?')) return;
    await api(`/api/admin/blogs/${b.dataset.delBlog}`, { method: 'DELETE' });
    renderBlogsAdmin(el);
  }));
}

// ---------- 10. REVIEWS ----------
async function renderReviewsAdmin(el) {
  const { reviews } = await api('/api/admin/reviews');
  el.innerHTML = `
    <div class="vsh-card divide-y divide-[var(--border)]">
      ${reviews.slice(0, 40).map((r) => `
        <div class="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div class="space-y-1">
            <div class="text-xs font-semibold">${escapeHtml(r.reviewer_name)} on <a href="/product/${encodeURIComponent(r.product_slug)}" target="_blank" class="text-blue-600 hover:underline">${escapeHtml(r.product_name)}</a> <span class="text-amber-500 ml-1">${'★'.repeat(r.rating)}</span></div>
            <p class="text-xs text-[var(--text-muted)]">${escapeHtml(r.comment)}</p>
          </div>
          <div class="flex gap-3 text-xs font-semibold shrink-0">
            <button type="button" data-tog-rev="${r.id}" class="text-blue-600 hover:underline">${r.is_approved ? 'Hide' : 'Approve'}</button>
            <button type="button" data-del-rev="${r.id}" class="text-rose-600 hover:underline">Delete</button>
          </div>
        </div>`).join('')}
    </div>`;
  el.querySelectorAll('[data-tog-rev]').forEach((b) => b.addEventListener('click', async () => { await api(`/api/admin/reviews/${b.dataset.togRev}/toggle`, { method: 'PUT' }); renderReviewsAdmin(el); }));
  el.querySelectorAll('[data-del-rev]').forEach((b) => b.addEventListener('click', async () => { await api(`/api/admin/reviews/${b.dataset.delRev}`, { method: 'DELETE' }); renderReviewsAdmin(el); }));
}

// ---------- 11. SETTINGS & BANNERS ----------
async function renderSettingsAdmin(el) {
  const [{ settings, newsletterCount, messages }, { banners }] = await Promise.all([
    api('/api/admin/settings'),
    api('/api/admin/banners'),
  ]);
  el.innerHTML = `
    <div class="space-y-6">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="vsh-card p-5"><div class="text-xs text-[var(--text-subtle)]">Newsletter Subscribers</div><div class="font-display font-bold text-3xl mt-1">${newsletterCount}</div></div>
        <div class="vsh-card p-5"><div class="text-xs text-[var(--text-subtle)]">Contact Inquiries</div><div class="font-display font-bold text-3xl mt-1">${messages.length}</div></div>
      </div>

      <form id="settings-form" class="vsh-card p-6 space-y-4">
        <h2 class="font-display font-bold text-lg">Storefront Settings</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <label>Site Name<input name="site_name" value="${escapeHtml(settings.site_name || 'VSH')}" class="w-full vsh-input mt-1"></label>
          <label>Tagline<input name="site_tagline" value="${escapeHtml(settings.site_tagline || '')}" class="w-full vsh-input mt-1"></label>
          <label class="md:col-span-2">Top Promotional Bar Text<input name="promo_bar_text" value="${escapeHtml(settings.promo_bar_text || '')}" class="w-full vsh-input mt-1"></label>
          <label>Support Email<input name="support_email" value="${escapeHtml(settings.support_email || '')}" class="w-full vsh-input mt-1"></label>
          <label>Support Phone<input name="support_phone" value="${escapeHtml(settings.support_phone || '')}" class="w-full vsh-input mt-1"></label>
          <label>Free Shipping Threshold (₹)<input name="free_shipping_threshold" value="${escapeHtml(settings.free_shipping_threshold || '999')}" class="w-full vsh-input mt-1"></label>
          <label>Standard Shipping Fee (₹)<input name="default_shipping_charge" value="${escapeHtml(settings.default_shipping_charge || '79')}" class="w-full vsh-input mt-1"></label>
          <label>Flash Sale Title<input name="flash_sale_title" value="${escapeHtml(settings.flash_sale_title || '')}" class="w-full vsh-input mt-1"></label>
          <label>Twitter / X URL<input name="social_twitter" value="${escapeHtml(settings.social_twitter || '')}" class="w-full vsh-input mt-1"></label>
        </div>
        <button type="submit" class="h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold">Save Settings</button>
      </form>

      <div class="vsh-card p-6 space-y-4">
        <h2 class="font-display font-bold text-lg">Homepage Hero Banners (${banners.length})</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          ${banners.map((b) => `
            <div class="border border-[var(--border)] rounded-2xl overflow-hidden">
              <img src="${escapeHtml(safeUrl(b.image_url))}" alt="" class="w-full h-28 object-cover">
              <div class="p-3 space-y-1 text-xs">
                <div class="font-semibold truncate">${escapeHtml(b.title)}</div>
                <button type="button" data-del-ban="${b.id}" class="text-rose-600 hover:underline font-semibold">Remove</button>
              </div>
            </div>`).join('')}
        </div>
      </div>

      ${messages.length ? `
      <div class="vsh-card p-6 space-y-3">
        <h2 class="font-display font-bold text-lg">Recent Contact Inquiries</h2>
        <div class="divide-y divide-[var(--border)] text-xs">
          ${messages.map((m) => `<div class="py-3"><strong>${escapeHtml(m.name)}</strong> (${escapeHtml(m.email)}) — <em>${escapeHtml(m.subject)}</em><p class="text-[var(--text-muted)] mt-1">${escapeHtml(m.message)}</p></div>`).join('')}
        </div>
      </div>` : ''}
    </div>`;

  el.querySelector('#settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await api('/api/admin/settings', { method: 'PUT', body: { settings: Object.fromEntries(new FormData(e.target).entries()) } });
    showToast('Settings saved!', 'success');
  });
  el.querySelectorAll('[data-del-ban]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/api/admin/banners/${b.dataset.delBan}`, { method: 'DELETE' });
    renderSettingsAdmin(el);
  }));
}

// ---------- 12. SEO MANAGER ----------
async function renderSeoAdmin(el) {
  const { seoSettings, products, blogs } = await api('/api/admin/seo');
  el.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-wrap gap-3 text-xs">
        <a href="/sitemap.xml" target="_blank" class="px-4 py-2 rounded-full vsh-btn-secondary font-mono font-semibold">View /sitemap.xml ↗</a>
        <a href="/robots.txt" target="_blank" class="px-4 py-2 rounded-full vsh-btn-secondary font-mono font-semibold">View /robots.txt ↗</a>
      </div>
      <form id="seo-global-form" class="vsh-card p-6 space-y-3">
        <h2 class="font-display font-bold text-lg">Global SEO Defaults</h2>
        <label class="block text-xs font-semibold">Default Website Title<input name="seo_default_title" value="${escapeHtml(seoSettings.seo_default_title || '')}" class="w-full vsh-input mt-1 text-sm"></label>
        <label class="block text-xs font-semibold">Default Meta Description<textarea name="seo_default_description" rows="2" class="w-full vsh-input mt-1 text-sm">${escapeHtml(seoSettings.seo_default_description || '')}</textarea></label>
        <label class="block text-xs font-semibold">Homepage Keywords<input name="seo_default_keywords" value="${escapeHtml(seoSettings.seo_default_keywords || '')}" class="w-full vsh-input mt-1 text-sm"></label>
        <label class="block text-xs font-semibold">Production Canonical Base URL<input name="seo_canonical_base" value="${escapeHtml(seoSettings.seo_canonical_base || '')}" class="w-full vsh-input mt-1 text-sm font-mono"></label>
        <button type="submit" class="h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold">Save Global SEO</button>
      </form>
      <div class="vsh-card p-6 space-y-3">
        <h2 class="font-display font-bold text-lg">Blog Article SEO</h2>
        <div class="space-y-3">
          ${blogs.map((b) => `
            <div class="p-3.5 rounded-xl border border-[var(--border)] grid grid-cols-1 md:grid-cols-12 gap-2 items-center text-xs">
              <div class="md:col-span-3 font-semibold truncate">${escapeHtml(b.title)}</div>
              <input data-bseo-title="${b.id}" value="${escapeHtml(b.seo_title || '')}" placeholder="SEO Title" class="md:col-span-4 vsh-input py-1.5 text-xs">
              <input data-bseo-desc="${b.id}" value="${escapeHtml(b.seo_description || '')}" placeholder="SEO Description" class="md:col-span-4 vsh-input py-1.5 text-xs">
              <button type="button" data-save-bseo="${b.id}" class="md:col-span-1 h-8 rounded-lg vsh-btn-primary font-semibold">Save</button>
            </div>`).join('')}
        </div>
      </div>
      <div class="vsh-card p-6 space-y-3">
        <h2 class="font-display font-bold text-lg">Top Products SEO (Sample)</h2>
        <div class="space-y-2.5 max-h-96 overflow-y-auto pr-1">
          ${products.slice(0, 15).map((p) => `
            <div class="p-3 rounded-xl border border-[var(--border)] grid grid-cols-1 md:grid-cols-12 gap-2 items-center text-xs">
              <div class="md:col-span-3 font-semibold truncate">${escapeHtml(p.name)}</div>
              <input data-pseo-title="${p.id}" value="${escapeHtml(p.seo_title || '')}" class="md:col-span-4 vsh-input py-1.5 text-xs">
              <input data-pseo-desc="${p.id}" value="${escapeHtml(p.seo_description || '')}" class="md:col-span-4 vsh-input py-1.5 text-xs">
              <button type="button" data-save-pseo="${p.id}" class="md:col-span-1 h-8 rounded-lg vsh-btn-primary font-semibold">Save</button>
            </div>`).join('')}
        </div>
      </div>
    </div>`;
  el.querySelector('#seo-global-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await api('/api/admin/settings', { method: 'PUT', body: { settings: Object.fromEntries(new FormData(e.target).entries()) } });
    showToast('Global SEO updated!', 'success');
  });
  el.querySelectorAll('[data-save-bseo]').forEach((b) => b.addEventListener('click', async () => {
    const id = b.dataset.saveBseo;
    await api(`/api/admin/seo/blog/${id}`, { method: 'PUT', body: { seo_title: el.querySelector(`[data-bseo-title="${id}"]`).value, seo_description: el.querySelector(`[data-bseo-desc="${id}"]`).value } });
    showToast('Blog SEO saved.', 'success');
  }));
  el.querySelectorAll('[data-save-pseo]').forEach((b) => b.addEventListener('click', async () => {
    const id = b.dataset.savePseo;
    await api(`/api/admin/seo/product/${id}`, { method: 'PUT', body: { seo_title: el.querySelector(`[data-pseo-title="${id}"]`).value, seo_description: el.querySelector(`[data-pseo-desc="${id}"]`).value } });
    showToast('Product SEO saved.', 'success');
  }));
}

// ---------- 13. ADMIN PROFILE ----------
async function renderProfileAdmin(el) {
  el.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
      <form id="adm-prof-form" class="vsh-card p-6 space-y-4">
        <h2 class="font-display font-bold text-lg">Administrator Profile</h2>
        <div><label class="text-xs font-semibold block mb-1">Full Name</label><input name="full_name" required value="${escapeHtml(currentAdmin?.full_name || '')}" class="w-full vsh-input text-sm"></div>
        <div><label class="text-xs font-semibold block mb-1">Email (read-only)</label><input disabled value="${escapeHtml(currentAdmin?.email || '')}" class="w-full vsh-input text-sm opacity-65"></div>
        <div><label class="text-xs font-semibold block mb-1">Role</label><input disabled value="${escapeHtml(currentAdmin?.role || 'super_admin')}" class="w-full vsh-input text-sm font-mono opacity-65"></div>
        <button type="submit" class="h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold">Update Profile</button>
      </form>
      <form id="adm-pw-form" class="vsh-card p-6 space-y-4">
        <h2 class="font-display font-bold text-lg">Rotate Admin Password</h2>
        <input type="password" name="current_password" required placeholder="Current Password" class="w-full vsh-input text-sm">
        <input type="password" name="new_password" required minlength="8" placeholder="New Password" class="w-full vsh-input text-sm">
        <input type="password" name="confirm_password" required minlength="8" placeholder="Confirm New Password" class="w-full vsh-input text-sm">
        <button type="submit" class="h-10 px-6 rounded-full vsh-btn-secondary text-sm font-semibold">Change Password</button>
      </form>
    </div>`;
  el.querySelector('#adm-prof-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = await api('/api/admin/profile', { method: 'PUT', body: { full_name: e.target.full_name.value } });
    currentAdmin = r.admin;
    showToast(r.message, 'success');
  });
  el.querySelector('#adm-pw-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await api('/api/admin/change-password', { method: 'POST', body: Object.fromEntries(new FormData(e.target).entries()) });
      showToast(r.message, 'success');
      e.target.reset();
    } catch (err) { showToast(err.message, 'error'); }
  });
}

// Bootstrap Admin Portal
(async () => {
  try {
    const res = await api('/api/admin/me');
    currentAdmin = res.admin;
    if (currentAdmin.must_change_password) renderForcePasswordChange();
    else renderShell();
  } catch {
    renderLoginScreen();
  }
})();

import {
  api,
  escapeHtml,
  safeUrl,
  formatINR,
  brandLogoSvg,
  refreshIcons,
  showToast,
  toggleTheme,
  toggleCompareId,
  updateCompareIndicators,
  updateHeaderCounters,
  setupDialogLightDismiss,
  observeReveals,
  starRatingHtml,
  recordSearchQuery,
  state,
  FALLBACK_IMG,
} from './core.js';
import { renderHome, cleanupHomeTimers } from './views-home.js';
import { renderCategoriesPage, renderProductsPage, renderProductDetails, renderComparePage } from './views-catalog.js';
import {
  renderLoginPage,
  renderRegisterPage,
  renderForgotPasswordPage,
  renderResetPasswordPage,
  renderCartPage,
  renderWishlistPage,
  renderCheckoutPage,
  renderProfilePage,
  renderOrdersPage,
  renderOrderDetailsPage,
} from './views-shop.js';
import {
  renderBlogListPage,
  renderBlogArticlePage,
  renderAboutPage,
  renderContactPage,
  renderFaqsPage,
  renderPolicyPage,
  renderNotFoundPage,
} from './views-content.js';

const appEl = document.getElementById('app');

// Render brand logos consistently across header, footer, mobile drawer
function initLogos() {
  const h = document.getElementById('header-logo');
  const f = document.getElementById('footer-logo');
  const m = document.getElementById('mobile-drawer-logo');
  if (h) h.innerHTML = brandLogoSvg({ size: 34 });
  if (f) f.innerHTML = brandLogoSvg({ size: 36 });
  if (m) m.innerHTML = brandLogoSvg({ size: 30 });
}

// Refresh authenticated session & counters
async function refreshSession() {
  try {
    const res = await api('/api/auth/me');
    state.user = res.user;
    state.cartCount = res.cartCount || 0;
    state.wishlistCount = res.wishlistCount || 0;
    if (res.user) {
      try {
        const wl = await api('/api/wishlist');
        state.wishlistIds = new Set((wl.items || []).map((i) => i.product_id));
      } catch {}
    } else {
      state.wishlistIds = new Set();
    }
  } catch {
    state.user = null;
  }
  updateHeaderCounters();
  renderAccountDropdown();
}
window.vshRefreshSession = refreshSession;

function renderAccountDropdown() {
  const dd = document.getElementById('account-dropdown');
  if (!dd) return;
  if (state.user) {
    dd.innerHTML = `
      <div class="px-3 py-2.5 border-b border-[var(--border)] mb-1">
        <div class="font-semibold text-sm truncate">${escapeHtml(state.user.full_name)}</div>
        <div class="text-xs text-[var(--text-subtle)] truncate">${escapeHtml(state.user.email)}</div>
      </div>
      <a href="/profile" data-link class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-[var(--surface-muted)] transition"><i data-lucide="user" class="w-4 h-4"></i> My Profile</a>
      <a href="/orders" data-link class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-[var(--surface-muted)] transition"><i data-lucide="package" class="w-4 h-4"></i> My Orders</a>
      <a href="/wishlist" data-link class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-[var(--surface-muted)] transition"><i data-lucide="heart" class="w-4 h-4"></i> Wishlist</a>
      <a href="/admin" class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-[var(--surface-muted)] transition text-blue-600"><i data-lucide="shield" class="w-4 h-4"></i> Admin Portal</a>
      <div class="border-t border-[var(--border)] mt-1 pt-1">
        <button id="dropdown-logout-btn" type="button" class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-rose-600 hover:bg-rose-500/10 transition"><i data-lucide="log-out" class="w-4 h-4"></i> Sign Out</button>
      </div>`;
    dd.querySelector('#dropdown-logout-btn')?.addEventListener('click', () => window.vshLogout());
  } else {
    dd.innerHTML = `
      <div class="p-2 space-y-2">
        <a href="/login" data-link class="w-full h-9 rounded-full vsh-btn-primary text-xs font-semibold flex items-center justify-center">Sign In</a>
        <a href="/register" data-link class="w-full h-9 rounded-full vsh-btn-secondary text-xs font-semibold flex items-center justify-center">Create Account</a>
      </div>
      <div class="border-t border-[var(--border)] mt-1 pt-1">
        <a href="/orders" data-link class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-[var(--surface-muted)]"><i data-lucide="package" class="w-4 h-4"></i> Track Orders</a>
        <a href="/admin" class="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-[var(--surface-muted)] text-blue-600"><i data-lucide="shield" class="w-4 h-4"></i> Admin Portal</a>
      </div>`;
  }
  refreshIcons();
}

window.vshLogout = async () => {
  try { await api('/api/auth/logout', { method: 'POST' }); } catch {}
  state.user = null;
  state.cartCount = 0;
  state.wishlistCount = 0;
  state.wishlistIds = new Set();
  updateHeaderCounters();
  renderAccountDropdown();
  showToast('Signed out of VSH.', 'info');
  navigate('/');
};

// Cart actions
window.vshAddToCart = async (productId, quantity = 1, { openDrawer = true } = {}) => {
  if (!state.user) {
    showToast('Please sign in to add items to your cart.', 'info');
    navigate(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    return false;
  }
  try {
    const res = await api('/api/cart/items', { method: 'POST', body: { product_id: Number(productId), quantity } });
    state.cartCount = res.summary.itemCount;
    updateHeaderCounters();
    showToast(res.message || 'Added to cart!', 'success');
    if (openDrawer) openCartDrawer(res);
    return true;
  } catch (err) {
    showToast(err.message, 'error');
    return false;
  }
};

async function openCartDrawer(preloaded = null) {
  const drawer = document.getElementById('cart-drawer');
  const body = document.getElementById('cart-drawer-body');
  const footer = document.getElementById('cart-drawer-footer');
  if (!drawer) return;
  drawer.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  if (!state.user) {
    body.innerHTML = `<div class="py-12 text-center space-y-4"><i data-lucide="shopping-bag" class="w-10 h-10 mx-auto text-[var(--text-subtle)]"></i><p class="text-sm text-[var(--text-muted)]">Sign in to save items in your persistent cart.</p><a href="/login" data-link class="inline-flex h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold items-center">Sign In</a></div>`;
    footer.innerHTML = '';
    refreshIcons();
    return;
  }
  body.innerHTML = `<div class="space-y-3"><div class="vsh-skeleton h-20"></div><div class="vsh-skeleton h-20"></div></div>`;
  try {
    const data = preloaded || (await api('/api/cart'));
    state.cartCount = data.summary.itemCount;
    updateHeaderCounters();
    if (data.items.length === 0) {
      body.innerHTML = `<div class="py-14 text-center space-y-3"><i data-lucide="shopping-bag" class="w-10 h-10 mx-auto text-[var(--text-subtle)]"></i><p class="font-semibold">Your cart is empty</p><a href="/products" data-link class="inline-flex h-10 px-5 rounded-full vsh-btn-primary text-xs font-semibold items-center">Shop Now</a></div>`;
      footer.innerHTML = '';
    } else {
      body.innerHTML = `<div class="space-y-3">${data.items.map((it) => `
        <div class="flex gap-3 p-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <img src="${escapeHtml(safeUrl(it.image_url))}" alt="" onerror="this.src='${FALLBACK_IMG}'" class="w-16 h-16 rounded-xl object-cover shrink-0 bg-[var(--surface-muted)]">
          <div class="flex-1 min-w-0">
            <a href="/product/${encodeURIComponent(it.slug)}" data-link class="text-sm font-medium line-clamp-1 hover:text-blue-600">${escapeHtml(it.name)}</a>
            <div class="text-xs font-bold tabular-nums mt-0.5">${formatINR(it.selling_price)}</div>
            <div class="flex items-center justify-between mt-2">
              <div class="inline-flex items-center rounded-full border border-[var(--border)] text-xs">
                <button type="button" data-dqty="${it.product_id}" data-val="${it.quantity - 1}" class="px-2 py-0.5 hover:bg-[var(--surface-muted)] rounded-l-full">−</button>
                <span class="px-2 font-mono tabular-nums">${it.quantity}</span>
                <button type="button" data-dqty="${it.product_id}" data-val="${it.quantity + 1}" class="px-2 py-0.5 hover:bg-[var(--surface-muted)] rounded-r-full">+</button>
              </div>
              <button type="button" data-drem="${it.product_id}" class="text-[11px] text-rose-600 hover:underline">Remove</button>
            </div>
          </div>
        </div>`).join('')}</div>`;
      footer.innerHTML = `
        <div class="space-y-3">
          <div class="flex justify-between text-sm"><span class="text-[var(--text-muted)]">Subtotal</span><span class="font-display font-bold text-lg tabular-nums">${formatINR(data.summary.subtotal)}</span></div>
          <div class="text-[11px] text-[var(--text-subtle)]">${data.summary.shippingCharge === 0 ? '✓ Unlocked FREE Express Shipping' : `Add ${formatINR(data.summary.freeShippingThreshold - data.summary.subtotal)} more for FREE shipping`}</div>
          <div class="grid grid-cols-2 gap-2.5">
            <a href="/cart" data-link class="h-11 rounded-full vsh-btn-secondary text-xs font-semibold flex items-center justify-center">View Cart</a>
            <a href="/checkout" data-link class="h-11 rounded-full vsh-btn-primary text-xs font-semibold flex items-center justify-center">Checkout</a>
          </div>
        </div>`;
      body.querySelectorAll('[data-dqty]').forEach((b) => b.addEventListener('click', async () => {
        const next = await api(`/api/cart/items/${b.dataset.dqty}`, { method: 'PUT', body: { quantity: Number(b.dataset.val) } });
        openCartDrawer(next);
      }));
      body.querySelectorAll('[data-drem]').forEach((b) => b.addEventListener('click', async () => {
        const next = await api(`/api/cart/items/${b.dataset.drem}`, { method: 'DELETE' });
        openCartDrawer(next);
      }));
    }
    refreshIcons();
  } catch (err) {
    body.innerHTML = `<p class="text-sm text-rose-600">${escapeHtml(err.message)}</p>`;
  }
}

function closeCartDrawer() {
  document.getElementById('cart-drawer')?.classList.add('hidden');
  document.body.style.overflow = '';
}

// Quick View modal
async function openQuickView(slug) {
  const dialog = document.getElementById('quick-view-dialog');
  const box = document.getElementById('quick-view-content');
  if (!dialog || !box) return;
  box.innerHTML = `<div class="vsh-skeleton h-72 w-full"></div>`;
  dialog.showModal();
  try {
    const { product: p } = await api(`/api/products/${encodeURIComponent(slug)}`);
    const img = safeUrl(p.images?.[0]?.image_url);
    box.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
        <div class="aspect-square rounded-2xl overflow-hidden bg-[var(--surface-muted)]">
          <img src="${escapeHtml(img)}" alt="${escapeHtml(p.name)}" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover">
        </div>
        <div class="space-y-3.5">
          <div class="text-xs font-mono uppercase tracking-widest text-blue-600 font-semibold">${escapeHtml(p.brand)}</div>
          <h2 id="qv-title" class="font-display font-bold text-2xl leading-tight">${escapeHtml(p.name)}</h2>
          ${starRatingHtml(p.rating_avg, p.rating_count)}
          <div class="flex items-baseline gap-2.5">
            <span class="font-display font-bold text-2xl tabular-nums">${formatINR(p.selling_price)}</span>
            ${p.original_price > p.selling_price ? `<span class="text-sm text-[var(--text-subtle)] line-through tabular-nums">${formatINR(p.original_price)}</span>` : ''}
          </div>
          <p class="text-sm text-[var(--text-muted)] line-clamp-3">${escapeHtml(p.short_description || '')}</p>
          <div class="flex flex-col gap-2 pt-2">
            <button type="button" id="qv-add-btn" class="h-11 rounded-full vsh-btn-primary text-sm font-semibold">Add to Cart</button>
            <a href="/product/${encodeURIComponent(p.slug)}" data-link class="h-10 rounded-full vsh-btn-secondary text-sm font-semibold flex items-center justify-center">View Full Details</a>
          </div>
        </div>
      </div>`;
    box.querySelector('#qv-add-btn')?.addEventListener('click', async () => {
      dialog.close();
      await window.vshAddToCart(p.id, 1);
    });
    box.querySelector('a[data-link]')?.addEventListener('click', () => dialog.close());
  } catch (err) {
    box.innerHTML = `<p class="text-sm text-rose-600">${escapeHtml(err.message)}</p>`;
  }
}

// Client-side SPA Router
async function renderRoute() {
  cleanupHomeTimers();
  closeCartDrawer();
  document.getElementById('mobile-nav-drawer')?.classList.add('hidden');
  document.getElementById('account-dropdown')?.classList.add('hidden');
  document.getElementById('search-suggest-panel')?.classList.add('hidden');

  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  appEl.innerHTML = `<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"><div class="vsh-skeleton h-80 w-full rounded-3xl"></div></div>`;

  try {
    let m;
    if (path === '/') await renderHome(appEl);
    else if (path === '/categories') await renderCategoriesPage(appEl);
    else if ((m = path.match(/^\/category\/([^/]+)$/))) await renderProductsPage(appEl, { categorySlug: decodeURIComponent(m[1]) });
    else if (path === '/products') await renderProductsPage(appEl);
    else if (path === '/search') await renderProductsPage(appEl, { isSearch: true });
    else if ((m = path.match(/^\/product\/([^/]+)$/))) await renderProductDetails(appEl, decodeURIComponent(m[1]));
    else if (path === '/compare') await renderComparePage(appEl);
    else if (path === '/cart') await renderCartPage(appEl);
    else if (path === '/wishlist') await renderWishlistPage(appEl);
    else if (path === '/checkout') await renderCheckoutPage(appEl);
    else if (path === '/login') await renderLoginPage(appEl);
    else if (path === '/register') await renderRegisterPage(appEl);
    else if (path === '/forgot-password') await renderForgotPasswordPage(appEl);
    else if (path === '/reset-password') await renderResetPasswordPage(appEl);
    else if (path === '/profile') await renderProfilePage(appEl);
    else if (path === '/orders') await renderOrdersPage(appEl);
    else if ((m = path.match(/^\/order\/([^/]+)$/))) await renderOrderDetailsPage(appEl, decodeURIComponent(m[1]));
    else if (path === '/blog') await renderBlogListPage(appEl);
    else if ((m = path.match(/^\/blog\/([^/]+)$/))) await renderBlogArticlePage(appEl, decodeURIComponent(m[1]));
    else if (path === '/about') renderAboutPage(appEl);
    else if (path === '/contact') renderContactPage(appEl);
    else if (path === '/faqs') renderFaqsPage(appEl);
    else if (path === '/privacy') renderPolicyPage(appEl, 'privacy');
    else if (path === '/terms') renderPolicyPage(appEl, 'terms');
    else if (path === '/returns') renderPolicyPage(appEl, 'returns');
    else if (path === '/shipping') renderPolicyPage(appEl, 'shipping');
    else renderNotFoundPage(appEl);
  } catch (err) {
    if (err.status === 404) renderNotFoundPage(appEl);
    else {
      appEl.innerHTML = `<section class="max-w-lg mx-auto px-4 py-16 text-center"><div class="vsh-card p-8 space-y-3"><h1 class="font-display font-bold text-2xl">Something went wrong</h1><p class="text-sm text-[var(--text-muted)]">${escapeHtml(err.message)}</p><a href="/" data-link class="inline-flex h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold items-center mt-2">Return Home</a></div></section>`;
    }
  }

  refreshIcons();
  observeReveals();
  updateCompareIndicators();
}

function navigate(url) {
  if (url === window.location.pathname + window.location.search) {
    renderRoute();
    return;
  }
  history.pushState({}, '', url);
  window.scrollTo({ top: 0, behavior: 'instant' });
  renderRoute();
}
window.vshNavigate = navigate;

// Search autocomplete
function setupSearchAutocomplete() {
  const input = document.getElementById('header-search-input');
  const panel = document.getElementById('search-suggest-panel');
  const form = document.getElementById('header-search-form');
  const mobileForm = document.getElementById('mobile-search-form');
  if (!input || !panel) return;

  let timer = null;
  const loadSuggest = async (q) => {
    try {
      const data = await api(`/api/search/suggest?q=${encodeURIComponent(q)}`);
      if (!q && (state.searchHistory.length || data.popular.length)) {
        panel.innerHTML = `
          ${state.searchHistory.length ? `<div class="mb-3"><div class="text-[10px] font-mono uppercase tracking-wider text-[var(--text-subtle)] px-2 mb-1.5">Recent Searches</div><div class="flex flex-wrap gap-1.5 px-2">${state.searchHistory.map((s) => `<a href="/search?q=${encodeURIComponent(s)}" data-link class="px-2.5 py-1 rounded-full vsh-surface-muted text-xs hover:text-blue-600">${escapeHtml(s)}</a>`).join('')}</div></div>` : ''}
          <div><div class="text-[10px] font-mono uppercase tracking-wider text-[var(--text-subtle)] px-2 mb-1.5">Popular Searches</div><div class="flex flex-wrap gap-1.5 px-2">${data.popular.map((s) => `<a href="/search?q=${encodeURIComponent(s)}" data-link class="px-2.5 py-1 rounded-full border border-[var(--border)] text-xs hover:border-blue-500">${escapeHtml(s)}</a>`).join('')}</div></div>`;
      } else if (data.suggestions.length || data.categories.length) {
        panel.innerHTML = `
          ${data.categories.length ? `<div class="mb-2 flex flex-wrap gap-1.5 px-2">${data.categories.map((c) => `<a href="/category/${encodeURIComponent(c.slug)}" data-link class="px-2.5 py-1 rounded-full vsh-badge-accent text-xs font-medium">${escapeHtml(c.name)}</a>`).join('')}</div>` : ''}
          <div class="divide-y divide-[var(--border)]">
            ${data.suggestions.map((p) => `
              <a href="/product/${encodeURIComponent(p.slug)}" data-link class="flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--surface-muted)] transition">
                <img src="${escapeHtml(safeUrl(p.image_url))}" alt="" class="w-10 h-10 rounded-lg object-cover bg-[var(--surface-muted)]">
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-medium truncate">${escapeHtml(p.name)}</div>
                  <div class="text-[11px] text-[var(--text-subtle)]">${escapeHtml(p.brand)} · ${escapeHtml(p.category_name)}</div>
                </div>
                <span class="font-display font-bold text-sm tabular-nums">${formatINR(p.selling_price)}</span>
              </a>`).join('')}
          </div>
          <a href="/search?q=${encodeURIComponent(q)}" data-link class="block text-center text-xs font-semibold text-blue-600 pt-2.5 pb-1 hover:underline">See all results for “${escapeHtml(q)}” →</a>`;
      } else {
        panel.innerHTML = `<div class="p-4 text-center text-xs text-[var(--text-muted)]">No instant matches for “${escapeHtml(q)}”. Press Enter to search full catalogue.</div>`;
      }
      panel.classList.remove('hidden');
    } catch {}
  };

  input.addEventListener('focus', () => loadSuggest(input.value.trim()));
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => loadSuggest(input.value.trim()), 200);
  });
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    panel.classList.add('hidden');
    if (q) { recordSearchQuery(q); navigate(`/search?q=${encodeURIComponent(q)}`); }
  });
  mobileForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = document.getElementById('mobile-search-input').value.trim();
    if (q) { recordSearchQuery(q); navigate(`/search?q=${encodeURIComponent(q)}`); }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#header-search-wrap')) panel.classList.add('hidden');
  });
}

// Mobile drawer population
function initMobileDrawer() {
  const links = document.getElementById('mobile-nav-links');
  if (!links) return;
  const items = [
    ['/', 'home', 'Home'],
    ['/products', 'compass', 'All Products'],
    ['/categories', 'layout-grid', 'All Categories'],
    ['/products?flashSale=1', 'zap', 'Flash Deals'],
    ['/products?bestseller=1', 'flame', 'Bestsellers'],
    ['/compare', 'scale', 'Compare Products'],
    ['/blog', 'book-open', 'VSH Journal'],
    ['/orders', 'package', 'My Orders'],
    ['/wishlist', 'heart', 'Saved Wishlist'],
    ['/about', 'info', 'About VSH'],
    ['/contact', 'mail', 'Contact Support'],
    ['/faqs', 'help-circle', 'FAQs'],
  ];
  links.innerHTML = items.map(([href, icon, label]) => `
    <a href="${href}" data-link class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[var(--surface-muted)] font-medium transition">
      <i data-lucide="${icon}" class="w-4 h-4 text-[var(--text-subtle)]"></i> ${label}
    </a>`).join('') + `<div class="border-t border-[var(--border)] my-3"></div><a href="/admin" class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-blue-600 font-semibold hover:bg-blue-600/10"><i data-lucide="shield" class="w-4 h-4"></i> Admin Portal</a>`;
}

// Global event delegation
document.addEventListener('click', async (e) => {
  const link = e.target.closest('a[data-link]');
  if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    const href = link.getAttribute('href');
    if (href && href.startsWith('/')) {
      e.preventDefault();
      navigate(href);
      return;
    }
  }

  const closeBtn = e.target.closest('[data-dialog-close]');
  if (closeBtn) {
    document.getElementById(closeBtn.dataset.dialogClose)?.close();
    return;
  }

  const actionBtn = e.target.closest('[data-action]');
  if (actionBtn) {
    const action = actionBtn.dataset.action;
    if (action === 'add-cart') {
      await window.vshAddToCart(Number(actionBtn.dataset.id), 1);
    } else if (action === 'quick-view') {
      await openQuickView(actionBtn.dataset.slug);
    } else if (action === 'compare') {
      toggleCompareId(Number(actionBtn.dataset.id));
    } else if (action === 'wishlist') {
      if (!state.user) {
        showToast('Please sign in to save items to your wishlist.', 'info');
        navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      try {
        const pid = Number(actionBtn.dataset.id);
        const res = await api('/api/wishlist/toggle', { method: 'POST', body: { product_id: pid } });
        if (res.saved) state.wishlistIds.add(pid);
        else state.wishlistIds.delete(pid);
        state.wishlistCount = res.count;
        updateHeaderCounters();
        actionBtn.classList.toggle('text-rose-500', res.saved);
        const heart = actionBtn.querySelector('svg');
        if (heart) heart.classList.toggle('fill-rose-500', res.saved);
        showToast(res.message, res.saved ? 'success' : 'info');
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  }
});

// Bootstrapping
window.addEventListener('popstate', renderRoute);
window.addEventListener('vsh:compare-changed', updateCompareIndicators);

document.getElementById('theme-toggle-btn')?.addEventListener('click', toggleTheme);
document.getElementById('cart-drawer-btn')?.addEventListener('click', () => openCartDrawer());
document.getElementById('cart-drawer-close')?.addEventListener('click', closeCartDrawer);
document.getElementById('cart-drawer-backdrop')?.addEventListener('click', closeCartDrawer);
document.getElementById('mobile-menu-btn')?.addEventListener('click', () => document.getElementById('mobile-nav-drawer')?.classList.remove('hidden'));
document.getElementById('mobile-nav-close')?.addEventListener('click', () => document.getElementById('mobile-nav-drawer')?.classList.add('hidden'));
document.getElementById('mobile-nav-backdrop')?.addEventListener('click', () => document.getElementById('mobile-nav-drawer')?.classList.add('hidden'));
document.getElementById('account-menu-btn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const dd = document.getElementById('account-dropdown');
  const open = !dd.classList.contains('hidden');
  dd.classList.toggle('hidden', open);
  e.currentTarget.setAttribute('aria-expanded', String(!open));
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#account-menu-wrap')) {
    document.getElementById('account-dropdown')?.classList.add('hidden');
  }
});
document.getElementById('compare-clear-btn')?.addEventListener('click', () => {
  state.compareIds = [];
  try { localStorage.setItem('vsh-compare', '[]'); } catch {}
  updateCompareIndicators();
});

// Back-to-top button
const btt = document.getElementById('back-to-top');
window.addEventListener('scroll', () => {
  if (btt) btt.classList.toggle('hidden', window.scrollY < 500);
}, { passive: true });
btt?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// Light-dismiss fallback for native <dialog>
setupDialogLightDismiss(document.getElementById('quick-view-dialog'));

(async () => {
  initLogos();
  initMobileDrawer();
  setupSearchAutocomplete();
  await refreshSession();
  await renderRoute();
})();

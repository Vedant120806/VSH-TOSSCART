// VSH Core Utilities, Design System Components & Client State

export const FALLBACK_IMG = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#F2F1EC"/><rect x="180" y="180" width="240" height="240" rx="40" fill="#E5E7EB"/><path d="M235 265L290 365H312L348 292L370 335" stroke="#2563EB" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`
)}`;

export const state = {
  user: null,
  cartCount: 0,
  wishlistCount: 0,
  wishlistIds: new Set(),
  categories: [],
  settings: {},
  compareIds: loadJson('vsh-compare', []),
  recentIds: loadJson('vsh-recent', []),
  searchHistory: loadJson('vsh-search-history', []),
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(url) {
  if (!url) return FALLBACK_IMG;
  const s = String(url).trim();
  if (s.startsWith('/') || s.startsWith('data:image/') || s.startsWith('https://') || s.startsWith('http://')) {
    return s;
  }
  return FALLBACK_IMG;
}

export function formatINR(amount) {
  const n = Number(amount || 0);
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

export function formatDate(str) {
  if (!str) return '';
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function brandLogoSvg({ compact = false, size = 34 } = {}) {
  const icon = `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="shrink-0">
      <defs>
        <linearGradient id="vshLogoG" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#2563EB"/>
          <stop offset="55%" stop-color="#7C3AED"/>
          <stop offset="100%" stop-color="#06B6D4"/>
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" class="fill-[#0F1115] dark:fill-[#1A2030]"/>
      <rect x="1" y="1" width="62" height="62" rx="15" stroke="url(#vshLogoG)" stroke-opacity="0.35" stroke-width="1.5"/>
      <path d="M14 19L28 46H34L44 25L50 37" stroke="url(#vshLogoG)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M22 19L31 37L40 19" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.94"/>
      <circle cx="50" cy="18" r="4" fill="#06B6D4"/>
    </svg>`;
  if (compact) return icon;
  return `
    <span class="inline-flex items-center gap-2.5 select-none">
      ${icon}
      <span class="flex flex-col leading-none">
        <span class="font-display font-bold text-[1.28rem] tracking-[-0.04em] text-[var(--text)]">VSH</span>
        <span class="text-[9px] font-mono uppercase tracking-[0.22em] text-[var(--text-subtle)] mt-0.5">Future Commerce</span>
      </span>
    </span>`;
}

export async function api(path, options = {}) {
  const opts = {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  };
  if (opts.body && typeof opts.body !== 'string') {
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(path, opts);
  let data = {};
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export function refreshIcons() {
  if (window.lucide?.createIcons) {
    window.lucide.createIcons();
  }
}

export function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const colors = {
    success: 'border-emerald-500/30 bg-[var(--surface)] text-[var(--text)]',
    error: 'border-rose-500/40 bg-[var(--surface)] text-[var(--text)]',
    info: 'border-blue-500/30 bg-[var(--surface)] text-[var(--text)]',
  };
  const iconMap = {
    success: '<span class="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">✓</span>',
    error: '<span class="w-6 h-6 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">!</span>',
    info: '<span class="w-6 h-6 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">i</span>',
  };
  const el = document.createElement('div');
  el.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-elevated text-sm font-medium transition-all duration-300 translate-y-2 opacity-0 ${colors[type] || colors.info}`;
  el.innerHTML = `${iconMap[type] || iconMap.info}<span class="flex-1 leading-snug">${escapeHtml(message)}</span>`;
  container.appendChild(el);
  requestAnimationFrame(() => {
    el.classList.remove('translate-y-2', 'opacity-0');
  });
  setTimeout(() => {
    el.classList.add('opacity-0', 'translate-y-1');
    setTimeout(() => el.remove(), 300);
  }, 3400);
}

export function starRatingHtml(rating = 0, count = null) {
  const r = Number(rating || 0).toFixed(1);
  return `
    <span class="inline-flex items-center gap-1 text-xs">
      <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-semibold tabular-nums">
        ★ ${escapeHtml(r)}
      </span>
      ${count != null ? `<span class="text-[var(--text-subtle)] tabular-nums">(${Number(count).toLocaleString('en-IN')})</span>` : ''}
    </span>`;
}

export function productCardHtml(p) {
  const isSaved = state.wishlistIds.has(p.id);
  const inCompare = state.compareIds.includes(p.id);
  const disc = Number(p.discount_percentage || 0);
  const imgUrl = safeUrl(p.image_url);
  const outOfStock = Number(p.stock_quantity || 0) <= 0;
  return `
    <article class="vsh-card vsh-card-interactive group flex flex-col overflow-hidden h-full reveal-item">
      <div class="relative aspect-square overflow-hidden bg-[var(--surface-muted)]">
        <a href="/product/${encodeURIComponent(p.slug)}" data-link class="block w-full h-full">
          <img
            src="${escapeHtml(imgUrl)}"
            alt="${escapeHtml(p.name)}"
            loading="lazy"
            decoding="async"
            onerror="this.src='${FALLBACK_IMG}'"
            class="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
          >
        </a>
        <div class="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          ${disc > 0 ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0F1115]/88 text-white backdrop-blur-sm tabular-nums">-${Math.round(disc)}%</span>` : ''}
          ${p.is_flash_sale ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-blue-600 to-violet-600 text-white uppercase tracking-wider">Flash</span>` : ''}
          ${!p.is_flash_sale && p.is_new_arrival ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/90 text-[#0F1115] uppercase tracking-wider">New</span>` : ''}
        </div>
        <div class="absolute top-3 right-3 flex flex-col gap-1.5">
          <button type="button" data-action="wishlist" data-id="${p.id}" aria-label="${isSaved ? 'Remove from wishlist' : 'Add to wishlist'}"
            class="w-8 h-8 rounded-full bg-white/90 dark:bg-[#11151E]/90 backdrop-blur border border-black/5 dark:border-white/10 flex items-center justify-center shadow-sm hover:scale-110 transition ${isSaved ? 'text-rose-500' : 'text-slate-600 dark:text-slate-300'}">
            <i data-lucide="heart" class="w-4 h-4 ${isSaved ? 'fill-rose-500' : ''}"></i>
          </button>
          <button type="button" data-action="quick-view" data-slug="${escapeHtml(p.slug)}" aria-label="Quick view ${escapeHtml(p.name)}"
            class="w-8 h-8 rounded-full bg-white/90 dark:bg-[#11151E]/90 backdrop-blur border border-black/5 dark:border-white/10 flex items-center justify-center shadow-sm text-slate-600 dark:text-slate-300 hover:text-blue-600 hover:scale-110 transition sm:opacity-0 sm:group-hover:opacity-100">
            <i data-lucide="eye" class="w-4 h-4"></i>
          </button>
          <button type="button" data-action="compare" data-id="${p.id}" aria-label="Compare ${escapeHtml(p.name)}"
            class="w-8 h-8 rounded-full bg-white/90 dark:bg-[#11151E]/90 backdrop-blur border border-black/5 dark:border-white/10 flex items-center justify-center shadow-sm hover:scale-110 transition sm:opacity-0 sm:group-hover:opacity-100 ${inCompare ? 'text-blue-600' : 'text-slate-600 dark:text-slate-300'}">
            <i data-lucide="scale" class="w-3.5 h-3.5"></i>
          </button>
        </div>
        ${outOfStock ? `<div class="absolute inset-x-0 bottom-0 py-1.5 bg-black/70 text-white text-[11px] font-semibold text-center uppercase tracking-wider">Out of Stock</div>` : ''}
      </div>
      <div class="p-3.5 sm:p-4 flex flex-col flex-1 gap-2">
        <div class="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-[var(--text-subtle)] font-medium">
          <span class="truncate">${escapeHtml(p.brand)}</span>
          ${starRatingHtml(p.rating_avg)}
        </div>
        <a href="/product/${encodeURIComponent(p.slug)}" data-link class="font-medium text-sm leading-snug text-[var(--text)] hover:text-blue-600 dark:hover:text-blue-400 transition line-clamp-2">
          ${escapeHtml(p.name)}
        </a>
        <div class="mt-auto pt-2 flex items-end justify-between gap-2">
          <div>
            <div class="font-display font-bold text-base sm:text-[1.08rem] text-[var(--text)] tabular-nums">${formatINR(p.selling_price)}</div>
            ${Number(p.original_price) > Number(p.selling_price) ? `<div class="text-xs text-[var(--text-subtle)] line-through tabular-nums">${formatINR(p.original_price)}</div>` : ''}
          </div>
          <button type="button" data-action="add-cart" data-id="${p.id}" ${outOfStock ? 'disabled' : ''}
            class="h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shrink-0 ${outOfStock ? 'bg-[var(--surface-muted)] text-[var(--text-subtle)] cursor-not-allowed' : 'bg-[var(--text)] text-[var(--bg)] hover:bg-blue-600 hover:text-white'}">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i>
            <span class="hidden sm:inline">${outOfStock ? 'Sold Out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>`;
}

export function skeletonGridHtml(count = 8) {
  return Array.from({ length: count })
    .map(
      () => `<div class="vsh-card p-3 space-y-3"><div class="vsh-skeleton aspect-square w-full"></div><div class="vsh-skeleton h-3 w-1/3"></div><div class="vsh-skeleton h-4 w-5/6"></div><div class="vsh-skeleton h-6 w-1/2"></div></div>`
    )
    .join('');
}

export function recordRecentlyViewed(productId) {
  if (!productId) return;
  const id = Number(productId);
  state.recentIds = [id, ...state.recentIds.filter((x) => x !== id)].slice(0, 10);
  saveJson('vsh-recent', state.recentIds);
}

export function recordSearchQuery(q) {
  const s = String(q || '').trim();
  if (!s) return;
  state.searchHistory = [s, ...state.searchHistory.filter((x) => x.toLowerCase() !== s.toLowerCase())].slice(0, 8);
  saveJson('vsh-search-history', state.searchHistory);
}

export function toggleCompareId(id) {
  const num = Number(id);
  if (state.compareIds.includes(num)) {
    state.compareIds = state.compareIds.filter((x) => x !== num);
    showToast('Removed from comparison list.', 'info');
  } else {
    if (state.compareIds.length >= 4) {
      showToast('You can compare up to 4 products at a time.', 'error');
      return;
    }
    state.compareIds = [...state.compareIds, num];
    showToast('Added to comparison list.', 'success');
  }
  saveJson('vsh-compare', state.compareIds);
  updateCompareIndicators();
}

export function updateCompareIndicators() {
  const count = state.compareIds.length;
  const tray = document.getElementById('compare-tray');
  const label = document.getElementById('compare-tray-label');
  const navCnt = document.getElementById('nav-compare-count');
  if (tray && label) {
    tray.classList.toggle('hidden', count === 0);
    label.textContent = `${count} product${count === 1 ? '' : 's'} to compare`;
  }
  if (navCnt) {
    navCnt.classList.toggle('hidden', count === 0);
    navCnt.textContent = `(${count})`;
  }
}

export function setupDialogLightDismiss(dialog) {
  if (!dialog) return;
  // Mandatory fallback for browsers without native <dialog closedby="any"> (e.g. Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }
}

export function toggleTheme() {
  const isDark = document.documentElement.classList.contains('dark');
  const next = isDark ? 'light' : 'dark';
  document.documentElement.classList.toggle('dark', next === 'dark');
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = next;
  try {
    localStorage.setItem('vsh-theme', next);
  } catch {}
}

window.addEventListener('storage', (e) => {
  if (e.key === 'vsh-theme' && (e.newValue === 'light' || e.newValue === 'dark')) {
    document.documentElement.classList.toggle('dark', e.newValue === 'dark');
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = e.newValue;
  }
});

export function updateHeaderCounters() {
  const cartBadge = document.getElementById('cart-badge');
  const drawerCnt = document.getElementById('drawer-cart-count');
  const wishBadge = document.getElementById('wishlist-badge');
  const accLabel = document.getElementById('account-btn-label');

  if (cartBadge) cartBadge.textContent = String(state.cartCount || 0);
  if (drawerCnt) drawerCnt.textContent = String(state.cartCount || 0);
  if (wishBadge) {
    wishBadge.textContent = String(state.wishlistCount || 0);
    wishBadge.classList.toggle('hidden', !state.wishlistCount);
  }
  if (accLabel) {
    accLabel.textContent = state.user ? state.user.full_name.split(' ')[0] : 'Sign In';
  }
}

export function observeReveals() {
  const items = document.querySelectorAll('.reveal-item:not(.is-visible)');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.06, rootMargin: '0px 0px 40px 0px' }
  );
  items.forEach((el) => io.observe(el));
}

export function sectionHeadingHtml(eyebrow, title, linkHref = null, linkLabel = 'View All') {
  return `
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
      <div>
        ${eyebrow ? `<div class="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400 mb-1.5">${escapeHtml(eyebrow)}</div>` : ''}
        <h2 class="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[var(--text)]">${escapeHtml(title)}</h2>
      </div>
      ${linkHref ? `<a href="${escapeHtml(linkHref)}" data-link class="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-muted)] hover:text-blue-600 dark:hover:text-blue-400 transition shrink-0">${escapeHtml(linkLabel)} <i data-lucide="arrow-right" class="w-4 h-4"></i></a>` : ''}
    </div>`;
}

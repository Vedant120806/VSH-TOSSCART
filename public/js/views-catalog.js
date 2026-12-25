import {
  api,
  escapeHtml,
  safeUrl,
  formatINR,
  formatDate,
  productCardHtml,
  starRatingHtml,
  skeletonGridHtml,
  recordRecentlyViewed,
  recordSearchQuery,
  sectionHeadingHtml,
  showToast,
  state,
  FALLBACK_IMG,
} from './core.js';

export async function renderCategoriesPage(container) {
  const { categories } = await api('/api/categories');
  state.categories = categories || [];
  container.innerHTML = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <nav aria-label="Breadcrumb" class="text-xs text-[var(--text-subtle)] mb-6 flex items-center gap-2">
        <a href="/" data-link class="hover:text-[var(--text)]">Home</a><span>/</span><span class="text-[var(--text)] font-medium">Categories</span>
      </nav>
      <div class="mb-10 max-w-2xl">
        <div class="text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400 mb-2">19 Curated Collections</div>
        <h1 class="font-display font-bold text-3xl sm:text-4xl tracking-tight">Explore Every Department</h1>
        <p class="mt-2.5 text-[var(--text-muted)] text-sm sm:text-base">From flagship smartphones and spatial audio to architectural fashion, furniture, and pantry essentials.</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        ${categories.map((c) => `
          <a href="/category/${encodeURIComponent(c.slug)}" data-link class="vsh-card vsh-card-interactive overflow-hidden group flex flex-col reveal-item">
            <div class="relative aspect-[16/9] overflow-hidden bg-[var(--surface-muted)]">
              <img src="${escapeHtml(safeUrl(c.image_url))}" alt="${escapeHtml(c.name)}" loading="lazy" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105">
              <div class="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent"></div>
              <span class="absolute bottom-3 left-4 px-2.5 py-1 rounded-full bg-white/90 text-[#0F1115] text-[11px] font-semibold tabular-nums">${Number(c.product_count || 0)} products</span>
            </div>
            <div class="p-5 flex-1 flex flex-col gap-1.5">
              <h2 class="font-display font-bold text-lg group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">${escapeHtml(c.name)}</h2>
              <p class="text-xs sm:text-sm text-[var(--text-muted)] line-clamp-2 flex-1">${escapeHtml(c.description || '')}</p>
            </div>
          </a>
        `).join('')}
      </div>
    </section>`;
}

export async function renderProductsPage(container, { categorySlug = '', isSearch = false } = {}) {
  const urlParams = new URLSearchParams(window.location.search);
  const filters = {
    q: urlParams.get('q') || '',
    category: categorySlug || urlParams.get('category') || '',
    brand: urlParams.get('brand') || '',
    minPrice: urlParams.get('minPrice') || '',
    maxPrice: urlParams.get('maxPrice') || '',
    minRating: urlParams.get('minRating') || '',
    minDiscount: urlParams.get('minDiscount') || '',
    inStock: urlParams.get('inStock') || '',
    newArrival: urlParams.get('newArrival') || '',
    bestseller: urlParams.get('bestseller') || '',
    flashSale: urlParams.get('flashSale') || '',
    sort: urlParams.get('sort') || 'popularity',
    page: Math.max(1, parseInt(urlParams.get('page'), 10) || 1),
  };

  if (filters.q) recordSearchQuery(filters.q);

  const [catRes, prodRes] = await Promise.all([
    state.categories.length ? Promise.resolve({ categories: state.categories }) : api('/api/categories'),
    api('/api/products?' + new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== ''))),
  ]);
  const categories = catRes.categories || [];
  state.categories = categories;
  const activeCat = categories.find((c) => c.slug === filters.category);

  const headingTitle = isSearch && filters.q
    ? `Results for “${filters.q}”`
    : activeCat
      ? activeCat.name
      : filters.flashSale
        ? 'Flash Sale Drops'
        : filters.bestseller
          ? 'Bestsellers'
          : filters.newArrival
            ? 'New Arrivals'
            : 'All Products';

  const headingSub = activeCat
    ? activeCat.description
    : `${prodRes.pagination.total.toLocaleString('en-IN')} curated products with transparent INR pricing.`;

  const activeChips = [];
  if (filters.q) activeChips.push(['q', `Search: ${filters.q}`]);
  if (filters.category && !categorySlug) activeChips.push(['category', `Category: ${activeCat?.name || filters.category}`]);
  if (filters.brand) activeChips.push(['brand', `Brand: ${filters.brand}`]);
  if (filters.minPrice) activeChips.push(['minPrice', `Min: ${formatINR(filters.minPrice)}`]);
  if (filters.maxPrice) activeChips.push(['maxPrice', `Max: ${formatINR(filters.maxPrice)}`]);
  if (filters.minRating) activeChips.push(['minRating', `${filters.minRating}★ & above`]);
  if (filters.minDiscount) activeChips.push(['minDiscount', `${filters.minDiscount}%+ off`]);
  if (filters.inStock) activeChips.push(['inStock', 'In Stock Only']);
  if (filters.newArrival) activeChips.push(['newArrival', 'New Arrivals']);
  if (filters.flashSale) activeChips.push(['flashSale', 'Flash Deals']);

  container.innerHTML = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <nav aria-label="Breadcrumb" class="text-xs text-[var(--text-subtle)] mb-5 flex items-center gap-2 flex-wrap">
        <a href="/" data-link class="hover:text-[var(--text)]">Home</a><span>/</span>
        ${activeCat ? `<a href="/categories" data-link class="hover:text-[var(--text)]">Categories</a><span>/</span>` : ''}
        <span class="text-[var(--text)] font-medium">${escapeHtml(headingTitle)}</span>
      </nav>

      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div>
          <h1 class="font-display font-bold text-2xl sm:text-4xl tracking-tight">${escapeHtml(headingTitle)}</h1>
          <p class="mt-1.5 text-sm text-[var(--text-muted)] max-w-2xl">${escapeHtml(headingSub)}</p>
        </div>
        <div class="flex items-center gap-2.5 flex-wrap">
          <button id="toggle-filters-btn" type="button" class="lg:hidden h-10 px-4 rounded-full vsh-btn-secondary text-sm font-medium inline-flex items-center gap-2">
            <i data-lucide="sliders-horizontal" class="w-4 h-4"></i> Filters
          </button>
          <label class="sr-only" for="sort-select">Sort products</label>
          <select id="sort-select" class="h-10 vsh-input py-0 pr-8 text-sm font-medium">
            <option value="popularity" ${filters.sort === 'popularity' ? 'selected' : ''}>Sort: Popularity</option>
            <option value="price_asc" ${filters.sort === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
            <option value="price_desc" ${filters.sort === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
            <option value="newest" ${filters.sort === 'newest' ? 'selected' : ''}>Newest First</option>
            <option value="rating" ${filters.sort === 'rating' ? 'selected' : ''}>Highest Rated</option>
            <option value="discount" ${filters.sort === 'discount' ? 'selected' : ''}>Biggest Discount</option>
          </select>
        </div>
      </div>

      ${activeChips.length ? `
      <div class="flex items-center gap-2 flex-wrap pt-4">
        ${activeChips.map(([k, label]) => `
          <button type="button" data-clear-filter="${k}" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium vsh-badge-accent hover:opacity-80 transition">
            ${escapeHtml(label)} <span aria-hidden="true">×</span>
          </button>
        `).join('')}
        <button type="button" id="clear-all-filters" class="text-xs font-semibold text-rose-600 hover:underline ml-1">Clear all</button>
      </div>` : ''}

      <div class="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-7">
        <!-- Filter Sidebar -->
        <aside id="filter-sidebar" class="hidden lg:block lg:col-span-3 space-y-6">
          <form id="filter-form" class="vsh-card p-5 space-y-6 sticky top-32">
            <div class="flex items-center justify-between">
              <h2 class="font-display font-bold text-base flex items-center gap-2"><i data-lucide="sliders-horizontal" class="w-4 h-4 text-blue-600"></i> Filters</h2>
              <button type="button" id="filter-reset-btn" class="text-xs font-medium text-[var(--text-subtle)] hover:text-blue-600">Reset</button>
            </div>

            ${!categorySlug ? `
            <div class="space-y-2">
              <label for="f-category" class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Category</label>
              <select id="f-category" name="category" class="w-full vsh-input text-sm">
                <option value="">All Categories</option>
                ${categories.map((c) => `<option value="${escapeHtml(c.slug)}" ${filters.category === c.slug ? 'selected' : ''}>${escapeHtml(c.name)} (${c.product_count})</option>`).join('')}
              </select>
            </div>` : ''}

            <div class="space-y-2">
              <div class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Price Range (₹)</div>
              <div class="grid grid-cols-2 gap-2">
                <input type="number" name="minPrice" min="0" placeholder="Min" value="${escapeHtml(filters.minPrice)}" class="vsh-input text-sm py-2">
                <input type="number" name="maxPrice" min="0" placeholder="Max" value="${escapeHtml(filters.maxPrice)}" class="vsh-input text-sm py-2">
              </div>
            </div>

            <div class="space-y-2">
              <label for="f-brand" class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Brand</label>
              <select id="f-brand" name="brand" class="w-full vsh-input text-sm">
                <option value="">All Brands</option>
                ${(prodRes.facets?.brands || []).map((b) => `<option value="${escapeHtml(b)}" ${filters.brand === b ? 'selected' : ''}>${escapeHtml(b)}</option>`).join('')}
              </select>
            </div>

            <div class="space-y-2">
              <label for="f-rating" class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Customer Rating</label>
              <select id="f-rating" name="minRating" class="w-full vsh-input text-sm">
                <option value="">Any Rating</option>
                <option value="4.5" ${filters.minRating === '4.5' ? 'selected' : ''}>4.5★ & above</option>
                <option value="4" ${filters.minRating === '4' ? 'selected' : ''}>4.0★ & above</option>
                <option value="3.5" ${filters.minRating === '3.5' ? 'selected' : ''}>3.5★ & above</option>
              </select>
            </div>

            <div class="space-y-2">
              <label for="f-discount" class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Minimum Discount</label>
              <select id="f-discount" name="minDiscount" class="w-full vsh-input text-sm">
                <option value="">Any Discount</option>
                <option value="10" ${filters.minDiscount === '10' ? 'selected' : ''}>10% or more</option>
                <option value="20" ${filters.minDiscount === '20' ? 'selected' : ''}>20% or more</option>
                <option value="30" ${filters.minDiscount === '30' ? 'selected' : ''}>30% or more</option>
                <option value="40" ${filters.minDiscount === '40' ? 'selected' : ''}>40% or more</option>
              </select>
            </div>

            <div class="space-y-2.5 pt-1 text-sm">
              <label class="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" name="inStock" value="1" ${filters.inStock ? 'checked' : ''} class="w-4 h-4 accent-blue-600 rounded">
                <span>In Stock Only</span>
              </label>
              <label class="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" name="newArrival" value="1" ${filters.newArrival ? 'checked' : ''} class="w-4 h-4 accent-blue-600 rounded">
                <span>New Arrivals</span>
              </label>
              <label class="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" name="flashSale" value="1" ${filters.flashSale ? 'checked' : ''} class="w-4 h-4 accent-blue-600 rounded">
                <span>Flash Sale Deals</span>
              </label>
            </div>

            <button type="submit" class="w-full h-11 rounded-full vsh-btn-primary text-sm font-semibold">Apply Filters</button>
          </form>
        </aside>

        <!-- Product Grid -->
        <div class="lg:col-span-9">
          ${prodRes.items.length === 0 ? `
            <div class="vsh-card p-12 text-center space-y-3">
              <div class="w-14 h-14 mx-auto rounded-2xl vsh-surface-muted flex items-center justify-center"><i data-lucide="search-x" class="w-7 h-7 text-[var(--text-subtle)]"></i></div>
              <h2 class="font-display font-bold text-xl">No matching products found</h2>
              <p class="text-sm text-[var(--text-muted)] max-w-md mx-auto">Try adjusting your price range, clearing one of the active filters, or searching a broader keyword.</p>
              <a href="/products" data-link class="inline-flex h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold items-center mt-2">Browse All Products</a>
            </div>
          ` : `
            <div class="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-5">
              ${prodRes.items.map(productCardHtml).join('')}
            </div>

            ${prodRes.pagination.totalPages > 1 ? `
            <nav aria-label="Pagination" class="mt-10 flex items-center justify-center gap-2 flex-wrap">
              ${Array.from({ length: prodRes.pagination.totalPages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === prodRes.pagination.totalPages || Math.abs(n - prodRes.pagination.page) <= 2)
                .map((n, idx, arr) => `
                  ${idx > 0 && n - arr[idx - 1] > 1 ? '<span class="px-1 text-[var(--text-subtle)]">…</span>' : ''}
                  <button type="button" data-page="${n}" class="w-10 h-10 rounded-full text-sm font-semibold transition tabular-nums ${n === prodRes.pagination.page ? 'vsh-btn-primary' : 'vsh-btn-secondary'}">${n}</button>
                `).join('')}
            </nav>` : ''}
          `}
        </div>
      </div>
    </section>`;

  const navigateWithFilters = (nextObj) => {
    const base = categorySlug ? `/category/${categorySlug}` : isSearch ? '/search' : '/products';
    const sp = new URLSearchParams();
    Object.entries(nextObj).forEach(([k, v]) => {
      if (v !== '' && v != null && !(k === 'category' && categorySlug) && !(k === 'page' && Number(v) === 1)) {
        sp.set(k, String(v));
      }
    });
    const qs = sp.toString();
    window.vshNavigate(qs ? `${base}?${qs}` : base);
  };

  container.querySelector('#toggle-filters-btn')?.addEventListener('click', () => {
    container.querySelector('#filter-sidebar')?.classList.toggle('hidden');
  });
  container.querySelector('#sort-select')?.addEventListener('change', (e) => {
    navigateWithFilters({ ...filters, sort: e.target.value, page: 1 });
  });
  container.querySelector('#filter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    navigateWithFilters({
      q: filters.q,
      category: fd.get('category') || (categorySlug ? '' : ''),
      brand: fd.get('brand') || '',
      minPrice: fd.get('minPrice') || '',
      maxPrice: fd.get('maxPrice') || '',
      minRating: fd.get('minRating') || '',
      minDiscount: fd.get('minDiscount') || '',
      inStock: fd.get('inStock') ? '1' : '',
      newArrival: fd.get('newArrival') ? '1' : '',
      flashSale: fd.get('flashSale') ? '1' : '',
      sort: filters.sort,
      page: 1,
    });
  });
  container.querySelector('#filter-reset-btn')?.addEventListener('click', () => navigateWithFilters({ sort: 'popularity' }));
  container.querySelector('#clear-all-filters')?.addEventListener('click', () => navigateWithFilters({ sort: 'popularity' }));
  container.querySelectorAll('[data-clear-filter]').forEach((btn) => {
    btn.addEventListener('click', () => navigateWithFilters({ ...filters, [btn.dataset.clearFilter]: '', page: 1 }));
  });
  container.querySelectorAll('[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigateWithFilters({ ...filters, page: Number(btn.dataset.page) });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

export async function renderProductDetails(container, slug) {
  const { product: p, reviews, related, boughtTogether } = await api(`/api/products/${encodeURIComponent(slug)}`);
  recordRecentlyViewed(p.id);
  const imgs = p.images?.length ? p.images : [{ image_url: FALLBACK_IMG, alt_text: p.name }];
  const outOfStock = Number(p.stock_quantity || 0) <= 0;
  const isSaved = state.wishlistIds.has(p.id);

  container.innerHTML = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <nav aria-label="Breadcrumb" class="text-xs text-[var(--text-subtle)] mb-6 flex items-center gap-2 flex-wrap">
        <a href="/" data-link class="hover:text-[var(--text)]">Home</a><span>/</span>
        <a href="/category/${encodeURIComponent(p.category_slug)}" data-link class="hover:text-[var(--text)]">${escapeHtml(p.category_name)}</a><span>/</span>
        <span class="text-[var(--text)] font-medium truncate max-w-[260px]">${escapeHtml(p.name)}</span>
      </nav>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        <!-- Gallery -->
        <div class="lg:col-span-6 space-y-3">
          <div class="vsh-card overflow-hidden aspect-square bg-[var(--surface-muted)] relative">
            <img id="pdp-main-img" src="${escapeHtml(safeUrl(imgs[0].image_url))}" alt="${escapeHtml(imgs[0].alt_text || p.name)}" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover">
            ${p.discount_percentage > 0 ? `<span class="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#0F1115]/90 text-white text-xs font-bold tabular-nums">Save ${Math.round(p.discount_percentage)}%</span>` : ''}
          </div>
          ${imgs.length > 1 ? `
          <div class="flex items-center gap-3 overflow-x-auto pb-1">
            ${imgs.map((img, i) => `
              <button type="button" data-thumb="${escapeHtml(safeUrl(img.image_url))}" class="w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition ${i === 0 ? 'border-blue-600' : 'border-[var(--border)] hover:border-blue-400'}">
                <img src="${escapeHtml(safeUrl(img.image_url))}" alt="${escapeHtml(img.alt_text || p.name)}" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover">
              </button>
            `).join('')}
          </div>` : ''}
        </div>

        <!-- Product Info -->
        <div class="lg:col-span-6 space-y-5">
          <div class="flex items-center gap-2.5 flex-wrap">
            <span class="text-xs font-mono uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400 font-semibold">${escapeHtml(p.brand)}</span>
            <span class="text-[var(--text-subtle)]">·</span>
            <span class="text-xs text-[var(--text-subtle)] font-mono">SKU: ${escapeHtml(p.sku)}</span>
            ${p.is_bestseller ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold vsh-badge-accent uppercase">Bestseller</span>` : ''}
          </div>

          <h1 class="font-display font-bold text-2xl sm:text-4xl leading-tight tracking-tight">${escapeHtml(p.name)}</h1>

          <div class="flex items-center gap-4 flex-wrap">
            ${starRatingHtml(p.rating_avg, p.rating_count)}
            <span class="text-xs text-[var(--text-subtle)] tabular-nums">${Number(p.sales_count || 0).toLocaleString('en-IN')}+ bought</span>
            <span class="text-xs font-semibold ${outOfStock ? 'text-rose-600' : p.stock_quantity <= 5 ? 'text-amber-600' : 'text-emerald-600 dark:text-emerald-400'}">
              ${outOfStock ? 'Out of Stock' : p.stock_quantity <= 5 ? `Only ${p.stock_quantity} left — order soon` : 'In Stock · Ready to dispatch'}
            </span>
          </div>

          <div class="vsh-surface-muted rounded-2xl p-5 border border-[var(--border)]">
            <div class="flex items-baseline gap-3 flex-wrap">
              <span class="font-display font-bold text-3xl sm:text-4xl tabular-nums">${formatINR(p.selling_price)}</span>
              ${Number(p.original_price) > Number(p.selling_price) ? `
                <span class="text-lg text-[var(--text-subtle)] line-through tabular-nums">${formatINR(p.original_price)}</span>
                <span class="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold tabular-nums">Save ${formatINR(p.original_price - p.selling_price)} (${Math.round(p.discount_percentage)}% off)</span>
              ` : ''}
            </div>
            <p class="text-xs text-[var(--text-subtle)] mt-2">Inclusive of all taxes · Free Express Shipping above ₹999 · Use code <strong class="font-mono text-[var(--text)]">VSHWELCOME</strong></p>
          </div>

          <p class="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">${escapeHtml(p.short_description || '')}</p>

          <!-- Quantity + Action Buttons -->
          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <div class="inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] h-12 px-2 justify-between sm:justify-center gap-4">
              <button type="button" id="pdp-qty-minus" aria-label="Decrease quantity" class="w-8 h-8 rounded-full hover:bg-[var(--surface-muted)] flex items-center justify-center font-bold">−</button>
              <span id="pdp-qty-val" class="font-mono font-semibold text-sm tabular-nums w-6 text-center">1</span>
              <button type="button" id="pdp-qty-plus" aria-label="Increase quantity" class="w-8 h-8 rounded-full hover:bg-[var(--surface-muted)] flex items-center justify-center font-bold">+</button>
            </div>
            <button type="button" id="pdp-add-cart" ${outOfStock ? 'disabled' : ''} class="flex-1 h-12 rounded-full vsh-btn-primary text-sm font-semibold inline-flex items-center justify-center gap-2">
              <i data-lucide="shopping-bag" class="w-4 h-4"></i> ${outOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <button type="button" id="pdp-buy-now" ${outOfStock ? 'disabled' : ''} class="h-12 px-6 rounded-full bg-[var(--text)] text-[var(--bg)] hover:opacity-90 text-sm font-semibold transition">
              Buy Now
            </button>
          </div>

          <div class="flex items-center gap-3 flex-wrap text-xs">
            <button type="button" data-action="wishlist" data-id="${p.id}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full vsh-btn-secondary font-medium ${isSaved ? 'text-rose-500 border-rose-500/40' : ''}">
              <i data-lucide="heart" class="w-3.5 h-3.5 ${isSaved ? 'fill-rose-500' : ''}"></i> ${isSaved ? 'Saved in Wishlist' : 'Add to Wishlist'}
            </button>
            <button type="button" data-action="compare" data-id="${p.id}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full vsh-btn-secondary font-medium">
              <i data-lucide="scale" class="w-3.5 h-3.5"></i> Add to Compare
            </button>
          </div>

          <div class="grid grid-cols-3 gap-2.5 pt-3 border-t border-[var(--border)] text-center text-[11px]">
            <div class="p-3 rounded-xl vsh-surface-muted"><i data-lucide="truck" class="w-4 h-4 mx-auto mb-1 text-blue-600"></i><div class="font-semibold">Fast Dispatch</div></div>
            <div class="p-3 rounded-xl vsh-surface-muted"><i data-lucide="rotate-ccw" class="w-4 h-4 mx-auto mb-1 text-violet-600"></i><div class="font-semibold">15-Day Returns</div></div>
            <div class="p-3 rounded-xl vsh-surface-muted"><i data-lucide="banknote" class="w-4 h-4 mx-auto mb-1 text-emerald-600"></i><div class="font-semibold">COD Available</div></div>
          </div>
        </div>
      </div>

      <!-- Description & Specifications -->
      <div class="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div class="lg:col-span-7 vsh-card p-6 sm:p-8 space-y-4">
          <h2 class="font-display font-bold text-xl">Product Overview</h2>
          <div class="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed space-y-3 whitespace-pre-line">${escapeHtml(p.description)}</div>
        </div>
        <div class="lg:col-span-5 vsh-card p-6 sm:p-8">
          <h2 class="font-display font-bold text-xl mb-4">Technical Specifications</h2>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <tbody class="divide-y divide-[var(--border)]">
                ${(p.specifications || []).map((s) => `
                  <tr>
                    <th scope="row" class="py-2.5 pr-4 text-left font-medium text-[var(--text-subtle)] w-2/5">${escapeHtml(s.spec_key)}</th>
                    <td class="py-2.5 text-[var(--text)]">${escapeHtml(s.spec_value)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Frequently Bought Together -->
      ${boughtTogether?.length ? `
      <div class="mt-14">
        ${sectionHeadingHtml('Complete Your Setup', 'Frequently Bought Together')}
        <div class="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          ${boughtTogether.map(productCardHtml).join('')}
        </div>
      </div>` : ''}

      <!-- Customer Reviews -->
      <div class="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div class="lg:col-span-7 space-y-4">
          <h2 class="font-display font-bold text-2xl">Customer Reviews (${reviews.length})</h2>
          ${reviews.length === 0 ? `<div class="vsh-card p-6 text-sm text-[var(--text-muted)]">No reviews yet. Be the first to share your thoughts!</div>` :
            reviews.map((r) => `
              <div class="vsh-card p-5 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="text-amber-500 text-sm">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
                    ${r.is_verified_purchase ? `<span class="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Verified Purchase</span>` : ''}
                  </div>
                  <span class="text-xs text-[var(--text-subtle)]">${formatDate(r.created_at)}</span>
                </div>
                ${r.title ? `<h3 class="font-semibold text-sm">${escapeHtml(r.title)}</h3>` : ''}
                <p class="text-sm text-[var(--text-muted)] leading-relaxed">${escapeHtml(r.comment)}</p>
                <div class="text-xs font-medium text-[var(--text-subtle)] pt-1">— ${escapeHtml(r.reviewer_name)}</div>
              </div>
            `).join('')}
        </div>

        <div class="lg:col-span-5">
          <div class="vsh-card p-6 space-y-4 sticky top-32">
            <h3 class="font-display font-bold text-lg">Write a Review</h3>
            ${state.user ? `
              <form id="review-form" class="space-y-3">
                <div>
                  <label class="text-xs font-semibold block mb-1">Rating</label>
                  <select name="rating" class="w-full vsh-input text-sm">
                    <option value="5">5 ★ — Exceptional</option>
                    <option value="4">4 ★ — Very Good</option>
                    <option value="3">3 ★ — Good</option>
                    <option value="2">2 ★ — Fair</option>
                    <option value="1">1 ★ — Poor</option>
                  </select>
                </div>
                <div>
                  <label class="text-xs font-semibold block mb-1">Headline</label>
                  <input type="text" name="title" placeholder="Summarize your experience" class="w-full vsh-input text-sm">
                </div>
                <div>
                  <label class="text-xs font-semibold block mb-1">Review</label>
                  <textarea name="comment" required rows="4" placeholder="Share fit, quality, performance..." class="w-full vsh-input text-sm"></textarea>
                </div>
                <button type="submit" class="w-full h-11 rounded-full vsh-btn-primary text-sm font-semibold">Submit Review</button>
              </form>
            ` : `
              <p class="text-sm text-[var(--text-muted)]">Sign in to post a verified review for this product.</p>
              <a href="/login?next=${encodeURIComponent(window.location.pathname)}" data-link class="inline-flex h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold items-center">Sign In to Review</a>
            `}
          </div>
        </div>
      </div>

      <!-- Related Products -->
      ${related?.length ? `
      <div class="mt-16">
        ${sectionHeadingHtml('Similar Curations', 'Related Products', `/category/${p.category_slug}`, 'Explore Category')}
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
          ${related.slice(0, 4).map(productCardHtml).join('')}
        </div>
      </div>` : ''}
    </section>`;

  // Gallery thumbnails
  container.querySelectorAll('[data-thumb]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mainImg = container.querySelector('#pdp-main-img');
      if (mainImg) mainImg.src = btn.dataset.thumb;
      container.querySelectorAll('[data-thumb]').forEach((b) => {
        b.classList.toggle('border-blue-600', b === btn);
        b.classList.toggle('border-[var(--border)]', b !== btn);
      });
    });
  });

  // Quantity stepper
  let qty = 1;
  const maxQty = Math.max(1, Math.min(20, Number(p.stock_quantity || 1)));
  const qtyVal = container.querySelector('#pdp-qty-val');
  container.querySelector('#pdp-qty-minus')?.addEventListener('click', () => {
    qty = Math.max(1, qty - 1);
    qtyVal.textContent = String(qty);
  });
  container.querySelector('#pdp-qty-plus')?.addEventListener('click', () => {
    qty = Math.min(maxQty, qty + 1);
    qtyVal.textContent = String(qty);
  });

  container.querySelector('#pdp-add-cart')?.addEventListener('click', async () => {
    await window.vshAddToCart(p.id, qty);
  });
  container.querySelector('#pdp-buy-now')?.addEventListener('click', async () => {
    const ok = await window.vshAddToCart(p.id, qty, { openDrawer: false });
    if (ok) window.vshNavigate('/checkout');
  });

  container.querySelector('#review-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const r = await api(`/api/products/${p.id}/reviews`, {
        method: 'POST',
        body: { rating: Number(fd.get('rating')), title: fd.get('title'), comment: fd.get('comment') },
      });
      showToast(r.message, 'success');
      renderProductDetails(container, slug);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

export async function renderComparePage(container) {
  const ids = state.compareIds || [];
  const res = ids.length ? await api(`/api/compare?ids=${ids.join(',')}`) : { products: [] };
  const products = res.products || [];
  const allSpecKeys = Array.from(
    new Set(products.flatMap((p) => (p.specifications || []).map((s) => s.spec_key)))
  );

  container.innerHTML = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div class="flex items-end justify-between gap-4 mb-8">
        <div>
          <div class="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-600 font-semibold">Side by Side</div>
          <h1 class="font-display font-bold text-3xl mt-1">Compare Products</h1>
        </div>
        ${products.length ? `<button id="cmp-clear" type="button" class="text-sm font-medium text-rose-600 hover:underline">Clear All</button>` : ''}
      </div>
      ${products.length === 0 ? `
        <div class="vsh-card p-12 text-center space-y-3">
          <i data-lucide="scale" class="w-10 h-10 mx-auto text-[var(--text-subtle)]"></i>
          <h2 class="font-display font-bold text-xl">Your comparison table is empty</h2>
          <p class="text-sm text-[var(--text-muted)]">Click the scale icon on any product card to compare up to 4 products side by side.</p>
          <a href="/products" data-link class="inline-flex h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold items-center mt-2">Explore Catalogue</a>
        </div>
      ` : `
        <div class="vsh-card overflow-x-auto">
          <table class="w-full text-sm min-w-[640px]">
            <thead>
              <tr class="border-b border-[var(--border)] align-top">
                <th class="p-5 text-left w-44 text-[var(--text-subtle)] font-medium">Product</th>
                ${products.map((p) => `
                  <td class="p-5 min-w-[200px]">
                    <div class="space-y-3">
                      <a href="/product/${encodeURIComponent(p.slug)}" data-link class="block aspect-square rounded-xl overflow-hidden bg-[var(--surface-muted)]">
                        <img src="${escapeHtml(safeUrl(p.image_url))}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover">
                      </a>
                      <a href="/product/${encodeURIComponent(p.slug)}" data-link class="font-semibold hover:text-blue-600 line-clamp-2">${escapeHtml(p.name)}</a>
                      <div class="font-display font-bold text-lg tabular-nums">${formatINR(p.selling_price)}</div>
                      <button type="button" data-action="add-cart" data-id="${p.id}" class="w-full h-9 rounded-full vsh-btn-primary text-xs font-semibold">Add to Cart</button>
                    </div>
                  </td>
                `).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              <tr><th class="p-4 text-left text-[var(--text-subtle)]">Brand</th>${products.map((p) => `<td class="p-4">${escapeHtml(p.brand)}</td>`).join('')}</tr>
              <tr><th class="p-4 text-left text-[var(--text-subtle)]">Rating</th>${products.map((p) => `<td class="p-4">${starRatingHtml(p.rating_avg, p.rating_count)}</td>`).join('')}</tr>
              <tr><th class="p-4 text-left text-[var(--text-subtle)]">Discount</th>${products.map((p) => `<td class="p-4 font-semibold text-emerald-600">${Math.round(p.discount_percentage)}% off</td>`).join('')}</tr>
              <tr><th class="p-4 text-left text-[var(--text-subtle)]">Availability</th>${products.map((p) => `<td class="p-4">${p.stock_quantity > 0 ? `${p.stock_quantity} in stock` : 'Out of stock'}</td>`).join('')}</tr>
              ${allSpecKeys.map((k) => `
                <tr>
                  <th class="p-4 text-left text-[var(--text-subtle)]">${escapeHtml(k)}</th>
                  ${products.map((p) => {
                    const hit = (p.specifications || []).find((s) => s.spec_key === k);
                    return `<td class="p-4 text-[var(--text-muted)]">${escapeHtml(hit?.spec_value || '—')}</td>`;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `}
    </section>`;

  container.querySelector('#cmp-clear')?.addEventListener('click', () => {
    state.compareIds = [];
    try { localStorage.setItem('vsh-compare', '[]'); } catch {}
    renderComparePage(container);
    window.dispatchEvent(new CustomEvent('vsh:compare-changed'));
  });
}

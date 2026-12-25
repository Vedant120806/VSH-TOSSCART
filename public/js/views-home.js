import {
  api,
  escapeHtml,
  safeUrl,
  formatINR,
  formatDate,
  productCardHtml,
  sectionHeadingHtml,
  showToast,
  state,
  FALLBACK_IMG,
} from './core.js';

let heroTimer = null;
let countdownTimer = null;

export function cleanupHomeTimers() {
  if (heroTimer) { clearInterval(heroTimer); heroTimer = null; }
  if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
}

export async function renderHome(container) {
  cleanupHomeTimers();
  const data = await api('/api/home');
  state.categories = data.categories || [];
  state.settings = data.settings || {};

  // Update promo bar if configured in DB
  if (data.settings?.promo_bar_text) {
    const pb = document.getElementById('promo-bar-text');
    if (pb) pb.textContent = data.settings.promo_bar_text;
  }

  const banners = data.banners?.length ? data.banners : [
    {
      title: 'Discover More. Experience Better.',
      subtitle: 'Explore a world of exceptional products, unbeatable discoveries, and smarter shopping.',
      badge_text: 'NEURAL FUTURE COMMERCE · 2026',
      cta_label: 'Shop Now',
      cta_link: '/products',
      secondary_cta_label: 'Explore Categories',
      secondary_cta_link: '/categories',
      image_url: '/images/hero-tech.jpg',
    },
  ];

  // Fetch recently viewed products if user has viewed any
  let recentProducts = [];
  if (state.recentIds?.length) {
    try {
      const r = await api(`/api/compare?ids=${state.recentIds.slice(0, 4).join(',')}`);
      recentProducts = r.products || [];
    } catch {}
  }

  container.innerHTML = `
    <!-- 1. ROTATING EDITORIAL HERO -->
    <section class="relative overflow-hidden vsh-mesh-bg border-b border-[var(--border)]">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
        <div class="relative rounded-[1.75rem] overflow-hidden border border-[var(--border)] shadow-elevated bg-[#ECEAE2] dark:bg-[#0F131C] min-h-[420px] sm:min-h-[480px] lg:min-h-[540px]" id="hero-carousel" aria-roledescription="carousel" aria-label="Featured collections">
          ${banners.map((b, i) => `
            <div class="hero-slide absolute inset-0 transition-opacity duration-700 ease-out ${i === 0 ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}" data-slide="${i}">
              <img src="${escapeHtml(safeUrl(b.image_url))}" alt="${escapeHtml(b.title)}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} class="absolute inset-0 w-full h-full object-cover object-center">
              <div class="absolute inset-0 bg-gradient-to-r from-[#FAFAF8]/95 via-[#FAFAF8]/78 to-[#FAFAF8]/12 dark:from-[#080A0F]/94 dark:via-[#080A0F]/72 dark:to-[#080A0F]/18"></div>
              <div class="relative z-10 h-full flex items-center px-6 sm:px-10 lg:px-16 py-12">
                <div class="max-w-xl space-y-5">
                  ${b.badge_text ? `<span class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-semibold uppercase tracking-[0.16em] vsh-badge-accent backdrop-blur-sm"><span class="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-cyan-400"></span>${escapeHtml(b.badge_text)}</span>` : ''}
                  <h1 class="font-display font-bold text-3xl sm:text-5xl lg:text-[3.5rem] leading-[1.06] tracking-[-0.03em] text-[var(--text)]">
                    ${escapeHtml(b.title)}
                  </h1>
                  <p class="text-sm sm:text-base lg:text-lg text-[var(--text-muted)] leading-relaxed max-w-lg">
                    ${escapeHtml(b.subtitle || '')}
                  </p>
                  <div class="flex flex-wrap items-center gap-3 pt-2">
                    <a href="${escapeHtml(b.cta_link || '/products')}" data-link class="h-12 px-7 rounded-full vsh-btn-primary text-sm font-semibold inline-flex items-center gap-2">
                      ${escapeHtml(b.cta_label || 'Shop Now')} <i data-lucide="arrow-right" class="w-4 h-4"></i>
                    </a>
                    ${b.secondary_cta_label ? `<a href="${escapeHtml(b.secondary_cta_link || '/categories')}" data-link class="h-12 px-6 rounded-full vsh-btn-secondary text-sm font-semibold inline-flex items-center gap-2 backdrop-blur-sm">${escapeHtml(b.secondary_cta_label)}</a>` : ''}
                  </div>
                  <div class="hidden sm:flex items-center gap-6 pt-4 text-xs text-[var(--text-muted)]">
                    <span class="inline-flex items-center gap-1.5"><i data-lucide="shield-check" class="w-4 h-4 text-emerald-600"></i> 320+ Verified Curations</span>
                    <span class="inline-flex items-center gap-1.5"><i data-lucide="truck" class="w-4 h-4 text-blue-600"></i> Express India Delivery</span>
                    <span class="inline-flex items-center gap-1.5"><i data-lucide="rotate-ccw" class="w-4 h-4 text-violet-600"></i> 15-Day Returns</span>
                  </div>
                </div>
              </div>
            </div>
          `).join('')}

          <!-- Carousel Controls + Accessible Pause/Play Button (WCAG 2.2.2) -->
          ${banners.length > 1 ? `
          <div class="absolute bottom-5 left-6 sm:left-10 lg:left-16 right-6 z-20 flex items-center justify-between">
            <div class="flex items-center gap-2" role="tablist" aria-label="Choose slide">
              ${banners.map((_, i) => `
                <button type="button" data-hero-dot="${i}" aria-label="Go to slide ${i + 1}" class="h-2 rounded-full transition-all duration-300 ${i === 0 ? 'w-8 bg-blue-600' : 'w-2 bg-[var(--text)]/25 hover:bg-[var(--text)]/50'}"></button>
              `).join('')}
            </div>
            <div class="flex items-center gap-2">
              <button id="hero-pause-btn" type="button" aria-label="Pause banner rotation" class="h-8 px-3 rounded-full bg-[var(--surface)]/85 backdrop-blur border border-[var(--border)] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--surface)] transition">
                <i data-lucide="pause" class="w-3.5 h-3.5"></i><span class="hidden sm:inline">Pause</span>
              </button>
              <button id="hero-prev-btn" type="button" aria-label="Previous slide" class="w-8 h-8 rounded-full bg-[var(--surface)]/85 backdrop-blur border border-[var(--border)] flex items-center justify-center hover:bg-[var(--surface)] transition"><i data-lucide="chevron-left" class="w-4 h-4"></i></button>
              <button id="hero-next-btn" type="button" aria-label="Next slide" class="w-8 h-8 rounded-full bg-[var(--surface)]/85 backdrop-blur border border-[var(--border)] flex items-center justify-center hover:bg-[var(--surface)] transition"><i data-lucide="chevron-right" class="w-4 h-4"></i></button>
            </div>
          </div>` : ''}
        </div>

        <!-- Value Proposition Strip -->
        <div class="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          ${[
            ['truck', 'Free Express Delivery', 'On orders above ₹999'],
            ['shield-check', '100% Authentic', 'Inspected multi-category stock'],
            ['refresh-cw', '15-Day Easy Returns', 'Hassle-free doorstep pickup'],
            ['lock', 'Secure Checkout', 'COD & encrypted sessions'],
          ].map(([icon, title, sub]) => `
            <div class="vsh-card px-4 py-3.5 flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl vsh-badge-accent flex items-center justify-center shrink-0">
                <i data-lucide="${icon}" class="w-4 h-4"></i>
              </div>
              <div class="min-w-0">
                <div class="font-semibold text-xs sm:text-sm truncate">${title}</div>
                <div class="text-[11px] text-[var(--text-subtle)] truncate">${sub}</div>
              </div>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- 2. TRENDING CATEGORIES -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-16">
      ${sectionHeadingHtml('Curated Departments', 'Trending Categories', '/categories', 'All 19 Categories')}
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4">
        ${(data.categories || []).slice(0, 12).map((c) => `
          <a href="/category/${encodeURIComponent(c.slug)}" data-link class="vsh-card vsh-card-interactive group overflow-hidden flex flex-col reveal-item">
            <div class="aspect-[4/3] overflow-hidden bg-[var(--surface-muted)]">
              <img src="${escapeHtml(safeUrl(c.image_url))}" alt="${escapeHtml(c.name)}" loading="lazy" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105">
            </div>
            <div class="p-3 text-center">
              <div class="font-semibold text-xs sm:text-sm truncate">${escapeHtml(c.name)}</div>
              <div class="text-[11px] text-[var(--text-subtle)] tabular-nums mt-0.5">${Number(c.product_count || 0)} items</div>
            </div>
          </a>
        `).join('')}
      </div>
    </section>

    <!-- 3. FLASH SALES WITH LIVE COUNTDOWN -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      <div class="rounded-3xl border border-[var(--border)] p-5 sm:p-8 vsh-mesh-bg bg-[var(--surface)] shadow-soft">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-7">
          <div>
            <div class="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-cyan-400 mb-1.5">
              <i data-lucide="zap" class="w-3.5 h-3.5"></i> Limited Time Drop
            </div>
            <h2 class="font-display font-bold text-2xl sm:text-3xl">${escapeHtml(data.settings?.flash_sale_title || 'Neural Flash Drop')}</h2>
          </div>
          <div class="flex items-center gap-3 flex-wrap">
            <span class="text-xs font-medium text-[var(--text-muted)]">Ends in</span>
            <div id="flash-countdown" class="flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums" aria-live="off">
              <span class="px-2.5 py-1.5 rounded-lg bg-[#0F1115] text-white" data-cd="h">47</span>:
              <span class="px-2.5 py-1.5 rounded-lg bg-[#0F1115] text-white" data-cd="m">59</span>:
              <span class="px-2.5 py-1.5 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white" data-cd="s">59</span>
            </div>
            <a href="/products?flashSale=1" data-link class="h-9 px-4 rounded-full vsh-btn-secondary text-xs font-semibold inline-flex items-center gap-1">All Flash Deals <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i></a>
          </div>
        </div>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          ${(data.flashSales || []).slice(0, 4).map(productCardHtml).join('')}
        </div>
      </div>
    </section>

    <!-- 4. BESTSELLERS -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      ${sectionHeadingHtml('Most Loved', 'Bestsellers Across India', '/products?bestseller=1', 'Shop Bestsellers')}
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
        ${(data.bestsellers || []).slice(0, 8).map(productCardHtml).join('')}
      </div>
    </section>

    <!-- 5. EXCLUSIVE OFFERS & COUPONS -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      ${sectionHeadingHtml('Member Benefits', 'Exclusive Offers & Coupons', '/products?minDiscount=25', 'Explore Deals')}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        ${(data.activeCoupons || []).map((c, idx) => {
          const accents = [
            'from-blue-600/12 via-violet-600/8 to-transparent',
            'from-cyan-500/12 via-blue-500/8 to-transparent',
            'from-violet-600/12 via-fuchsia-500/8 to-transparent',
            'from-emerald-500/12 via-teal-500/8 to-transparent',
          ];
          return `
            <div class="vsh-card p-5 bg-gradient-to-br ${accents[idx % accents.length]} flex flex-col justify-between gap-4 reveal-item">
              <div>
                <div class="text-[11px] font-mono uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400 font-semibold">
                  ${c.discount_type === 'percentage' ? `${c.discount_value}% OFF` : `${formatINR(c.discount_value)} OFF`}
                </div>
                <p class="mt-2 text-sm text-[var(--text)] font-medium leading-snug">${escapeHtml(c.description || '')}</p>
                <p class="mt-1 text-xs text-[var(--text-subtle)]">Min. order ${formatINR(c.min_order_value)}</p>
              </div>
              <div class="flex items-center justify-between gap-2 pt-2 border-t border-dashed border-[var(--border-strong)]">
                <code class="font-mono font-bold text-sm tracking-wider">${escapeHtml(c.code)}</code>
                <button type="button" data-copy-coupon="${escapeHtml(c.code)}" class="text-xs font-semibold px-3 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border-strong)] hover:border-blue-500 transition">Copy Code</button>
              </div>
            </div>`;
        }).join('')}
      </div>
    </section>

    <!-- 6. TODAY'S DEALS -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      ${sectionHeadingHtml('Value Picks', "Today's Top Deals", '/products?sort=discount', 'See All Discounts')}
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
        ${(data.todaysDeals || []).slice(0, 4).map(productCardHtml).join('')}
      </div>
    </section>

    <!-- 7. PREMIUM COLLECTIONS EDITORIAL SPLIT -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      ${sectionHeadingHtml('Flagship Selection', 'Premium Collections', '/products?minPrice=15000', 'Explore Flagship')}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
        <a href="/category/smartphones" data-link class="group relative rounded-3xl overflow-hidden min-h-[260px] flex items-end p-7 border border-[var(--border)] shadow-soft">
          <img src="/images/hero-tech.jpg" alt="Flagship Technology" loading="lazy" class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105">
          <div class="absolute inset-0 bg-gradient-to-t from-[#080A0F]/85 via-[#080A0F]/30 to-transparent"></div>
          <div class="relative z-10 text-white">
            <span class="text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-300">Precision Hardware</span>
            <h3 class="font-display font-bold text-2xl mt-1">Flagship Devices & Audio</h3>
            <span class="inline-flex items-center gap-1.5 text-xs font-semibold mt-3 group-hover:translate-x-1 transition">Shop Collection <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i></span>
          </div>
        </a>
        <a href="/category/fashion" data-link class="group relative rounded-3xl overflow-hidden min-h-[260px] flex items-end p-7 border border-[var(--border)] shadow-soft">
          <img src="/images/hero-fashion.jpg" alt="Minimalist Fashion Atelier" loading="lazy" class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105">
          <div class="absolute inset-0 bg-gradient-to-t from-[#080A0F]/85 via-[#080A0F]/30 to-transparent"></div>
          <div class="relative z-10 text-white">
            <span class="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-200">VSH Atelier</span>
            <h3 class="font-display font-bold text-2xl mt-1">Tailored Minimalist Living</h3>
            <span class="inline-flex items-center gap-1.5 text-xs font-semibold mt-3 group-hover:translate-x-1 transition">Shop Atelier <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i></span>
          </div>
        </a>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
        ${(data.recommended || []).slice(0, 4).map(productCardHtml).join('')}
      </div>
    </section>

    <!-- 8. NEW ARRIVALS -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      ${sectionHeadingHtml('Fresh Releases', 'New Arrivals', '/products?newArrival=1', 'See What’s New')}
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
        ${(data.newArrivals || []).slice(0, 8).map(productCardHtml).join('')}
      </div>
    </section>

    <!-- 9. TOP-RATED PRODUCTS -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      ${sectionHeadingHtml('Community Verified', 'Top-Rated Essentials', '/products?sort=rating', 'Highest Rated')}
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
        ${(data.topRated || []).slice(0, 4).map(productCardHtml).join('')}
      </div>
    </section>

    <!-- 10. RECENTLY VIEWED (Dynamic) -->
    ${recentProducts.length ? `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      ${sectionHeadingHtml('Pick Up Where You Left Off', 'Recently Viewed')}
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
        ${recentProducts.map(productCardHtml).join('')}
      </div>
    </section>` : ''}

    <!-- 11. CUSTOMER TESTIMONIALS -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      ${sectionHeadingHtml('Verified Voices', 'What Shoppers Say')}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        ${(data.testimonials || []).slice(0, 3).map((t) => `
          <div class="vsh-card p-6 flex flex-col justify-between gap-4 reveal-item">
            <div class="space-y-3">
              <div class="text-amber-500 tracking-widest text-sm">★★★★★</div>
              <h3 class="font-display font-semibold text-base">${escapeHtml(t.title)}</h3>
              <p class="text-sm text-[var(--text-muted)] leading-relaxed">“${escapeHtml(t.comment)}”</p>
            </div>
            <div class="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs">
              <div>
                <div class="font-semibold text-[var(--text)]">${escapeHtml(t.reviewer_name)}</div>
                <div class="text-emerald-600 dark:text-emerald-400">Verified Buyer</div>
              </div>
              <a href="/product/${encodeURIComponent(t.product_slug)}" data-link class="text-[var(--text-subtle)] hover:text-blue-600 truncate max-w-[140px]">${escapeHtml(t.product_name)}</a>
            </div>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- 12. LATEST TECHNOLOGY BLOGS -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      ${sectionHeadingHtml('VSH Journal', 'Latest Technology Insights', '/blog', 'Read All Articles')}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        ${(data.blogs || []).map((b) => `
          <article class="vsh-card vsh-card-interactive overflow-hidden flex flex-col reveal-item group">
            <a href="/blog/${encodeURIComponent(b.slug)}" data-link class="block aspect-[16/10] overflow-hidden bg-[var(--surface-muted)]">
              <img src="${escapeHtml(safeUrl(b.featured_image))}" alt="${escapeHtml(b.title)}" loading="lazy" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105">
            </a>
            <div class="p-5 flex flex-col flex-1 gap-2.5">
              <div class="flex items-center gap-2 text-[11px] font-medium text-[var(--text-subtle)]">
                <span class="px-2 py-0.5 rounded-full vsh-badge-accent">${escapeHtml(b.category_name || 'Tech')}</span>
                <span>${Number(b.reading_time_min || 6)} min read</span>
                <span>·</span>
                <span>${formatDate(b.published_at)}</span>
              </div>
              <a href="/blog/${encodeURIComponent(b.slug)}" data-link class="font-display font-bold text-lg leading-snug hover:text-blue-600 dark:hover:text-blue-400 transition">
                ${escapeHtml(b.title)}
              </a>
              <p class="text-sm text-[var(--text-muted)] line-clamp-2 flex-1">${escapeHtml(b.excerpt)}</p>
              <a href="/blog/${encodeURIComponent(b.slug)}" data-link class="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 pt-2">Read article <i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i></a>
            </div>
          </article>
        `).join('')}
      </div>
    </section>

    <!-- 13. NEWSLETTER SUBSCRIPTION -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
      <div class="relative rounded-3xl overflow-hidden bg-[#0F1115] dark:bg-[#11151E] border border-white/10 p-8 sm:p-12 text-white">
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(37,99,235,0.35),transparent_45%),radial-gradient(circle_at_15%_85%,rgba(124,58,237,0.32),transparent_45%)]"></div>
        <div class="relative z-10 max-w-2xl mx-auto text-center space-y-4">
          <span class="text-[11px] font-mono uppercase tracking-[0.22em] text-cyan-300">Private Dispatch</span>
          <h2 class="font-display font-bold text-2xl sm:text-4xl">Early access to drops, coupons & VSH Journal.</h2>
          <p class="text-sm sm:text-base text-white/70">Zero clutter. One refined briefing a week covering new flagship releases, flash drops, and technology insights.</p>
          <form id="newsletter-form" class="pt-2 flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto">
            <input type="email" name="email" required placeholder="you@domain.com" aria-label="Email address for newsletter" class="flex-1 h-12 px-5 rounded-full bg-white/10 border border-white/20 text-white placeholder:text-white/50 text-sm focus:outline-none focus:border-cyan-400">
            <button type="submit" class="h-12 px-6 rounded-full bg-white text-[#0F1115] hover:bg-cyan-50 font-semibold text-sm transition shrink-0">Subscribe</button>
          </form>
        </div>
      </div>
    </section>
  `;

  // Wire hero carousel with WCAG Pause/Play
  if (banners.length > 1) {
    let idx = 0;
    let paused = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const slides = Array.from(container.querySelectorAll('.hero-slide'));
    const dots = Array.from(container.querySelectorAll('[data-hero-dot]'));
    const pauseBtn = container.querySelector('#hero-pause-btn');

    const showSlide = (next) => {
      idx = (next + banners.length) % banners.length;
      slides.forEach((el, i) => {
        el.classList.toggle('opacity-100', i === idx);
        el.classList.toggle('z-10', i === idx);
        el.classList.toggle('opacity-0', i !== idx);
        el.classList.toggle('z-0', i !== idx);
        el.classList.toggle('pointer-events-none', i !== idx);
      });
      dots.forEach((d, i) => {
        d.className = `h-2 rounded-full transition-all duration-300 ${i === idx ? 'w-8 bg-blue-600' : 'w-2 bg-[var(--text)]/25 hover:bg-[var(--text)]/50'}`;
      });
    };

    const syncPauseBtn = () => {
      if (!pauseBtn) return;
      pauseBtn.setAttribute('aria-label', paused ? 'Play banner rotation' : 'Pause banner rotation');
      pauseBtn.innerHTML = paused
        ? `<i data-lucide="play" class="w-3.5 h-3.5"></i><span class="hidden sm:inline">Play</span>`
        : `<i data-lucide="pause" class="w-3.5 h-3.5"></i><span class="hidden sm:inline">Pause</span>`;
      if (window.lucide?.createIcons) window.lucide.createIcons();
    };

    const startAuto = () => {
      if (heroTimer) clearInterval(heroTimer);
      if (!paused) heroTimer = setInterval(() => showSlide(idx + 1), 6500);
    };

    dots.forEach((d) => d.addEventListener('click', () => { showSlide(Number(d.dataset.heroDot)); startAuto(); }));
    container.querySelector('#hero-prev-btn')?.addEventListener('click', () => { showSlide(idx - 1); startAuto(); });
    container.querySelector('#hero-next-btn')?.addEventListener('click', () => { showSlide(idx + 1); startAuto(); });
    pauseBtn?.addEventListener('click', () => { paused = !paused; syncPauseBtn(); startAuto(); });
    syncPauseBtn();
    startAuto();
  }

  // Flash sale live countdown
  const endTs = data.settings?.flash_sale_ends_at
    ? new Date(data.settings.flash_sale_ends_at).getTime()
    : Date.now() + 48 * 3600 * 1000;
  const updateCountdown = () => {
    const cd = document.getElementById('flash-countdown');
    if (!cd) { clearInterval(countdownTimer); return; }
    const diff = Math.max(0, endTs - Date.now());
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    cd.querySelector('[data-cd="h"]').textContent = String(h).padStart(2, '0');
    cd.querySelector('[data-cd="m"]').textContent = String(m).padStart(2, '0');
    cd.querySelector('[data-cd="s"]').textContent = String(s).padStart(2, '0');
  };
  updateCountdown();
  countdownTimer = setInterval(updateCountdown, 1000);

  // Copy coupon buttons
  container.querySelectorAll('[data-copy-coupon]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.dataset.copyCoupon;
      try { await navigator.clipboard.writeText(code); } catch {}
      showToast(`Coupon ${code} copied to clipboard!`, 'success');
    });
  });

  // Newsletter submit
  container.querySelector('#newsletter-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = e.target.email.value.trim();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const res = await api('/api/newsletter', { method: 'POST', body: { email } });
      showToast(res.message, 'success');
      e.target.reset();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

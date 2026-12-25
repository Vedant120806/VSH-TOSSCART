import { api, escapeHtml, safeUrl, formatDate, showToast, FALLBACK_IMG } from './core.js';

export async function renderBlogListPage(container) {
  const { blogs, categories } = await api('/api/blogs');
  container.innerHTML = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div class="max-w-2xl mb-12 space-y-2.5">
        <span class="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-600 font-semibold">VSH Journal</span>
        <h1 class="font-display font-bold text-3xl sm:text-5xl tracking-tight">Ideas Shaping Future Commerce</h1>
        <p class="text-[var(--text-muted)] text-sm sm:text-base">Original essays from our architecture, security, and design teams on AI retail, digital identity, and intelligent systems.</p>
      </div>
      <div class="flex gap-2 flex-wrap mb-8">
        <span class="px-4 py-1.5 rounded-full text-xs font-semibold vsh-btn-primary">All Topics</span>
        ${(categories || []).map((c) => `<span class="px-4 py-1.5 rounded-full text-xs font-medium vsh-surface-muted border border-[var(--border)]">${escapeHtml(c.name)}</span>`).join('')}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        ${blogs.map((b) => `
          <article class="vsh-card vsh-card-interactive overflow-hidden flex flex-col group">
            <a href="/blog/${encodeURIComponent(b.slug)}" data-link class="block aspect-[16/10] overflow-hidden bg-[var(--surface-muted)]">
              <img src="${escapeHtml(safeUrl(b.featured_image))}" alt="${escapeHtml(b.title)}" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105">
            </a>
            <div class="p-6 flex flex-col flex-1 gap-3">
              <div class="flex items-center gap-2 text-xs text-[var(--text-subtle)]">
                <span class="px-2.5 py-0.5 rounded-full vsh-badge-accent font-medium">${escapeHtml(b.category_name || 'Journal')}</span>
                <span>${Number(b.reading_time_min || 6)} min read</span>
              </div>
              <a href="/blog/${encodeURIComponent(b.slug)}" data-link class="font-display font-bold text-xl leading-snug hover:text-blue-600 transition">${escapeHtml(b.title)}</a>
              <p class="text-sm text-[var(--text-muted)] flex-1 leading-relaxed">${escapeHtml(b.excerpt)}</p>
              <div class="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-subtle)]">
                <span>${escapeHtml(b.author_name)}</span>
                <span>${formatDate(b.published_at)}</span>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    </section>`;
}

export async function renderBlogArticlePage(container, slug) {
  const { blog: b, related } = await api(`/api/blogs/${encodeURIComponent(slug)}`);
  let toc = [];
  try { toc = JSON.parse(b.toc_json || '[]'); } catch {}
  const shareUrl = window.location.href;

  container.innerHTML = `
    <article class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <nav aria-label="Breadcrumb" class="text-xs text-[var(--text-subtle)] mb-6 flex items-center gap-2">
        <a href="/" data-link class="hover:text-[var(--text)]">Home</a><span>/</span>
        <a href="/blog" data-link class="hover:text-[var(--text)]">Journal</a><span>/</span>
        <span class="text-[var(--text)] truncate max-w-[260px]">${escapeHtml(b.category_name || 'Article')}</span>
      </nav>

      <header class="max-w-4xl space-y-5 mb-10">
        <div class="flex items-center gap-3 flex-wrap text-xs">
          <span class="px-3 py-1 rounded-full vsh-badge-accent font-semibold">${escapeHtml(b.category_name || 'Technology')}</span>
          <span class="text-[var(--text-subtle)]">${Number(b.reading_time_min || 6)} min read</span>
          <span class="text-[var(--text-subtle)]">·</span>
          <span class="text-[var(--text-subtle)]">${formatDate(b.published_at)}</span>
        </div>
        <h1 class="font-display font-bold text-3xl sm:text-5xl leading-[1.1] tracking-tight">${escapeHtml(b.title)}</h1>
        <p class="text-base sm:text-xl text-[var(--text-muted)] leading-relaxed">${escapeHtml(b.excerpt)}</p>
        <div class="flex items-center justify-between flex-wrap gap-4 pt-2 border-t border-[var(--border)]">
          <div class="text-sm">
            <div class="font-semibold">${escapeHtml(b.author_name)}</div>
            <div class="text-xs text-[var(--text-subtle)]">${escapeHtml(b.author_role || 'VSH Editorial Team')}</div>
          </div>
          <div class="flex items-center gap-2 text-xs">
            <button type="button" id="blog-copy-link" class="px-3.5 py-1.5 rounded-full vsh-btn-secondary font-medium">Copy Link</button>
            <a href="https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(b.title)}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-1.5 rounded-full vsh-btn-secondary font-medium">Share on X</a>
            <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-1.5 rounded-full vsh-btn-secondary font-medium">LinkedIn</a>
          </div>
        </div>
      </header>

      <div class="rounded-3xl overflow-hidden border border-[var(--border)] mb-12 aspect-[21/9] bg-[var(--surface-muted)]">
        <img src="${escapeHtml(safeUrl(b.featured_image))}" alt="${escapeHtml(b.title)}" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover">
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        ${toc.length ? `
        <aside class="lg:col-span-3">
          <div class="vsh-card p-5 sticky top-32 space-y-3">
            <h2 class="font-display font-bold text-xs uppercase tracking-widest text-[var(--text-subtle)]">Contents</h2>
            <ul class="space-y-2 text-sm">
              ${toc.map((t) => `<li><a href="#${escapeHtml(t.id)}" class="text-[var(--text-muted)] hover:text-blue-600 transition block leading-snug">${escapeHtml(t.label)}</a></li>`).join('')}
            </ul>
          </div>
        </aside>` : ''}
        <div class="${toc.length ? 'lg:col-span-8' : 'lg:col-span-9 mx-auto'} vsh-prose">
          ${b.content_html}
        </div>
      </div>

      ${related?.length ? `
      <section class="mt-16 pt-12 border-t border-[var(--border)]">
        <h2 class="font-display font-bold text-2xl mb-6">Continue Reading</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          ${related.map((r) => `
            <a href="/blog/${encodeURIComponent(r.slug)}" data-link class="vsh-card vsh-card-interactive p-5 flex gap-4 items-center">
              <img src="${escapeHtml(safeUrl(r.featured_image))}" alt="${escapeHtml(r.title)}" class="w-24 h-20 rounded-xl object-cover shrink-0 bg-[var(--surface-muted)]">
              <div class="min-w-0">
                <h3 class="font-display font-bold text-base line-clamp-2">${escapeHtml(r.title)}</h3>
                <div class="text-xs text-[var(--text-subtle)] mt-1">${Number(r.reading_time_min || 6)} min read</div>
              </div>
            </a>
          `).join('')}
        </div>
      </section>` : ''}
    </article>`;

  container.querySelector('#blog-copy-link')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(shareUrl); } catch {}
    showToast('Article link copied!', 'success');
  });
}

export function renderAboutPage(container) {
  container.innerHTML = `
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div class="space-y-4">
        <span class="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-600 font-semibold">About VSH</span>
        <h1 class="font-display font-bold text-3xl sm:text-5xl tracking-tight">Neural Future Commerce, built around clarity.</h1>
        <p class="text-base sm:text-lg text-[var(--text-muted)] leading-relaxed max-w-3xl">
          VSH is a next-generation digital marketplace designed to combine the breadth of major Indian e-commerce platforms with the calm precision of a flagship design studio. Every category, product specification, price comparison, and delivery update is engineered for speed, trust, and zero clutter.
        </p>
      </div>
      <div class="rounded-3xl overflow-hidden border border-[var(--border)] aspect-[21/9]">
        <img src="/images/hero-home.jpg" alt="VSH Design Philosophy" class="w-full h-full object-cover">
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        ${[
          ['320+', 'Curated Original SKUs', 'Spanning 19 lifestyle, electronics, home, and fashion categories.'],
          ['100%', 'Transparent INR Pricing', 'Honest MRP comparisons, real discounts, and zero hidden checkout fees.'],
          ['24/7', 'Security-First Architecture', 'Salted bcrypt auth, HTTP-only sessions, and persistent encrypted storage.'],
        ].map(([num, title, desc]) => `
          <div class="vsh-card p-6 space-y-2">
            <div class="font-display font-bold text-3xl vsh-gradient-text">${num}</div>
            <h2 class="font-display font-bold text-lg">${title}</h2>
            <p class="text-sm text-[var(--text-muted)]">${desc}</p>
          </div>`).join('')}
      </div>
    </section>`;
}

export function renderContactPage(container) {
  container.innerHTML = `
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-10">
        <div class="md:col-span-5 space-y-5">
          <span class="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-600 font-semibold">Concierge Desk</span>
          <h1 class="font-display font-bold text-3xl sm:text-4xl">Get in touch with VSH</h1>
          <p class="text-sm text-[var(--text-muted)] leading-relaxed">Have a question about an order, product warranty, bulk inquiry, or partnership? Drop us a message and our team will reply within 24 hours.</p>
          <div class="space-y-3 text-sm pt-3">
            <div class="vsh-card p-4"><strong>Email:</strong> concierge@vshcommerce.in</div>
            <div class="vsh-card p-4"><strong>Phone:</strong> +91 80 4567 8900</div>
            <div class="vsh-card p-4"><strong>Headquarters:</strong> VSH Tower, Indiranagar 100 Feet Road, Bengaluru 560038</div>
          </div>
        </div>
        <form id="contact-form" class="md:col-span-7 vsh-card p-6 sm:p-8 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label class="text-xs font-semibold block mb-1.5">Your Name</label><input name="name" required class="w-full vsh-input text-sm"></div>
            <div><label class="text-xs font-semibold block mb-1.5">Email</label><input type="email" name="email" required class="w-full vsh-input text-sm"></div>
          </div>
          <div><label class="text-xs font-semibold block mb-1.5">Subject</label><input name="subject" required class="w-full vsh-input text-sm"></div>
          <div><label class="text-xs font-semibold block mb-1.5">Message</label><textarea name="message" required rows="5" class="w-full vsh-input text-sm"></textarea></div>
          <button type="submit" class="h-12 px-8 rounded-full vsh-btn-primary text-sm font-semibold">Send Message</button>
        </form>
      </div>
    </section>`;
  container.querySelector('#contact-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await api('/api/contact', { method: 'POST', body: Object.fromEntries(new FormData(e.target).entries()) });
      showToast(r.message, 'success');
      e.target.reset();
    } catch (err) { showToast(err.message, 'error'); }
  });
}

export function renderFaqsPage(container) {
  const faqs = [
    ['How fast does VSH deliver across India?', 'Orders placed before 2:00 PM IST usually dispatch the same business day. Metro cities receive deliveries in 2–4 days, and pan-India pin codes in 4–7 business days.'],
    ['When is shipping free?', 'Orders totaling ₹999 or above qualify automatically for complimentary express shipping. Orders below ₹999 carry a flat ₹79 shipping fee.'],
    ['What payment methods do you accept?', 'Cash on Delivery (COD) is active for all eligible pin codes. Razorpay online payment integration (UPI, Cards, NetBanking) is pre-structured for instant activation. VSH never stores payment card details.'],
    ['How does the 15-day return & refund policy work?', 'Most unused items in original packaging with tags intact can be returned within 15 days of delivery directly from your My Orders page or by contacting support.'],
    ['How do coupon codes work?', 'Copy any active promo code (such as VSHWELCOME for 10% off) from the homepage offers section and apply it on the Checkout screen before placing your order.'],
    ['How does VSH secure customer accounts?', 'Every password is encrypted using salted bcrypt hashing (cost factor 12). Sessions use HTTP-only, SameSite-protected cookies backed by persistent database storage.'],
  ];
  container.innerHTML = `
    <section class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div class="space-y-2">
        <span class="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-600 font-semibold">Help Center</span>
        <h1 class="font-display font-bold text-3xl sm:text-4xl">Frequently Asked Questions</h1>
      </div>
      <div class="space-y-3">
        ${faqs.map(([q, a]) => `
          <details class="vsh-card p-5 group">
            <summary class="font-display font-semibold text-base cursor-pointer list-none flex items-center justify-between gap-4">
              <span>${escapeHtml(q)}</span>
              <span class="text-blue-600 text-xl transition-transform group-open:rotate-45">+</span>
            </summary>
            <p class="mt-3 text-sm text-[var(--text-muted)] leading-relaxed">${escapeHtml(a)}</p>
          </details>
        `).join('')}
      </div>
    </section>`;
}

export function renderPolicyPage(container, type) {
  const docs = {
    privacy: {
      title: 'Privacy Policy',
      updated: 'December 2026',
      body: `<h2>1. Information We Collect</h2><p>When you create a VSH account or place an order, we collect your name, email address, 10-digit Indian mobile number, and delivery address solely to fulfill orders and support your account.</p><h2>2. Password & Session Security</h2><p>Passwords are never stored in plaintext. VSH uses salted bcrypt adaptive hashing alongside HTTP-only, SameSite session cookies. Payment card numbers are never stored on VSH servers.</p><h2>3. Cookies & Local Preferences</h2><p>We use essential session cookies for login persistence, cart state, and wishlist synchronization. Light/dark theme preference, recently viewed items, and product comparison selections are stored locally in your browser.</p><h2>4. Data Rights</h2><p>You may update or remove your saved profile and addresses anytime inside your Profile page, or contact concierge@vshcommerce.in for account data requests.</p>`,
    },
    terms: {
      title: 'Terms & Conditions',
      updated: 'December 2026',
      body: `<h2>1. Marketplace Use</h2><p>By browsing or placing an order on VSH, you agree to provide accurate delivery and contact details and use the platform solely for lawful purchasing.</p><h2>2. Pricing & Availability</h2><p>All prices are listed in Indian Rupees (INR) and are inclusive of applicable taxes. Inventory is verified atomically at checkout.</p><h2>3. Account Responsibility</h2><p>You are responsible for safeguarding your account password. VSH reserves the right to suspend accounts involved in fraudulent or abusive activity.</p><h2>4. Intellectual Property</h2><p>The VSH brand identity, logo, editorial articles, and interface design are original assets protected by applicable intellectual property laws.</p>`,
    },
    returns: {
      title: 'Return & Refund Policy',
      updated: 'December 2026',
      body: `<h2>1. 15-Day Return Window</h2><p>Eligible products may be returned within 15 days of delivery provided they remain unused, undamaged, and in original packaging with all accessories.</p><h2>2. Easy Order Cancellation</h2><p>Orders in Pending or Confirmed status can be cancelled directly from your Order Details page with instant stock restoration.</p><h2>3. Refund Timeline</h2><p>Once inspected, approved refunds are processed within 5–7 business days via the original payment method or bank transfer for COD orders.</p>`,
    },
    shipping: {
      title: 'Shipping Policy',
      updated: 'December 2026',
      body: `<h2>1. Express Dispatch</h2><p>All in-stock items ship within 24–48 business hours from regional fulfillment hubs across India.</p><h2>2. Shipping Charges</h2><p>Orders of ₹999 or more qualify for FREE express shipping. Standard orders below ₹999 incur a flat ₹79 delivery fee.</p><h2>3. Live Order Tracking</h2><p>Track every milestone—Pending, Confirmed, Processing, Shipped, Out for Delivery, and Delivered—directly inside your My Orders dashboard.</p>`,
    },
  };
  const d = docs[type] || docs.privacy;
  container.innerHTML = `
    <section class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div class="mb-8 space-y-2">
        <span class="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-600 font-semibold">Legal · Updated ${d.updated}</span>
        <h1 class="font-display font-bold text-3xl sm:text-4xl">${d.title}</h1>
      </div>
      <div class="vsh-card p-6 sm:p-10 vsh-prose">${d.body}</div>
    </section>`;
}

export function renderNotFoundPage(container) {
  container.innerHTML = `
    <section class="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
      <div class="font-display font-bold text-7xl sm:text-8xl vsh-gradient-text leading-none">404</div>
      <h1 class="font-display font-bold text-2xl sm:text-3xl">Signal lost. Page not found.</h1>
      <p class="text-sm text-[var(--text-muted)]">The page you are looking for may have moved, been renamed, or doesn’t exist in our catalogue.</p>
      <div class="flex items-center justify-center gap-3 pt-2">
        <a href="/" data-link class="h-11 px-7 rounded-full vsh-btn-primary text-sm font-semibold inline-flex items-center">Return Home</a>
        <a href="/products" data-link class="h-11 px-6 rounded-full vsh-btn-secondary text-sm font-semibold inline-flex items-center">Browse Catalogue</a>
      </div>
    </section>`;
}

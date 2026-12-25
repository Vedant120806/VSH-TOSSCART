import {
  api,
  escapeHtml,
  safeUrl,
  formatINR,
  formatDate,
  showToast,
  state,
  updateHeaderCounters,
  FALLBACK_IMG,
} from './core.js';

function authGateHtml(title, description, nextPath) {
  return `
    <section class="max-w-lg mx-auto px-4 py-16 text-center">
      <div class="vsh-card p-8 sm:p-10 space-y-4">
        <div class="w-14 h-14 mx-auto rounded-2xl vsh-badge-accent flex items-center justify-center"><i data-lucide="lock" class="w-6 h-6"></i></div>
        <h1 class="font-display font-bold text-2xl">${escapeHtml(title)}</h1>
        <p class="text-sm text-[var(--text-muted)]">${escapeHtml(description)}</p>
        <div class="flex items-center justify-center gap-3 pt-2">
          <a href="/login?next=${encodeURIComponent(nextPath)}" data-link class="h-11 px-6 rounded-full vsh-btn-primary text-sm font-semibold inline-flex items-center">Sign In</a>
          <a href="/register" data-link class="h-11 px-6 rounded-full vsh-btn-secondary text-sm font-semibold inline-flex items-center">Create Account</a>
        </div>
      </div>
    </section>`;
}

// ---------- LOGIN ----------
export async function renderLoginPage(container) {
  const next = new URLSearchParams(window.location.search).get('next') || '/';
  container.innerHTML = `
    <section class="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div class="vsh-card p-7 sm:p-9 space-y-6">
        <div class="text-center space-y-1.5">
          <span class="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-600 font-semibold">Customer Portal</span>
          <h1 class="font-display font-bold text-2xl sm:text-3xl">Welcome back</h1>
          <p class="text-sm text-[var(--text-muted)]">Sign in to access your cart, wishlist, and order tracking.</p>
        </div>
        <form id="login-form" class="space-y-4">
          <div>
            <label for="login-email" class="text-xs font-semibold block mb-1.5">Email Address</label>
            <input id="login-email" type="email" name="email" required autocomplete="email" placeholder="you@example.com" class="w-full vsh-input">
          </div>
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label for="login-password" class="text-xs font-semibold">Password</label>
              <a href="/forgot-password" data-link class="text-xs font-medium text-blue-600 hover:underline">Forgot password?</a>
            </div>
            <input id="login-password" type="password" name="password" required autocomplete="current-password" placeholder="Enter your password" class="w-full vsh-input">
          </div>
          <div id="login-error" class="hidden text-xs text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2.5"></div>
          <button type="submit" class="w-full h-12 rounded-full vsh-btn-primary text-sm font-semibold">Sign In</button>
        </form>
        <div class="text-center text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border)]">
          New to VSH? <a href="/register" data-link class="font-semibold text-blue-600 hover:underline">Create an account</a>
        </div>
      </div>
    </section>`;

  container.querySelector('#login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = container.querySelector('#login-error');
    const btn = e.target.querySelector('button[type="submit"]');
    errBox.classList.add('hidden');
    btn.disabled = true;
    try {
      const fd = new FormData(e.target);
      const res = await api('/api/auth/login', {
        method: 'POST',
        body: { email: fd.get('email'), password: fd.get('password') },
      });
      state.user = res.user;
      await window.vshRefreshSession();
      showToast(res.message, 'success');
      window.vshNavigate(next.startsWith('/') ? next : '/');
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    } finally {
      btn.disabled = false;
    }
  });
}

// ---------- REGISTER ----------
export async function renderRegisterPage(container) {
  container.innerHTML = `
    <section class="max-w-lg mx-auto px-4 py-12 sm:py-16">
      <div class="vsh-card p-7 sm:p-9 space-y-6">
        <div class="text-center space-y-1.5">
          <span class="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-600 font-semibold">Join VSH</span>
          <h1 class="font-display font-bold text-2xl sm:text-3xl">Create your account</h1>
          <p class="text-sm text-[var(--text-muted)]">Unlock faster checkouts, saved wishlists, and live order tracking.</p>
        </div>
        <form id="register-form" class="space-y-4">
          <div>
            <label for="reg-name" class="text-xs font-semibold block mb-1.5">Full Name</label>
            <input id="reg-name" type="text" name="full_name" required autocomplete="name" placeholder="e.g. Aarav Mehta" class="w-full vsh-input">
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="reg-email" class="text-xs font-semibold block mb-1.5">Email Address</label>
              <input id="reg-email" type="email" name="email" required autocomplete="email" placeholder="aarav@example.in" class="w-full vsh-input">
            </div>
            <div>
              <label for="reg-phone" class="text-xs font-semibold block mb-1.5">Mobile Number (10 digits)</label>
              <input id="reg-phone" type="tel" name="phone" required maxlength="10" pattern="[0-9]{10}" placeholder="9876543210" class="w-full vsh-input font-mono">
            </div>
          </div>
          <div>
            <label for="reg-address" class="text-xs font-semibold block mb-1.5">Delivery Address</label>
            <textarea id="reg-address" name="address" required rows="2" placeholder="Street, area, city, state, PIN code" class="w-full vsh-input"></textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="reg-password" class="text-xs font-semibold block mb-1.5">Password</label>
              <input id="reg-password" type="password" name="password" required minlength="8" autocomplete="new-password" placeholder="Min 8 chars, letters + numbers" class="w-full vsh-input">
            </div>
            <div>
              <label for="reg-confirm" class="text-xs font-semibold block mb-1.5">Confirm Password</label>
              <input id="reg-confirm" type="password" name="confirm_password" required minlength="8" autocomplete="new-password" placeholder="Re-enter password" class="w-full vsh-input">
            </div>
          </div>
          <div id="reg-error" class="hidden text-xs text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2.5"></div>
          <button type="submit" class="w-full h-12 rounded-full vsh-btn-primary text-sm font-semibold">Create Account</button>
        </form>
        <div class="text-center text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border)]">
          Already have an account? <a href="/login" data-link class="font-semibold text-blue-600 hover:underline">Sign in</a>
        </div>
      </div>
    </section>`;

  container.querySelector('#register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = container.querySelector('#reg-error');
    const btn = e.target.querySelector('button[type="submit"]');
    errBox.classList.add('hidden');
    btn.disabled = true;
    try {
      const fd = new FormData(e.target);
      const res = await api('/api/auth/register', {
        method: 'POST',
        body: Object.fromEntries(fd.entries()),
      });
      state.user = res.user;
      await window.vshRefreshSession();
      showToast(res.message, 'success');
      window.vshNavigate('/');
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    } finally {
      btn.disabled = false;
    }
  });
}

// ---------- FORGOT / RESET PASSWORD ----------
export async function renderForgotPasswordPage(container) {
  container.innerHTML = `
    <section class="max-w-md mx-auto px-4 py-14">
      <div class="vsh-card p-8 space-y-5">
        <h1 class="font-display font-bold text-2xl">Reset your password</h1>
        <p class="text-sm text-[var(--text-muted)]">Enter your registered email and we will generate a secure password reset link.</p>
        <form id="forgot-form" class="space-y-4">
          <input type="email" name="email" required placeholder="you@example.com" class="w-full vsh-input">
          <button type="submit" class="w-full h-11 rounded-full vsh-btn-primary text-sm font-semibold">Send Reset Link</button>
        </form>
        <div id="forgot-result" class="hidden text-sm p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300"></div>
      </div>
    </section>`;
  container.querySelector('#forgot-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const resBox = container.querySelector('#forgot-result');
    try {
      const r = await api('/api/auth/forgot-password', { method: 'POST', body: { email: e.target.email.value } });
      resBox.innerHTML = escapeHtml(r.message) + (r.devResetLink ? `<div class="mt-2"><a href="${escapeHtml(r.devResetLink)}" data-link class="underline font-semibold">Open Development Reset Link →</a></div>` : '');
      resBox.classList.remove('hidden');
    } catch (err) { showToast(err.message, 'error'); }
  });
}

export async function renderResetPasswordPage(container) {
  const token = new URLSearchParams(window.location.search).get('token') || '';
  container.innerHTML = `
    <section class="max-w-md mx-auto px-4 py-14">
      <div class="vsh-card p-8 space-y-5">
        <h1 class="font-display font-bold text-2xl">Choose a new password</h1>
        <form id="reset-form" class="space-y-4">
          <input type="password" name="password" required minlength="8" placeholder="New password (letters + numbers)" class="w-full vsh-input">
          <input type="password" name="confirm_password" required minlength="8" placeholder="Confirm new password" class="w-full vsh-input">
          <button type="submit" class="w-full h-11 rounded-full vsh-btn-primary text-sm font-semibold">Update Password</button>
        </form>
      </div>
    </section>`;
  container.querySelector('#reset-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await api('/api/auth/reset-password', {
        method: 'POST',
        body: { token, password: e.target.password.value, confirm_password: e.target.confirm_password.value },
      });
      showToast(r.message, 'success');
      window.vshNavigate('/login');
    } catch (err) { showToast(err.message, 'error'); }
  });
}

// ---------- CART PAGE ----------
export async function renderCartPage(container) {
  if (!state.user) {
    container.innerHTML = authGateHtml('Sign in to view your cart', 'Your cart is persisted securely in your VSH account across every device.', '/cart');
    return;
  }
  const data = await api('/api/cart');
  state.cartCount = data.summary.itemCount;
  updateHeaderCounters();

  container.innerHTML = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <h1 class="font-display font-bold text-3xl mb-8">Shopping Cart <span class="text-[var(--text-subtle)] font-normal text-xl tabular-nums">(${data.summary.itemCount})</span></h1>
      ${data.items.length === 0 ? `
        <div class="vsh-card p-14 text-center space-y-3">
          <i data-lucide="shopping-bag" class="w-10 h-10 mx-auto text-[var(--text-subtle)]"></i>
          <h2 class="font-display font-bold text-xl">Your cart is empty</h2>
          <p class="text-sm text-[var(--text-muted)]">Discover flagship electronics, minimalist fashion, and everyday essentials.</p>
          <a href="/products" data-link class="inline-flex h-11 px-7 rounded-full vsh-btn-primary text-sm font-semibold items-center mt-2">Start Shopping</a>
        </div>
      ` : `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div class="lg:col-span-8 space-y-3.5">
            ${data.items.map((it) => `
              <div class="vsh-card p-4 sm:p-5 flex gap-4 items-center">
                <a href="/product/${encodeURIComponent(it.slug)}" data-link class="w-24 h-24 rounded-xl overflow-hidden bg-[var(--surface-muted)] shrink-0">
                  <img src="${escapeHtml(safeUrl(it.image_url))}" alt="${escapeHtml(it.name)}" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover">
                </a>
                <div class="flex-1 min-w-0 space-y-1.5">
                  <div class="text-[11px] uppercase tracking-wider text-[var(--text-subtle)] font-medium">${escapeHtml(it.brand)}</div>
                  <a href="/product/${encodeURIComponent(it.slug)}" data-link class="font-semibold text-sm sm:text-base hover:text-blue-600 line-clamp-1">${escapeHtml(it.name)}</a>
                  <div class="flex items-center gap-2">
                    <span class="font-display font-bold tabular-nums">${formatINR(it.selling_price)}</span>
                    ${it.original_price > it.selling_price ? `<span class="text-xs text-[var(--text-subtle)] line-through tabular-nums">${formatINR(it.original_price)}</span>` : ''}
                  </div>
                  <div class="flex items-center justify-between gap-3 pt-1">
                    <div class="inline-flex items-center rounded-full border border-[var(--border-strong)] h-8 px-1 gap-2">
                      <button type="button" data-cart-qty="${it.product_id}" data-val="${it.quantity - 1}" class="w-6 h-6 rounded-full hover:bg-[var(--surface-muted)] font-bold">−</button>
                      <span class="font-mono text-xs font-semibold tabular-nums w-5 text-center">${it.quantity}</span>
                      <button type="button" data-cart-qty="${it.product_id}" data-val="${it.quantity + 1}" class="w-6 h-6 rounded-full hover:bg-[var(--surface-muted)] font-bold">+</button>
                    </div>
                    <button type="button" data-cart-remove="${it.product_id}" class="text-xs font-medium text-rose-600 hover:underline">Remove</button>
                  </div>
                </div>
                <div class="hidden sm:block text-right font-display font-bold text-lg tabular-nums shrink-0">${formatINR(it.selling_price * it.quantity)}</div>
              </div>
            `).join('')}
          </div>
          <aside class="lg:col-span-4">
            <div class="vsh-card p-6 space-y-4 sticky top-32">
              <h2 class="font-display font-bold text-lg">Order Summary</h2>
              <div class="space-y-2.5 text-sm border-b border-[var(--border)] pb-4">
                <div class="flex justify-between"><span class="text-[var(--text-muted)]">MRP Total</span><span class="tabular-nums">${formatINR(data.summary.mrpTotal)}</span></div>
                <div class="flex justify-between text-emerald-600 dark:text-emerald-400"><span>Product Savings</span><span class="tabular-nums">−${formatINR(data.summary.productSavings)}</span></div>
                <div class="flex justify-between"><span class="text-[var(--text-muted)]">Shipping</span><span class="tabular-nums">${data.summary.shippingCharge === 0 ? '<span class="text-emerald-600 font-semibold">FREE</span>' : formatINR(data.summary.shippingCharge)}</span></div>
              </div>
              <div class="flex justify-between items-baseline">
                <span class="font-semibold">Estimated Total</span>
                <span class="font-display font-bold text-2xl tabular-nums">${formatINR(data.summary.estimatedTotal)}</span>
              </div>
              <a href="/checkout" data-link class="w-full h-12 rounded-full vsh-btn-primary text-sm font-semibold flex items-center justify-center gap-2">Proceed to Checkout <i data-lucide="arrow-right" class="w-4 h-4"></i></a>
              <p class="text-[11px] text-center text-[var(--text-subtle)]">Apply coupons at checkout · Safe & encrypted</p>
            </div>
          </aside>
        </div>
      `}
    </section>`;

  container.querySelectorAll('[data-cart-qty]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/cart/items/${btn.dataset.cartQty}`, { method: 'PUT', body: { quantity: Number(btn.dataset.val) } });
        renderCartPage(container);
      } catch (err) { showToast(err.message, 'error'); }
    });
  });
  container.querySelectorAll('[data-cart-remove]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/api/cart/items/${btn.dataset.cartRemove}`, { method: 'DELETE' });
      showToast('Removed from cart.', 'info');
      renderCartPage(container);
    });
  });
}

// ---------- WISHLIST PAGE ----------
export async function renderWishlistPage(container) {
  if (!state.user) {
    container.innerHTML = authGateHtml('Sign in to access your wishlist', 'Save your favorite products and move them straight to your cart anytime.', '/wishlist');
    return;
  }
  const { items, count } = await api('/api/wishlist');
  state.wishlistCount = count;
  state.wishlistIds = new Set(items.map((i) => i.product_id));
  updateHeaderCounters();

  container.innerHTML = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <h1 class="font-display font-bold text-3xl mb-8">Saved Wishlist <span class="text-[var(--text-subtle)] font-normal text-xl tabular-nums">(${count})</span></h1>
      ${items.length === 0 ? `
        <div class="vsh-card p-14 text-center space-y-3">
          <i data-lucide="heart" class="w-10 h-10 mx-auto text-[var(--text-subtle)]"></i>
          <h2 class="font-display font-bold text-xl">No saved items yet</h2>
          <p class="text-sm text-[var(--text-muted)]">Tap the heart icon on any product to save it here.</p>
          <a href="/products" data-link class="inline-flex h-11 px-7 rounded-full vsh-btn-primary text-sm font-semibold items-center mt-2">Explore Catalogue</a>
        </div>
      ` : `
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          ${items.map((it) => `
            <div class="vsh-card overflow-hidden flex flex-col">
              <a href="/product/${encodeURIComponent(it.slug)}" data-link class="aspect-square overflow-hidden bg-[var(--surface-muted)]">
                <img src="${escapeHtml(safeUrl(it.image_url))}" alt="${escapeHtml(it.name)}" onerror="this.src='${FALLBACK_IMG}'" class="w-full h-full object-cover">
              </a>
              <div class="p-4 flex flex-col flex-1 gap-2">
                <div class="text-[11px] uppercase tracking-wider text-[var(--text-subtle)]">${escapeHtml(it.brand)}</div>
                <a href="/product/${encodeURIComponent(it.slug)}" data-link class="font-medium text-sm line-clamp-2 hover:text-blue-600">${escapeHtml(it.name)}</a>
                <div class="font-display font-bold tabular-nums">${formatINR(it.selling_price)}</div>
                <div class="mt-auto pt-2 flex flex-col gap-1.5">
                  <button type="button" data-move-cart="${it.product_id}" class="w-full h-9 rounded-full vsh-btn-primary text-xs font-semibold">Move to Cart</button>
                  <button type="button" data-remove-wish="${it.product_id}" class="w-full h-8 rounded-full text-xs text-[var(--text-subtle)] hover:text-rose-600">Remove</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </section>`;

  container.querySelectorAll('[data-move-cart]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await api(`/api/wishlist/${btn.dataset.moveCart}/move-to-cart`, { method: 'POST' });
        state.cartCount = res.cart.summary.itemCount;
        state.wishlistCount = res.wishlistCount;
        updateHeaderCounters();
        showToast(res.message, 'success');
        renderWishlistPage(container);
      } catch (err) { showToast(err.message, 'error'); }
    });
  });
  container.querySelectorAll('[data-remove-wish]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api('/api/wishlist/toggle', { method: 'POST', body: { product_id: Number(btn.dataset.removeWish) } });
      showToast('Removed from wishlist.', 'info');
      renderWishlistPage(container);
    });
  });
}

// ---------- CHECKOUT ----------
export async function renderCheckoutPage(container) {
  if (!state.user) {
    container.innerHTML = authGateHtml('Sign in to complete checkout', 'Securely review your delivery address, apply coupons, and place your order.', '/checkout');
    return;
  }
  const [cart, addrRes] = await Promise.all([api('/api/cart'), api('/api/auth/addresses')]);
  if (cart.items.length === 0) {
    container.innerHTML = `
      <section class="max-w-lg mx-auto px-4 py-16 text-center">
        <div class="vsh-card p-10 space-y-4">
          <h1 class="font-display font-bold text-2xl">Nothing to check out yet</h1>
          <a href="/products" data-link class="inline-flex h-11 px-7 rounded-full vsh-btn-primary text-sm font-semibold items-center">Browse Products</a>
        </div>
      </section>`;
    return;
  }
  let addresses = addrRes.addresses || [];
  let appliedCoupon = null;

  const paint = () => {
    const disc = appliedCoupon?.discount_amount || 0;
    const grandTotal = Math.max(0, cart.summary.subtotal + cart.summary.shippingCharge - disc);
    container.innerHTML = `
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <h1 class="font-display font-bold text-3xl mb-8">Secure Checkout</h1>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div class="lg:col-span-7 space-y-6">
            <!-- Delivery Address -->
            <div class="vsh-card p-6 space-y-4">
              <div class="flex items-center justify-between">
                <h2 class="font-display font-bold text-lg">1. Delivery Address</h2>
                <button type="button" id="toggle-new-addr" class="text-xs font-semibold text-blue-600 hover:underline">+ Add New Address</button>
              </div>
              <div class="space-y-2.5" id="addr-list">
                ${addresses.map((a, i) => `
                  <label class="flex items-start gap-3 p-4 rounded-xl border border-[var(--border-strong)] cursor-pointer hover:border-blue-500 transition">
                    <input type="radio" name="address_id" value="${a.id}" ${i === 0 || a.is_default ? 'checked' : ''} class="mt-1 accent-blue-600">
                    <div class="text-sm">
                      <div class="font-semibold">${escapeHtml(a.recipient_name)} <span class="ml-1.5 px-2 py-0.5 rounded text-[10px] vsh-badge-accent uppercase">${escapeHtml(a.label)}</span></div>
                      <div class="text-[var(--text-muted)]">${escapeHtml(a.line1)}${a.line2 ? ', ' + escapeHtml(a.line2) : ''}, ${escapeHtml(a.city)}, ${escapeHtml(a.state)} — ${escapeHtml(a.postal_code)}</div>
                      <div class="text-xs text-[var(--text-subtle)] font-mono mt-0.5">📞 ${escapeHtml(a.phone)}</div>
                    </div>
                  </label>
                `).join('')}
              </div>
              <form id="new-addr-form" class="${addresses.length ? 'hidden' : ''} pt-4 border-t border-[var(--border)] space-y-3">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input name="recipient_name" required placeholder="Recipient Name" class="vsh-input text-sm" value="${escapeHtml(state.user.full_name)}">
                  <input name="phone" required maxlength="10" placeholder="10-digit Mobile" class="vsh-input text-sm font-mono" value="${escapeHtml(state.user.phone)}">
                </div>
                <input name="line1" required placeholder="House/Flat No., Street, Locality" class="w-full vsh-input text-sm">
                <div class="grid grid-cols-3 gap-3">
                  <input name="city" required placeholder="City" class="vsh-input text-sm">
                  <input name="state" required placeholder="State" class="vsh-input text-sm">
                  <input name="postal_code" required maxlength="6" placeholder="PIN Code" class="vsh-input text-sm font-mono">
                </div>
                <button type="submit" class="h-10 px-5 rounded-full vsh-btn-secondary text-xs font-semibold">Save Address</button>
              </form>
            </div>

            <!-- Payment Method -->
            <div class="vsh-card p-6 space-y-4">
              <h2 class="font-display font-bold text-lg">2. Payment Method</h2>
              <label class="flex items-start gap-3 p-4 rounded-xl border-2 border-blue-600 bg-blue-600/5 cursor-pointer">
                <input type="radio" name="payment_method" value="COD" checked class="mt-1 accent-blue-600">
                <div class="text-sm">
                  <div class="font-semibold">Cash on Delivery (COD)</div>
                  <div class="text-xs text-[var(--text-muted)]">Pay comfortably via cash or UPI when your order reaches your doorstep.</div>
                </div>
              </label>
              <div class="flex items-start gap-3 p-4 rounded-xl border border-dashed border-[var(--border-strong)] opacity-70">
                <input type="radio" disabled class="mt-1">
                <div class="text-sm">
                  <div class="font-semibold flex items-center gap-2">Razorpay Online Payments <span class="text-[10px] px-2 py-0.5 rounded vsh-surface-muted uppercase font-mono">Integration Ready</span></div>
                  <div class="text-xs text-[var(--text-muted)]">UPI, Cards & NetBanking gateway hooks are pre-structured. Zero card data is stored on VSH servers.</div>
                </div>
              </div>
              <textarea id="order-notes" rows="2" placeholder="Optional delivery instructions..." class="w-full vsh-input text-sm"></textarea>
            </div>
          </div>

          <aside class="lg:col-span-5">
            <div class="vsh-card p-6 space-y-5 sticky top-32">
              <h2 class="font-display font-bold text-lg">Order Summary (${cart.summary.itemCount} items)</h2>
              <div class="max-h-56 overflow-y-auto space-y-3 pr-1">
                ${cart.items.map((it) => `
                  <div class="flex items-center gap-3 text-sm">
                    <img src="${escapeHtml(safeUrl(it.image_url))}" alt="" class="w-12 h-12 rounded-lg object-cover bg-[var(--surface-muted)]">
                    <div class="flex-1 min-w-0">
                      <div class="font-medium truncate">${escapeHtml(it.name)}</div>
                      <div class="text-xs text-[var(--text-subtle)]">Qty ${it.quantity}</div>
                    </div>
                    <div class="font-semibold tabular-nums">${formatINR(it.selling_price * it.quantity)}</div>
                  </div>
                `).join('')}
              </div>

              <!-- Coupon Application -->
              <form id="coupon-form" class="flex gap-2 pt-3 border-t border-[var(--border)]">
                <input name="code" value="${escapeHtml(appliedCoupon?.code || '')}" placeholder="Coupon code (e.g. VSHWELCOME)" class="flex-1 vsh-input text-xs font-mono uppercase">
                <button type="submit" class="px-4 rounded-xl vsh-btn-secondary text-xs font-semibold">Apply</button>
              </form>
              ${appliedCoupon ? `<div class="text-xs text-emerald-600 dark:text-emerald-400 font-medium">✓ Coupon <strong>${escapeHtml(appliedCoupon.code)}</strong> applied (−${formatINR(disc)})</div>` : ''}

              <div class="space-y-2 text-sm border-t border-[var(--border)] pt-4">
                <div class="flex justify-between"><span class="text-[var(--text-muted)]">Subtotal</span><span class="tabular-nums">${formatINR(cart.summary.subtotal)}</span></div>
                <div class="flex justify-between"><span class="text-[var(--text-muted)]">Shipping</span><span class="tabular-nums">${cart.summary.shippingCharge === 0 ? 'FREE' : formatINR(cart.summary.shippingCharge)}</span></div>
                ${disc > 0 ? `<div class="flex justify-between text-emerald-600"><span>Coupon Discount</span><span class="tabular-nums">−${formatINR(disc)}</span></div>` : ''}
                <div class="flex justify-between items-baseline pt-3 border-t border-[var(--border)]">
                  <span class="font-bold">Total Payable</span>
                  <span class="font-display font-bold text-2xl tabular-nums">${formatINR(grandTotal)}</span>
                </div>
              </div>

              <button type="button" id="place-order-btn" class="w-full h-12 rounded-full vsh-btn-primary text-sm font-semibold">Place Order · ${formatINR(grandTotal)}</button>
            </div>
          </aside>
        </div>
      </section>`;

    container.querySelector('#toggle-new-addr')?.addEventListener('click', () => {
      container.querySelector('#new-addr-form')?.classList.toggle('hidden');
    });
    container.querySelector('#new-addr-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const res = await api('/api/auth/addresses', { method: 'POST', body: { ...Object.fromEntries(fd.entries()), is_default: true } });
        addresses = [res.address, ...addresses];
        showToast('Delivery address saved.', 'success');
        paint();
      } catch (err) { showToast(err.message, 'error'); }
    });
    container.querySelector('#coupon-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/coupons/validate', { method: 'POST', body: { code: e.target.code.value } });
        appliedCoupon = res.coupon;
        showToast(`Coupon ${appliedCoupon.code} applied!`, 'success');
        paint();
      } catch (err) { showToast(err.message, 'error'); }
    });
    container.querySelector('#place-order-btn')?.addEventListener('click', async (e) => {
      const selectedAddr = container.querySelector('input[name="address_id"]:checked')?.value;
      if (!selectedAddr) { showToast('Please select or save a delivery address.', 'error'); return; }
      e.target.disabled = true;
      e.target.textContent = 'Placing Order...';
      try {
        const res = await api('/api/orders', {
          method: 'POST',
          body: {
            address_id: Number(selectedAddr),
            payment_method: 'COD',
            coupon_code: appliedCoupon?.code || '',
            notes: container.querySelector('#order-notes')?.value || '',
          },
        });
        state.cartCount = 0;
        updateHeaderCounters();
        showToast(res.message, 'success');
        window.vshNavigate(`/order/${encodeURIComponent(res.order.order_number)}`);
      } catch (err) {
        showToast(err.message, 'error');
        e.target.disabled = false;
        e.target.textContent = `Place Order · ${formatINR(grandTotal)}`;
      }
    });
  };
  paint();
}

// ---------- PROFILE & ADDRESSES ----------
export async function renderProfilePage(container) {
  if (!state.user) {
    container.innerHTML = authGateHtml('Sign in to your profile', 'Manage your personal details, saved delivery addresses, and password.', '/profile');
    return;
  }
  const { addresses } = await api('/api/auth/addresses');
  container.innerHTML = `
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display font-bold text-3xl">${escapeHtml(state.user.full_name)}</h1>
          <p class="text-sm text-[var(--text-muted)]">${escapeHtml(state.user.email)} · Member since ${formatDate(state.user.created_at)}</p>
        </div>
        <div class="flex gap-2.5">
          <a href="/orders" data-link class="h-10 px-5 rounded-full vsh-btn-secondary text-sm font-semibold inline-flex items-center">My Orders</a>
          <button id="profile-logout" type="button" class="h-10 px-5 rounded-full border border-rose-500/30 text-rose-600 hover:bg-rose-500/10 text-sm font-semibold transition">Logout</button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form id="profile-form" class="vsh-card p-6 space-y-4">
          <h2 class="font-display font-bold text-lg">Personal Details</h2>
          <div><label class="text-xs font-semibold block mb-1">Full Name</label><input name="full_name" required value="${escapeHtml(state.user.full_name)}" class="w-full vsh-input text-sm"></div>
          <div><label class="text-xs font-semibold block mb-1">Mobile Number</label><input name="phone" required maxlength="10" value="${escapeHtml(state.user.phone)}" class="w-full vsh-input text-sm font-mono"></div>
          <div><label class="text-xs font-semibold block mb-1">Primary Address</label><textarea name="address" rows="2" class="w-full vsh-input text-sm">${escapeHtml(state.user.address || '')}</textarea></div>
          <button type="submit" class="h-10 px-6 rounded-full vsh-btn-primary text-sm font-semibold">Save Profile</button>
        </form>

        <form id="password-form" class="vsh-card p-6 space-y-4">
          <h2 class="font-display font-bold text-lg">Change Password</h2>
          <div><label class="text-xs font-semibold block mb-1">Current Password</label><input type="password" name="current_password" required class="w-full vsh-input text-sm"></div>
          <div><label class="text-xs font-semibold block mb-1">New Password</label><input type="password" name="new_password" required minlength="8" class="w-full vsh-input text-sm"></div>
          <div><label class="text-xs font-semibold block mb-1">Confirm New Password</label><input type="password" name="confirm_password" required minlength="8" class="w-full vsh-input text-sm"></div>
          <button type="submit" class="h-10 px-6 rounded-full vsh-btn-secondary text-sm font-semibold">Update Password</button>
        </form>
      </div>

      <div class="vsh-card p-6 space-y-4">
        <h2 class="font-display font-bold text-lg">Saved Delivery Addresses (${addresses.length})</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${addresses.map((a) => `
            <div class="p-4 rounded-xl border border-[var(--border)] flex justify-between gap-3">
              <div class="text-sm space-y-0.5">
                <div class="font-semibold">${escapeHtml(a.recipient_name)} <span class="ml-1 px-2 py-0.5 rounded text-[10px] vsh-badge-accent uppercase">${escapeHtml(a.label)}</span></div>
                <div class="text-[var(--text-muted)]">${escapeHtml(a.line1)}, ${escapeHtml(a.city)}, ${escapeHtml(a.state)} — ${escapeHtml(a.postal_code)}</div>
                <div class="text-xs text-[var(--text-subtle)] font-mono">${escapeHtml(a.phone)}</div>
              </div>
              <button type="button" data-del-addr="${a.id}" class="text-xs text-rose-600 hover:underline self-start">Delete</button>
            </div>
          `).join('')}
        </div>
      </div>
    </section>`;

  container.querySelector('#profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await api('/api/auth/profile', { method: 'PUT', body: Object.fromEntries(new FormData(e.target).entries()) });
      state.user = r.user;
      updateHeaderCounters();
      showToast(r.message, 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });
  container.querySelector('#password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await api('/api/auth/password', { method: 'PUT', body: Object.fromEntries(new FormData(e.target).entries()) });
      showToast(r.message, 'success');
      e.target.reset();
    } catch (err) { showToast(err.message, 'error'); }
  });
  container.querySelectorAll('[data-del-addr]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/api/auth/addresses/${btn.dataset.delAddr}`, { method: 'DELETE' });
      showToast('Address deleted.', 'info');
      renderProfilePage(container);
    });
  });
  container.querySelector('#profile-logout')?.addEventListener('click', () => window.vshLogout());
}

// ---------- MY ORDERS ----------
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

export async function renderOrdersPage(container) {
  if (!state.user) {
    container.innerHTML = authGateHtml('Sign in to track your orders', 'View order history, live fulfillment stages, and invoices.', '/orders');
    return;
  }
  const { orders } = await api('/api/orders');
  container.innerHTML = `
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <h1 class="font-display font-bold text-3xl mb-8">My Orders</h1>
      ${orders.length === 0 ? `
        <div class="vsh-card p-14 text-center space-y-3">
          <i data-lucide="package" class="w-10 h-10 mx-auto text-[var(--text-subtle)]"></i>
          <h2 class="font-display font-bold text-xl">No orders placed yet</h2>
          <a href="/products" data-link class="inline-flex h-11 px-7 rounded-full vsh-btn-primary text-sm font-semibold items-center mt-2">Start Shopping</a>
        </div>
      ` : `
        <div class="space-y-4">
          ${orders.map((o) => `
            <a href="/order/${encodeURIComponent(o.order_number)}" data-link class="vsh-card vsh-card-interactive p-5 flex flex-col sm:flex-row sm:items-center gap-4">
              <img src="${escapeHtml(safeUrl(o.preview_image))}" alt="" class="w-16 h-16 rounded-xl object-cover bg-[var(--surface-muted)] shrink-0">
              <div class="flex-1 min-w-0 space-y-1">
                <div class="flex items-center gap-2.5 flex-wrap">
                  <span class="font-mono font-bold text-sm">${escapeHtml(o.order_number)}</span>
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_BADGE[o.order_status] || ''}">${escapeHtml(o.order_status)}</span>
                </div>
                <div class="text-sm text-[var(--text-muted)] truncate">${escapeHtml(o.preview_name || 'VSH Order')} ${o.item_count > 1 ? `+ ${o.item_count - 1} more` : ''}</div>
                <div class="text-xs text-[var(--text-subtle)]">Ordered ${formatDate(o.created_at)} · ${escapeHtml(o.payment_method)}</div>
              </div>
              <div class="text-left sm:text-right shrink-0">
                <div class="font-display font-bold text-lg tabular-nums">${formatINR(o.total_amount)}</div>
                <div class="text-xs font-semibold text-blue-600 mt-0.5">Track Order →</div>
              </div>
            </a>
          `).join('')}
        </div>
      `}
    </section>`;
}

// ---------- ORDER DETAILS ----------
export async function renderOrderDetailsPage(container, orderNumber) {
  if (!state.user) {
    container.innerHTML = authGateHtml('Sign in to view order details', 'Access live order tracking and delivery details.', `/order/${orderNumber}`);
    return;
  }
  const { order: o, items } = await api(`/api/orders/${encodeURIComponent(orderNumber)}`);
  const flow = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
  const currentIdx = flow.indexOf(o.order_status);
  const canCancel = ['Pending', 'Confirmed'].includes(o.order_status);

  container.innerHTML = `
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
      <nav aria-label="Breadcrumb" class="text-xs text-[var(--text-subtle)] flex items-center gap-2">
        <a href="/orders" data-link class="hover:text-[var(--text)]">My Orders</a><span>/</span><span class="font-mono text-[var(--text)]">${escapeHtml(o.order_number)}</span>
      </nav>

      <div class="vsh-card p-6 sm:p-8 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
          <div>
            <div class="text-xs font-mono text-[var(--text-subtle)] uppercase tracking-wider">Order Confirmation & Tracking</div>
            <h1 class="font-display font-bold text-2xl sm:text-3xl mt-1">${escapeHtml(o.order_number)}</h1>
            <p class="text-xs text-[var(--text-muted)] mt-1">Placed on ${formatDate(o.created_at)} · Payment: ${escapeHtml(o.payment_method)} (${escapeHtml(o.payment_status)})</p>
          </div>
          <div class="flex items-center gap-3">
            <span class="px-3.5 py-1.5 rounded-full text-xs font-bold ${STATUS_BADGE[o.order_status] || ''}">${escapeHtml(o.order_status)}</span>
            ${canCancel ? `<button id="cancel-order-btn" type="button" class="px-4 py-1.5 rounded-full border border-rose-500/30 text-rose-600 text-xs font-semibold hover:bg-rose-500/10">Cancel Order</button>` : ''}
          </div>
        </div>

        ${currentIdx >= 0 ? `
        <div class="overflow-x-auto pb-2">
          <div class="flex items-center justify-between min-w-[520px] gap-2">
            ${flow.map((step, i) => `
              <div class="flex-1 flex flex-col items-center text-center gap-2">
                <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${i <= currentIdx ? 'bg-blue-600 text-white' : 'vsh-surface-muted text-[var(--text-subtle)]'}">${i <= currentIdx ? '✓' : i + 1}</div>
                <span class="text-[11px] font-medium ${i <= currentIdx ? 'text-[var(--text)]' : 'text-[var(--text-subtle)]'}">${step}</span>
              </div>
            `).join('')}
          </div>
        </div>` : `<div class="p-4 rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 text-sm font-medium">This order is marked as ${escapeHtml(o.order_status)}.</div>`}

        ${o.tracking_number ? `<div class="text-xs font-mono text-[var(--text-muted)]">Tracking Reference: <strong class="text-[var(--text)]">${escapeHtml(o.tracking_number)}</strong></div>` : ''}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div class="md:col-span-8 vsh-card p-6 space-y-4">
          <h2 class="font-display font-bold text-lg">Ordered Items</h2>
          <div class="divide-y divide-[var(--border)]">
            ${items.map((it) => `
              <div class="py-3.5 flex items-center gap-4">
                <img src="${escapeHtml(safeUrl(it.product_image))}" alt="" class="w-16 h-16 rounded-xl object-cover bg-[var(--surface-muted)]">
                <div class="flex-1 min-w-0">
                  <div class="font-semibold text-sm">${escapeHtml(it.product_name)}</div>
                  <div class="text-xs text-[var(--text-subtle)] font-mono">SKU: ${escapeHtml(it.product_sku)} · Qty: ${it.quantity}</div>
                </div>
                <div class="font-display font-bold tabular-nums">${formatINR(it.line_total)}</div>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="md:col-span-4 space-y-6">
          <div class="vsh-card p-6 space-y-2 text-sm">
            <h2 class="font-display font-bold text-base mb-2">Delivery Address</h2>
            <div class="font-semibold">${escapeHtml(o.shipping_address?.recipient_name || '')}</div>
            <div class="text-[var(--text-muted)]">${escapeHtml(o.shipping_address?.line1 || '')} ${escapeHtml(o.shipping_address?.city || '')} ${escapeHtml(o.shipping_address?.postal_code || '')}</div>
            <div class="text-xs font-mono text-[var(--text-subtle)]">${escapeHtml(o.shipping_address?.phone || '')}</div>
          </div>
          <div class="vsh-card p-6 space-y-2 text-sm">
            <h2 class="font-display font-bold text-base mb-2">Payment Breakdown</h2>
            <div class="flex justify-between"><span class="text-[var(--text-muted)]">Subtotal</span><span class="tabular-nums">${formatINR(o.subtotal)}</span></div>
            <div class="flex justify-between"><span class="text-[var(--text-muted)]">Shipping</span><span class="tabular-nums">${o.shipping_charge === 0 ? 'FREE' : formatINR(o.shipping_charge)}</span></div>
            ${o.discount_amount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Discount (${escapeHtml(o.coupon_code || '')})</span><span class="tabular-nums">−${formatINR(o.discount_amount)}</span></div>` : ''}
            <div class="flex justify-between font-bold pt-2 border-t border-[var(--border)]"><span>Total</span><span class="font-display text-lg tabular-nums">${formatINR(o.total_amount)}</span></div>
          </div>
        </div>
      </div>
    </section>`;

  container.querySelector('#cancel-order-btn')?.addEventListener('click', async () => {
    try {
      const r = await api(`/api/orders/${encodeURIComponent(orderNumber)}/cancel`, { method: 'POST' });
      showToast(r.message, 'info');
      renderOrderDetailsPage(container, orderNumber);
    } catch (err) { showToast(err.message, 'error'); }
  });
}

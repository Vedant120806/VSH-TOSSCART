const express = require('express');
const { query, queryOne } = require('../db');
const { escapeHtml } = require('../utils/security');

const router = express.Router();

async function getSiteBase(req) {
  const row = await queryOne(`SELECT setting_value FROM website_settings WHERE setting_key = 'seo_canonical_base'`);
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  if (process.env.RENDER_EXTERNAL_URL) return process.env.RENDER_EXTERNAL_URL.replace(/\/$/, '');
  if (row?.setting_value && !row.setting_value.includes('localhost')) return row.setting_value.replace(/\/$/, '');
  const proto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
  const host = (req.get('x-forwarded-host') || req.get('host') || 'localhost:3000').split(',')[0].trim();
  return `${proto}://${host}`;
}

function xmlEscape(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// GET /robots.txt
router.get('/robots.txt', async (req, res) => {
  try {
    const base = await getSiteBase(req);
    res.type('text/plain').send(
`User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /checkout
Disallow: /profile
Disallow: /orders
Disallow: /cart
Disallow: /wishlist

Sitemap: ${base}/sitemap.xml
`
    );
  } catch (_) {
    res.type('text/plain').send('User-agent: *\nAllow: /\nDisallow: /admin\n');
  }
});

// GET /sitemap.xml
router.get('/sitemap.xml', async (req, res, next) => {
  try {
    const base = await getSiteBase(req);
    const [categories, products, blogs] = await Promise.all([
      query('SELECT slug, updated_at FROM categories ORDER BY display_order ASC'),
      query('SELECT slug, updated_at FROM products WHERE is_active = 1 ORDER BY id DESC LIMIT 1000'),
      query(`SELECT slug, updated_at FROM blogs WHERE status = 'published' ORDER BY published_at DESC`),
    ]);

    const staticPaths = [
      { path: '/', priority: '1.0', changefreq: 'daily' },
      { path: '/products', priority: '0.9', changefreq: 'daily' },
      { path: '/categories', priority: '0.8', changefreq: 'weekly' },
      { path: '/blog', priority: '0.8', changefreq: 'weekly' },
      { path: '/about', priority: '0.6', changefreq: 'monthly' },
      { path: '/contact', priority: '0.6', changefreq: 'monthly' },
      { path: '/faqs', priority: '0.6', changefreq: 'monthly' },
      { path: '/privacy', priority: '0.4', changefreq: 'yearly' },
      { path: '/terms', priority: '0.4', changefreq: 'yearly' },
      { path: '/returns', priority: '0.5', changefreq: 'yearly' },
      { path: '/shipping', priority: '0.5', changefreq: 'yearly' },
    ];

    const urls = [];
    for (const s of staticPaths) {
      urls.push(`<url><loc>${xmlEscape(base + s.path)}</loc><changefreq>${s.changefreq}</changefreq><priority>${s.priority}</priority></url>`);
    }
    for (const c of categories) {
      urls.push(`<url><loc>${xmlEscape(`${base}/category/${c.slug}`)}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`);
    }
    for (const p of products) {
      urls.push(`<url><loc>${xmlEscape(`${base}/product/${p.slug}`)}</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`);
    }
    for (const b of blogs) {
      urls.push(`<url><loc>${xmlEscape(`${base}/blog/${b.slug}`)}</loc><changefreq>monthly</changefreq><priority>0.75</priority></url>`);
    }

    res.type('application/xml').send(
`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`
    );
  } catch (err) {
    next(err);
  }
});

/**
 * Compute per-route SEO meta tags & JSON-LD structured data for SSR head injection.
 */
async function buildRouteSeo(req) {
  const base = await getSiteBase(req);
  const pathOnly = req.path;
  const rows = await query(`SELECT setting_key, setting_value FROM website_settings WHERE group_name = 'seo'`);
  const defaults = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));

  let title = defaults.seo_default_title || 'VSH — Discover More. Experience Better.';
  let description = defaults.seo_default_description || 'Next-generation digital shopping destination.';
  let keywords = defaults.seo_default_keywords || 'VSH, online shopping, India, electronics, fashion';
  let ogImage = `${base}/images/hero-tech.jpg`;
  let ogType = 'website';
  let canonical = `${base}${pathOnly === '/' ? '' : pathOnly}`;
  let statusCode = 200;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'VSH',
      url: base,
      logo: `${base}/favicon.svg`,
      description: 'VSH — Neural Future Commerce. Next-generation digital shopping destination.',
    },
  ];

  try {
    if (pathOnly.startsWith('/product/')) {
      const slug = decodeURIComponent(pathOnly.slice('/product/'.length));
      const p = await queryOne(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.slug = ? AND p.is_active = 1`,
        [slug]
      );
      if (p) {
        title = p.seo_title || `${p.name} — Buy at ₹${Number(p.selling_price).toLocaleString('en-IN')} | VSH`;
        description = p.seo_description || p.short_description || p.description.slice(0, 155);
        keywords = `${p.name}, ${p.brand}, ${p.category_name}, buy online India, VSH`;
        ogImage = p.image_url?.startsWith('http') ? p.image_url : `${base}${p.image_url || '/images/hero-tech.jpg'}`;
        ogType = 'product';
        jsonLd.push({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: p.name,
          image: [ogImage],
          description,
          sku: p.sku,
          brand: { '@type': 'Brand', name: p.brand },
          offers: {
            '@type': 'Offer',
            url: canonical,
            priceCurrency: 'INR',
            price: p.selling_price,
            availability: p.stock_quantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          },
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: p.rating_avg || 4.5,
            reviewCount: Math.max(1, p.rating_count || 1),
          },
        });
        jsonLd.push({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: base },
            { '@type': 'ListItem', position: 2, name: p.category_name, item: `${base}/category/${p.category_slug}` },
            { '@type': 'ListItem', position: 3, name: p.name, item: canonical },
          ],
        });
      } else {
        statusCode = 404;
        title = 'Product Not Found | VSH';
      }
    } else if (pathOnly.startsWith('/category/')) {
      const slug = decodeURIComponent(pathOnly.slice('/category/'.length));
      const c = await queryOne('SELECT * FROM categories WHERE slug = ?', [slug]);
      if (c) {
        title = c.seo_title || `${c.name} — Shop Curated Picks | VSH`;
        description = c.seo_description || c.description;
        if (c.image_url) ogImage = c.image_url;
        jsonLd.push({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: base },
            { '@type': 'ListItem', position: 2, name: 'Categories', item: `${base}/categories` },
            { '@type': 'ListItem', position: 3, name: c.name, item: canonical },
          ],
        });
      } else {
        statusCode = 404;
        title = 'Category Not Found | VSH';
      }
    } else if (pathOnly.startsWith('/blog/')) {
      const slug = decodeURIComponent(pathOnly.slice('/blog/'.length));
      const b = await queryOne(`SELECT * FROM blogs WHERE slug = ? AND status = 'published'`, [slug]);
      if (b) {
        title = b.seo_title || `${b.title} | VSH Journal`;
        description = b.seo_description || b.excerpt;
        ogType = 'article';
        if (b.featured_image) ogImage = b.featured_image.startsWith('http') ? b.featured_image : `${base}${b.featured_image}`;
        jsonLd.push({
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: b.title,
          description: b.excerpt,
          image: [ogImage],
          author: { '@type': 'Person', name: b.author_name },
          publisher: { '@type': 'Organization', name: 'VSH', logo: { '@type': 'ImageObject', url: `${base}/favicon.svg` } },
          datePublished: b.published_at,
          dateModified: b.updated_at || b.published_at,
          mainEntityOfPage: canonical,
        });
      } else {
        statusCode = 404;
        title = 'Article Not Found | VSH';
      }
    } else {
      const staticTitles = {
        '/products': ['All Products — 300+ Curated Finds | VSH', 'Browse the complete VSH marketplace catalogue with advanced filters, INR pricing, and fast dispatch.'],
        '/categories': ['All Categories — 19 Curated Collections | VSH', 'Explore Electronics, Smartphones, Laptops, Fashion, Footwear, Smart Home, Watches, Audio, and more.'],
        '/search': ['Search Results | VSH Marketplace', 'Find products, brands, and curated collections across VSH.'],
        '/cart': ['Shopping Cart | VSH', 'Review items in your VSH cart and proceed to secure checkout.'],
        '/wishlist': ['Saved Wishlist | VSH', 'Your saved favorite products on VSH.'],
        '/checkout': ['Secure Checkout | VSH', 'Complete your order with Cash on Delivery and coupon savings.'],
        '/login': ['Sign In | VSH Account', 'Sign in to manage your VSH orders, cart, wishlist, and profile.'],
        '/register': ['Create Account | VSH Marketplace', 'Join VSH for faster checkout, order tracking, and exclusive member offers.'],
        '/blog': ['VSH Journal — Technology, AI & Future Commerce', 'Read original articles on AI shopping, cybersecurity, and next-generation commerce.'],
        '/about': ['About VSH — Neural Future Commerce', 'Learn about VSH’s vision for calm, fast, trustworthy digital retail.'],
        '/contact': ['Contact Concierge | VSH', 'Get in touch with VSH customer support for orders, returns, and partnerships.'],
        '/faqs': ['Frequently Asked Questions | VSH', 'Answers about shipping, returns, payments, warranties, and accounts on VSH.'],
        '/privacy': ['Privacy Policy | VSH', 'How VSH protects your personal data and privacy.'],
        '/terms': ['Terms & Conditions | VSH', 'Terms governing use of the VSH digital marketplace.'],
        '/returns': ['Return & Refund Policy | VSH', 'Easy 15-day returns and transparent refunds on VSH.'],
        '/shipping': ['Shipping Policy | VSH', 'Express nationwide delivery timelines and free shipping thresholds.'],
        '/compare': ['Compare Products | VSH', 'Side-by-side product specification and price comparison.'],
      };
      if (staticTitles[pathOnly]) {
        title = staticTitles[pathOnly][0];
        description = staticTitles[pathOnly][1];
      }
    }
  } catch (_) {}

  const metaHtml = `
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="keywords" content="${escapeHtml(keywords)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <meta property="og:site_name" content="VSH">
  <meta property="og:type" content="${escapeHtml(ogType)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`;

  return { metaHtml, statusCode };
}

module.exports = { seoRouter: router, buildRouteSeo };

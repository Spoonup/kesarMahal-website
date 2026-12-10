import { readFile, writeFile, mkdir } from 'node:fs/promises';
import https from 'node:https';
import { gunzipSync, brotliDecompressSync, inflateSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL } from '../src/site.js';
import { adapt, sortShelf, fmt, isBox, treasuresOf, grades } from '../src/data.js';
import {
  DEFAULT_TITLE,
  DEFAULT_DESC,
  DEFAULT_IMAGE,
  FAQ_ITEMS,
  orgSchema,
  websiteSchema,
  breadcrumbSchema,
  productTitle,
  productSchema,
  collectionSchema,
  faqSchema,
  pageSchema,
  articleSchema
} from '../src/seo.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, '..', 'dist');
const API_URL = 'https://spoonupfoods.com/api/products';

const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const escJsonLd = obj => JSON.stringify(obj).replace(/<\/script/gi, '<\\/script');

function fetchJson(url, headers, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'accept-encoding': 'gzip, deflate, br', ...headers }, family: 4 }, res => {
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        try {
          let buf = Buffer.concat(chunks);
          const enc = String(res.headers['content-encoding'] || '').toLowerCase();
          if (enc === 'gzip') buf = gunzipSync(buf);
          else if (enc === 'br') buf = brotliDecompressSync(buf);
          else if (enc === 'deflate') buf = inflateSync(buf);
          resolve(JSON.parse(buf.toString('utf8')));
        } catch (err) {
          reject(err);
        }
      });
      res.on('error', reject);
    });
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Timed out after ${timeoutMs}ms`));
    });
    req.on('error', reject);
  });
}

async function fetchLiveProducts() {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const rows = await fetchJson(API_URL, { 'x-storefront': 'kesarmahal', accept: 'application/json' }, 30000);
      if (!Array.isArray(rows)) throw new Error('Unexpected API response shape');
      const pantry = rows.filter(p => !p.fulfillmentKind || p.fulfillmentKind === 'DELIVERY_IN_DAYS');
      return sortShelf(pantry.map(adapt));
    } catch (err) {
      if (attempt < maxAttempts) {
        console.warn(`[prerender] Attempt ${attempt}/${maxAttempts} failed (${err.message}); retrying...`);
        await new Promise(r => setTimeout(r, 1500 * attempt));
      } else {
        console.warn(`[prerender] Warning: could not fetch live products from ${API_URL} (${err.message}). Continuing with static pages only.`);
        return [];
      }
    }
  }
  return [];
}

function renderHtml(template, {
  title,
  description,
  path,
  robots = 'index, follow',
  ogType = 'website',
  image = DEFAULT_IMAGE,
  jsonLd = [],
  bodyHtml = ''
}) {
  const url = `${SITE_URL}${path === '/' ? '/' : path}`;
  const schemas = (Array.isArray(jsonLd) ? jsonLd : [jsonLd]).filter(Boolean);
  const jsonLdTags = schemas
    .map(obj => `<script type="application/ld+json" data-prerender="true">${escJsonLd(obj)}</script>`)
    .join('\n');

  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`);
  html = html.replace(/<meta name="robots" content="[^"]*">/, `<meta name="robots" content="${esc(robots)}">`);
  html = html.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${esc(url)}">`);
  html = html.replace(/<meta property="og:type" content="[^"]*">/, `<meta property="og:type" content="${esc(ogType)}">`);
  html = html.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`);
  html = html.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`);
  html = html.replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${esc(url)}">`);
  html = html.replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${esc(image)}">`);
  html = html.replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(title)}">`);
  html = html.replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(description)}">`);
  html = html.replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${esc(image)}">`);

  if (jsonLdTags) {
    html = html.replace('</head>', `${jsonLdTags}\n</head>`);
  }
  html = html.replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`);
  return html;
}

const navLinks = `
<nav aria-label="Primary">
  <a href="/">Kesar Mahal</a>
  <a href="/shop">Shop</a>
  <a href="/gifting">Gifting</a>
  <a href="/story">Our Story</a>
  <a href="/storage">Storage Guide</a>
  <a href="/faq">FAQ</a>
  <a href="/shipping">Shipping</a>
  <a href="/returns">Returns</a>
  <a href="/contact">Contact</a>
</nav>`;

function buildStaticPages(allProducts) {
  const shopProducts = allProducts.filter(p => !isBox(p));
  const giftTreasures = treasuresOf(allProducts);

  const productListHtml = list => list.length
    ? `<ul>${list.map(p => {
        const min = p.sizes[0] ? fmt(p.sizes[0].price) : '';
        return `<li><a href="/product/${esc(p.id)}">${esc(p.name)}</a>${min ? ` — from ${esc(min)}` : ''}${p.desc ? `: ${esc(p.desc)}` : ''}</li>`;
      }).join('')}</ul>`
    : '<p>Browse our pantry of Kashmiri saffron, almonds, walnuts, honey and kahwa.</p>';

  return [
    {
      file: 'index.html',
      path: '/',
      title: DEFAULT_TITLE,
      description: DEFAULT_DESC,
      jsonLd: [orgSchema(), websiteSchema()],
      bodyHtml: `<main>${navLinks}<h1>Treasures from Kashmir, brought home with ceremony.</h1><p>${esc(DEFAULT_DESC)}</p><p>Kesar Mahal is a Spoonup house — an Indian direct-to-consumer brand by SpoonUp Foods shipping Kashmiri saffron, Mamra almonds, walnut kernels, Acacia honey, kahwa and luxury dry-fruit gift boxes across India with no delivery fee.</p><p><a href="/shop">Shop the harvest</a> · <a href="/gifting">Build a gift box</a> · <a href="/story">Our story</a></p>${productListHtml(shopProducts.filter(p => p.available).slice(0, 8))}</main>`
    },
    {
      file: 'shop.html',
      path: '/shop',
      title: 'Shop Kashmiri Saffron, Dry Fruits & Kahwa | Kesar Mahal',
      description: 'Browse Kashmiri Mongra saffron, Mamra almonds, walnut kernels, Acacia honey, kahwa and pantry essentials. Prices shown before GST; shipped across India.',
      jsonLd: [
        collectionSchema({
          name: 'Shop the Kesar Mahal Pantry',
          description: 'Kashmiri saffron, dry fruits, honey and kahwa shipped across India.',
          path: '/shop',
          products: shopProducts
        }),
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }])
      ],
      bodyHtml: `<main>${navLinks}<h1>The whole pantry</h1><p>Browse authentic Kashmiri saffron, dry fruits, honey, kahwa and pantry treasures. Prices exclude GST; GST is added at checkout with no delivery charge across India.</p>${productListHtml(shopProducts)}</main>`
    },
    {
      file: 'gifting.html',
      path: '/gifting',
      title: 'Luxury Kashmiri Dry Fruit Gift Boxes | Kesar Mahal',
      description: 'Build a custom Kesar Mahal gift box with Kashmiri saffron, Mamra almonds, walnut kernels, honey and a handwritten note. Shipped across India.',
      jsonLd: [
        collectionSchema({
          name: 'Build a Kashmiri Gift Box',
          description: 'Choose a Kesar Mahal gift box, fill it with Kashmiri saffron, dry fruits and honey, and add a personal note.',
          path: '/gifting',
          products: giftTreasures
        }),
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Gifting', path: '/gifting' }])
      ],
      bodyHtml: `<main>${navLinks}<h1>Fill a gift box with Kashmiri treasures</h1><p>Choose a Shikara (3 treasures), Chinar (4 treasures) or Mahal (6 treasures) gift box in Maroon or Ivory, fill it with Kashmiri saffron, dry fruits and honey, and add a personal note. Prices are never printed inside the box.</p>${productListHtml(giftTreasures)}</main>`
    },
    {
      file: 'story.html',
      path: '/story',
      title: 'Our Story — Direct from Kashmir Orchards | Kesar Mahal',
      description: 'How Kesar Mahal sources saffron from Pampore and walnuts and almonds from orchard families in Budgam, Kulgam and Shopian, graded and sealed in Srinagar.',
      jsonLd: [
        pageSchema({
          type: 'AboutPage',
          name: 'Our Story — Kesar Mahal',
          description: 'How Kesar Mahal sources saffron from Pampore and walnuts and almonds from orchard families in Budgam, Kulgam and Shopian, graded and sealed in Srinagar.',
          path: '/story'
        }),
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Our Story', path: '/story' }])
      ],
      bodyHtml: `<main>${navLinks}<h1>A palace window onto the valley.</h1><p>We buy directly from orchard families in Budgam, Kulgam and Shopian, and from saffron growers on the karewas of Pampore. Everything is graded and sealed at our packhouse in Srinagar and shipped across India.</p><p>Kesar Mahal is a Spoonup house. <a href="/shop">Shop the collection</a>.</p></main>`
    },
    {
      file: 'faq.html',
      path: '/faq',
      title: 'Frequently Asked Questions | Kesar Mahal',
      description: 'Answers about pan-India delivery, Razorpay payment, Mongra vs Lacha saffron, dry-fruit storage in humid weather, and damaged-product returns.',
      jsonLd: [
        faqSchema(FAQ_ITEMS),
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }])
      ],
      bodyHtml: `<main>${navLinks}<h1>Questions, answered</h1>${FAQ_ITEMS.map(([q, a]) => `<section><h2>${esc(q)}</h2><p>${esc(a)}</p></section>`).join('')}</main>`
    },
    {
      file: 'storage.html',
      path: '/storage',
      title: 'Storage Guide for Saffron, Dry Fruits & Kahwa | Kesar Mahal',
      description: 'How to store Kashmiri saffron, walnut kernels, almonds, dry fruits and kahwa so they stay fresh and aromatic in Indian weather.',
      jsonLd: [
        articleSchema({
          headline: 'Storage guide for Kashmiri saffron, dry fruits and kahwa',
          description: 'How to store Kashmiri saffron, walnut kernels, almonds, dry fruits and kahwa so they stay fresh and aromatic in Indian weather.',
          path: '/storage'
        }),
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Storage guide', path: '/storage' }])
      ],
      bodyHtml: `<main>${navLinks}<h1>Storage guide</h1><h2>Saffron</h2><p>Keep it in its sealed tin or an airtight jar, away from light, heat and damp.</p><h2>Dry fruits and nuts</h2><p>Store in an airtight container in a cool, dry cupboard. In humid weather, the fridge keeps nuts fresh for longer.</p><h2>Kahwa</h2><p>Close the pack tightly after each use and keep it away from strong smells.</p></main>`
    },
    {
      file: 'shipping.html',
      path: '/shipping',
      title: 'Shipping & Pan-India Delivery | Kesar Mahal',
      description: 'Kesar Mahal ships Kashmiri saffron, dry fruits, honey and kahwa across India with no delivery charge. Learn about dispatch timing and order tracking.',
      jsonLd: [
        pageSchema({
          type: 'WebPage',
          name: 'Shipping & delivery — Kesar Mahal',
          description: 'Kesar Mahal ships Kashmiri saffron, dry fruits, honey and kahwa across India with no delivery charge.',
          path: '/shipping'
        }),
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Shipping & delivery', path: '/shipping' }])
      ],
      bodyHtml: `<main>${navLinks}<h1>Shipping &amp; delivery</h1><p>Pantry products (saffron, dry fruits, kahwa) are delivered anywhere in India. We do not charge for shipping at the moment; GST is added at checkout. Orders are packed promptly and usually arrive within a few working days after dispatch.</p></main>`
    },
    {
      file: 'returns.html',
      path: '/returns',
      title: 'Returns & Refunds Policy | Kesar Mahal',
      description: 'Returns for damaged products reported within 24 hours of delivery, and refunds to the original payment method within 4–7 working days at Kesar Mahal.',
      jsonLd: [
        pageSchema({
          type: 'WebPage',
          name: 'Returns & refunds — Kesar Mahal',
          description: 'Returns for damaged products reported within 24 hours of delivery, and refunds within 4–7 working days.',
          path: '/returns'
        }),
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Returns & refunds', path: '/returns' }])
      ],
      bodyHtml: `<main>${navLinks}<h1>Returns &amp; refunds</h1><p>Returns are accepted only in the case of a damaged product. Write to us at info@spoonupfoods.com within 24 hours of delivery with your order number and a photo of the damaged item. Approved refunds are processed to the original payment method within 4–7 working days.</p></main>`
    },
    {
      file: 'contact.html',
      path: '/contact',
      title: 'Contact Us | Kesar Mahal',
      description: 'Contact Kesar Mahal at info@spoonupfoods.com for help with an order, product question or custom Kashmiri dry-fruit gift box. Hours: 11:00 AM – 7:00 PM.',
      jsonLd: [
        pageSchema({
          type: 'ContactPage',
          name: 'Contact Kesar Mahal',
          description: 'Contact Kesar Mahal at info@spoonupfoods.com. Hours: 11:00 AM – 7:00 PM.',
          path: '/contact'
        }),
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])
      ],
      bodyHtml: `<main>${navLinks}<h1>Contact us</h1><p>Email: <a href="mailto:info@spoonupfoods.com">info@spoonupfoods.com</a> · Hours: 11:00 AM – 7:00 PM. Write to us about an order, a product or a custom gift box.</p></main>`
    },
    {
      file: 'privacy.html',
      path: '/privacy',
      title: 'Privacy Policy | Kesar Mahal',
      description: 'How Kesar Mahal collects, uses and protects your personal and order information.',
      jsonLd: [breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Privacy policy', path: '/privacy' }])],
      bodyHtml: `<main>${navLinks}<h1>Privacy policy</h1><p>How Kesar Mahal collects, uses and looks after the information you share with us. Payments are handled by Razorpay; we do not sell your details.</p></main>`
    },
    {
      file: 'terms.html',
      path: '/terms',
      title: 'Terms of Sale | Kesar Mahal',
      description: 'Terms of sale for ordering Kashmiri saffron, dry fruits, honey and kahwa from Kesar Mahal.',
      jsonLd: [breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Terms of sale', path: '/terms' }])],
      bodyHtml: `<main>${navLinks}<h1>Terms of sale</h1><p>Prices are in Indian rupees and exclude GST; GST is added at checkout. Kesar Mahal is a Spoonup house — the dry-fruit brand of SpoonUp Foods.</p></main>`
    }
  ];
}

function buildProductPage(p) {
  const path = `/product/${p.id}`;
  const title = productTitle(p);
  const description = (p.desc || `${p.name} from Kesar Mahal, shipped across India.`).slice(0, 200);
  const image = p.img || DEFAULT_IMAGE;
  const sizesHtml = p.sizes.length
    ? `<ul>${p.sizes.map(s => `<li>${s.label ? `${esc(s.label)}: ` : ''}${esc(fmt(s.price))} (excl. GST)</li>`).join('')}</ul>`
    : '<p>Currently unavailable.</p>';
  const saffronHtml = p.room === 'Kesar'
    ? `<section><h2>Know your kesar</h2><ul>${grades.map(g => `<li><strong>${esc(g.name)}</strong> (${esc(g.tag)}): ${esc(g.d)} ${esc(g.use)}</li>`).join('')}</ul></section>`
    : '';

  return {
    file: join('product', `${p.id}.html`),
    path,
    title,
    description,
    ogType: 'product',
    image,
    jsonLd: [
      productSchema(p),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Shop', path: '/shop' },
        { name: p.room, path: `/shop?category=${encodeURIComponent(p.room)}` },
        { name: p.name, path }
      ])
    ],
    bodyHtml: `<main>${navLinks}<nav aria-label="Breadcrumb"><ol><li><a href="/shop">Shop</a></li><li><a href="/shop?category=${encodeURIComponent(p.room)}">${esc(p.room)}</a></li><li>${esc(p.name)}</li></ol></nav><h1>${esc(p.name)}</h1>${p.desc ? `<p>${esc(p.desc)}</p>` : ''}<p>Category: ${esc(p.category)} · ${p.available ? 'In stock' : 'Currently unavailable'} · Ships across India with no delivery fee.</p>${sizesHtml}${saffronHtml}<p><a href="/shop">Back to Shop</a></p></main>`
  };
}

function buildSitemap(staticPages, productPages) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    ...staticPages.map(p => `${SITE_URL}${p.path === '/' ? '/' : p.path}`),
    ...productPages.map(p => `${SITE_URL}${p.path}`)
  ];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(u => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`),
    '</urlset>',
    ''
  ].join('\n');
}

async function main() {
  const template = await readFile(join(DIST, 'index.html'), 'utf8');
  const allProducts = await fetchLiveProducts();
  const productPages = allProducts.filter(p => !isBox(p)).map(buildProductPage);
  const staticPages = buildStaticPages(allProducts);

  for (const page of staticPages) {
    const html = renderHtml(template, page);
    await writeFile(join(DIST, page.file), html, 'utf8');
  }

  // Write 404.html (noindex, follow)
  const notFoundHtml = renderHtml(template, {
    title: 'Page not found · Kesar Mahal',
    description: 'The page you were looking for could not be found on Kesar Mahal.',
    path: '/404',
    robots: 'noindex, follow',
    jsonLd: [breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Page not found', path: '/404' }])],
    bodyHtml: `<main>${navLinks}<h1>This treasure has wandered off.</h1><p>Return to <a href="/">Kesar Mahal</a> or browse <a href="/shop">the pantry</a>.</p></main>`
  });
  await writeFile(join(DIST, '404.html'), notFoundHtml, 'utf8');

  if (productPages.length > 0) {
    await mkdir(join(DIST, 'product'), { recursive: true });
    for (const page of productPages) {
      const html = renderHtml(template, page);
      await writeFile(join(DIST, page.file), html, 'utf8');
    }
  }

  const sitemap = buildSitemap(staticPages, productPages);
  await writeFile(join(DIST, 'sitemap.xml'), sitemap, 'utf8');

  console.log(`[prerender] Wrote ${staticPages.length} static pages, 404.html, ${productPages.length} product pages, and sitemap.xml (${staticPages.length + productPages.length} URLs).`);
}

main().catch(err => {
  console.error('[prerender] Fatal error:', err);
  process.exit(1);
});

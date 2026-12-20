import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, '..', 'dist');

const STATIC_HTML = [
  'index.html',
  'shop.html',
  'gifting.html',
  'story.html',
  'faq.html',
  'storage.html',
  'shipping.html',
  'returns.html',
  'contact.html',
  'privacy.html',
  'terms.html'
];

async function mustExist(rel) {
  await access(join(DIST, rel));
}

function checkHtml(file, html, { expectNoindex = false } = {}) {
  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  assert(titleMatch && titleMatch[1].trim().length > 0, `${file}: missing or empty <title>`);

  const descMatch = html.match(/<meta name="description" content="([^"]+)">/);
  assert(descMatch && descMatch[1].trim().length > 0, `${file}: missing or empty <meta name="description">`);

  const canonMatch = html.match(/<link rel="canonical" href="(https:\/\/kesarmahal\.com[^"]*)">/);
  assert(canonMatch, `${file}: missing or invalid <link rel="canonical">`);

  const robotsMatch = html.match(/<meta name="robots" content="([^"]+)">/);
  assert(robotsMatch, `${file}: missing <meta name="robots">`);
  if (expectNoindex) {
    assert.equal(robotsMatch[1], 'noindex, follow', `${file}: expected robots "noindex, follow", got "${robotsMatch[1]}"`);
  } else {
    assert.equal(robotsMatch[1], 'index, follow', `${file}: expected robots "index, follow", got "${robotsMatch[1]}"`);
  }

  const ldMatches = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  assert(ldMatches.length > 0, `${file}: missing JSON-LD script`);
  for (const m of ldMatches) {
    const parsed = JSON.parse(m[1]);
    assert(parsed['@context'] && parsed['@type'], `${file}: JSON-LD missing @context or @type`);
  }

  const rootMatch = html.match(/<div id="root">([\s\S]*?)<\/div>\s*<\/body>/);
  assert(rootMatch && /<h1[\s>]/.test(rootMatch[1]), `${file}: missing <h1> inside <div id="root">`);

  return titleMatch[1].trim();
}

// Product / ProductGroup markup (schema.org + Google merchant listings): every Offer is an Offer (never AggregateOffer),
// carries an ISO 4217 currency, a numeric price above 0 (only the India Offer of an unpriced product may lack one, and is
// then OutOfStock), schema.org availability/condition URLs, the product URL and its country; one Offer per country, India
// always present; shipping goes to that country in that currency.
function checkProductOffers(file, html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const product = blocks.find(b => b['@type'] === 'Product' || b['@type'] === 'ProductGroup');
  assert(product, `${file}: missing Product/ProductGroup JSON-LD`);
  const items = product['@type'] === 'ProductGroup' ? product.hasVariant : [product];
  assert(Array.isArray(items) && items.length > 0, `${file}: ProductGroup without variants`);
  const url = `https://kesarmahal.com/${file.replace(/\.html$/, '')}`;
  let count = 0;
  for (const item of items) {
    if (item.offers === undefined) continue;
    assert(Array.isArray(item.offers), `${file}: offers must be an array of Offer`);
    const countries = item.offers.map(o => o.eligibleRegion?.name);
    assert(countries.includes('IN'), `${file}: no India (INR) Offer`);
    assert.equal(new Set(countries).size, countries.length, `${file}: more than one Offer for a country`);
    for (const o of item.offers) {
      count++;
      assert.equal(o['@type'], 'Offer', `${file}: ${o['@type']} is not an Offer`);
      assert.equal(o.url, url, `${file}: Offer url ${o.url}`);
      assert.match(o.priceCurrency, /^[A-Z]{3}$/, `${file}: priceCurrency ${o.priceCurrency}`);
      assert.deepEqual(Object.keys(o.eligibleRegion).sort(), ['@type', 'name'], `${file}: eligibleRegion shape`);
      assert.equal(o.eligibleRegion['@type'], 'Country');
      assert.match(o.eligibleRegion.name, /^[A-Z]{2}$/, `${file}: eligibleRegion ${o.eligibleRegion.name}`);
      if (o.eligibleRegion.name === 'IN') assert.equal(o.priceCurrency, 'INR', `${file}: the India Offer must be INR`);
      if (o.price === undefined) {
        assert.equal(o.eligibleRegion.name, 'IN', `${file}: a foreign Offer without a price`);
        assert.equal(o.availability, 'https://schema.org/OutOfStock', `${file}: an unpriced Offer must be OutOfStock`);
      } else {
        assert(typeof o.price === 'number' && Number.isFinite(o.price) && o.price > 0, `${file}: price ${o.price}`);
      }
      assert(['https://schema.org/InStock', 'https://schema.org/OutOfStock'].includes(o.availability), `${file}: availability ${o.availability}`);
      assert.equal(o.itemCondition, 'https://schema.org/NewCondition', `${file}: itemCondition`);
      if (o.shippingDetails) {
        const s = o.shippingDetails;
        assert.equal(s['@type'], 'OfferShippingDetails', `${file}: shippingDetails type`);
        assert.deepEqual(s.shippingDestination, { '@type': 'DefinedRegion', addressCountry: o.eligibleRegion.name }, `${file}: shippingDestination`);
        assert.equal(s.shippingRate['@type'], 'MonetaryAmount');
        assert.equal(s.shippingRate.currency, o.priceCurrency, `${file}: shipping currency`);
        assert(typeof s.shippingRate.value === 'number' && s.shippingRate.value >= 0, `${file}: shipping value ${s.shippingRate.value}`);
      }
    }
  }
  return count;
}

async function main() {
  for (const f of [...STATIC_HTML, '404.html', 'robots.txt', 'sitemap.xml', 'llms.txt']) {
    await mustExist(f);
  }
  console.log('✓ All 11 static pages, 404.html, robots.txt, sitemap.xml, and llms.txt exist in dist/');

  const productDir = join(DIST, 'product');
  const productFiles = (await readdir(productDir)).filter(f => f.endsWith('.html'));
  assert(productFiles.length >= 10, `Expected at least 10 product HTML files in dist/product/, found ${productFiles.length}`);
  console.log(`✓ Found ${productFiles.length} prerendered product pages in dist/product/`);

  const seenTitles = new Map();
  for (const f of STATIC_HTML) {
    const html = await readFile(join(DIST, f), 'utf8');
    const title = checkHtml(f, html);
    assert(!seenTitles.has(title), `Duplicate <title> "${title}" in ${f} and ${seenTitles.get(title)}`);
    seenTitles.set(title, f);
  }

  let offers = 0;
  const currencies = new Set();
  for (const f of productFiles) {
    const rel = `product/${f}`;
    const html = await readFile(join(DIST, rel), 'utf8');
    const title = checkHtml(rel, html);
    assert(!seenTitles.has(title), `Duplicate <title> "${title}" in ${rel} and ${seenTitles.get(title)}`);
    seenTitles.set(title, rel);
    offers += checkProductOffers(rel, html);
    for (const m of html.matchAll(/"priceCurrency":"([A-Z]{3})"/g)) currencies.add(m[1]);
  }
  console.log(`✓ All ${STATIC_HTML.length + productFiles.length} indexable HTML pages have unique titles, descriptions, canonicals, valid JSON-LD, and <h1>`);
  console.log(`✓ ${offers} product Offers valid (one per country, ISO currency, numeric price, eligibleRegion, shipping); currencies: ${[...currencies].join(', ') || 'none (prices omitted this build)'}`);

  const html404 = await readFile(join(DIST, '404.html'), 'utf8');
  checkHtml('404.html', html404, { expectNoindex: true });
  console.log('✓ dist/404.html verified with noindex, follow');

  const sitemap = await readFile(join(DIST, 'sitemap.xml'), 'utf8');
  assert(sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'sitemap.xml missing <urlset>');
  assert(sitemap.includes('https://kesarmahal.com/shop'), 'sitemap.xml missing /shop');
  assert(sitemap.includes('https://kesarmahal.com/gifting'), 'sitemap.xml missing /gifting');
  assert(/https:\/\/kesarmahal\.com\/product\/[^<]+/.test(sitemap), 'sitemap.xml missing /product/... URLs');
  for (const f of productFiles) {
    assert(sitemap.includes(`<loc>https://kesarmahal.com/product/${f.replace(/\.html$/, '')}</loc>`), `sitemap.xml missing product/${f}`);
  }
  for (const forbidden of ['/track', '/bag', '/checkout', '/account', '/signin', '/confirmed']) {
    assert(!sitemap.includes(`https://kesarmahal.com${forbidden}`), `sitemap.xml must not contain ${forbidden}`);
  }
  console.log('✓ dist/sitemap.xml verified (valid structure, includes static + product URLs, excludes noindex routes)');

  const robots = await readFile(join(DIST, 'robots.txt'), 'utf8');
  for (const bot of ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'PerplexityBot', 'GPTBot', 'ClaudeBot', 'Google-Extended']) {
    assert(robots.includes(bot), `robots.txt missing ${bot}`);
  }
  assert(robots.includes('Disallow: /track'), 'robots.txt missing Disallow: /track');
  console.log('✓ dist/robots.txt verified');

  const llms = await readFile(join(DIST, 'llms.txt'), 'utf8');
  assert(llms.includes('# Kesar Mahal'), 'llms.txt missing heading');
  assert(llms.includes('https://kesarmahal.com/sitemap.xml'), 'llms.txt missing sitemap link');
  console.log('✓ dist/llms.txt verified');
}

main().catch(err => {
  console.error('SEO verification failed:', err.message);
  process.exit(1);
});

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

  for (const f of productFiles) {
    const rel = `product/${f}`;
    const html = await readFile(join(DIST, rel), 'utf8');
    const title = checkHtml(rel, html);
    assert(!seenTitles.has(title), `Duplicate <title> "${title}" in ${rel} and ${seenTitles.get(title)}`);
    seenTitles.set(title, rel);
  }
  console.log(`✓ All ${STATIC_HTML.length + productFiles.length} indexable HTML pages have unique titles, descriptions, canonicals, valid JSON-LD, and <h1>`);

  const html404 = await readFile(join(DIST, '404.html'), 'utf8');
  checkHtml('404.html', html404, { expectNoindex: true });
  console.log('✓ dist/404.html verified with noindex, follow');

  const sitemap = await readFile(join(DIST, 'sitemap.xml'), 'utf8');
  assert(sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'sitemap.xml missing <urlset>');
  assert(sitemap.includes('https://kesarmahal.com/shop'), 'sitemap.xml missing /shop');
  assert(sitemap.includes('https://kesarmahal.com/gifting'), 'sitemap.xml missing /gifting');
  assert(/https:\/\/kesarmahal\.com\/product\/[^<]+/.test(sitemap), 'sitemap.xml missing /product/... URLs');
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

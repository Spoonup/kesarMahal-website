import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SITE_URL } from './site.js';
import { DEFAULT_TITLE, DEFAULT_DESC, DEFAULT_IMAGE } from './seo.js';

const setTag = (sel, attr, val, make) => {
  let el = document.head.querySelector(sel);
  if (!el) {
    el = document.createElement(make.tag);
    Object.entries(make.attrs).forEach(([k, v]) => el.setAttribute(k, v));
    document.head.appendChild(el);
  }
  el.setAttribute(attr, val);
};

export function formatTitle(title) {
  if (!title) return DEFAULT_TITLE;
  return title.includes('Kesar Mahal') ? title : `${title} · Kesar Mahal`;
}

// Per-route <title>, description, robots, canonical, social tags and JSON-LD.
// Backward-compatible with usePageMeta(title, description, image, opts) or usePageMeta({ title, description, ... }).
export default function usePageMeta(titleOrOpts, description, image, opts) {
  const { pathname } = useLocation();
  const isObj = Boolean(titleOrOpts && typeof titleOrOpts === 'object');
  const title = isObj ? titleOrOpts.title : titleOrOpts;
  const desc = (isObj ? titleOrOpts.description : description) || DEFAULT_DESC;
  const img = (isObj ? titleOrOpts.image : image) || DEFAULT_IMAGE;
  const options = isObj ? titleOrOpts : (opts || {});
  const { ogType = 'website', noindex = false, jsonLd = null, canonicalPath = null } = options;
  const jsonLdKey = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const full = formatTitle(title);
    const path = canonicalPath || (pathname === '/' ? '/' : pathname);
    const url = SITE_URL + path;
    const robots = noindex ? 'noindex, follow' : 'index, follow';

    document.title = full;
    const m = (key, val, prop = 'name') => setTag(`meta[${prop}="${key}"]`, 'content', val, { tag: 'meta', attrs: { [prop]: key } });
    m('description', desc);
    m('robots', robots);
    m('og:type', ogType, 'property');
    m('og:title', full, 'property');
    m('og:description', desc, 'property');
    m('og:url', url, 'property');
    m('og:image', img, 'property');
    m('twitter:title', full);
    m('twitter:description', desc);
    m('twitter:image', img);
    setTag('link[rel="canonical"]', 'href', url, { tag: 'link', attrs: { rel: 'canonical' } });

    document.head.querySelectorAll('script[type="application/ld+json"][data-prerender="true"], script[type="application/ld+json"][data-seo-jsonld="true"]').forEach(el => el.remove());
    if (jsonLdKey) {
      const parsed = JSON.parse(jsonLdKey);
      const list = Array.isArray(parsed) ? parsed.filter(Boolean) : [parsed];
      list.forEach(obj => {
        const s = document.createElement('script');
        s.type = 'application/ld+json';
        s.setAttribute('data-seo-jsonld', 'true');
        s.textContent = JSON.stringify(obj);
        document.head.appendChild(s);
      });
    }
  }, [title, desc, img, ogType, noindex, canonicalPath, pathname, jsonLdKey]);
}

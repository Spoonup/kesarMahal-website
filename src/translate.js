// Google Website Translator (the official element.js snippet). One widget node, created outside React so it
// survives route changes: the footer adopts it wherever it is mounted.
const host = typeof document === 'undefined' ? null : document.createElement('div');

export const mountTranslate = slot => slot?.append(host);

// Google swaps React's text nodes for <font> wrappers. Without this, React throws NotFoundError on
// removeChild/insertBefore and its text updates (prices, quantities, counts) go to detached nodes.
// We remember which <font> replaced each text node and put the node back when React touches it.
function guardReactAgainstTranslate() {
  const swapped = new WeakMap(); // text node -> <font> that replaced it
  const original = new WeakMap(); // and back
  new MutationObserver(records => records.forEach(r => r.removedNodes.forEach(n => {
    if (n.nodeType !== 3) return;
    const font = [...r.addedNodes, r.previousSibling, r.nextSibling].find(x => x?.nodeName === 'FONT');
    if (font) { swapped.set(n, font); original.set(font, n); }
  }))).observe(document.body, { childList: true, subtree: true });

  const nodeValue = Object.getOwnPropertyDescriptor(Node.prototype, 'nodeValue');
  Object.defineProperty(Node.prototype, 'nodeValue', {
    ...nodeValue,
    set(value) {
      nodeValue.set.call(this, value);
      const parent = !this.parentNode && swapped.get(this)?.parentNode;
      // Restore the element's whole sentence, not just this node: translation reorders words across the <font>s.
      // Google marks translated text nodes with a `_gt_…` property; drop it so the sentence is translated again.
      if (parent) [...parent.childNodes].forEach(f => {
        const text = original.get(f);
        if (!text || text.parentNode) return;
        Object.keys(text).forEach(k => { if (k.startsWith('_gt')) delete text[k]; });
        f.replaceWith(text);
        swapped.delete(text);
      });
    }
  });
  const { removeChild, insertBefore } = Node.prototype;
  Node.prototype.removeChild = function (child) {
    if (child.parentNode === this) return removeChild.call(this, child);
    const font = swapped.get(child);
    if (font?.parentNode === this) removeChild.call(this, font);
    return child;
  };
  Node.prototype.insertBefore = function (node, ref) {
    if (ref && ref.parentNode !== this) {
      const font = swapped.get(ref);
      ref = font?.parentNode === this ? font : null;
    }
    if (!node.parentNode) swapped.get(node)?.remove(); // moving a swapped node: drop its old translation
    return insertBefore.call(this, node, ref);
  };
}

// Only for visitors abroad (the store calls this once the server says so); India never requests Google's script.
let started = false;
export function initTranslate() {
  if (started) return;
  started = true;
  guardReactAgainstTranslate();
  window.googleTranslateElementInit = () => new window.google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, host);
  // After load, when idle: never competes with first paint.
  const load = () => (window.requestIdleCallback || setTimeout)(() => {
    const s = document.createElement('script');
    s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    s.async = true;
    document.head.append(s);
  });
  host.className = 'km-translate';
  if (document.readyState === 'complete') load();
  else window.addEventListener('load', load, { once: true });
}

// The only module that talks to the SpoonUp backend. Prices always come from the server.
const BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };

export const getUserToken = () => read('km_token', '');
export const setUserToken = t => write('km_token', t || '');
// The server decides the shopper's country (and so the currency) and signs it into an opaque token. It rides on every
// request as x-country-token and is replaced whenever the server hands out a new one. Never decoded, never edited.
const COUNTRY_KEY = 'km_country_token';
export const getCountryToken = () => read(COUNTRY_KEY, '');
// A replaced token means prices may now be in another currency: `km:country` tells the store to re-fetch. The first
// token (none stored) is just kept: whatever was fetched without one was priced for the same detected country.
// `sent` = the token the request carried. Only that token may be replaced (the server re-issues one only when it was
// expired or invalid); a parallel first-visit request that went out without one must not overwrite the stored token.
export function setCountryToken(token, source = '', sent = '') {
  if (!token || typeof token !== 'string') return;
  const previous = getCountryToken();
  if (token === previous) return;
  if (previous && sent !== previous) return;
  write(COUNTRY_KEY, token);
  if (previous) window.dispatchEvent(new CustomEvent('km:country', { detail: { source } }));
}
// Guest access to an order is only possible with the token the server returned when it was placed.
export const getOrderToken = id => read('km_order_tokens', {})[id] || '';
export const rememberOrder = (o, parent) => {
  write('km_order_tokens', { ...read('km_order_tokens', {}), [o.id]: o.accessToken });
  // GET /api/orders/:id does not return the coupon discount, so keep what /checkout/complete told us.
  if (parent?.couponDiscount > 0) write('km_order_meta', { ...read('km_order_meta', {}), [o.id]: { discount: parent.couponDiscount, payable: parent.payableTotal } });
};
// Order ids this device holds a guest token for, oldest first.
export const savedOrderIds = () => Object.keys(read('km_order_tokens', {}));
export const getOrderMeta = id => read('km_order_meta', {})[id];

const MESSAGES = {
  INVALID_PINCODE: 'Enter a valid 6-digit pincode.',
  INVALID_PHONE: 'Enter a valid 10-digit Indian mobile number.',
  EMAIL_REQUIRED: 'Please enter your email address.',
  INVALID_EMAIL: 'That email address does not look right.',
  PRODUCT_SOLD_OUT: 'One of the items in your bag is sold out. Remove it to continue.',
  PRODUCT_NOT_FOUND: 'One of the items in your bag is no longer available. Remove it to continue.',
  INVALID_SIZE: 'That pack size is no longer available.',
  EMPTY_CART: 'Your bag is empty.',
  CART_TOO_LARGE: 'A bag can hold at most 50 different items.',
  CHECKOUT_EXPIRED: 'This checkout expired. Please try again.',
  ONLINE_PAYMENT_UNAVAILABLE: 'Online payment is temporarily unavailable. Please try again in a little while.',
  PAYMENT_METHOD_NOT_AVAILABLE: 'This store takes online payment only.',
  COUPON_NOT_FOUND: 'That coupon code is not valid.',
  COUPON_EXPIRED: 'That coupon has expired.',
  COUPON_INACTIVE: 'That coupon is not active.',
  COUPON_NOT_STARTED: 'That coupon is not active yet.',
  COUPON_EXHAUSTED: 'That coupon has been fully used.',
  COUPON_ALREADY_USED: 'You have already used that coupon.',
  COUPON_MIN_ORDER: 'Your order is below the minimum for that coupon.',
  COUPON_NOT_APPLICABLE: 'That coupon does not apply to the items in your bag.',
  COUPON_NEEDS_IDENTITY: 'Enter your mobile number or sign in to use that coupon.',
  INVALID_COUPON: 'That coupon code is not valid.',
  GATEWAY_UNAVAILABLE: 'That payment method is not available right now. Please try again in a little while.',
  PAYMENT_AMOUNT_MISMATCH: 'The payment did not match the order total. Please contact us.',
  NOT_AVAILABLE_ON_STOREFRONT: 'That item is not sold on Kesar Mahal. Remove it from your bag to continue.',
  INVALID_RETURN_TO: 'Google sign-in could not return to this site. Please use the Kesar Mahal website and try again.',
  // International orders
  PHONE_COUNTRY_MISMATCH: 'Your phone number must use the country code of your delivery country.',
  DELIVERY_COUNTRY_MISMATCH: 'We can only deliver this order to the country it is priced for. Check the delivery country.',
  INVALID_COUNTRY: 'Choose your delivery country.',
  INVALID_POSTAL_CODE: 'Enter a valid postal code for your delivery country.',
  INVALID_STATE: 'Enter your state or province.',
  NOT_AVAILABLE_IN_COUNTRY: 'One of the items in your bag is not sold in your country. Remove it to continue.',
  NOT_AVAILABLE_ABROAD: 'One of the items in your bag cannot be shipped to your country. Remove it to continue.',
  COUPON_NOT_AVAILABLE_ABROAD: 'Coupons can only be used on orders delivered in India.',
  CREDIT_NOT_AVAILABLE_ABROAD: 'Store credit can only be used on orders delivered in India.',
  COUNTRY_NOT_AVAILABLE: 'We do not deliver to your country yet.',
  INTERNATIONAL_CHECKOUT_UNAVAILABLE: 'Orders from your country are not open yet. Please check back soon.',
  INTL_CHECKOUT_MIGRATION_PENDING: 'Orders from your country are not open yet. Please check back soon.'
};
const GENERIC = 'Something went wrong. Please try again.';
// Curated copy wins for these codes (the server text omits what the customer should do). Everything else keeps the server's own `error` text; the map fills in when a code arrives with no text.
const PREFER_LOCAL = new Set(['NOT_AVAILABLE_ON_STOREFRONT', 'ONLINE_PAYMENT_UNAVAILABLE', 'PAYMENT_METHOD_NOT_AVAILABLE', 'GATEWAY_UNAVAILABLE', 'INVALID_RETURN_TO', 'NOT_AVAILABLE_IN_COUNTRY', 'NOT_AVAILABLE_ABROAD', 'INTERNATIONAL_CHECKOUT_UNAVAILABLE', 'INTL_CHECKOUT_MIGRATION_PENDING']);
export const friendly = e => (PREFER_LOCAL.has(e?.code) ? MESSAGES[e.code] : '') || e?.serverMessage || MESSAGES[e?.code] || e?.message || GENERIC;

async function request(path, { method = 'GET', body, orderToken } = {}) {
  const headers = { 'x-storefront': 'kesarmahal' };
  if (body) headers['Content-Type'] = 'application/json';
  const user = getUserToken();
  if (user) headers['x-user-token'] = user;
  if (orderToken) headers['x-order-token'] = orderToken;
  const country = getCountryToken();
  if (country) headers['x-country-token'] = country;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw Object.assign(new Error('Could not reach the store. Check your connection and try again.'), { code: 'NETWORK' });
  }
  // Cross-origin, this header is readable only if the API lists it in Access-Control-Expose-Headers.
  setCountryToken(res.headers.get('x-country-token'), path, country);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && user) { setUserToken(''); window.dispatchEvent(new Event('km:unauthorized')); }
  if (!res.ok) {
    const serverMessage = typeof data.error === 'string' ? data.error : '';
    throw Object.assign(new Error(serverMessage || MESSAGES[data.code] || GENERIC), { status: res.status, code: data.code, serverMessage });
  }
  return data;
}
const post = (path, body) => request(path, { method: 'POST', body });
let regional = null;

export const api = {
  // Also carries the country the server priced this visitor in (`country`, `currency`) and the token that pins it.
  settings: async () => {
    const sent = getCountryToken();
    const s = await request('/api/settings');
    setCountryToken(s.countryToken, '/api/settings', sent);
    return s;
  },
  // Kesar Mahal sells only the Pantry range: products shipped in days. The server already returns only these for the x-storefront header (in the visitor's currency, minus anything not sold there); the filter is a belt-and-braces check.
  products: async () => (await request('/api/products')).filter(p => p.fulfillmentKind === 'DELIVERY_IN_DAYS'),
  // Every product in INR plus its price in each enabled country, the same whoever asks (product JSON-LD only; never used
  // to sell). Fetched once per page load; a failure is retried on the next call.
  regionalPrices: () => (regional ||= request('/api/products/regional-prices').catch(e => { regional = null; throw e; })),
  // Send ids and quantities only; the server returns every price, GST amount and total.
  quote: (lines, couponCode, customerPhone) => post('/api/cart/quote', { lines, ...(couponCode ? { couponCode, customerPhone } : {}) }),
  // Coupons the admin has published, already filtered for the caller's country and currency. An older backend 404s.
  publicCoupons: async () => { const { coupons } = await request('/api/coupons/public'); return Array.isArray(coupons) ? coupons : []; },
  validateCoupon: (code, lines, phone) => post('/api/coupons/validate', { code, lines, phone }),
  prepare: body => post('/api/checkout/prepare', body),
  complete: body => post('/api/checkout/complete', body),
  abandon: checkoutId => post('/api/checkout/abandon', { checkoutId }).catch(() => ({})),
  // Read one order. This storefront never creates orders through POST /api/orders or /api/parent-orders; checkout is prepare + complete only. Every call above sends x-storefront.
  order: id => request(`/api/orders/${encodeURIComponent(id)}`, { orderToken: getOrderToken(id) }),
  signup: body => post('/api/auth/signup', body),
  login: body => post('/api/auth/login', body),
  // Google sign-in is a server-side redirect flow: the browser is sent to googleStartUrl, Google returns to the backend, which redirects to /auth/google/callback?code=...; googleExchange swaps that one-time code for the session.
  // returnTo must be an exact origin in the backend's STOREFRONT_ORIGINS. Anything else (localhost, previews) is a 400, so it is sent only for the live site. Omitting it keeps the backend's own callback, which is the dev-proxy path.
  googleStartUrl: next => {
    const params = new URLSearchParams();
    const origin = window.location.origin;
    if (origin === 'https://kesarmahal.com' || origin === 'https://www.kesarmahal.com') params.set('returnTo', origin);
    if (next) params.set('next', next);
    const q = params.toString();
    return `${BASE}/api/auth/google${q ? `?${q}` : ''}`;
  },
  googleExchange: code => post('/api/auth/google/exchange', { code }),
  logout: () => post('/api/auth/logout').catch(() => ({})),
  me: () => request('/api/auth/me'),
  myOrders: () => request('/api/me/orders'),
  addresses: () => request('/api/me/addresses'),
  addAddress: body => post('/api/me/addresses', body),
  deleteAddress: id => request(`/api/me/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' })
};

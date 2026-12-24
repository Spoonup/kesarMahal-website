import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useStore, useQuote } from '../store';
import { api, friendly, rememberOrder } from '../api';
import { fmt as money, giftNotes, CURRENCY_NAMES } from '../data';
import { PRICED_COUNTRIES, otherDestinations, isCountryCode, countryName, dialCode, intlPhone, nationalDigits, normalizePostalCode, postalLabel, stateLabel, STATE_REQUIRED } from '../countries';
import { Wordmark } from '../components/Chrome';
import { Totals, payable, hasUnpriced, UNPRICED_MSG, lineAmount, quoteCurrency } from '../components/Summary';
import { Field, Btn, Label, H2, ErrorBox, PX, cx } from '../components/ui';
import usePageMeta from '../usePageMeta';

const Sec = ({ title, right, children }) => (
  <section className="flex flex-col gap-3.5">
    <div className="flex items-baseline justify-between"><H2 className="text-[28px]">{title}</H2>{right}</div>{children}
  </section>
);

function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay);
    const el = document.createElement('script');
    el.src = 'https://checkout.razorpay.com/v1/checkout.js';
    el.onload = () => resolve(window.Razorpay);
    el.onerror = () => reject(new Error('Could not reach Razorpay. Please try again.'));
    document.body.appendChild(el);
  });
}
// Resolves with the fields /checkout/complete verifies. A failed attempt is only reported (onFailed): Razorpay lets
// the customer retry inside the same modal. The modal closing without a successful payment rejects (DISMISSED).
// onPaid runs inside the success handler, before the promise resolves, so the proof is saved even if the page goes.
// Amount and currency are the server's: `amountMinor` (paise/cents) in `currency`; an older INR response has only `amount`.
const minorOf = p => (Number.isInteger(p.amountMinor) && p.amountMinor > 0 ? p.amountMinor : Math.round(p.amount * 100));
const payWithRazorpay = (prepared, prefill, { onFailed, onPaid }) => new Promise((resolve, reject) => {
  loadRazorpay().then(Razorpay => {
    let paid = false, lastFailure = '';
    const rz = new Razorpay({
      key: prepared.razorpayKeyId, order_id: prepared.razorpayOrderId, amount: minorOf(prepared), currency: prepared.currency || 'INR',
      name: 'Kesar Mahal', prefill, theme: { color: '#6B1426' },
      handler: r => {
        paid = true;
        const proof = { razorpayPaymentId: r.razorpay_payment_id, razorpayOrderId: r.razorpay_order_id, razorpaySignature: r.razorpay_signature };
        onPaid(proof);
        resolve(proof);
      },
      // A short delay: Razorpay can fire ondismiss in the same moment as handler, and the handler must win.
      modal: { ondismiss: () => { setTimeout(() => { if (!paid) reject(Object.assign(new Error(lastFailure || 'Payment cancelled. You have not been charged.'), { code: 'DISMISSED' })); }, 400); } }
    });
    rz.on('payment.failed', e => { lastFailure = e?.error?.description || 'Payment failed.'; onFailed(`${lastFailure} You can try again.`); });
    rz.open();
  }).catch(reject);
});

// A payment Razorpay reported as successful, kept until the server confirms the order, so a reload finishes
// /checkout/complete (idempotent) instead of inviting a second payment.
const PENDING_KEY = 'km_pending_payment';
const readPending = () => { try { return JSON.parse(localStorage.getItem(PENDING_KEY)) || null; } catch { return null; } };
const writePending = v => { try { if (v) localStorage.setItem(PENDING_KEY, JSON.stringify(v)); else localStorage.removeItem(PENDING_KEY); } catch { /* storage unavailable */ } };
const RETRY_DELAYS = [1000, 2000, 4000, 8000, 15000];
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Worth retrying: no connection, rate limit, a server error, or another caller (the webhook) still fulfilling.
const transient = e => e?.code === 'NETWORK' || e?.code === 'CHECKOUT_IN_PROGRESS' || e?.status === 409 || e?.status === 429 || e?.status >= 500;
async function confirmPaid(p) {
  for (let i = 0; ; i++) {
    try {
      return await api.complete({ checkoutId: p.checkoutId, checkoutToken: p.checkoutToken, razorpayPaymentId: p.razorpayPaymentId, razorpayOrderId: p.razorpayOrderId, razorpaySignature: p.razorpaySignature });
    } catch (e) {
      if (!transient(e) || i >= RETRY_DELAYS.length) throw e;
      await sleep(RETRY_DELAYS[i]);
    }
  }
}

// Same rules as the backend's server/validators.js: a 10-digit Indian mobile starting 6-9; +91 / 0 prefixes are dropped.
const PHONE_REGEX = /^[6-9]\d{9}$/;
const stripPhonePrefix = raw => {
  const d = String(raw ?? '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) return d.slice(2);
  if (d.length === 11 && d.startsWith('0')) return d.slice(1);
  return d;
};
const normalizePhone = raw => { const d = stripPhonePrefix(raw); return PHONE_REGEX.test(d) ? d : null; };

// `dest` = delivery country: 'IN' for an Indian order; abroad the pricing country (US/GB/CA) or, for Rest of world, the
// server-detected country ('' only on the fallback picker until chosen). The phone's calling code always follows it
// (the server refuses a mismatch).
const FIELDS = ['name', 'phone', 'email', 'dest', 'line1', 'city', 'state', 'pincode'];
const validate = (f, dest) => {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Enter your full name (at least 2 letters).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email address, like name@example.com.';
  if (f.line1.trim().length < 5) e.line1 = 'Enter your address (at least 5 characters).';
  if (f.city.trim().length < 2) e.city = 'Enter your city.';
  if (dest === 'IN') {
    if (!normalizePhone(f.phone)) e.phone = 'Enter a valid 10-digit Indian mobile number.';
    if (!/^\d{6}$/.test(f.pincode)) e.pincode = 'Enter a 6-digit PIN code.';
    return e;
  }
  if (!dest) {
    e.dest = 'Choose the country we deliver to.';
    if (!f.phone.trim()) e.phone = 'Enter your phone number.';
    if (!f.pincode.trim()) e.pincode = 'Enter your postal code.';
    return e;
  }
  if (!intlPhone(dest, f.phone)) e.phone = `Enter your phone number after the country code +${dialCode(dest)}.`;
  if (!normalizePostalCode(dest, f.pincode)) e.pincode = `Enter a valid ${postalLabel(dest).toLowerCase()}${dest === 'US' ? ' (12345 or 12345-6789)' : ''}.`;
  if (STATE_REQUIRED.includes(dest) && f.state.trim().length < 2) e.state = dest === 'US' ? 'Enter your state.' : 'Enter your province.';
  return e;
};
const labelsFor = dest => ({ name: 'Full name', phone: dest === 'IN' ? 'Mobile' : 'Phone', email: 'Email', dest: 'Country', line1: 'Address', city: 'City', state: dest === 'IN' ? 'State' : stateLabel(dest).replace(' (optional)', ''), pincode: dest === 'IN' ? 'PIN code' : postalLabel(dest) });
const UNAVAILABLE = 'Online payment is temporarily unavailable. Please try again in a little while.';

const isCouponError = e => /COUPON/.test(e?.code || '');
// Dropdown text, e.g. "WELCOME10: 10% off up to $5, min order $20". Amounts are already in the shopper's currency.
const offerLabel = (c, currency) => `${c.code}: ${c.discountType === 'PERCENT'
  ? `${c.discountValue}% off${c.maxDiscountAmount > 0 ? ` up to ${money(c.maxDiscountAmount, currency)}` : ''}`
  : `${money(c.discountValue, currency)} off`}${c.minOrderAmount > 0 ? `, min order ${money(c.minOrderAmount, currency)}` : ''}`;

export default function Checkout() {
  usePageMeta('Checkout', undefined, undefined, { noindex: true });
  const { lines, gifts, user, settings, settingsError, loadSettings, byId, clear, abroad, country, currency } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', phone: '', email: '', line1: '', landmark: '', line2: '', city: '', state: '', pincode: '', dest: '' });
  // The delivery country is the server's, never picked: US/GB/CA ship to themselves, Rest of world only to the country
  // the server detected (`settings.detectedCountry`, the one the country token pins; the server refuses any other).
  // The picker below is only a fallback for a backend that does not send it (never India, never a priced country).
  const enabled = (settings?.countries || []).map(c => c.code).filter(c => PRICED_COUNTRIES.includes(c));
  const detected = settings?.detectedCountry;
  const restOfWorld = isCountryCode(detected) && detected !== 'IN' && !enabled.includes(detected) ? detected : '';
  const fixedDest = !abroad ? 'IN' : PRICED_COUNTRIES.includes(country) ? country : restOfWorld;
  const dest = fixedDest || f.dest;
  const destOptions = fixedDest ? [] : otherDestinations(enabled);
  const [saved, setSaved] = useState([]);
  const [code, setCode] = useState('');
  const [coupon, setCoupon] = useState(null); // validated code applied to the quote
  const [couponMsg, setCouponMsg] = useState('');
  const [offers, setOffers] = useState([]); // public coupons for the dropdown
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false); // after the first submit attempt, errors show live as the customer fixes them
  // A paid-but-unconfirmed payment: 'confirming' while /complete is retried, 'stuck' once retries ran out.
  const [pending, setPending] = useState(readPending);
  const [confirm, setConfirm] = useState(() => (readPending() ? 'confirming' : ''));
  const lock = useRef(false);
  const finishing = useRef(false);
  // Indian orders: the 10-digit mobile. Abroad: `+<calling code of the delivery country><number>`.
  const phone = dest === 'IN' ? normalizePhone(f.phone) : dest ? intlPhone(dest, f.phone) : null;
  const { status, quote, error } = useQuote(coupon, phone || undefined);
  const dropCoupon = () => { setCoupon(null); setCode(''); };

  // The server can refuse a code outright (e.g. no coupons abroad): drop it so the bag prices again without it.
  useEffect(() => {
    if (!coupon || !isCouponError(error)) return;
    setCouponMsg(friendly(error));
    dropCoupon();
  }, [coupon, error]);

  function fillAddress(a, onlyEmpty) {
    setF(s => (onlyEmpty && s.line1 ? s : { ...s, line1: [a.line1, a.line2].filter(Boolean).join(', '), landmark: a.landmark || '', city: a.city || '', pincode: a.pincode || '' }));
  }

  // Logged-in customers: prefill from the account and, in India, the default saved address (saved addresses are India only).
  // Waits for settings, so an Indian address is never put into a foreign order.
  const ready = Boolean(settings);
  // The dropdown's amounts and contents depend on the country. No list (older backend, error) = no dropdown.
  useEffect(() => {
    setOffers([]);
    if (!ready) return;
    let live = true;
    api.publicCoupons().then(rows => live && setOffers(rows)).catch(() => {});
    return () => { live = false; };
  }, [ready, country, currency]);
  useEffect(() => {
    if (!user || !ready) return;
    const own = abroad
      ? (fixedDest && String(user.phone || '').startsWith(`+${dialCode(fixedDest)}`) ? user.phone : '')
      : normalizePhone(user.phone) || '';
    setF(s => ({ ...s, name: s.name || user.username || '', phone: s.phone || own, email: s.email || user.email || '' }));
    if (abroad) { setSaved([]); return; }
    api.addresses().then(rows => {
      setSaved(rows);
      const d = rows.find(a => a.isDefault) || rows[0];
      if (d) fillAddress(d, true);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, ready, abroad]);

  async function finish(p) {
    if (!p || finishing.current) return;
    finishing.current = true;
    setConfirm('confirming'); setErr('');
    try {
      const done = await confirmPaid(p);
      const order = done.order || done.orders?.[0];
      if (!order) {
        setConfirm('stuck');
        setErr('Your payment was received, but the order could not be shown here. Check My orders in your account, or contact us with your phone number.');
        return;
      }
      writePending(null);
      rememberOrder(order, done.parentOrder);
      clear(); // only once the server has confirmed the order
      nav(`/confirmed/${order.id}`, { replace: true });
    } catch (ex) {
      // Retries ran out, or the server refused. The money may already have moved, so Pay stays gone.
      setConfirm('stuck');
      // 410 after a captured payment means the checkout expired, not that the customer should pay again.
      setErr(ex?.code === 'CHECKOUT_EXPIRED' || ex?.status === 410
        ? 'Your payment was received, but the checkout expired before we could confirm the order. Please do not pay again. Contact us with the payment reference below.'
        : transient(ex) ? '' : friendly(ex));
    } finally {
      finishing.current = false;
    }
  }

  // Paid, then the page was reloaded or the connection dropped: finish confirming. Never start a new payment.
  const resumed = useRef(false);
  useEffect(() => {
    if (!pending || resumed.current) return;
    resumed.current = true;
    lock.current = true;
    finish(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After every hook. A confirmed order clears the bag before navigation; pending must win that render,
  // or the empty bag would send a customer who just paid back to the bag.
  if (pending) {
    const retry = () => finish(pending);
    return (
      <main className="pb-24 lg:pb-0">
        <div className={cx('flex items-center justify-between border-b border-line bg-ivory py-5', PX)}><Wordmark size={24} className="items-start" /><span className="text-[13px] text-muted">Secure checkout</span></div>
        <div className={cx('mx-auto flex max-w-[640px] flex-col gap-4 py-14', PX)} role="status" aria-live="polite">
          <h1 className="font-display text-[32px] font-medium leading-[1.08] text-maroon">Payment received, confirming your order</h1>
          {confirm === 'confirming' ? (
            <p className="text-[15px] font-light">We are confirming your order with our store. This can take a few seconds; please keep this page open. You will not be charged again.</p>
          ) : (
            <>
              <p className="text-[15px] font-light">Your payment went through, but we could not confirm your order yet. <b className="font-medium">Please do not pay again.</b> Check again here, or look in My orders. If the order cannot be placed, the payment is refunded.</p>
              {err && <ErrorBox>{err}</ErrorBox>}
              <p className="text-[13.5px] text-muted">If it does not appear within an hour, <Link to="/contact" className="underline">contact us</Link> with this payment reference: <span className="font-mono">{pending.razorpayPaymentId}</span>.</p>
              <div className="flex flex-wrap gap-3"><Btn type="button" onClick={retry}>CHECK AGAIN</Btn>{user && <Btn to="/account" ghost>MY ORDERS</Btn>}</div>
            </>
          )}
        </div>
      </main>
    );
  }
  if (!lines.length) return <Navigate to="/bag" replace />;

  const set = k => e => setF(s => ({ ...s, [k]: e.target.value }));
  const errors = tried ? validate(f, dest) : {};
  const errList = FIELDS.filter(k => errors[k]);
  const LABELS = labelsFor(dest);
  // This storefront's own Razorpay account (settings.razorpayEnabled + razorpayKeyId). counterPaymentEnabled and cashfreeEnabled are false here and are never offered.
  const online = Boolean(settings && !settingsError && settings.razorpayEnabled && settings.razorpayKeyId);
  const total = quote ? payable(quote) : 0;
  const blocked = hasUnpriced(quote);
  const cur = quote ? quoteCurrency(quote) : currency;
  const fmt = n => money(n, cur);

  const openOffers = offers.filter(o => !o.validTo || Date.parse(o.validTo) > Date.now());
  // An applied code that the latest quote no longer accepts (bag or phone changed): shown, and never sent to prepare.
  const couponOk = Boolean(coupon && quote?.coupon?.valid && quote.coupon.code === coupon);
  const couponProblem = coupon && status === 'ready' && !couponOk
    ? quote.coupon?.message || friendly({ code: quote.coupon?.reason || 'INVALID_COUPON' })
    : '';

  const applyCoupon = async (raw = code) => {
    const c = raw.trim();
    if (!c) return;
    setCouponMsg('');
    if (!phone && !user) return setCouponMsg(`Enter your ${abroad ? 'phone' : 'mobile'} number above first; coupons are checked against it.`);
    try {
      const r = await api.validateCoupon(c, lines.map(l => ({ id: l.productId, sizeId: l.sizeId, quantity: l.qty })), phone || undefined);
      if (r.valid) { setCoupon(r.code); setCode(r.code); setCouponMsg(''); } else setCouponMsg(r.message || friendly({ code: r.reason }));
    } catch (e) { setCouponMsg(friendly(e)); }
  };

  const submit = async e => {
    e.preventDefault();
    if (lock.current || !quote || status === 'loading' || blocked || !online) return;
    const bad = FIELDS.filter(k => validate(f, dest)[k]);
    if (bad.length) { setTried(true); document.getElementById(`co-${bad[0]}`)?.focus(); return; }
    lock.current = true; setBusy(true); setErr('');
    let checkoutId = '';
    try {
      const expected = total, expectedCur = cur;
      const deliveryAddress = dest === 'IN'
        ? { line1: f.line1.trim(), landmark: f.landmark.trim(), city: f.city.trim(), pincode: f.pincode }
        : { line1: f.line1.trim(), line2: f.line2.trim(), city: f.city.trim(), state: f.state.trim(), pincode: normalizePostalCode(dest, f.pincode), country: dest };
      const prepared = await api.prepare({
        customerName: f.name.trim(), customerPhone: phone, customerEmail: f.email.trim(),
        lines: lines.map(l => ({ id: l.productId, sizeId: l.sizeId, quantity: l.qty })),
        paymentMethod: 'online',
        ...(giftNotes(lines, gifts) ? { notes: giftNotes(lines, gifts) } : {}),
        ...(couponOk ? { couponCode: coupon } : {}),
        deliveryAddress
      });
      checkoutId = prepared.checkoutId;
      // The amount and currency the server will charge must equal what we showed. If not, stop before any payment.
      const charged = prepared.currency || 'INR';
      if (charged !== expectedCur || Math.abs(prepared.amount - expected) > 0.005) throw Object.assign(new Error(`The total changed to ${money(prepared.amount, charged)}. Please review your bag and try again.`), { code: 'TOTAL_CHANGED' });
      if (!prepared.razorpayOrderId) throw Object.assign(new Error(UNAVAILABLE), { code: 'ONLINE_PAYMENT_UNAVAILABLE' });
      const remember = proof => writePending({ checkoutId, checkoutToken: prepared.checkoutToken, ...proof, at: new Date().toISOString() });
      const proof = await payWithRazorpay(prepared, { name: f.name, contact: phone, email: f.email }, { onFailed: setErr, onPaid: remember });
      // From here the customer has paid: never abandon this checkout, and never show Pay again.
      const stored = readPending() || { checkoutId, checkoutToken: prepared.checkoutToken, ...proof, at: new Date().toISOString() };
      writePending(stored);
      checkoutId = '';
      setPending(stored);
      finish(stored);
    } catch (ex) {
      // No successful payment (dismiss, or a failure before the modal took money). Release the held coupon.
      if (checkoutId) api.abandon(checkoutId);
      if (isCouponError(ex)) dropCoupon();
      setErr(friendly(ex));
      lock.current = false; setBusy(false);
    }
  };

  const payBox = settingsError ? <ErrorBox retry={loadSettings}>{UNAVAILABLE} {settingsError}</ErrorBox>
    : !settings ? 'Loading…'
    : online ? <><b className="font-medium">Pay online</b><br /><span className="font-light">{cur === 'INR' ? 'UPI, card or netbanking via Razorpay.' : `Card payment via Razorpay, charged in ${CURRENCY_NAMES[cur] || cur}.`}</span></>
    : <span className="text-kesar">{UNAVAILABLE}</span>;
  const payDisabled = busy || !quote || status === 'loading' || blocked || !online;
  const payLabel = busy ? 'PLACING ORDER…' : online ? `PAY ${fmt(total)}` : 'PAYMENT UNAVAILABLE';

  return (
    <main>
      <form onSubmit={submit} noValidate id="checkout-form" className="pb-24 lg:pb-0">
        <h1 className="sr-only">Checkout</h1>
        <div className={cx('flex items-center justify-between border-b border-line bg-ivory py-5', PX)}><Wordmark size={24} className="items-start" /><span className="text-[13px] text-muted">Secure checkout</span></div>
      <div className="grid items-start lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className={cx('flex flex-col gap-8 pb-16 pt-11', PX)}>
          {errList.length > 0 && (
            <div role="alert" className="border border-kesar bg-ivory p-4 text-[14.5px] text-kesar">
              <p className="font-medium">Please fix {errList.length === 1 ? 'this field' : `these ${errList.length} fields`} to continue:</p>
              <ul className="mt-1.5 list-disc pl-5">{errList.map(k => <li key={k}><a href={`#co-${k}`} className="underline" onClick={e => { e.preventDefault(); document.getElementById(`co-${k}`)?.focus(); }}>{LABELS[k]}</a>: {errors[k]}</li>)}</ul>
            </div>
          )}
          <Sec title="I · Contact" right={!user && <span className="text-[13.5px]">Have an account? <Link to="/signin?next=/checkout" className="border-b border-maroon text-maroon">Sign in</Link></span>}>
            <Field id="co-name" error={errors.name} label="Full name" required minLength={2} maxLength={60} autoComplete="name" value={f.name} onChange={set('name')} />
            <div className="grid gap-3 sm:grid-cols-2">
              {dest === 'IN'
                ? <Field id="co-phone" error={errors.phone} label="Mobile (10 digits)" required inputMode="numeric" autoComplete="tel-national" maxLength={16} title="10-digit Indian mobile number" value={f.phone} onChange={e => setF(s => ({ ...s, phone: stripPhonePrefix(e.target.value.replace(/\D/g, '').slice(0, 12)) }))} placeholder="98765 43210" />
                : <Field id="co-phone" error={errors.phone} label={dest ? `Phone (${countryName(dest)})` : 'Phone'} prefix={dest ? `+${dialCode(dest)}` : '+'} required type="tel" inputMode="tel" autoComplete="tel-national" maxLength={20} title={dest ? `Phone number in ${countryName(dest)}, after +${dialCode(dest)}` : 'Choose the delivery country first'} value={f.phone} onChange={e => setF(s => ({ ...s, phone: e.target.value.replace(/[^\d\s().+-]/g, '').slice(0, 20) }))} onBlur={() => dest && setF(s => ({ ...s, phone: nationalDigits(dest, s.phone) }))} />}
              <Field id="co-email" error={errors.email} label="Email" type="email" required autoComplete="email" value={f.email} onChange={set('email')} />
            </div>
            {abroad && <p className="text-[13px] font-light text-muted">{dest ? `Your phone number must be a ${countryName(dest)} number (+${dialCode(dest)}), the country we deliver to.` : 'Your phone number must be from the country we deliver to.'}</p>}
          </Sec>
          <Sec title="II · Deliver to">
            {saved.length > 1 && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Saved addresses">
                {saved.map(a => <button type="button" key={a.id} onClick={() => fillAddress(a)} className="rounded-full border border-maroon px-4 py-2 text-[13px] text-maroon">{a.label}</button>)}
              </div>
            )}
            {abroad && (fixedDest ? (
              <div className="border border-field bg-ivory px-3.5 py-2.5"><span className="block text-[11px] text-muted">Country</span><span className="text-[15px]">{countryName(fixedDest)}</span></div>
            ) : (
              <div className="flex flex-col gap-1">
                <label htmlFor="co-dest" className={cx('flex flex-col gap-0.5 border bg-ivory px-3.5 py-2.5 focus-within:border-maroon focus-within:ring-2 focus-within:ring-maroon', errors.dest ? 'border-kesar' : 'border-field')}>
                  <span className="text-[11px] text-muted">Country</span>
                  <select id="co-dest" required autoComplete="country" aria-invalid={errors.dest ? true : undefined} aria-describedby={errors.dest ? 'co-dest-err' : undefined} value={f.dest} onChange={e => setF(s => ({ ...s, dest: e.target.value }))} className="w-full bg-transparent py-0.5 text-[15px]">
                    <option value="">Choose a country</option>
                    {destOptions.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </select>
                </label>
                {errors.dest && <p id="co-dest-err" role="alert" className="text-[13px] text-kesar">{errors.dest}</p>}
              </div>
            ))}
            <Field id="co-line1" error={errors.line1} label="Address" required minLength={5} maxLength={120} autoComplete="address-line1" value={f.line1} onChange={set('line1')} />
            {dest === 'IN'
              ? <Field id="co-landmark" label="Landmark (optional)" maxLength={80} autoComplete="address-line2" value={f.landmark} onChange={set('landmark')} />
              : <Field id="co-line2" label="Apartment, suite, unit (optional)" maxLength={120} autoComplete="address-line2" value={f.line2} onChange={set('line2')} />}
            {dest === 'IN' ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="co-city" error={errors.city} label="City" required minLength={2} autoComplete="address-level2" value={f.city} onChange={set('city')} />
                <Field id="co-pincode" error={errors.pincode} label="PIN code" required inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{6}" maxLength={6} title="6-digit pincode" value={f.pincode} onChange={e => setF(s => ({ ...s, pincode: e.target.value.replace(/\D/g, '') }))} />
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                <Field id="co-city" error={errors.city} label="City" required minLength={2} maxLength={60} autoComplete="address-level2" value={f.city} onChange={set('city')} />
                <Field id="co-state" error={errors.state} label={stateLabel(dest)} required={STATE_REQUIRED.includes(dest)} maxLength={60} autoComplete="address-level1" value={f.state} onChange={set('state')} />
                <Field id="co-pincode" error={errors.pincode} label={postalLabel(dest)} required autoComplete="postal-code" maxLength={12} value={f.pincode} onChange={e => setF(s => ({ ...s, pincode: e.target.value.toUpperCase().slice(0, 12) }))} />
              </div>
            )}
            <p className="text-[13px] font-light text-muted">{!abroad ? 'These prices are for delivery within India.' : fixedDest ? `These prices are for delivery within ${countryName(fixedDest)}.` : 'These prices are for delivery outside India. Choose the country we deliver to.'}</p>
          </Sec>
          <Sec title="III · Payment">
            <div className="border border-maroon bg-ivory p-4 text-[14.5px]">{payBox}</div>
          </Sec>
        </div>
        <aside className="flex flex-col gap-4 self-stretch border-t border-line bg-ivory px-6 py-11 text-[14.5px] lg:border-l lg:border-t-0 lg:px-8" aria-busy={status === 'loading'}>
          <Label className="text-goldtext">Order · {lines.length} item{lines.length > 1 ? 's' : ''}</Label>
          {error && <ErrorBox>{friendly(error)} <Link to="/bag" className="underline">Back to bag</Link></ErrorBox>}
          {quote && (
            <div className="flex flex-col gap-2">
              {quote.lines.map((l, i) => (
                <div key={i} className="flex justify-between gap-3"><span className="font-light">{byId(l.productId)?.name || l.name}{l.sizeLabel ? `, ${l.sizeLabel}` : ''}{l.quantity > 1 ? ` × ${l.quantity}` : ''}</span><span>{fmt(lineAmount(l))}</span></div>
              ))}
            </div>
          )}
          <div>
            {openOffers.length > 0 && (
              <select aria-label="Available coupons" value={openOffers.some(o => o.code === coupon) ? coupon : ''} onChange={e => { const v = e.target.value; dropCoupon(); setCouponMsg(''); setCode(v); applyCoupon(v); }} className="mb-2 w-full border border-field bg-transparent px-3 py-2.5 text-[15px]">
                <option value="">Available coupons</option>
                {openOffers.map(o => <option key={o.code} value={o.code}>{offerLabel(o, currency)}</option>)}
              </select>
            )}
            <div className="flex border border-field focus-within:border-maroon focus-within:ring-2 focus-within:ring-maroon">
              <input aria-label="Coupon code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } }} placeholder="Coupon code" className="w-full bg-transparent px-3.5 py-2.5 text-[15px]" disabled={Boolean(coupon)} />
              {coupon ? <button type="button" className="px-4 text-[13px] text-maroon" onClick={dropCoupon}>REMOVE</button> : <button type="button" className="px-4 text-[13px] text-maroon" onClick={() => applyCoupon()}>APPLY</button>}
            </div>
            {(couponMsg || couponProblem) && <p role="alert" className="mt-1.5 text-[13px] text-kesar">{couponMsg || couponProblem}</p>}
          </div>
          {quote ? <Totals quote={quote} /> : <span className="font-light text-muted">{status === 'loading' ? 'Pricing your order…' : 'Totals unavailable.'}</span>}
          {blocked && <ErrorBox>{UNPRICED_MSG} <Link to="/bag" className="underline">Back to bag</Link></ErrorBox>}
          {err && <ErrorBox>{err}</ErrorBox>}
          <Btn disabled={payDisabled} aria-busy={busy}>{payLabel}</Btn>
          {quote && <span className="text-center text-[13.5px] text-muted">{cur === 'INR' ? `Total includes GST of ${fmt(quote.totals.taxTotal)}.` : 'Prices incl. taxes; no extra tax is added at checkout.'}</span>}
        </aside>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-ivory px-5 py-3 lg:hidden">
        <div className="flex flex-col leading-tight"><span className="text-[12px] text-muted">Total</span><span className="font-display text-[22px] font-medium">{quote ? fmt(total) : '…'}</span></div>
        <Btn className="flex-1" disabled={payDisabled} aria-busy={busy}>{busy ? 'PLACING ORDER…' : online ? 'PAY NOW' : 'PAYMENT UNAVAILABLE'}</Btn>
      </div>
      </form>
    </main>
  );
}

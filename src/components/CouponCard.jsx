import { couponBadge, couponTerms } from '../data';
import { cx } from './ui';

// "Have a coupon code?": the code box plus every published coupon as a row. State and server checks stay in Checkout.
// `applied` is the code held on the quote; `ok` says the latest quote still accepts it.
export default function CouponCard({ offers, currency, code, applied, ok, error, onCode, onApply, onRemove }) {
  return (
    <section aria-labelledby="coupon-title" className="flex flex-col gap-3 border border-line bg-paper p-4">
      <div>
        <h2 id="coupon-title" className="font-display text-[24px] font-medium leading-tight text-maroon">Have a coupon code?</h2>
        <p className="text-[13px] text-muted">Enter it below to redeem your discount.</p>
      </div>
      <div>
        <div className="flex border border-field bg-ivory focus-within:border-maroon focus-within:ring-2 focus-within:ring-maroon">
          <input aria-label="Coupon code" value={code} readOnly={Boolean(applied)} placeholder="Enter your coupon code" autoComplete="off" className="w-full min-w-0 bg-transparent px-3.5 py-3 text-[15px]"
            onChange={e => onCode(e.target.value.toUpperCase())} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (!applied) onApply(code); } }} />
          {/* aria-disabled, not disabled: keyboard focus survives the switch from Remove back to Apply. */}
          <button type="button" aria-disabled={!applied && !code.trim()} onClick={() => (applied ? onRemove() : onApply(code))}
            className="shrink-0 px-4 text-[14px] font-medium text-maroon aria-disabled:cursor-default aria-disabled:text-muted/50">{applied ? 'Remove' : 'Apply'}</button>
        </div>
        {error && <p role="alert" className="mt-1.5 text-[13px] text-kesar">{error}</p>}
        <p role="status" className="sr-only">{applied && ok ? `Coupon ${applied} applied.` : ''}</p>
      </div>
      {offers.length > 0 && (
        <>
          <div className="text-[12.5px] text-muted">
            <p className="font-medium">Instructions:</p>
            <ul className="list-disc pl-4">
              <li>Type or paste your coupon code, or choose one from the list below.</li>
              <li>Click ‘Apply’ to redeem your discount.</li>
            </ul>
          </div>
          <ul aria-label="Available coupons" className="flex flex-col gap-2">
            {offers.map(o => {
              const on = o.code === applied;
              return (
                <li key={o.code} className={cx('flex items-center justify-between gap-3 border bg-ivory p-3', on ? 'border-maroon ring-1 ring-maroon' : 'border-line2')}>
                  <div className="min-w-0">
                    <span className="inline-block bg-maroon px-2 py-0.5 text-[12px] font-medium text-ivory">{couponBadge(o, currency)}</span>
                    <span translate="no" className="mt-1.5 block break-all font-mono text-[14px] tracking-[.06em]">{o.code}</span>
                    <span className="block text-[12px] text-muted">{couponTerms(o, currency)}</span>
                    {on && ok && <span className="block text-[12px] font-medium text-pine">✓ Applied</span>}
                  </div>
                  <button type="button" aria-label={`${on ? 'Remove' : 'Apply'} coupon ${o.code}`} onClick={() => (on ? onRemove() : onApply(o.code))}
                    className="min-h-11 shrink-0 px-2 text-[14px] font-medium text-maroon hover:underline">{on ? 'Remove' : 'Apply'}</button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

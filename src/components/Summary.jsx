import { fmt } from '../data';
import { Lines, Line } from './ui';

// The server quotes in one of two shapes. India: `baseAmount` (before GST) per line, GST in `totals.taxTotal`.
// Abroad: `currency` on the quote, `lineTotal` per line (final, no GST) and `totals.shippingFee` when the country has a rate.
export const quoteCurrency = quote => quote?.currency || 'INR';
export const isForeignQuote = quote => quoteCurrency(quote) !== 'INR';
export const lineAmount = l => l.baseAmount ?? l.lineTotal;

// Totals exactly as the server quoted them. `coupon` is the server's advisory preview ({valid, discount}), in the quote's currency.
export function Totals({ quote }) {
  const { itemsSubtotal, taxTotal, shippingFee } = quote.totals;
  const cur = quoteCurrency(quote), foreign = isForeignQuote(quote);
  const off = quote.coupon?.valid ? quote.coupon.discount : 0;
  return (
    <Lines>
      <Line><span className="font-light">Subtotal ({foreign ? 'incl. taxes' : 'excl. GST'})</span><span translate="no">{fmt(itemsSubtotal, cur)}</span></Line>
      {!foreign && <Line><span className="font-light">GST</span><span translate="no">{fmt(taxTotal, cur)}</span></Line>}
      {off > 0 && <Line className="text-pine"><span>Coupon<span translate="no"> {quote.coupon.code}</span></span><span translate="no">− {fmt(off, cur)}</span></Line>}
      <Line><span className="font-light">Shipping</span>{shippingFee > 0 ? <span translate="no">{fmt(shippingFee, cur)}</span> : <span className="text-pine">Free</span>}</Line>
      <Line total><span>{foreign ? 'Total (incl. taxes)' : 'Total'}</span><span translate="no">{fmt(payable(quote), cur)}</span></Line>
    </Lines>
  );
}
export const payable = quote => Math.max(0, Math.round((quote.totals.calculatedTotal - (quote.coupon?.valid ? quote.coupon.discount : 0)) * 100) / 100);

// A quote that prices any line (or the whole bag) at 0 comes from an unfinished catalogue entry: never let it be paid for.
export const hasUnpriced = quote => Boolean(quote) && (quote.lines.some(l => !(Number(lineAmount(l)) > 0)) || !(quote.totals.calculatedTotal > 0));
export const UNPRICED_MSG = 'An item in your bag has no price set, so it cannot be ordered yet. Please remove it to continue.';

import { Link } from 'react-router-dom';
import { Prose } from '../components/ui';
import usePageMeta from '../usePageMeta';
import { CONTACT } from '../contact';
import { pageSchema, breadcrumbSchema } from '../seo';
import { useStore } from '../store';

const COUNTRY = { US: 'the United States', GB: 'the United Kingdom', CA: 'Canada' };

export default function Shipping() {
  const { abroad, country } = useStore();
  const desc = abroad
    ? 'Kesar Mahal ships Kashmiri saffron, dry fruits, honey and kahwa internationally. Prices include taxes; any delivery fee is shown in your bag.'
    : 'Kesar Mahal ships Kashmiri saffron, dry fruits, honey and kahwa worldwide, with no delivery charge within India. INR prices exclude GST (added at checkout).';
  usePageMeta('Shipping & Delivery | Kesar Mahal', desc, undefined, {
    jsonLd: [
      pageSchema({ type: 'WebPage', name: 'Shipping & delivery — Kesar Mahal', description: desc, path: '/shipping' }),
      breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Shipping & delivery', path: '/shipping' }])
    ]
  });
  return (
    <Prose title="Shipping & delivery" intro="Everything in the Pantry ships worldwide.">
      <h2>Where we deliver</h2>
      {!abroad ? <p>Pantry products (saffron, dry fruits, kahwa) are delivered worldwide, including anywhere in India.</p>
        : COUNTRY[country] ? <p>Pantry products (saffron, dry fruits, kahwa) are delivered to addresses in {COUNTRY[country]}.</p>
        : <p>Pantry products (saffron, dry fruits, kahwa) are delivered to the country you choose at checkout.</p>}
      <h2>Delivery charge</h2>
      {abroad
        ? <p>Any delivery fee is shown in your bag before you pay, and is part of the total charged at checkout. Prices include taxes; no extra tax is added at checkout.</p>
        : <p>We do not charge for shipping within India at the moment. Product prices exclude GST, which is added to your total in your bag and at checkout.</p>}
      <h2>How long it takes</h2>
      {abroad
        ? <p>Orders are packed promptly. Delivery outside India takes longer than within India; your order page shows the expected ship date and its status.</p>
        : <p>Orders are packed promptly. Within India they usually arrive within a few working days after dispatch. Remote pin codes may take longer.</p>}
      <h2>Outside India</h2>
      <p>Orders to other countries can be placed only where checkout is open for your country.</p>
      <ul>
        <li><b>United States:</b> 6–7 working days. $19.99 per order, free on orders of $149 or more.</li>
        <li><b>United Kingdom:</b> 4–5 working days. £7.99 per order, free on orders of £59 or more.</li>
        <li><b>Canada:</b> 9–10 working days. CA$19.99 per order, free on orders of CA$149 or more.</li>
        <li><b>All other countries:</b> 6–7 working days. US$19.99 per order, charged in US dollars, free on orders of US$149 or more.</li>
      </ul>
      <h2>Customs, duties &amp; taxes outside India</h2>
      <p><b>No surprise charges at your door.</b> Prices for delivery outside India already include import duties and taxes. We ship with duties paid, so you won’t be asked to pay anything when your parcel arrives.</p>
      <p>If a courier or customs office asks you for money, don’t pay it if you can avoid it. Contact us first at <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> with your order number. If you’ve already paid, send us the receipt and we’ll refund the full amount within 7 working days.</p>
      <p><b>Customs checks:</b> customs may open or hold a parcel for inspection. That can add 2–5 working days to delivery, which we can’t control. Contact us for an update.</p>
      <p><b>Your part:</b> please give a complete, correct address and a phone number the courier can reach.</p>
      <p><b>Refused or unclaimed parcels:</b> if a parcel is refused or not collected and comes back to us, we’ll refund the product price minus the return shipping cost.</p>
      <p><b>What we ship:</b> all our products are sealed and commercially packed with full ingredient labels. We don’t ship to PO boxes, military addresses or remote areas the courier can’t reach. If an address is outside our courier’s network, we’ll contact you before dispatch.</p>
      <h2>Tracking</h2>
      <p>You can open any order placed on this device from <Link to="/track">Track order</Link>. Questions about a parcel? <Link to="/contact">Contact us</Link> with your order number.</p>
    </Prose>
  );
}

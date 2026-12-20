import { Link } from 'react-router-dom';
import { Prose } from '../components/ui';
import usePageMeta from '../usePageMeta';
import { pageSchema, breadcrumbSchema } from '../seo';
import { useStore } from '../store';
import { shipsTo } from '../data';

const COUNTRY = { US: 'the United States', GB: 'the United Kingdom', CA: 'Canada' };

export default function Shipping() {
  const { abroad, country } = useStore();
  const desc = abroad
    ? 'Kesar Mahal ships Kashmiri saffron, dry fruits, honey and kahwa internationally. Prices include taxes; any delivery fee is shown in your bag.'
    : 'Kesar Mahal ships Kashmiri saffron, dry fruits, honey and kahwa across India with no delivery charge. INR prices exclude GST (added at checkout).';
  usePageMeta('Shipping & Pan-India Delivery | Kesar Mahal', desc, undefined, {
    jsonLd: [
      pageSchema({ type: 'WebPage', name: 'Shipping & delivery — Kesar Mahal', description: desc, path: '/shipping' }),
      breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Shipping & delivery', path: '/shipping' }])
    ]
  });
  return (
    <Prose title="Shipping & delivery" intro={`Everything in the Pantry ships ${shipsTo(country)}.`}>
      <h2>Where we deliver</h2>
      {!abroad ? <p>Pantry products (saffron, dry fruits, kahwa) are delivered anywhere in India.</p>
        : COUNTRY[country] ? <p>Pantry products (saffron, dry fruits, kahwa) are delivered to addresses in {COUNTRY[country]}.</p>
        : <p>Pantry products (saffron, dry fruits, kahwa) are delivered to the country you choose at checkout.</p>}
      <h2>Delivery charge</h2>
      {abroad
        ? <p>Any delivery fee is shown in your bag before you pay, and is part of the total charged at checkout. Prices include taxes; no extra tax is added at checkout.</p>
        : <p>We do not charge for shipping at the moment. Product prices exclude GST, which is added to your total in your bag and at checkout.</p>}
      <h2>How long it takes</h2>
      {abroad
        ? <p>Orders are packed promptly. Delivery outside India takes longer than within India; your order page shows the expected ship date and its status.</p>
        : <p>Orders are packed promptly and usually arrive within a few working days after dispatch. Remote pin codes may take longer.</p>}
      <h2>Tracking</h2>
      <p>You can open any order placed on this device from <Link to="/track">Track order</Link>. Questions about a parcel? <Link to="/contact">Contact us</Link> with your order number.</p>
    </Prose>
  );
}

import { Link } from 'react-router-dom';
import { Prose } from '../components/ui';
import usePageMeta from '../usePageMeta';
import { pageSchema, breadcrumbSchema } from '../seo';

export default function Shipping() {
  const desc = 'Kesar Mahal ships Kashmiri saffron, dry fruits, honey and kahwa across India with no delivery charge. Learn about dispatch timing and order tracking.';
  usePageMeta('Shipping & Pan-India Delivery | Kesar Mahal', desc, undefined, {
    jsonLd: [
      pageSchema({ type: 'WebPage', name: 'Shipping & delivery — Kesar Mahal', description: desc, path: '/shipping' }),
      breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Shipping & delivery', path: '/shipping' }])
    ]
  });
  return (
    <Prose title="Shipping & delivery" intro="Everything in the Pantry ships across India.">
      <h2>Where we deliver</h2>
      <p>Pantry products (saffron, dry fruits, kahwa) are delivered anywhere in India.</p>
      <h2>Delivery charge</h2>
      <p>We do not charge for shipping at the moment. The total on your bag page is exactly what you pay, plus GST at checkout.</p>
      <h2>How long it takes</h2>
      <p>Orders are packed promptly and usually arrive within a few working days after dispatch. Remote pin codes may take longer.</p>
      <h2>Tracking</h2>
      <p>You can open any order placed on this device from <Link to="/track">Track order</Link>. Questions about a parcel? <Link to="/contact">Contact us</Link> with your order number.</p>
    </Prose>
  );
}

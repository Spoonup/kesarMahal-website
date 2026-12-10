import { Link } from 'react-router-dom';
import { Prose } from '../components/ui';
import usePageMeta from '../usePageMeta';
import { breadcrumbSchema } from '../seo';

export default function Terms() {
  usePageMeta('Terms of Sale | Kesar Mahal', 'Terms of sale for ordering Kashmiri saffron, dry fruits, honey and kahwa from Kesar Mahal.', undefined, {
    jsonLd: breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Terms of sale', path: '/terms' }])
  });
  return (
    <Prose eyebrow="Legal" title="Terms of sale" intro="The terms that apply when you place an order on Kesar Mahal.">
      <h2>Orders and prices</h2>
      <p>Prices are in rupees and exclude GST; GST is added at checkout and shown in your total. The total confirmed at checkout is what you pay.</p>
      <h2>Payment</h2>
      <p>Online through Razorpay when available, otherwise pay on delivery.</p>
      <h2>Delivery</h2>
      <p>We ship Pantry products across India. See <Link to="/shipping">Shipping & delivery</Link>.</p>
      <h2>Returns</h2>
      <p>See <Link to="/returns">Returns & refunds</Link>.</p>
      <h2>Who we are</h2>
      <p>Kesar Mahal is a Spoonup house — the dry-fruit brand of SpoonUp Foods.</p>
    </Prose>
  );
}

import { Link } from 'react-router-dom';
import { Prose } from '../components/ui';
import usePageMeta from '../usePageMeta';
import { breadcrumbSchema } from '../seo';
import { useStore } from '../store';
import { CURRENCY_NAMES, shipsTo } from '../data';

export default function Terms() {
  usePageMeta('Terms of Sale | Kesar Mahal', 'Terms of sale for ordering Kashmiri saffron, dry fruits, honey and kahwa from Kesar Mahal.', undefined, {
    jsonLd: breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Terms of sale', path: '/terms' }])
  });
  const { abroad, country, currency } = useStore();
  return (
    <Prose eyebrow="Legal" title="Terms of sale" intro="The terms that apply when you place an order on Kesar Mahal.">
      <h2>Orders and prices</h2>
      {abroad
        ? <p>Prices are in {CURRENCY_NAMES[currency] || currency} and include taxes (no extra tax is added at checkout). The total confirmed at checkout, including any delivery fee, is what we charge. Coupons are not available for international orders.</p>
        : <p>Prices are in Indian rupees and exclude GST; GST is added at checkout and shown in your total. The total confirmed at checkout is what you pay.</p>}
      <h2>Payment</h2>
      <p>{abroad ? 'Online through Razorpay.' : 'Online through Razorpay when available, otherwise pay on delivery.'}</p>
      <h2>Delivery</h2>
      <p>We ship Pantry products {shipsTo(country)}{!abroad && ', and to other countries where checkout is open'}. For delivery outside India, including customs duties and import taxes, see <Link to="/shipping">Shipping & delivery</Link>.</p>
      <h2>Returns</h2>
      <p>See <Link to="/returns">Returns & refunds</Link>.</p>
      <h2>Who we are</h2>
      <p>Kesar Mahal is a Spoonup house — the dry-fruit brand of SpoonUp Foods.</p>
    </Prose>
  );
}

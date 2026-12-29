import { Link } from 'react-router-dom';
import { Prose } from '../components/ui';
import usePageMeta from '../usePageMeta';
import { CONTACT } from '../contact';
import { pageSchema, breadcrumbSchema } from '../seo';

const email = <a translate="no" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>;

export default function Returns() {
  const desc = 'Kesar Mahal returns and refunds: damaged-product terms for India, and returns, lost parcels and refunds for orders outside India.';
  usePageMeta('Returns & Refunds Policy | Kesar Mahal', desc, undefined, {
    jsonLd: [
      pageSchema({ type: 'WebPage', name: 'Returns & refunds — Kesar Mahal', description: desc, path: '/returns' }),
      breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Returns & refunds', path: '/returns' }])
    ]
  });
  return (
    <Prose title="Returns & refunds" intro="If something is wrong with your order, let us know and we will make it right.">
      <p>Terms depend on where your order is delivered: India, or another country.</p>
      <h2>Orders delivered in India</h2>
      <h3 className="font-medium text-maroon">Damaged products</h3>
      <p>Returns are accepted only in the case of a damaged product. Write to us within 24 hours of delivery with your order number and a photo of the damaged item.</p>
      <h3 className="font-medium text-maroon">Food products</h3>
      <p>Because these are food items, we cannot accept returns for opened packs or for any reason other than damage on arrival.</p>
      <h3 className="font-medium text-maroon">How refunds are paid</h3>
      <p>Approved refunds are processed to the original payment method within 4–7 working days.</p>
      <p><Link to="/contact">Contact us</Link> to report a damaged item.</p>

      <h2>Orders delivered outside India</h2>
      <p>Our products are food and skincare, so for health and safety reasons we can’t accept back anything that has been opened. Here is what we can do.</p>
      <h3 className="font-medium text-maroon">1. Damaged, wrong or missing items</h3>
      <ul>
        <li>Email {email} within 7 days of delivery with your order number and photos of the item and the outer box.</li>
        <li>We’ll send a free replacement or a full refund, whichever you prefer.</li>
        <li>You won’t need to send anything back.</li>
      </ul>
      <h3 className="font-medium text-maroon">2. Parcel lost or not delivered</h3>
      <ul>
        <li>Usual delivery times are 4–5 working days to the United Kingdom, 9–10 to Canada, and 6–7 to the United States and all other countries.</li>
        <li>If your order hasn’t arrived 10 working days after that time has passed, contact us. We’ll trace it with the courier.</li>
        <li>If it can’t be found, we’ll replace it or refund you in full, including shipping.</li>
      </ul>
      <h3 className="font-medium text-maroon">3. Change of mind (unopened items only)</h3>
      <ul>
        <li>You can cancel and return items within 14 days of delivery if they are unopened, sealed and in their original condition.</li>
        <li>Tell us by email first. We’ll send you the return address.</li>
        <li>You pay the return shipping to India. International return postage is often more than the product is worth, so this works best for higher-value items such as saffron.</li>
        <li>We’ll refund the product price within 14 days of receiving the return.</li>
        <li>If you paid a shipping fee, it is refunded only if you return the whole order.</li>
      </ul>
      <h3 className="font-medium text-maroon">4. What we can’t take back</h3>
      <ul>
        <li>Any food, saffron, honey, kahwa, oil or skincare product that has been opened, or whose seal is broken.</li>
        <li>Items damaged by improper storage after delivery.</li>
      </ul>
      <h3 className="font-medium text-maroon">5. How refunds are paid</h3>
      <ul>
        <li>Refunds go to your original payment method in the currency you paid.</li>
        <li>Your bank may take a few extra days to show the refund. We can’t cover any exchange-rate difference charged by your bank.</li>
      </ul>
    </Prose>
  );
}

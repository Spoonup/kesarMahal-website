import { Link } from 'react-router-dom';
import { Prose } from '../components/ui';
import usePageMeta from '../usePageMeta';
import { pageSchema, breadcrumbSchema } from '../seo';

export default function Returns() {
  const desc = 'Returns for damaged products reported within 24 hours of delivery, and refunds to the original payment method within 4–7 working days at Kesar Mahal.';
  usePageMeta('Returns & Refunds Policy | Kesar Mahal', desc, undefined, {
    jsonLd: [
      pageSchema({ type: 'WebPage', name: 'Returns & refunds — Kesar Mahal', description: desc, path: '/returns' }),
      breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Returns & refunds', path: '/returns' }])
    ]
  });
  return (
    <Prose title="Returns & refunds" intro="If your order arrives damaged, let us know right away and we will make it right.">
      <h2>Damaged products</h2>
      <p>Returns are accepted only in the case of a damaged product. Write to us within 24 hours of delivery with your order number and a photo of the damaged item.</p>
      <h2>Food products</h2>
      <p>Because these are food items, we cannot accept returns for opened packs or for any reason other than damage on arrival.</p>
      <h2>How refunds are paid</h2>
      <p>Approved refunds are processed to the original payment method within 4–7 working days.</p>
      <p><Link to="/contact">Contact us</Link> to report a damaged item.</p>
    </Prose>
  );
}

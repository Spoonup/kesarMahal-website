import { Link } from 'react-router-dom';
import { Prose } from '../components/ui';
import usePageMeta from '../usePageMeta';
import { FAQ_ITEMS, faqSchema, breadcrumbSchema } from '../seo';

export default function Faq() {
  usePageMeta(
    'Frequently Asked Questions | Kesar Mahal',
    'Answers about pan-India delivery, Razorpay payment, Mongra vs Lacha saffron, dry-fruit storage in humid weather, and damaged-product returns.',
    undefined,
    {
      jsonLd: [
        faqSchema(FAQ_ITEMS),
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }])
      ]
    }
  );
  return (
    <Prose title="Questions, answered" intro="The short answers. For anything else, we are a message away.">
      {FAQ_ITEMS.map(([q, a]) => (
        <div key={q}>
          <h2>{q}</h2>
          {q === 'Where is my order?' ? (
            <p>Orders placed on this device are listed under <Link to="/track">Track order</Link>; signed-in customers can also see them in Account. On another device, <Link to="/contact">contact us</Link> with your order number.</p>
          ) : q === 'How should I store saffron and dry fruits?' ? (
            <p>See the <Link to="/storage">storage guide</Link>.</p>
          ) : q === 'How do returns and refunds work if a product arrives damaged?' ? (
            <p>Returns are accepted only for damaged products. <Link to="/contact">Contact us</Link> within 24 hours of delivery with your order number and a photo of the damaged item. Approved refunds are processed to the original payment method within 4–7 working days. See <Link to="/returns">Returns &amp; refunds</Link>.</p>
          ) : (
            <p>{a}</p>
          )}
        </div>
      ))}
      <p>Still stuck? <Link to="/contact">Contact us</Link>.</p>
    </Prose>
  );
}

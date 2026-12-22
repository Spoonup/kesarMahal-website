import { Link } from 'react-router-dom';
import { Prose } from '../components/ui';
import usePageMeta from '../usePageMeta';
import { FAQ_ITEMS, faqSchema, breadcrumbSchema } from '../seo';
import { useStore } from '../store';
import { CURRENCY_NAMES, shipsTo } from '../data';

// The India answers (also the prerendered FAQ) about delivery, shipping and payment do not hold for a shopper abroad.
const abroadAnswers = (country, currency) => ({
  'Where do you deliver?': country === 'OTHER' ? 'Pantry products ship internationally: choose your country at checkout.' : `Pantry products ship ${shipsTo(country)}.`,
  'Is shipping free?': 'Any delivery fee is shown in your bag before you pay. Prices include taxes; no extra tax is added at checkout.',
  'How can I pay?': `Online through Razorpay, charged in ${CURRENCY_NAMES[currency] || currency}.`
});

const indiaAnswers = {
  'Is shipping free?': 'We do not charge a delivery fee right now. Prices exclude GST; GST is added at checkout and shown in your total.'
};

export default function Faq() {
  const { abroad, country, currency } = useStore();
  const swap = abroad ? abroadAnswers(country, currency) : indiaAnswers;
  const items = FAQ_ITEMS.map(([q, a]) => [q, swap[q] || a]);
  usePageMeta(
    'Frequently Asked Questions | Kesar Mahal',
    'Answers about pan-India delivery, Razorpay payment, Mongra vs Lacha saffron, dry-fruit storage in humid weather, and returns.',
    undefined,
    {
      jsonLd: [
        faqSchema(items),
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }])
      ]
    }
  );
  return (
    <Prose title="Questions, answered" intro="The short answers. For anything else, we are a message away.">
      {items.map(([q, a]) => (
        <div key={q}>
          <h2>{q}</h2>
          {q === 'Where is my order?' ? (
            <p>Orders placed on this device are listed under <Link to="/track">Track order</Link>; signed-in customers can also see them in Account. On another device, <Link to="/contact">contact us</Link> with your order number.</p>
          ) : q === 'How should I store saffron and dry fruits?' ? (
            <p>See the <Link to="/storage">storage guide</Link>.</p>
          ) : q === 'How do returns and refunds work if a product arrives damaged?' ? (
            <p>Returns are accepted only for damaged products. <Link to="/contact">Contact us</Link> within 24 hours of delivery with your order number and a photo of the damaged item. Approved refunds are processed to the original payment method within 4–7 working days. These terms are for orders delivered in India. For orders delivered outside India, email us within 7 days of delivery about damaged, wrong or missing items for a free replacement or full refund; unopened items can be returned within 14 days of delivery, with return shipping paid by you. See <Link to="/returns">Returns &amp; refunds</Link>.</p>
          ) : (
            <p>{a}</p>
          )}
        </div>
      ))}
      <p>Still stuck? <Link to="/contact">Contact us</Link>.</p>
    </Prose>
  );
}

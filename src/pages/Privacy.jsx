import { Link } from 'react-router-dom';
import { Prose } from '../components/ui';
import { CONTACT } from '../contact';
import usePageMeta from '../usePageMeta';
import { breadcrumbSchema } from '../seo';

export default function Privacy() {
  usePageMeta('Privacy Policy | Kesar Mahal', 'How Kesar Mahal collects, uses and protects your personal and order information.', undefined, {
    jsonLd: breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Privacy policy', path: '/privacy' }])
  });
  return (
    <Prose eyebrow="Legal" title="Privacy policy" intro="How we collect, use and look after the information you share with us.">
      <h2>What we collect</h2>
      <p>The details you give us to place an order or write to us: name, phone, email and delivery address, including the country for orders outside India. We also keep your bag and sign-in on your device so the shop works.</p>
      <h2>How we use it</h2>
      <p>To pack, deliver and support your order. Card and UPI payments are handled by Razorpay; we do not see your card details.</p>
      <h2>Sharing</h2>
      <p>We share what is needed with our delivery and payment partners, which for orders outside India may process it in other countries. We do not sell your details.</p>
      <h2>Translation</h2>
      <p>Visitors outside India see a language menu at the foot of the site. It is Google Translate. Your browser loads it from Google, and if you pick a language the text of the page is sent to Google to be translated. Google may set cookies, including one that remembers your language. See <a href="https://policies.google.com/privacy">Google’s privacy policy</a>.</p>
      <h2>Your choices</h2>
      <p>Ask us to correct or delete your details at <a translate="no" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or through <Link to="/contact">Contact</Link>.</p>
    </Prose>
  );
}

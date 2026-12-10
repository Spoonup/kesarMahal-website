import { SITE_URL } from './site.js';

export const DEFAULT_TITLE = 'Kesar Mahal | Kashmiri Saffron, Dry Fruits & Kahwa';
export const DEFAULT_DESC = 'Shop authentic Kashmiri saffron (kesar), Mamra almonds, walnut kernels, Acacia honey, kahwa and luxury dry-fruit gift boxes. Shipped across India.';
export const DEFAULT_IMAGE = `${SITE_URL}/assets/km-logo.jpg`;

const shippingDetails = {
  '@type': 'OfferShippingDetails',
  shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
  shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'INR' }
};

export function orgSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'Kesar Mahal',
    alternateName: 'Kesar Mahal — Treasures from Kashmir',
    url: SITE_URL,
    logo: DEFAULT_IMAGE,
    description: 'Kesar Mahal — Treasures from Kashmir is an Indian direct-to-consumer brand by SpoonUp Foods specializing in Kashmiri saffron (kesar), Kashmiri dry fruits, honey, kahwa, and luxury dry-fruit gift boxes, shipped across India.',
    parentOrganization: {
      '@type': 'Organization',
      name: 'SpoonUp Foods',
      url: 'https://spoonupfoods.com'
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'info@spoonupfoods.com',
      contactType: 'customer service',
      areaServed: 'IN',
      availableLanguage: 'en'
    },
    hasMerchantReturnPolicy: {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'IN',
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 1,
      returnMethod: 'https://schema.org/ReturnByMail',
      returnFees: 'https://schema.org/FreeReturn',
      merchantReturnLink: `${SITE_URL}/returns`
    }
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'Kesar Mahal',
    alternateName: 'Kesar Mahal — Treasures from Kashmir',
    url: SITE_URL,
    publisher: { '@id': `${SITE_URL}/#organization` }
  };
}

export function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      ...(item.path ? { item: `${SITE_URL}${item.path === '/' ? '/' : item.path}` } : {})
    }))
  };
}

export function productTitle(product) {
  if (!product) return 'Product | Kesar Mahal';
  const labels = (product.sizes || []).map(s => s.label).filter(Boolean);
  if (labels.length > 1) {
    return `${product.name} (${labels[0]}–${labels[labels.length - 1]}) | Kesar Mahal`;
  }
  if (labels.length === 1) {
    return `${product.name} (${labels[0]}) | Kesar Mahal`;
  }
  return `${product.name} | Kesar Mahal`;
}

export function productSchema(product) {
  const url = `${SITE_URL}/product/${product.id}`;
  const image = product.img || DEFAULT_IMAGE;
  const description = product.desc || `${product.name} from Kesar Mahal, shipped across India.`;
  const brand = { '@type': 'Brand', name: 'Kesar Mahal' };
  const availability = product.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';

  if (product.sizes && product.sizes.length > 1) {
    return {
      '@context': 'https://schema.org',
      '@type': 'ProductGroup',
      productGroupID: product.id,
      name: product.name,
      description,
      image,
      brand,
      variesBy: 'https://schema.org/size',
      hasVariant: product.sizes.map(s => ({
        '@type': 'Product',
        sku: `${product.id}-${s.id}`,
        name: `${product.name} (${s.label})`,
        size: s.label,
        image,
        offers: {
          '@type': 'Offer',
          url,
          priceCurrency: 'INR',
          price: s.price,
          availability,
          itemCondition: 'https://schema.org/NewCondition',
          shippingDetails
        }
      }))
    };
  }

  const single = product.sizes?.[0];
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    sku: product.id,
    name: product.name,
    description,
    image,
    brand,
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'INR',
      ...(single ? { price: single.price } : {}),
      availability: single ? availability : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      shippingDetails
    }
  };
}

export function collectionSchema({ name, description, path, products = [] }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: `${SITE_URL}${path}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.slice(0, 30).map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE_URL}/product/${p.id}`,
        name: p.name
      }))
    }
  };
}

export function faqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(item => {
      const q = Array.isArray(item) ? item[0] : item.q;
      const a = Array.isArray(item) ? item[1] : item.a;
      return {
        '@type': 'Question',
        name: q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: a
        }
      };
    })
  };
}

export function pageSchema({ type = 'WebPage', name, description, path }) {
  return {
    '@context': 'https://schema.org',
    '@type': type,
    name,
    description,
    url: `${SITE_URL}${path}`,
    isPartOf: { '@id': `${SITE_URL}/#website` }
  };
}

export function articleSchema({ headline, description, path }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description,
    url: `${SITE_URL}${path}`,
    author: { '@id': `${SITE_URL}/#organization` },
    publisher: { '@id': `${SITE_URL}/#organization` }
  };
}

export const FAQ_ITEMS = [
  ['Where do you deliver?', 'Anywhere in India, for Pantry products.'],
  ['Is shipping free?', 'We do not charge a delivery fee right now. Prices on the site are before GST; GST is added at checkout and shown in your total.'],
  ['How can I pay?', 'Online through Razorpay when it is switched on for the shop. Otherwise you pay on delivery, and checkout will say so.'],
  ['Where is my order?', 'Orders placed on this device are listed under Track order; signed-in customers can also see them in Account. On another device, contact us with your order number.'],
  ['How should I store saffron and dry fruits?', 'Keep saffron in its sealed tin or an airtight jar away from light, heat and damp, and store dry fruits in an airtight container in a cool, dry place. See the storage guide for details.'],
  ['What is the difference between Mongra and Lacha saffron?', 'Mongra keeps only the deep-red stigma tips for the strongest colour and aroma, making it ideal for kahwa, phirni and biryani. Lacha keeps a little of the yellow style attached for a gentler, everyday flavour suited to milk, sweets and daily cooking.'],
  ['How should I store walnut kernels and dry fruits in Indian humidity?', 'Keep walnut kernels and other dry fruits in an airtight container in a cool, dry cupboard. During humid weather, storing them in the fridge keeps nuts fresh for longer. Always follow any best-before date on the pack.'],
  ['How do returns and refunds work if a product arrives damaged?', 'Returns are accepted only for damaged products. Write to us at info@spoonupfoods.com within 24 hours of delivery with your order number and a photo of the damaged item. Approved refunds are processed to the original payment method within 4–7 working days.']
];

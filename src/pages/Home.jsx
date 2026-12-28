import { Link } from 'react-router-dom';
import { useStore } from '../store';
import { categoriesOf, isBox, CURRENCY_NAMES } from '../data';
import { ProductCard, Skeleton, ErrorBox, Photo, SectionHead, Btn, ULink, Eyebrow, H2, Diamond, Arch, PX, cx } from '../components/ui';
import usePageMeta from '../usePageMeta';
import { orgSchema, websiteSchema, DEFAULT_DESC } from '../seo';

const stepsFor = abroad => [
  ['I', 'Choose your treasures', 'Saffron, dry fruits, honey and kahwa from the Kesar Mahal pantry.'],
  abroad
    ? ['II', 'See the price first', 'Prices are quoted by our server in your currency, incl. taxes. Shipping is free.']
    : ['II', 'See the price first', 'Prices are quoted by our server, excl. GST. GST is added at checkout, and there is no delivery fee within India.'],
  ['III', 'Shipped worldwide', 'Pantry orders ship within days. Your order page shows the expected ship date and its status.']
];

const Trust = ({ abroad, currency }) => (
  <div className={cx('flex flex-wrap justify-between gap-3 border-y border-line bg-ivory py-[18px] font-cinzel text-[11.5px] uppercase tracking-[.22em] text-pine', PX)}>
    <span>Kashmiri saffron &amp; dry fruits</span><span>Shipped worldwide</span><span>{abroad ? `Prices in ${CURRENCY_NAMES[currency] || currency} · incl. taxes` : 'GST added at checkout'}</span><span>A Spoonup house</span>
  </div>
);

export default function Home() {
  const { catalogue, loadCatalogue, abroad, currency } = useStore();
  usePageMeta(
    null,
    abroad
      ? `Shop authentic Kashmiri saffron (kesar), Mamra almonds, walnut kernels, Acacia honey, kahwa and luxury dry-fruit gift boxes. Prices incl. taxes; shipped worldwide.`
      : DEFAULT_DESC,
    undefined,
    { jsonLd: [orgSchema(), websiteSchema()] }
  );
  const steps = stepsFor(abroad);
  const products = catalogue.products.filter(p => !isBox(p));
  const best = products.filter(p => p.available).slice(0, 4);
  const cats = categoriesOf(products).slice(0, 4).map(c => ({ name: c, p: products.find(p => p.room === c), n: products.filter(p => p.room === c).length }));
  return (
    <>
      <section className={cx('grid items-center gap-14 pb-[72px] pt-8 lg:grid-cols-[1.05fr_1fr] lg:pt-16', PX)}>
        <div className="flex flex-col gap-[26px]">
          <Eyebrow>Saffron · Dry fruits · Kahwa</Eyebrow>
          <h1 className="font-display text-[clamp(44px,6vw,78px)] font-medium leading-none text-maroon">Treasures from Kashmir, brought home with ceremony.</h1>
          <p className="max-w-[480px] text-[17px] font-light leading-[1.65]">Kashmiri saffron, almonds, walnuts, honey and kahwa, delivered worldwide.</p>
          <div className="flex flex-wrap gap-3.5"><Btn to="/shop">SHOP THE HARVEST</Btn></div>
        </div>
        <Arch><img src="/assets/km-logo.jpg" width="1254" height="1254" decoding="async" alt="Kesar Mahal logo: Kashmiri mountains and lake framed by an arch, with saffron, almonds and walnuts" className="size-full object-cover" /></Arch>
      </section>

      <Trust abroad={abroad} currency={currency} />

      {cats.length > 0 && (
        <section className={cx('py-16', PX)}>
          <SectionHead eyebrow="The pantry" title="Shelves of the house" />
          <div className="grid grid-cols-1 gap-[22px] min-[480px]:grid-cols-2 lg:grid-cols-4">
            {cats.map(r => (
              <Link key={r.name} to={`/shop?category=${encodeURIComponent(r.name)}`} className="group flex flex-col gap-3 rounded-t-full outline-offset-4 outline-maroon focus-visible:outline-2">
                <div className="aspect-[4/5] rounded-t-full border border-line bg-ivory p-[7px] transition-colors group-hover:border-gold group-focus-visible:border-gold"><div className="size-full overflow-hidden rounded-t-full"><Photo fit src={r.p?.img} label={r.name} alt="" className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105" /></div></div>
                <div className="flex items-center gap-2.5 font-display text-[25px] font-medium text-maroon"><Diamond color={r.p?.color} />{r.name}</div>
                <span className="-mt-1.5 text-[13.5px] font-light">{r.n} {r.n === 1 ? 'product' : 'products'}</span>
                <span className="mt-auto flex min-h-11 items-center justify-between gap-3 border border-maroon px-4 py-2.5 font-cinzel text-[12px] uppercase tracking-[.22em] text-maroon transition-colors group-hover:bg-maroon group-hover:text-ivory group-focus-visible:bg-maroon group-focus-visible:text-ivory">
                  Shop {r.name}<span aria-hidden className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1 motion-safe:group-focus-visible:translate-x-1">→</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className={cx('pb-20', PX)}>
        <SectionHead eyebrow="From the shelf" title="From the pantry" right={<ULink to="/shop">VIEW ALL {products.length || ''}</ULink>} />
        {catalogue.status === 'loading' ? <Skeleton n={4} className="" /> : catalogue.status === 'error' ? <ErrorBox retry={loadCatalogue}>{catalogue.error}</ErrorBox>
          : <div className="grid grid-cols-1 gap-[22px] min-[480px]:grid-cols-2 lg:grid-cols-4">{best.map(p => <ProductCard key={p.id} p={p} />)}</div>}
      </section>

      <section className={cx('jaali grid items-center gap-14 py-[88px] text-ivory lg:grid-cols-2', PX)}>
        <div className="flex flex-col gap-5 bg-maroon py-1.5">
          <Eyebrow className="text-gold2">How it works</Eyebrow>
          <H2 className="text-[clamp(32px,4vw,52px)] text-ivory">From the pantry to your door.</H2>
          <p className="text-base font-light leading-[1.65] text-[#EADFD0]">A simple, clearly priced order, shipped worldwide.</p>
        </div>
        <div className="flex flex-col bg-maroon">
          {steps.map(([n, t, d]) => (
            <div key={n} className="grid grid-cols-[60px_1fr] gap-3.5 border-t border-gold2/50 py-[22px]">
              <span className="font-cinzel text-[26px] text-gold2">{n}</span>
              <div><h3 className="mb-1 font-display text-[25px] font-medium text-ivory">{t}</h3><p className="text-[14.5px] leading-[1.6] text-[#EADFD0]">{d}</p></div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

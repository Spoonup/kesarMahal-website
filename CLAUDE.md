# Kesar Mahal storefront

Never do the work yourself. Always hand it to a sub-agent.

Frontend for Kesar Mahal ("Treasures from Kashmir"), a Spoonup sub-brand selling Kashmiri saffron, dry fruits and kahwa. Built from the v2 mockup and brand guidelines in `~/Downloads/Kesar Mahal brand guidelines`.

## Stack

- React 18 + Vite 5 (JavaScript, JSX, no TypeScript)
- React Router 6 (`BrowserRouter`; routes in `src/App.jsx`)
- Tailwind CSS v4 via `@tailwindcss/vite`. Brand tokens (colours, fonts, `nav` breakpoint) live in the `@theme` block of `src/index.css`, which also holds the `jaali` pattern utilities. All styling is utility classes in JSX; no other CSS files and no UI library
- Google Fonts: Cinzel (labels), Cormorant Garamond (display), Jost (UI), JetBrains Mono (lot codes)
- State: React context in `src/store.jsx`; `localStorage` keys `km_bag`, `km_token`, `km_order_tokens`, `km_order_meta`, `km_gifts`, `km_country_token`, `km_pending_payment`

## Commands

- `npm install`
- `npm run dev` (http://localhost:5173)
- `npm run build` / `npm run preview` (`PRERENDER_API_BASE=http://127.0.0.1:5101 npm run build` prerenders from a local backend; run it in local-JSON mode only)
- `npm run test:seo` (after a build: static pages, product JSON-LD Offers, sitemap, robots, llms.txt)

## Layout

- `src/api.js`: the only module that calls the SpoonUp backend (base from `VITE_API_BASE`, headers `x-storefront` / `x-user-token` / `x-order-token` / `x-country-token`, error code to message map, guest order tokens in `localStorage`). Never sends `x-country`
- Country and currency are decided by the SERVER only; there is no country or currency picker anywhere. `GET /api/settings` returns `country` (IN/US/GB/CA/OTHER), `currency` (INR/USD/GBP/CAD) and an opaque signed `countryToken`; `api.js` stores it in `km_country_token`, sends it as `x-country-token` on every call and replaces it whenever a response carries an `x-country-token` header or settings returns a different one (never decoded or edited). A replaced token fires `km:country`; the store then re-reads settings and the catalogue and `useQuote` re-quotes. On a first visit (no token) settings loads before the catalogue. Undetermined country / settings unavailable = India (INR, GST, Indian phone and PIN code, exactly as before)
- `src/data.js`: `fmt(amount, currency)` (Intl currency format in the currency's home locale: en-IN/INR, en-US/USD, en-GB/GBP, en-CA/CAD; no currency = INR), `orderCurrency`/`orderTotal` (an order always shows in the currency it was charged in: `currency` + `chargedTotal`, old orders INR), shelf order, `adapt` (API product to UI product; drops sizes with a null/0 price, so a product with none is `unpriced` and unavailable), `statusInfo` (honest wording for every backend order status), gift boxes (`BOXES`, `giftNotes`), kesar `grades`
- `src/store.jsx`: live catalogue (Pantry only: `fulfillmentKind === 'DELIVERY_IN_DAYS'`; each adapted product carries its `currency`), bag (`{productId, sizeId, qty, gift?}` only, no prices; lines not sold in the current currency are dropped whenever the catalogue loads), gift-box details, session user, `country`/`currency`/`abroad` from settings, `useQuote` (prices the bag via `POST /api/cart/quote`)
- `src/countries.js`: ISO delivery-country list mirrored from the backend's `server/countries.js` plus calling codes, the backend's postal-code rules, `intlPhone` (`+<calling code><number>`; the code is locked to the delivery country). Lazy chunk (Checkout, Confirmed only)
- `src/components/Summary.jsx`: two quote shapes. India: `baseAmount` per line + GST. Abroad: `currency` on the quote, `lineTotal` per line, no GST; shipping abroad is free, so `totals.shippingFee` is normally absent and shows as Free (a fee from the server is still shown)
- `src/usePageMeta.js` + `src/site.js`: per-route title/description/canonical/OG tags; `SITE_URL` is `https://kesarmahal.com` (also in `index.html`, `public/robots.txt`, `public/sitemap.xml`)
- Hosting: Firebase Hosting, project `spoonup-508319`, target/site `kesarmahal` (`firebase.json`, `.firebaserc`); GitHub Actions deploy on push to `main`. Production builds read `VITE_API_BASE` from the committed `.env.production`. `vercel.json` / `public/_headers` are obsolete
- `src/components/`: `Chrome.jsx` (header/footer), `ui.jsx` (shared styled pieces: Btn, Label, Eyebrow, H1/H2, Photo, Badge, Arch, ProductCard, Skeleton, ErrorBox, Qty, Field (optional fixed `prefix`), Line, Prose), `Summary.jsx` (server-quoted totals, `hasUnpriced` guard), `CouponCard.jsx` (checkout coupons)
- `src/pages/`: one file per route (Home, Shop, Product, Gifting, Bag, Checkout, Confirmed, Account, Track, SignIn, Story, help and policy pages). Only Home, Shop, Product, Bag are in the main bundle; the rest are `React.lazy` in `src/App.jsx`
- `public/assets/`: logo, story image and the two product photos Story uses; `public/` also holds favicon PNGs, `robots.txt`, `sitemap.xml`
- `docs/GAPS.md`: launch audit with status per item; `docs/BACKEND-REQUESTS.md`: changes wanted in the SpoonUp backend (do not edit that repo from here)
- Dev: Vite proxies `/api` to `http://localhost:5101` (see `vite.config.js`). That backend uses a cloud database that may be real data: never sign up, check out or pay from the dev server

## Styling rules

- Use theme tokens (`bg-maroon`, `text-goldtext`, `border-line`, `font-display`, `font-cinzel`), not raw hex, except one-off arbitrary values. `gold` is for hairlines/decor only; small gold text on ivory uses `goldtext` (contrast), on dark grounds `gold2`.
- Repeated patterns become small components in `ui.jsx`, not `@apply` classes.
- Mobile first; layout switches at `lg` (1024px), header nav at the custom `nav` breakpoint (74rem).

## Brand rules

- Colours: Mahal Maroon `#6B1426`, Ivory `#F5F1EA`, Walnut Ink `#2A1E1A`, Zari Gold `#B08D57` (a thread, not a fill), accents Kesar `#C2431B`, Crocus `#8A5E9C`, Chinar Pine `#3D5240`. Category coding: Kesar = kesar, Dry fruits = gold, Kahwa = pine, Gifting = crocus.
- Cinzel is caps only, tracked wide; Cormorant for headlines and product names; Jost for body and buttons.
- Never lock the Kesar Mahal and Spoonup logos side by side; Spoonup appears only as "A Spoonup house".
- Don't stretch, recolour, rotate or crop the logo.

## Known stubs

- Payment: online only (Razorpay, currently TEST keys on the connected backend) when `/api/settings` has `razorpayEnabled` and a key. Otherwise checkout shows that online payment is temporarily unavailable and never sends `paymentMethod: counter`. Razorpay opens with the prepare response's `amountMinor` and `currency` (fallback `amount × 100`, INR); checkout stops before paying if the prepared currency or amount differs from the quote
- International orders (country not IN): US/GB/CA deliver to that country only; Rest of world (OTHER) delivers only to `settings.detectedCountry` (the ISO country the server detected and pinned in the token; the backend refuses any other with `DELIVERY_COUNTRY_MISMATCH`), shown fixed like US/GB/CA. A delivery-country picker (the list minus India and the countries switched on with their own prices) appears only as a fallback if settings lacks `detectedCountry`. A replaced token is only accepted for the token the request sent, so parallel first-visit requests cannot cause a spurious re-price. Phone is `+<calling code of the delivery country><number>` (prefix locked, server answers `PHONE_COUNTRY_MISMATCH` otherwise); postal code/state per country (US/CA need a state). No store credit or saved addresses (the backend's address book is India only) abroad, and no GST line. Coupons work abroad when the backend allows them (see Coupons)
- Shipping wording: the shop is described as shipping **worldwide** (banner, home, meta, FAQ, policy pages, prerender, llms.txt) for every visitor. Shipping is free in India and abroad (the fee text was removed; if the backend's `INTL_SHIPPING` gets a rate again, /shipping, the FAQ, page copy and `scripts/prerender.mjs` must say so). Scope India-only facts explicitly (GST, INR prices, India delivery time and return terms); no new timing, duty or customs promises.
- Static SEO visible prices stay INR. Product JSON-LD carries one `Offer` per pricing country, the same wherever it is crawled from: `GET /api/products/regional-prices` (backend; ignores the caller's country, purely informational, never used to sell) gives every product in INR plus its USD/GBP/CAD price per size for each ENABLED country and their delivery rules. `src/seo.js`: `offerRegions(countries)` = India first + each enabled US/GB/CA (Rest of world/OTHER gets no Offer: Google supports neither `eligibleRegion` nor `ineligibleRegion`, so it would read as a second USD price, and OTHER has no shipping rate); `productSchema(product, regions)` emits `offers: [Offer...]` (sized products stay a `ProductGroup` with per-size variants; merchant listings need `Offer`, not `AggregateOffer`), each with `priceCurrency`, numeric `price`, `eligibleRegion {"@type":"Country","name":"IN"}` and `shippingDetails` (India 0 INR; abroad the flat fee, or 0 when the unit price reaches `freeFrom`, the quote's rule); a foreign region where a size is not sold gets no Offer. `src/data.js` `adaptRegional` maps a row to the INR product + `regional[currency][sizeId ?? '']`. `scripts/prerender.mjs` (API base `PRERENDER_API_BASE`, default `https://spoonupfoods.com`; http or https) uses that endpoint, so every product gets a static page and sitemap entry wherever CI runs. **Fallback** (endpoint 404/unreachable): the old path, `/api/settings` + `/api/products` with that country token, India Offer only when the build was priced in INR, otherwise no prices/Offers and products not sold in that currency get no static page/sitemap entry that build. At runtime `Product.jsx` builds the same markup from `api.regionalPrices()` (fetched once per page load); until/unless it loads, an INR-priced product gets the India Offer and a foreign-priced one no Offer (never the visitor's currency). `npm run test:seo` validates the Offer shape and that every product page is in the sitemap. Google's guidance prefers one URL per currency; this site deliberately keeps one URL per product (no hreflang/country URLs)
- Footer newsletter box does nothing
- No order email/SMS exists in the backend, so no copy may promise one. Track lists only orders saved on this device (no lookup by order number yet, see `docs/BACKEND-REQUESTS.md` #5)
- Eat Now, plans, referrals and store credit are intentionally absent. Google sign-in runs when the backend reports `googleAuthEnabled`. `returnTo` is sent only for `https://kesarmahal.com` and `https://www.kesarmahal.com` (exact origin, no trailing slash); other origins omit it
- Products without an `imageUrl` show the jaali placeholder; descriptions come from the API
- No shipping fee anywhere. India: prices are GST-exclusive and GST comes from the quote. Abroad: prices are final (no GST). `totals.shippingFee` / `order.shippingFee` are still rendered when the server sends them (older orders, older backend); nothing is priced client-side
- Coupons (India and abroad): the checkout coupon card (`CouponCard.jsx`: code box, then one row per published coupon with its own Apply/Remove) lists `GET /api/coupons/public` -> `{coupons:[{code, description, discountType, discountValue, maxDiscountAmount, minOrderAmount, validTo}]}` in the caller's currency, pre-filtered by the server (abroad PERCENT only); when empty or unavailable (404 on an older backend) the card is just the code box, which also takes private codes. The quote's `coupon` `{code, discount, valid, reason, message}` is in the quote's currency and `totals.calculatedTotal` is before the discount; `couponCode` goes to prepare only while that says valid. A backend that refuses coupons abroad (`COUPON_NOT_AVAILABLE_ABROAD`) just drops the code with its message
- Coupon discount is not in the order payload; the confirmation page shows it only on the device that placed it (from `parentOrder.couponDiscount`/`payableTotal`, in the charged currency)
- Contact/policy pages still hold `[to confirm]` placeholders; `npm run check:launch` fails while any remain

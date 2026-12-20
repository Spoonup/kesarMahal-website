// Delivery countries for international orders, mirrored from the backend's server/countries.js (same ISO list, same
// postal rules) plus each country's international calling code. Dependency-free. The pricing country itself is never
// chosen here: the server decides it from the country token.

// CODE:Name:calling code. Countries sharing a code (+1, +44, +7 ...) carry the shared code; the full number is the same.
const RAW =
  'AD:Andorra:376|AE:United Arab Emirates:971|AF:Afghanistan:93|AG:Antigua & Barbuda:1|AI:Anguilla:1|AL:Albania:355|' +
  'AM:Armenia:374|AO:Angola:244|AR:Argentina:54|AS:American Samoa:1|AT:Austria:43|AU:Australia:61|AW:Aruba:297|' +
  'AX:Åland Islands:358|AZ:Azerbaijan:994|BA:Bosnia & Herzegovina:387|BB:Barbados:1|BD:Bangladesh:880|BE:Belgium:32|' +
  'BF:Burkina Faso:226|BG:Bulgaria:359|BH:Bahrain:973|BI:Burundi:257|BJ:Benin:229|BL:St. Barthélemy:590|BM:Bermuda:1|' +
  'BN:Brunei:673|BO:Bolivia:591|BQ:Caribbean Netherlands:599|BR:Brazil:55|BS:Bahamas:1|BT:Bhutan:975|BW:Botswana:267|' +
  'BY:Belarus:375|BZ:Belize:501|CA:Canada:1|CC:Cocos (Keeling) Islands:61|CD:Congo - Kinshasa:243|' +
  'CF:Central African Republic:236|CG:Congo - Brazzaville:242|CH:Switzerland:41|CI:Côte d’Ivoire:225|CK:Cook Islands:682|' +
  'CL:Chile:56|CM:Cameroon:237|CN:China:86|CO:Colombia:57|CR:Costa Rica:506|CU:Cuba:53|CV:Cape Verde:238|CW:Curaçao:599|' +
  'CX:Christmas Island:61|CY:Cyprus:357|CZ:Czechia:420|DE:Germany:49|DJ:Djibouti:253|DK:Denmark:45|DM:Dominica:1|' +
  'DO:Dominican Republic:1|DZ:Algeria:213|EC:Ecuador:593|EE:Estonia:372|EG:Egypt:20|EH:Western Sahara:212|ER:Eritrea:291|' +
  'ES:Spain:34|ET:Ethiopia:251|FI:Finland:358|FJ:Fiji:679|FK:Falkland Islands:500|FM:Micronesia:691|FO:Faroe Islands:298|' +
  'FR:France:33|GA:Gabon:241|GB:United Kingdom:44|GD:Grenada:1|GE:Georgia:995|GF:French Guiana:594|GG:Guernsey:44|' +
  'GH:Ghana:233|GI:Gibraltar:350|GL:Greenland:299|GM:Gambia:220|GN:Guinea:224|GP:Guadeloupe:590|GQ:Equatorial Guinea:240|' +
  'GR:Greece:30|GT:Guatemala:502|GU:Guam:1|GW:Guinea-Bissau:245|GY:Guyana:592|HK:Hong Kong SAR China:852|HN:Honduras:504|' +
  'HR:Croatia:385|HT:Haiti:509|HU:Hungary:36|ID:Indonesia:62|IE:Ireland:353|IL:Israel:972|IM:Isle of Man:44|IN:India:91|' +
  'IQ:Iraq:964|IR:Iran:98|IS:Iceland:354|IT:Italy:39|JE:Jersey:44|JM:Jamaica:1|JO:Jordan:962|JP:Japan:81|KE:Kenya:254|' +
  'KG:Kyrgyzstan:996|KH:Cambodia:855|KI:Kiribati:686|KM:Comoros:269|KN:St. Kitts & Nevis:1|KP:North Korea:850|' +
  'KR:South Korea:82|KW:Kuwait:965|KY:Cayman Islands:1|KZ:Kazakhstan:7|LA:Laos:856|LB:Lebanon:961|LC:St. Lucia:1|' +
  'LI:Liechtenstein:423|LK:Sri Lanka:94|LR:Liberia:231|LS:Lesotho:266|LT:Lithuania:370|LU:Luxembourg:352|LV:Latvia:371|' +
  'LY:Libya:218|MA:Morocco:212|MC:Monaco:377|MD:Moldova:373|ME:Montenegro:382|MF:St. Martin:590|MG:Madagascar:261|' +
  'MH:Marshall Islands:692|MK:North Macedonia:389|ML:Mali:223|MM:Myanmar (Burma):95|MN:Mongolia:976|MO:Macao SAR China:853|' +
  'MP:Northern Mariana Islands:1|MQ:Martinique:596|MR:Mauritania:222|MS:Montserrat:1|MT:Malta:356|MU:Mauritius:230|' +
  'MV:Maldives:960|MW:Malawi:265|MX:Mexico:52|MY:Malaysia:60|MZ:Mozambique:258|NA:Namibia:264|NC:New Caledonia:687|' +
  'NE:Niger:227|NF:Norfolk Island:672|NG:Nigeria:234|NI:Nicaragua:505|NL:Netherlands:31|NO:Norway:47|NP:Nepal:977|' +
  'NR:Nauru:674|NU:Niue:683|NZ:New Zealand:64|OM:Oman:968|PA:Panama:507|PE:Peru:51|PF:French Polynesia:689|' +
  'PG:Papua New Guinea:675|PH:Philippines:63|PK:Pakistan:92|PL:Poland:48|PM:St. Pierre & Miquelon:508|PN:Pitcairn Islands:64|' +
  'PR:Puerto Rico:1|PS:Palestinian Territories:970|PT:Portugal:351|PW:Palau:680|PY:Paraguay:595|QA:Qatar:974|RE:Réunion:262|' +
  'RO:Romania:40|RS:Serbia:381|RU:Russia:7|RW:Rwanda:250|SA:Saudi Arabia:966|SB:Solomon Islands:677|SC:Seychelles:248|' +
  'SD:Sudan:249|SE:Sweden:46|SG:Singapore:65|SH:St. Helena:290|SI:Slovenia:386|SJ:Svalbard & Jan Mayen:47|SK:Slovakia:421|' +
  'SL:Sierra Leone:232|SM:San Marino:378|SN:Senegal:221|SO:Somalia:252|SR:Suriname:597|SS:South Sudan:211|' +
  'ST:São Tomé & Príncipe:239|SV:El Salvador:503|SX:Sint Maarten:1|SY:Syria:963|SZ:Eswatini:268|TC:Turks & Caicos Islands:1|' +
  'TD:Chad:235|TG:Togo:228|TH:Thailand:66|TJ:Tajikistan:992|TK:Tokelau:690|TL:Timor-Leste:670|TM:Turkmenistan:993|' +
  'TN:Tunisia:216|TO:Tonga:676|TR:Türkiye:90|TT:Trinidad & Tobago:1|TV:Tuvalu:688|TW:Taiwan:886|TZ:Tanzania:255|' +
  'UA:Ukraine:380|UG:Uganda:256|US:United States:1|UY:Uruguay:598|UZ:Uzbekistan:998|VA:Vatican City:39|' +
  'VC:St. Vincent & Grenadines:1|VE:Venezuela:58|VG:British Virgin Islands:1|VI:U.S. Virgin Islands:1|VN:Vietnam:84|' +
  'VU:Vanuatu:678|WF:Wallis & Futuna:681|WS:Samoa:685|YE:Yemen:967|YT:Mayotte:262|ZA:South Africa:27|ZM:Zambia:260|' +
  'ZW:Zimbabwe:263';

export const COUNTRIES = RAW.split('|').map(row => { const [code, name, dial] = row.split(':'); return { code, name, dial }; });
const BY_CODE = new Map(COUNTRIES.map(c => [c.code, c]));
export const isCountryCode = code => BY_CODE.has(code);
export const countryName = code => BY_CODE.get(code)?.name || String(code || '');
export const dialCode = code => BY_CODE.get(code)?.dial || '';

// The pricing countries with their own prices; any other value from the server is Rest of world.
export const PRICED_COUNTRIES = ['US', 'GB', 'CA'];
// Countries a Rest-of-world order may ship to: never India, never a country that is switched on with its own prices.
export const otherDestinations = enabled => COUNTRIES.filter(c => c.code !== 'IN' && !enabled.includes(c.code));

// Same rules as the backend's normalizePostalCode: the canonical code, or null.
export const STATE_REQUIRED = ['US', 'CA'];
const US_ZIP = /^\d{5}(-\d{4})?$/;
const GB_POSTCODE = /^(GIR ?0AA|[A-PR-UWYZ]([0-9]{1,2}|[A-HK-Y][0-9]([0-9ABEHMNPRV-Y])?|[0-9][A-HJKPS-UW]) ?[0-9][ABD-HJLNP-UW-Z]{2})$/;
const CA_POSTAL = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z] ?\d[ABCEGHJ-NPRSTV-Z]\d$/;
const GENERIC_POSTAL = /^[A-Z0-9][A-Z0-9 -]{1,10}[A-Z0-9]$/;
export function normalizePostalCode(country, raw) {
  const v = String(raw ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!v) return null;
  if (country === 'US') return US_ZIP.test(v) ? v : null;
  if (country === 'GB') {
    if (!GB_POSTCODE.test(v)) return null;
    const flat = v.replace(' ', '');
    return `${flat.slice(0, -3)} ${flat.slice(-3)}`;
  }
  if (country === 'CA') {
    if (!CA_POSTAL.test(v)) return null;
    const flat = v.replace(' ', '');
    return `${flat.slice(0, 3)} ${flat.slice(3)}`;
  }
  return GENERIC_POSTAL.test(v) ? v : null;
}
export const postalLabel = c => ({ US: 'ZIP code', GB: 'Postcode', CA: 'Postal code' })[c] || 'Postal code';
export const stateLabel = c => ({ US: 'State', CA: 'Province' })[c] || 'State / region (optional)';

// Italy, San Marino and the Vatican keep the leading 0 of a landline in international format; elsewhere it is a trunk prefix.
const KEEPS_ZERO = ['IT', 'SM', 'VA'];
// What the shopper types after the locked calling code -> digits only. A pasted "+1 ..." / "001 ..." loses its code;
// a leading trunk 0 is dropped.
export function nationalDigits(country, raw) {
  const dial = dialCode(country);
  const s = String(raw ?? '').trim();
  let d = s.replace(/\D/g, '');
  if (s.startsWith('+') && d.startsWith(dial)) d = d.slice(dial.length);
  else if (s.startsWith('00') && d.slice(2).startsWith(dial)) d = d.slice(2 + dial.length);
  if (!KEEPS_ZERO.includes(country)) d = d.replace(/^0/, '');
  return d.slice(0, 15);
}
// `+<calling code><number>` as the backend's normalizeIntlPhone accepts it (8-15 digits, no leading 0), or null.
export function intlPhone(country, raw) {
  const dial = dialCode(country), d = nationalDigits(country, raw);
  if (!dial || d.length < 4) return null;
  const all = dial + d;
  return /^[1-9]\d{7,14}$/.test(all) ? `+${all}` : null;
}

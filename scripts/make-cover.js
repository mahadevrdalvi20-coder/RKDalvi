'use strict';
// Generates the default home-page cover image (a warm, furnished lounge) in public/img.
// The owner can replace it in Admin → Settings → Business → Home page cover photo.
const path = require('path');
const sharp = require('sharp');
const out = path.join(__dirname, '..', 'public', 'img');
const W = 2400, H = 1350;

const flutes = Array.from({ length: 60 }, (_, i) => {
  const x = i * 40;
  return `<rect x="${x}" y="0" width="34" height="1000" fill="url(#flute)"/><rect x="${x + 34}" y="0" width="6" height="1000" fill="#24140b" opacity=".55"/>`;
}).join('');
const floorBoards = Array.from({ length: 26 }, (_, i) => `<line x1="${i * 110 - 300}" y1="1000" x2="${i * 150 - 900}" y2="${H}" stroke="#1d1009" stroke-opacity=".35" stroke-width="3"/>`).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <linearGradient id="flute" x1="0" x2="1">
    <stop offset="0" stop-color="#5a341c"/><stop offset=".45" stop-color="#8a5530"/><stop offset=".7" stop-color="#734424"/><stop offset="1" stop-color="#4a2a16"/>
  </linearGradient>
  <linearGradient id="wallShade" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".25" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".35"/>
  </linearGradient>
  <radialGradient id="glowL" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>
  <radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".35"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b3f22"/><stop offset="1" stop-color="#2b170b"/></linearGradient>
  <linearGradient id="sofa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe2cc"/><stop offset="1" stop-color="#cbb593"/></linearGradient>
  <linearGradient id="sofaDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9c6a6"/><stop offset="1" stop-color="#a88f6c"/></linearGradient>
  <linearGradient id="teak" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3b2010"/><stop offset=".5" stop-color="#6e3e1d"/><stop offset="1" stop-color="#3b2010"/></linearGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2d29a"/><stop offset=".5" stop-color="#b8874b"/><stop offset="1" stop-color="#7a5326"/></linearGradient>
  <linearGradient id="rug" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a588"/><stop offset="1" stop-color="#8d7a5f"/></linearGradient>
  <linearGradient id="armchair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8c5a33"/><stop offset="1" stop-color="#5a3519"/></linearGradient>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
</defs>

<!-- fluted teak wall -->
<rect width="${W}" height="1000" fill="#4a2a16"/>
${flutes}
<rect width="${W}" height="1000" fill="url(#wallShade)"/>
<!-- cove light strip -->
<rect x="0" y="0" width="${W}" height="26" fill="#1a0e07"/>
<rect x="0" y="26" width="${W}" height="70" fill="url(#glowL)" opacity=".6"/>
<!-- wall lights -->
<ellipse cx="1240" cy="330" rx="260" ry="330" fill="url(#glowL)"/>
<ellipse cx="2180" cy="330" rx="230" ry="300" fill="url(#glowL)"/>
<rect x="1225" y="250" width="30" height="70" rx="6" fill="url(#brass)"/>
<rect x="2165" y="250" width="30" height="70" rx="6" fill="url(#brass)"/>
<!-- framed art -->
<rect x="1500" y="250" width="420" height="300" fill="#e8dcc6" stroke="url(#brass)" stroke-width="14"/>
<path d="M1530 520 C1620 380 1700 470 1760 400 S1880 360 1890 520 Z" fill="#b48a5c" opacity=".75"/>
<circle cx="1820" cy="330" r="34" fill="#c99a62" opacity=".8"/>

<!-- floor -->
<rect y="1000" width="${W}" height="${H - 1000}" fill="url(#floor)"/>
${floorBoards}
<rect x="0" y="996" width="${W}" height="10" fill="#1a0e07" opacity=".8"/>

<!-- rug -->
<path d="M820 1110 L2300 1110 L2400 1330 L700 1330 Z" fill="url(#rug)"/>
<path d="M860 1130 L2270 1130 L2360 1310 L750 1310 Z" fill="none" stroke="#e5d6bc" stroke-width="5" opacity=".6"/>

<!-- sofa shadow -->
<ellipse cx="1560" cy="1105" rx="760" ry="55" fill="#000" opacity=".55" filter="url(#shadow)"/>
<!-- sofa -->
<rect x="880" y="700" width="1360" height="250" rx="60" fill="url(#sofaDark)"/>
<rect x="830" y="820" width="1460" height="200" rx="55" fill="url(#sofa)"/>
<rect x="800" y="760" width="150" height="270" rx="60" fill="url(#sofaDark)"/>
<rect x="2170" y="760" width="150" height="270" rx="60" fill="url(#sofaDark)"/>
<line x1="1335" y1="830" x2="1335" y2="1010" stroke="#a88f6c" stroke-width="6" opacity=".7"/>
<line x1="1785" y1="830" x2="1785" y2="1010" stroke="#a88f6c" stroke-width="6" opacity=".7"/>
<rect x="960" y="1020" width="20" height="60" fill="url(#brass)"/><rect x="2140" y="1020" width="20" height="60" fill="url(#brass)"/>
<!-- cushions -->
<rect x="960" y="690" width="250" height="200" rx="40" fill="#6b3f22" transform="rotate(-6 1085 790)"/>
<rect x="1960" y="690" width="250" height="200" rx="40" fill="#b8874b" transform="rotate(6 2085 790)"/>
<rect x="1650" y="715" width="220" height="180" rx="38" fill="#f6efe2" transform="rotate(3 1760 805)"/>

<!-- coffee table -->
<ellipse cx="1560" cy="1235" rx="390" ry="30" fill="#000" opacity=".5" filter="url(#shadow)"/>
<ellipse cx="1560" cy="1120" rx="380" ry="70" fill="url(#teak)"/>
<rect x="1180" y="1120" width="760" height="60" fill="#3b2010"/>
<ellipse cx="1560" cy="1180" rx="380" ry="40" fill="#2a160a"/>
<ellipse cx="1560" cy="1112" rx="360" ry="58" fill="#7a4823" opacity=".55"/>
<!-- tray, vase, books -->
<rect x="1400" y="1060" width="170" height="26" rx="4" fill="#efe2cc"/><rect x="1410" y="1040" width="150" height="22" rx="4" fill="#6b3f22"/>
<path d="M1680 1090 C1660 1030 1700 1000 1700 960 L1730 960 C1730 1000 1770 1030 1750 1090 Z" fill="url(#brass)"/>
<path d="M1715 960 C1690 900 1660 880 1640 860 M1715 960 C1730 890 1760 870 1790 850 M1715 960 C1712 900 1718 860 1716 830" stroke="#4f6b3a" stroke-width="7" fill="none"/>

<!-- armchair (left) -->
<ellipse cx="520" cy="1170" rx="330" ry="45" fill="#000" opacity=".55" filter="url(#shadow)"/>
<path d="M260 760 Q260 660 360 660 L680 660 Q780 660 780 760 L780 1000 L260 1000 Z" fill="url(#armchair)"/>
<rect x="290" y="880" width="460" height="160" rx="40" fill="#9a6a40"/>
<rect x="220" y="800" width="110" height="250" rx="50" fill="#6e4322"/><rect x="710" y="800" width="110" height="250" rx="50" fill="#6e4322"/>
<rect x="270" y="1040" width="18" height="110" fill="#2a160a" transform="rotate(8 279 1095)"/><rect x="750" y="1040" width="18" height="110" fill="#2a160a" transform="rotate(-8 759 1095)"/>

<!-- floor lamp -->
<ellipse cx="190" cy="1200" rx="120" ry="22" fill="#000" opacity=".5" filter="url(#shadow)"/>
<rect x="182" y="520" width="16" height="680" fill="url(#brass)"/>
<ellipse cx="190" cy="1196" rx="70" ry="14" fill="url(#brass)"/>
<path d="M90 520 L290 520 L250 400 L130 400 Z" fill="#f3e3c4"/>
<ellipse cx="190" cy="560" rx="260" ry="200" fill="url(#pool)"/>

<!-- side table + plant (right) -->
<rect x="2290" y="930" width="110" height="200" rx="10" fill="url(#teak)"/>
<path d="M2310 930 C2300 860 2330 820 2345 760 C2360 820 2395 860 2385 930 Z" fill="#3f5a30"/>

<!-- overall warm light & vignette -->
<ellipse cx="1500" cy="600" rx="1300" ry="800" fill="url(#pool)" opacity=".5"/>
</svg>`;

(async () => {
  const base = await sharp(Buffer.from(svg)).png().toBuffer();
  // soft depth-of-field look: blend a blurred copy for a photographic feel
  const blurred = await sharp(base).blur(2.2).toBuffer();
  const vignette = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="v" cx=".6" cy=".45" r=".85"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#v)"/></svg>`);
  const img = sharp(blurred).composite([{ input: vignette }]).modulate({ saturation: 1.05 });
  const full = await img.jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  await sharp(full).toFile(path.join(out, 'cover-default.jpg'));
  await sharp(full).resize({ width: 1280 }).webp({ quality: 78 }).toFile(path.join(out, 'cover-default-md.webp'));
  console.log('cover written');
})();

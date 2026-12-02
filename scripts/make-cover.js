'use strict';
// Generates the default home-page cover: a luxury hotel lobby lounge, in perspective,
// with glowing arches, a ring chandelier, polished marble floor and statement furniture.
// The owner can replace it in Admin → Settings → Business → Home page cover photo.
const path = require('path');
const sharp = require('sharp');
const out = path.join(__dirname, '..', 'public', 'img');
const W = 2400, H = 1350;
const VP = { x: 1520, y: 560 }; // vanishing point
const BW = { x1: 920, x2: 2120, y1: 170, y2: 900 }; // back wall

// point on the line from the vanishing point through p, at a given y (or x)
const atY = (p, y) => VP.x + ((p.x - VP.x) * (y - VP.y)) / (p.y - VP.y);

// ---------- scene ----------
function scene() {
  const s = [];
  s.push(`<defs>
    <linearGradient id="ceil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b0f08"/><stop offset="1" stop-color="#3a2213"/></linearGradient>
    <linearGradient id="backWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b3720"/><stop offset="1" stop-color="#3b2212"/></linearGradient>
    <linearGradient id="leftWall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1e110a"/><stop offset="1" stop-color="#4a2b17"/></linearGradient>
    <linearGradient id="rightWall" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#1e110a"/><stop offset="1" stop-color="#4a2b17"/></linearGradient>
    <linearGradient id="marble" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c8263"/><stop offset=".35" stop-color="#c7b08f"/><stop offset="1" stop-color="#6f5a43"/></linearGradient>
    <linearGradient id="archGlow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2ad"/><stop offset=".6" stop-color="#e8a85c"/><stop offset="1" stop-color="#9a5d2c"/></linearGradient>
    <linearGradient id="niche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a170c"/><stop offset="1" stop-color="#4b2c18"/></linearGradient>
    <linearGradient id="flute" x1="0" x2="1"><stop offset="0" stop-color="#c47e3d"/><stop offset=".5" stop-color="#ffd59a"/><stop offset="1" stop-color="#b06c30"/></linearGradient>
    <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c8"/><stop offset=".4" stop-color="#d6a25a"/><stop offset="1" stop-color="#7a5023"/></linearGradient>
    <linearGradient id="velvet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6b55"/><stop offset=".55" stop-color="#1d4a3a"/><stop offset="1" stop-color="#0f2d23"/></linearGradient>
    <linearGradient id="velvetSeat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c8068"/><stop offset="1" stop-color="#1a4536"/></linearGradient>
    <linearGradient id="leather" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9814a"/><stop offset=".6" stop-color="#8e4f25"/><stop offset="1" stop-color="#5a2f14"/></linearGradient>
    <linearGradient id="tableTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf6ee"/><stop offset=".5" stop-color="#e6dccd"/><stop offset="1" stop-color="#c8b8a0"/></linearGradient>
    <radialGradient id="rug" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d8c3a2"/><stop offset=".55" stop-color="#b89670"/><stop offset=".56" stop-color="#7c4a28"/><stop offset=".62" stop-color="#7c4a28"/><stop offset=".63" stop-color="#c9ad86"/><stop offset="1" stop-color="#a7865f"/></radialGradient>
    <linearGradient id="pot" x1="0" x2="1"><stop offset="0" stop-color="#2a1a10"/><stop offset=".5" stop-color="#6a4426"/><stop offset="1" stop-color="#24150c"/></linearGradient>
    <filter id="sh" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
    <filter id="vein"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.018" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.27  0 0 0 0 0.2  0 0 0 -2.2 1.25"/></filter>
  </defs>`);

  // ceiling + coffers
  s.push(`<polygon points="0,0 ${W},0 ${BW.x2},${BW.y1} ${BW.x1},${BW.y1}" fill="url(#ceil)"/>`);
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    const y = BW.y1 * t;
    s.push(`<line x1="${atY({ x: BW.x1, y: BW.y1 }, y)}" y1="${y}" x2="${atY({ x: BW.x2, y: BW.y1 }, y)}" y2="${y}" stroke="#5a3a22" stroke-width="3" opacity=".7"/>`);
  }
  for (let i = 0; i <= 8; i++) {
    const x = BW.x1 + ((BW.x2 - BW.x1) * i) / 8;
    s.push(`<line x1="${x}" y1="${BW.y1}" x2="${atY({ x, y: BW.y1 }, 0)}" y2="0" stroke="#5a3a22" stroke-width="3" opacity=".6"/>`);
  }

  // side walls
  const lb = atY({ x: BW.x1, y: BW.y2 }, H); // left wall meets bottom
  const rb = atY({ x: BW.x2, y: BW.y2 }, H);
  s.push(`<polygon points="0,0 ${atY({ x: BW.x1, y: BW.y1 }, 0)},0 ${BW.x1},${BW.y1} ${BW.x1},${BW.y2} ${lb},${H} 0,${H}" fill="url(#leftWall)"/>`);
  s.push(`<polygon points="${atY({ x: BW.x2, y: BW.y1 }, 0)},0 ${W},0 ${W},${H} ${rb},${H} ${BW.x2},${BW.y2} ${BW.x2},${BW.y1}" fill="url(#rightWall)"/>`);
  // wood slats on the left wall
  for (let i = 0; i < 26; i++) {
    const x = BW.x1 - i * i * 1.45 - i * 8;
    if (x < -40) break;
    const yTop = VP.y + ((BW.y1 - VP.y) * (x - VP.x)) / (BW.x1 - VP.x);
    const yBot = VP.y + ((BW.y2 - VP.y) * (x - VP.x)) / (BW.x1 - VP.x);
    s.push(`<line x1="${x}" y1="${yTop}" x2="${x}" y2="${yBot}" stroke="${i % 2 ? '#6e4224' : '#2a170c'}" stroke-width="${3 + i * 0.5}" opacity=".85"/>`);
  }
  // right wall: tall gold-framed panel
  const rx1 = 2180, rx2 = 2330;
  const ry = (x, y) => VP.y + ((y - VP.y) * (x - VP.x)) / (BW.x2 - VP.x);
  s.push(`<polygon points="${rx1},${ry(rx1, 260)} ${rx2},${ry(rx2, 260)} ${rx2},${ry(rx2, 820)} ${rx1},${ry(rx1, 820)}" fill="#24150c" stroke="url(#brass)" stroke-width="8"/>`);

  // back wall
  s.push(`<rect x="${BW.x1}" y="${BW.y1}" width="${BW.x2 - BW.x1}" height="${BW.y2 - BW.y1}" fill="url(#backWall)"/>`);
  // arches
  const arches = [1120, 1520, 1920];
  arches.forEach((cx, i) => {
    const w = i === 1 ? 300 : 250, top = i === 1 ? 260 : 320, bottom = BW.y2;
    const r = w / 2;
    const d = `M${cx - r},${bottom} L${cx - r},${top + r} A${r},${r} 0 0 1 ${cx + r},${top + r} L${cx + r},${bottom} Z`;
    s.push(`<path d="${d}" fill="none" stroke="url(#brass)" stroke-width="10"/>`);
    if (i === 1) {
      s.push(`<path d="${d}" fill="url(#archGlow)"/>`);
      for (let k = 0; k < 10; k++) s.push(`<rect x="${cx - r + 8 + k * 29}" y="${top + 20}" width="22" height="${bottom - top - 20}" fill="url(#flute)" opacity=".55" clip-path="url(#c${i})"/>`);
      s.push(`<clipPath id="c${i}"><path d="${d}"/></clipPath>`);
    } else {
      s.push(`<path d="${d}" fill="url(#niche)"/>`);
      // sculptural vase with dried pampas
      const vy = bottom - 60;
      s.push(`<path d="M${cx - 50},${vy} C${cx - 75},${vy - 90} ${cx - 35},${vy - 150} ${cx - 18},${vy - 190} L${cx + 18},${vy - 190} C${cx + 35},${vy - 150} ${cx + 75},${vy - 90} ${cx + 50},${vy} Z" fill="url(#pot)"/>`);
      for (let k = 0; k < 9; k++) {
        const a = -70 + k * 17;
        const len = 170 + (k % 3) * 40;
        const ex = cx + Math.sin((a * Math.PI) / 180) * len;
        const ey = vy - 190 - Math.cos((a * Math.PI) / 180) * len;
        s.push(`<path d="M${cx},${vy - 185} Q${(cx + ex) / 2},${ey + 40} ${ex},${ey}" stroke="#d9b98a" stroke-width="4" fill="none" opacity=".8"/>`);
        s.push(`<ellipse cx="${ex}" cy="${ey}" rx="16" ry="34" fill="#e9d3ae" opacity=".7" transform="rotate(${a} ${ex} ${ey})"/>`);
      }
      s.push(`<rect x="${cx - r + 14}" y="${bottom - 60}" width="${w - 28}" height="60" fill="#2a170c"/>`);
    }
  });
  // skirting + cove line
  s.push(`<rect x="${BW.x1}" y="${BW.y1}" width="${BW.x2 - BW.x1}" height="14" fill="#1a0e07"/>`);

  // marble floor
  s.push(`<polygon points="${BW.x1},${BW.y2} ${BW.x2},${BW.y2} ${rb},${H} ${lb},${H}" fill="url(#marble)"/>`);
  s.push(`<rect x="0" y="${BW.y2}" width="${W}" height="${H - BW.y2}" fill="url(#marble)" clip-path="url(#floorClip)"/>`);
  s.push(`<clipPath id="floorClip"><polygon points="${BW.x1},${BW.y2} ${BW.x2},${BW.y2} ${rb},${H} ${lb},${H}"/></clipPath>`);
  s.push(`<rect x="0" y="${BW.y2}" width="${W}" height="${H - BW.y2}" filter="url(#vein)" opacity=".8" clip-path="url(#floorClip)"/>`);
  // tile grid in perspective
  for (let i = -14; i <= 14; i++) {
    const x = BW.x1 + ((BW.x2 - BW.x1) * (i + 7)) / 14;
    s.push(`<line x1="${x}" y1="${BW.y2}" x2="${atY({ x, y: BW.y2 }, H)}" y2="${H}" stroke="#7a6550" stroke-width="2" opacity=".45" clip-path="url(#floorClip)"/>`);
  }
  for (let k = 1; k < 9; k++) {
    const y = BW.y2 + (H - BW.y2) * Math.pow(k / 9, 1.8);
    s.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#7a6550" stroke-width="2" opacity=".4" clip-path="url(#floorClip)"/>`);
  }

  // round rug
  s.push(`<ellipse cx="1600" cy="1170" rx="760" ry="150" fill="url(#rug)"/>`);

  // lounge chair (left) — leather with brass legs
  const chair = (cx, cy, flip) => {
    const f = flip ? -1 : 1;
    return `<g transform="translate(${cx} ${cy}) scale(${f} 1)">
      <ellipse cx="0" cy="120" rx="190" ry="26" fill="#000" opacity=".45" filter="url(#sh)"/>
      <line x1="-120" y1="40" x2="-140" y2="120" stroke="url(#brass)" stroke-width="10"/><line x1="120" y1="40" x2="140" y2="120" stroke="url(#brass)" stroke-width="10"/>
      <path d="M-170,-150 C-180,-220 -60,-250 30,-230 C120,-210 180,-160 170,-60 L170,40 L-170,40 Z" fill="url(#leather)"/>
      <path d="M-150,-30 Q0,-70 150,-30 L160,50 Q0,80 -160,50 Z" fill="#b06a37"/>
      <path d="M-170,-150 C-200,-60 -190,20 -165,45" stroke="#5a2f14" stroke-width="18" fill="none" stroke-linecap="round"/>
      <path d="M-120,-190 C-40,-215 60,-205 130,-160" stroke="#e3a46c" stroke-width="6" fill="none" opacity=".5"/>
    </g>`;
  };
  s.push(chair(1010, 1000, false));

  // curved emerald velvet sofa
  s.push(`<ellipse cx="1720" cy="1105" rx="560" ry="48" fill="#000" opacity=".55" filter="url(#sh)"/>`);
  s.push(`<path d="M1200,1000 C1260,860 2180,860 2240,1000 L2240,1040 C2160,940 1280,940 1200,1040 Z" fill="url(#velvet)"/>`); // back
  s.push(`<path d="M1185,1010 C1300,930 2140,930 2255,1010 L2245,1080 C2120,1020 1320,1020 1195,1080 Z" fill="url(#velvetSeat)"/>`); // seat
  s.push(`<path d="M1195,1080 C1320,1020 2120,1020 2245,1080 L2240,1110 C2120,1055 1320,1055 1200,1110 Z" fill="#123a2d"/>`); // front
  for (let k = 0; k < 7; k++) {
    const x = 1300 + k * 140;
    s.push(`<path d="M${x},${955 - Math.sin((k / 6) * Math.PI) * 40} l0,55" stroke="#123a2d" stroke-width="5" opacity=".6"/>`); // channel tufting
  }
  s.push(`<path d="M1230,975 C1330,880 2110,880 2210,975" stroke="#5fa58a" stroke-width="6" fill="none" opacity=".45"/>`); // velvet sheen
  // cushions
  s.push(`<rect x="1380" y="905" width="150" height="120" rx="30" fill="#c98a4a" transform="rotate(-10 1455 965)"/>`);
  s.push(`<rect x="1910" y="905" width="150" height="120" rx="30" fill="#e8d7b8" transform="rotate(9 1985 965)"/>`);

  // round marble coffee table with brass base
  s.push(`<ellipse cx="1610" cy="1262" rx="300" ry="30" fill="#000" opacity=".5" filter="url(#sh)"/>`);
  s.push(`<path d="M1520,1180 L1490,1258 L1730,1258 L1700,1180 Z" fill="url(#brass)"/>`);
  s.push(`<ellipse cx="1610" cy="1180" rx="270" ry="48" fill="#a89377"/>`);
  s.push(`<ellipse cx="1610" cy="1170" rx="270" ry="48" fill="url(#tableTop)"/>`);
  s.push(`<path d="M1400,1160 C1480,1150 1520,1185 1610,1170 S1760,1150 1820,1175" stroke="#b5a48d" stroke-width="2" fill="none" opacity=".7"/>`);
  // décor on table: books + brass bowl + small vase
  s.push(`<rect x="1470" y="1140" width="140" height="18" rx="3" fill="#1d4a3a"/><rect x="1480" y="1124" width="120" height="18" rx="3" fill="#c98a4a"/>`);
  s.push(`<path d="M1660,1150 C1660,1185 1760,1185 1760,1150 Z" fill="url(#brass)"/>`);
  s.push(`<path d="M1650,1140 C1640,1110 1660,1090 1662,1060 L1676,1060 C1678,1090 1698,1110 1688,1140 Z" fill="#f3ece0"/>`);
  s.push(`<path d="M1669,1060 C1650,1010 1630,1000 1612,985 M1669,1060 C1680,1010 1700,995 1722,982" stroke="#4f7a52" stroke-width="5" fill="none"/>`);

  // side table + lamp right of sofa
  s.push(`<ellipse cx="2330" cy="1140" rx="90" ry="16" fill="#000" opacity=".5" filter="url(#sh)"/>`);
  s.push(`<rect x="2280" y="1000" width="100" height="140" fill="url(#pot)"/><ellipse cx="2330" cy="1000" rx="60" ry="12" fill="#7a4a26"/>`);
  s.push(`<rect x="2322" y="890" width="16" height="110" fill="url(#brass)"/><path d="M2265,890 L2395,890 L2368,815 L2292,815 Z" fill="#fbe7c4"/>`);

  // big plant in front-left corner (depth)
  s.push(`<g opacity=".95"><path d="M120,1350 L170,1180 L300,1180 L350,1350 Z" fill="url(#pot)"/>`);
  for (let k = 0; k < 12; k++) {
    const a = -80 + k * 14;
    const len = 260 + (k % 4) * 60;
    const ex = 235 + Math.sin((a * Math.PI) / 180) * len;
    const ey = 1180 - Math.cos((a * Math.PI) / 180) * len;
    s.push(`<path d="M235,1185 Q${(235 + ex) / 2 - 20},${ey + 60} ${ex},${ey}" stroke="#2f5a34" stroke-width="10" fill="none" stroke-linecap="round"/>`);
    s.push(`<ellipse cx="${ex}" cy="${ey}" rx="26" ry="70" fill="${k % 2 ? '#3d7344' : '#2a5530'}" transform="rotate(${a} ${ex} ${ey})"/>`);
  }
  s.push('</g>');

  // ring chandelier
  s.push(`<line x1="1520" y1="0" x2="1520" y2="210" stroke="url(#brass)" stroke-width="4"/>`);
  for (const [ry_, rx_, w_] of [[250, 300, 14], [300, 220, 12], [345, 140, 10]]) {
    s.push(`<ellipse cx="1520" cy="${ry_}" rx="${rx_}" ry="${rx_ * 0.18}" fill="none" stroke="url(#brass)" stroke-width="${w_}"/>`);
    s.push(`<line x1="1520" y1="210" x2="${1520 - rx_}" y2="${ry_}" stroke="#b8874b" stroke-width="2" opacity=".6"/><line x1="1520" y1="210" x2="${1520 + rx_}" y2="${ry_}" stroke="#b8874b" stroke-width="2" opacity=".6"/>`);
  }
  // wall sconces on back wall between arches
  for (const x of [1320, 1720]) s.push(`<rect x="${x - 10}" y="430" width="20" height="70" rx="6" fill="url(#brass)"/><path d="M${x - 26},430 L${x + 26},430 L${x + 16},400 L${x - 16},400 Z" fill="#fff1d2"/>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s.join('\n')}</svg>`;
}

// ---------- light layer (blurred and screened on top) ----------
function glow() {
  const g = [];
  g.push(`<rect width="${W}" height="${H}" fill="#000"/>`);
  g.push(`<ellipse cx="1520" cy="600" rx="170" ry="300" fill="#ffb865" opacity=".45"/>`); // centre arch
  for (const [ry_, rx_] of [[250, 300], [300, 220], [345, 140]]) g.push(`<ellipse cx="1520" cy="${ry_}" rx="${rx_}" ry="${rx_ * 0.18}" fill="none" stroke="#ffe0a8" stroke-width="18"/>`);
  g.push(`<ellipse cx="1520" cy="290" rx="380" ry="120" fill="#ff9c42" opacity=".28"/>`);
  for (const x of [1320, 1720]) g.push(`<ellipse cx="${x}" cy="420" rx="60" ry="110" fill="#ffd08a" opacity=".9"/>`);
  g.push(`<ellipse cx="2330" cy="850" rx="120" ry="90" fill="#ffd08a" opacity=".9"/>`);
  g.push(`<rect x="${BW.x1}" y="${BW.y1 + 10}" width="${BW.x2 - BW.x1}" height="18" fill="#ffc576" opacity=".9"/>`); // cove
  // floor reflections
  g.push(`<ellipse cx="1520" cy="930" rx="110" ry="40" fill="#ffb865" opacity=".45"/>`);
  g.push(`<ellipse cx="1610" cy="1250" rx="700" ry="90" fill="#ff9c42" opacity=".14"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${g.join('')}</svg>`;
}

(async () => {
  const base = await sharp(Buffer.from(scene())).png().toBuffer();
  const light = await sharp(Buffer.from(glow())).blur(60).png().toBuffer();
  const lightTight = await sharp(Buffer.from(glow())).blur(12).modulate({ brightness: 0.6 }).png().toBuffer();
  const vignette = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="v" cx=".62" cy=".48" r=".8"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#v)"/></svg>`
  );
  const composed = await sharp(base)
    .blur(0.8)
    .composite([
      { input: light, blend: 'screen' },
      { input: lightTight, blend: 'screen' },
      { input: vignette },
    ])
    .png()
    .toBuffer();
  const graded = sharp(composed).modulate({ saturation: 1.08, brightness: 1.02 }).linear(1.05, -6);
  const full = await graded.jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  await sharp(full).toFile(path.join(out, 'cover-default.jpg'));
  await sharp(full).resize({ width: 1280 }).webp({ quality: 80 }).toFile(path.join(out, 'cover-default-md.webp'));
  console.log('cover written');
})();

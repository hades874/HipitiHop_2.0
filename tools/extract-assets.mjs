// Rebuilds the lost pics/ folder from the five README screenshots in tools/source, and draws the newer sprites.
// Usage: npm run assets
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import * as S from './sprites.mjs';
import { sheets } from './dragon-sprites.mjs';
import { sheets as bossSheets } from './boss-sprites.mjs';
import { run } from './freddy-run.mjs';

const src = (f) => fileURLToPath(new URL(`./source/${f}`, import.meta.url));
const out = (f) => fileURLToPath(new URL(`../public/assets/${f}`, import.meta.url));

async function load(file, box) {
  let img = sharp(src(file)).removeAlpha();
  if (box) img = img.extract(box);
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const get = (x, y) => { const i = (y * w + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
  const set = (x, y, c) => { const i = (y * w + x) * 3; for (let k = 0; k < 3; k++) data[i + k] = Math.round(c[k]); };
  /** Refill x0..x1 (exclusive) on each row by blending from clean column a to clean column b. */
  const blend = (x0, x1, y0, y1, a, b) => {
    for (let y = y0; y < y1; y++) {
      const ca = get(a, y), cb = get(b, y);
      for (let x = x0; x < x1; x++) { const t = (x - x0 + 1) / (x1 - x0 + 1); set(x, y, ca.map((v, k) => v + (cb[k] - v) * t)); }
    }
  };
  /** Refill a block by repeating a clean row downwards. */
  const fromRow = (x0, x1, y0, y1, row) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, get(x, row)); };
  const fill = (x0, x1, y0, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, c); };
  const image = () => sharp(data, { raw: { width: w, height: h, channels: 3 } });
  return { w, h, get, set, blend, fromRow, fill, image };
}

function spriteImage(rows, palette, scale) {
  const w = rows[0].length, h = rows.length, buf = Buffer.alloc(w * h * 4);
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === '.') return;
    const hex = palette[c];
    if (!hex) throw new Error(`no colour for "${c}"`);
    buf.set([1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16)).concat(255), (y * w + x) * 4);
  }));
  return sharp(buf, { raw: { width: w, height: h, channels: 4 } }).resize({ width: w * scale, kernel: 'nearest' });
}
const sprite = (rows, palette, file) => spriteImage(rows, palette, 4).png({ palette: true }).toFile(out(file));

async function background() {
  const b = await load('gameplay.png', { left: 2, top: 38, width: 1595, height: 892 });
  const get = b.get;

  // Score text and its apple
  b.blend(82, 168, 76, 112, 80, 170);
  b.blend(218, 250, 76, 110, 216, 252);

  // Row of three apples, over a wall panel
  b.blend(622, 680, 270, 314, 619, 619);
  b.fromRow(680, 688, 272, 294, 266);
  b.blend(688, 736, 270, 314, 740, 740);
  b.blend(680, 688, 294, 314, 740, 740);

  // Freddy, keeping the hose his foot touches
  b.blend(108, 190, 440, 503, 106, 192);
  b.blend(122, 190, 503, 508, 192, 192);
  b.blend(125, 190, 508, 523, 192, 192);

  // Spike barrier over the big tank: wall, then post, hose, cylinder and funnel on top
  const steel = get(1200, 408), light = get(1171, 420), cap = get(1131 + 6, 402);
  b.blend(1145, 1382, 354, 400, 1384, 1384);
  b.fromRow(1133, 1146, 354, 400, 350);
  b.fromRow(1242, 1263, 354, 400, 350);
  for (let y = 361; y < 400; y++) {
    const inset = y < 363 ? 3 : y < 365 ? 1 : 0;
    for (let x = 1160 + inset; x < 1215 - inset; x++) b.set(x, y, get(x, 406));
  }
  b.fill(1167, 1176, 361, 378, steel);
  b.fill(1177, 1198, 354, 362, cap);
  for (let y = 384; y < 408; y++) {
    const t = Math.max(0, (y - 393) / 14), l = Math.round(1218 + t * 11), r = Math.round(1253 - t * 10);
    b.fill(l, r, y, y + 1, steel);
    if (y > 387) b.fill(l + 5, l + 8, y, y + 1, light);
  }
  // Row of four apples in front of the same tank
  b.fromRow(1186, 1216, 423, 452, 418);
  b.blend(1186, 1207, 452, 458, 1182, 1182);
  b.blend(1207, 1215, 452, 458, 1182, 1182);
  b.blend(1215, 1229, 423, 458, 1336, 1336);
  b.fromRow(1229, 1244, 414, 458, 411);
  b.blend(1222, 1229, 414, 424, 1336, 1336);
  b.fromRow(1244, 1254, 414, 458, 411);
  b.blend(1254, 1334, 420, 464, 1336, 1336);
  b.blend(1186, 1266, 458, 464, 1180, 1180);

  // Good scientist, in front of the desk
  b.blend(1415, 1433, 698, 714, 1412, 1412);
  b.fromRow(1432, 1441, 698, 714, 694);
  b.blend(1441, 1472, 698, 714, 1443, 1443);
  for (let y = 700; y < 714; y++) for (let x = 1441; x < 1480; x++) b.set(x, y, x < 1470 ? get(1412, y) : get(1492 + (x - 1470), y));
  b.blend(1418, 1482, 713, 830, 1484, 1484);

  // Evil scientist, in front of the computer tower (which is symmetrical, so mirror its visible half)
  b.fromRow(1549, 1580, 700, 714, 698);
  b.blend(1574, 1581, 618, 714, 1573, 1573);
  for (let y = 618; y < 714; y++) for (let x = 1577; x < 1595; x++) b.set(x, y, get(1561 + (1594 - x), y));
  b.blend(1546, 1595, 713, 830, 1543, 1543);

  // Seam: tidy the window-edge columns, then give the desk door its left edge back (copied from the other desk)
  for (let y = 0; y < b.h; y++) {
    b.set(b.w - 1, y, get(b.w - 3, y));
    b.set(b.w - 2, y, get(b.w - 3, y));
    if (y < 618 || y > 712) { b.set(0, y, get(3, y)); b.set(1, y, get(3, y)); b.set(2, y, get(3, y)); }
  }
  for (let y = 768; y < 830; y++) for (let x = 0; x < 6; x++) b.set(x, y, get(673 + x, y));

  await b.image().webp({ lossless: true }).toFile(out('bg/lab.webp'));
}

async function menus() {
  await sharp(src('mainmenu.png')).removeAlpha().webp({ quality: 92 }).toFile(out('menu/mainMenu.webp'));
  await sharp(src('story.png')).removeAlpha().webp({ quality: 92 }).toFile(out('menu/story.webp'));
  // Characters page, with its smooth spikes replaced by the pixel-art ones
  const cast = await load('characters.png', { left: 5, top: 5, width: 1998, height: 1132 });
  for (const [y0, y1] of [[312, 396], [446, 528], [576, 706]]) cast.blend(1468, 1902, y0, y1, 1462, 1908);
  const pins = await Promise.all([['pinUp', 322], ['pinDown', 455], ['pinS', 588]].map(async ([n, top]) => ({
    input: await spriteImage(S.pins[n], S.pinPalette, 6).png().toBuffer(), left: 1476, top,
  })));
  const page = await cast.image().composite(pins).png().toBuffer();
  await sharp(page).resize(1280, 720, { fit: 'fill' }).webp({ quality: 92 }).toFile(out('menu/characters.webp'));

  const board = await load('scoreboard.png');
  for (const y of [152, 267, 382, 497, 612]) {
    board.blend(350, 480, y + 8, y + 58, 345, 485);
    board.blend(785, 881, y + 8, y + 58, 780, 780);
  }
  await board.image().webp({ quality: 92 }).toFile(out('menu/scoreBoard.webp'));

  // The story screen without its text becomes the card behind every lost screen
  const card = await load('story.png');
  card.fill(172, 1112, 102, 632, [255, 255, 255]);
  await card.image().webp({ quality: 92 }).toFile(out('menu/card.webp'));
}

for (const dir of ['dragon', 'effects', 'boss', 'slime']) mkdirSync(out(dir), { recursive: true });
await Promise.all([
  background(), menus(),
  ...Object.entries(S.freddy).map(([n, rows]) => sprite(rows, S.freddyPalette, `characters/${n}.png`)),
  ...Object.entries(run).map(([n, rows]) => sprite(rows, S.freddyPalette, `characters/${n}.png`)),
  sprite(S.apple, S.applePalette, 'apple.png'),
  sprite(S.evil, S.evilPalette, 'characters/evilscientistnet.png'),
  sprite(S.good, S.goodPalette, 'characters/goodscientist.png'),
  ...[...sheets, ...bossSheets].flatMap(([dir, set, palette]) => Object.entries(set).map(([n, rows]) => sprite(rows, palette, `${dir}/${n}.png`))),
  ...Object.entries(S.pins).map(([n, rows]) => sprite(rows, S.pinPalette, `obs/${n}.png`)),
]);
console.log('assets written to public/assets');

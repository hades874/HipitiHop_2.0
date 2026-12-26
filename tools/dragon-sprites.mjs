// The dragon, missiles and the Good Scientist's flask. Shapes are drawn onto the same kind of pixel grid as sprites.mjs:
// one character = one pixel, few colours, dark outline, light from the top.
import * as S from './sprites.mjs';

export class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.a = Array.from({ length: h }, () => Array(w).fill('.')); }
  at(x, y) { return this.a[y]?.[x] ?? '.'; }
  set(x, y, c) { if (this.a[y] && x >= 0 && x < this.w) this.a[y][x] = c; return this; }
  /** Fill a polygon; with `only`, recolour just the pixels already painted in those colours. */
  poly(pts, c, only) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      let inside = false; const px = x + 0.5, py = y + 0.5;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside && (!only || only.includes(this.at(x, y)))) this.set(x, y, c);
    }
    return this;
  }
  oval(cx, cy, rx, ry, c, only) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1 && (!only || only.includes(this.at(x, y)))) this.set(x, y, c);
    return this;
  }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
    return this;
  }
  /** Copy a grid of rows on top. */
  put(rows, dx, dy) { rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') this.set(x + dx, y + dy, c); })); return this; }
  outline(c = '#') {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (this.at(x, y) === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !['.', c].includes(this.at(x + i, y + j)))) add.push([x, y]);
    add.forEach(([x, y]) => this.set(x, y, c));
    return this;
  }
  rows() { return this.a.map((r) => r.join('')); }
}

// ---------------------------------------------------------------- Mr. Cuddles, in Freddy's own colours
const dragonPalette = {
  ...S.freddyPalette, Y: '#fbe7a6', y: '#dba85a', o: '#a8682e', e: '#1f1c30', L: '#c6e86a',
};
function dragonHead(open) {
  const g = new Grid(56, 42);
  // horns, swept back
  g.poly([[21, 14], [15, 6], [3, 2], [9, 9], [15, 17]], 'Y').poly([[19, 15], [13, 9], [4, 3], [9, 9], [15, 17]], 'y');
  // cheek frill
  g.poly([[15, 20], [5, 18], [10, 23], [4, 27], [11, 28], [8, 34], [18, 31]], 'O').poly([[15, 24], [10, 24], [5, 27], [11, 28], [8, 34], [18, 31]], 'R');
  // lower jaw, dropped when open
  const j = open ? 5 : 0;
  g.poly([[17, 27], [30, 28], [47, 28 + j], [48, 31 + j], [43, 34 + j], [28, 34 + j / 2], [18, 33]], 'Y');
  g.poly([[17, 30], [30, 32], [48, 31 + j], [43, 34 + j], [28, 34 + j / 2], [18, 33]], 'y');
  if (open) g.poly([[27, 27], [46, 28], [45, 33], [30, 31]], 'P').poly([[31, 30], [43, 31], [42, 33], [33, 32]], 'O');
  // skull and snout
  g.poly([[13, 18], [17, 12], [24, 9], [31, 11], [35, 16], [43, 17], [47, 14], [51, 16], [53, 21], [52, 26], [47, 28], [28, 28], [20, 31], [14, 28]], 'g');
  g.poly([[13, 24], [22, 25], [34, 24], [53, 23], [52, 26], [47, 28], [28, 28], [20, 31], [14, 28]], 'G', 'g');
  g.poly([[17, 13], [24, 9], [31, 11], [33, 14], [24, 12], [18, 16]], 'B', 'g').poly([[36, 17], [43, 17], [47, 14], [51, 16], [51, 18], [44, 19]], 'B', 'g');
  g.oval(19, 26, 3.6, 3.6, 'B', 'gG').oval(19, 26, 1.8, 1.8, 'g');
  g.line(48, 17, 49, 17, 'D').line(48, 18, 49, 18, 'D'); // nostril
  // mouth line and teeth
  g.line(27, 28, 50, 27, '#');
  for (const x of [33, 39, 45]) g.set(x, 28, 'W').set(x + 1, 28, 'W').set(x, 29, 'W');
  // eye: Freddy's white half-lidded stare
  g.poly([[25, 16], [34, 16], [34, 20], [26, 20]], 'D');
  g.poly([[26, 18], [34, 18], [33, 21], [27, 21]], 'W').set(31, 18, 'e').set(32, 18, 'e').set(31, 19, 'e').set(32, 19, 'e');
  g.line(24, 16, 35, 17, '#').line(26, 21, 33, 21, 'D');
  return g.outline().rows();
}
function dragonBody(k, spike = true) { // k = size, 1 at the neck, smaller towards the tail
  const g = new Grid(28, 34), cx = 14, cy = 20, rx = 11 * k, ry = 10 * k;
  if (spike) g.poly([[cx - 6 * k, cy - ry + 3], [cx - 4 * k, cy - ry - 7 * k], [cx + 5 * k, cy - ry + 3]], 'R').poly([[cx - 4 * k, cy - ry + 3], [cx - 3.4 * k, cy - ry - 5 * k], [cx + 1 * k, cy - ry + 3]], 'O');
  g.oval(cx, cy, rx, ry, 'g');
  g.oval(cx, cy - ry * 0.35, rx * 0.72, ry * 0.45, 'B', 'g').oval(cx, cy - ry * 0.12, rx * 0.8, ry * 0.45, 'g', 'B');
  g.poly([[cx - rx, cy + ry * 0.2], [cx + rx, cy + ry * 0.2], [cx + rx, cy + ry], [cx - rx, cy + ry]], 'G', 'g');
  g.poly([[cx - rx, cy + ry * 0.48], [cx + rx, cy + ry * 0.48], [cx + rx, cy + ry], [cx - rx, cy + ry]], 'Y', 'gG');
  g.poly([[cx - rx, cy + ry * 0.76], [cx + rx, cy + ry * 0.76], [cx + rx, cy + ry], [cx - rx, cy + ry]], 'y', 'Y');
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.at(x, y) !== '.' && 'gGB'.includes(g.at(x, y)) && ((x + 0.5 - cx + 3 * k) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 > 1) g.set(x, y, 'D');
  return g.outline().rows();
}
function dragonTail() {
  const g = new Grid(30, 26);
  g.poly([[29, 9], [18, 10], [10, 12], [10, 15], [18, 18], [29, 19]], 'g').poly([[29, 15], [18, 15], [10, 14], [10, 15], [18, 18], [29, 19]], 'G');
  g.poly([[13, 13], [8, 4], [1, 2], [5, 9], [1, 13], [5, 17], [1, 24], [8, 22]], 'R').poly([[13, 13], [8, 4], [1, 2], [5, 9], [4, 12]], 'O', 'R');
  return g.outline().rows();
}
function fire(f) { // breath, starting at the mouth on the left
  const g = new Grid(66, 32), len = [50, 62, 56][f], w = [0, 1, -1][f];
  const cone = (l, h, c) => g.poly([[1, 15], [l * 0.3, 15 - h * 0.7], [l * 0.52, 14 - h + w], [l * 0.62, 15 - h * 0.62], [l * 0.84, 15 - h * 0.78 - w], [l * 0.78, 15 - h * 0.25], [l, 16 + w], [l * 0.8, 17 + h * 0.3], [l * 0.88, 17 + h * 0.8 + w], [l * 0.62, 17 + h * 0.62], [l * 0.5, 17 + h - w], [l * 0.3, 17 + h * 0.65], [1, 18]], c);
  cone(len, 13, 'r'); cone(len * 0.86, 10, 'o'); cone(len * 0.68, 7, 'y'); cone(len * 0.44, 4, 'w');
  return g.rows();
}
const dragon = {
  head: dragonHead(false), headOpen: dragonHead(true),
  body1: dragonBody(1), body2: dragonBody(0.86), body3: dragonBody(0.7), body4: dragonBody(0.54), tail: dragonTail(),
};

// ---------------------------------------------------------------- missiles
const firePalette = { r: '#e8431f', o: '#ff8a1e', y: '#ffd23e', w: '#fff8d0', '#': '#7a1c18' };
const fires = { fire1: fire(0), fire2: fire(1), fire3: fire(2) };
const missilePalette = {
  '#': '#1f1c30', R: '#e23a3a', O: '#ff8a78', P: '#981c38', W: '#ffffff', a: '#d3d6e0', b: '#9a9db4', c: '#646880', K: '#3a3c50',
  r: '#e8431f', o: '#ff8a1e', y: '#ffd23e', w: '#fff8d0',
};
function missile(f) {
  const g = new Grid(56, 25), m = 12;
  // flame behind, pointing right
  const l = [21, 26, 18][f];
  const flame = (l, h, c) => g.poly([[29, m - h * 0.7], [30 + l * 0.28, m - h], [30 + l * 0.36, m - h * 0.55], [30 + l * 0.66, m - h * 0.6], [30 + l * 0.6, m - h * 0.2], [30 + l, m + 0.5], [30 + l * 0.6, m + 1 + h * 0.25], [30 + l * 0.7, m + 1 + h * 0.7], [30 + l * 0.36, m + 1 + h * 0.55], [30 + l * 0.26, m + 1 + h], [29, m + 1 + h * 0.7]], c);
  flame(l, 10, 'r'); flame(l * 0.84, 7.5, 'o'); flame(l * 0.62, 5.5, 'y'); flame(l * 0.4, 3.5, 'w');
  const b = new Grid(56, 25);
  b.poly([[20, 8], [28, 1], [30, 1], [30, 8]], 'R').poly([[20, 17], [28, 24], [30, 24], [30, 17]], 'P'); // top and bottom fins
  b.poly([[10, 6], [28, 6], [28, 19], [10, 19]], 'a').poly([[10, 6], [28, 6], [28, 9], [10, 9]], 'W').poly([[10, 13], [28, 13], [28, 19], [10, 19]], 'b').poly([[10, 17], [28, 17], [28, 19], [10, 19]], 'c');
  b.oval(10.5, 12.5, 9.5, 6.6, 'R').poly([[11, 0], [20, 0], [20, 25], [11, 25]], '.', 'R');
  b.poly([[11, 6], [20, 6], [20, 19], [11, 19]], 'a', '.').poly([[11, 6], [28, 6], [28, 9], [11, 9]], 'W').poly([[11, 13], [28, 13], [28, 19], [11, 19]], 'b').poly([[11, 17], [28, 17], [28, 19], [11, 19]], 'c');
  b.poly([[0, 14], [11, 14], [11, 20], [0, 20]], 'P', 'R').oval(7, 9.4, 2.6, 1.4, 'O', 'R');
  b.poly([[20, 8], [28, 1], [30, 1], [30, 6], [20, 6]], 'R', '.');
  b.poly([[17, 11], [28, 10], [30, 11], [30, 14], [17, 14]], 'R').poly([[17, 13], [30, 13], [30, 14], [17, 14]], 'P'); // middle fin
  b.poly([[28, 7], [31, 8], [31, 17], [28, 18]], 'K'); // nozzle
  b.line(11, 6, 11, 18, 'c');
  return g.put(b.outline().rows(), 0, 0).rows();
}
const missiles = { missile1: missile(0), missile2: missile(1), missile3: missile(2) };

const warnPalette = { '#': '#5a1620', r: '#e8431f', o: '#ff8a1e', y: '#ffd23e', w: '#fff8d0', W: '#ffffff' };
function warning(locked) {
  const g = new Grid(33, 33), m = 16.5;
  if (locked) {
    const star = (r1, r2, c) => g.poly(Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? r2 : r1, t = (i / 24) * 2 * Math.PI - Math.PI / 2; return [m + r * Math.cos(t), m + r * Math.sin(t)]; }), c);
    star(16, 11.5, 'y'); star(14, 10.5, 'w');
  }
  const b = new Grid(33, 33), dx = locked ? 0 : -5;
  b.poly([[13 + dx, 6], [20 + dx, 6], [18.5 + dx, 19], [14.5 + dx, 19]], locked ? 'r' : 'o').oval(m + dx, 23.5, 2.6, 2.6, locked ? 'r' : 'o');
  b.poly([[14 + dx, 7], [16 + dx, 7], [16 + dx, 17], [15 + dx, 17]], locked ? 'o' : 'y');
  if (!locked) b.poly([[21, 11], [29, 16.5], [21, 22]], 'r').poly([[22, 13], [26, 16], [22, 16]], 'o');
  return g.put(b.outline().rows(), 0, 0).rows();
}
const warnings = { warnTrack: warning(false), warnLock: warning(true) };

const smokePalette = { a: '#d8b06a', b: '#b98a48', c: '#8a6a44', d: '#b4b0ac', e: '#8c8884', f: '#6a6664' };
function puff(r, [hi, mid, lo]) {
  const g = new Grid(15, 15);
  g.oval(7.5, 7.5, r, r * 0.94, lo).oval(7, 7, r * 0.82, r * 0.8, mid, lo).oval(6.2, 5.8, r * 0.45, r * 0.4, hi, mid);
  return g.rows();
}
const smokes = { smoke1: puff(7.2, 'abc'), smoke2: puff(5.7, 'abc'), smoke3: puff(4.2, 'def'), smoke4: puff(2.8, 'def') };

function boom(f) {
  const g = new Grid(49, 49), m = 24.5;
  const star = (r1, r2, n, turn, c) => g.poly(Array.from({ length: n * 2 }, (_, i) => { const r = (i % 2 ? r2 : r1) * (1 + 0.12 * Math.sin(i * 2.7)), t = (i / (n * 2)) * 2 * Math.PI + turn; return [m + r * Math.cos(t), m + r * Math.sin(t)]; }), c);
  if (f === 0) { star(13, 8, 8, 0, 'o'); star(9, 6, 8, 0, 'w'); }
  if (f === 1) { star(22, 13, 9, 0.2, 'r'); star(18, 11, 9, 0.2, 'o'); star(13, 8, 9, 0.2, 'y'); star(8, 5, 8, 0.2, 'w'); }
  if (f === 2) for (const [x, y, r] of [[13, 15, 8], [33, 13, 9], [37, 30, 8], [22, 36, 9], [10, 29, 6], [24, 23, 9]]) { g.oval(x, y, r, r, 'r'); g.oval(x - 0.5, y - 1, r * 0.75, r * 0.7, 'o'); g.oval(x - 1, y - 2, r * 0.4, r * 0.35, 'y'); }
  if (f === 3) for (const [x, y, r] of [[10, 12, 5], [36, 9, 5], [41, 31, 4.5], [22, 41, 5], [7, 32, 4]]) { g.oval(x, y, r, r, 'c'); g.oval(x - 0.5, y - 0.8, r * 0.75, r * 0.7, 'a'); }
  return g.rows();
}
const boomPalette = { ...firePalette, ...smokePalette };
const booms = { boom1: boom(0), boom2: boom(1), boom3: boom(2), boom4: boom(3) };

// ---------------------------------------------------------------- Good Scientist, now holding something
const flaskPalette = { '#': '#1f3440', W: '#ffffff', c: '#d8f4f0', g: '#74d83c', G: '#2f9a2a', B: '#d4ff7a', k: '#a8682e' };
function flask(f) {
  const g = new Grid(13, 17);
  g.poly([[4, 2], [9, 2], [9, 7], [12, 13], [12, 16], [1, 16], [1, 13], [4, 7]], 'c').poly([[3.5, 9], [9.5, 9], [12, 13], [12, 16], [1, 16], [1, 13]], 'g').poly([[1, 14], [12, 14], [12, 16], [1, 16]], 'G');
  g.poly([[4, 1], [9, 1], [9, 3], [4, 3]], 'k').line(4, 10, 3, 12, 'W');
  for (const [x, y] of [[[7, 11], [9, 13], [6, 6]], [[8, 10], [5, 13], [6, 4]], [[6, 12], [8, 9], [7, 5]]][f]) g.set(x, y, 'B');
  return g.outline().rows();
}
const flasks = { flask1: flask(0), flask2: flask(1), flask3: flask(2) };

const PAD = 11;
function goodRaised(up) {
  // Freddy comes from the left, so the arm on that side is lifted and the old one is erased
  const src = S.good, g = new Grid(src[0].length + PAD, src.length);
  g.put(src, PAD, 0);
  for (let y = 25; y < 38; y++) for (let x = PAD; x < PAD + 5; x++) g.set(x, y, '.');
  const arm = new Grid(g.w, g.h);
  const hand = up ? [6, 17] : [5, 27];
  arm.poly([[PAD + 5, 24], [PAD + 7, 30], [PAD + 3, 33], [hand[0] + 1, hand[1] + 7], [hand[0] + 5, hand[1] + 3]], 'W');
  arm.poly([[PAD + 6, 28], [PAD + 7, 31], [PAD + 3, 33], [hand[0] + 1, hand[1] + 7], [hand[0] + 2.5, hand[1] + 5.5]], 'l', 'W');
  arm.poly([[hand[0] - 1, hand[1] - 1], [hand[0] + 4, hand[1] - 1], [hand[0] + 5, hand[1] + 4], [hand[0] + 1, hand[1] + 6], [hand[0] - 1, hand[1] + 4]], 'S').poly([[hand[0] - 1, hand[1] + 2], [hand[0] + 4, hand[1] + 2], [hand[0] + 1, hand[1] + 6]], 's', 'S');
  arm.outline('X');
  g.put(arm.rows(), 0, 0);
  for (let y = 24; y < 39; y++) if (g.at(PAD + 4, y) === '.' && g.at(PAD + 5, y) !== '.') g.set(PAD + 4, y, 'X');
  return g.rows();
}
const heroes = { goodOffer: goodRaised(true), goodCheer: goodRaised(false) };

/** Folder, sprites, colours. */
export const sheets = [
  ['dragon', dragon, dragonPalette], ['dragon', fires, firePalette],
  ['missile', missiles, missilePalette], ['missile', warnings, warnPalette], ['missile', smokes, smokePalette],
  ['missile', booms, boomPalette], ['characters', flasks, flaskPalette], ['characters', heroes, S.goodPalette],
];

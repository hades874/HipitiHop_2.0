// Dr. Rotten, his flying machine and what he brings along. Same pixel grid as dragon-sprites.mjs.
// He faces left, towards Freddy.
import * as S from './sprites.mjs';
import { Grid, sheets as others } from './dragon-sprites.mjs';

const palette = {
  ...S.evilPalette, '#': '#1f1c30', // his hair, skin, coat and goggles are those of the other evil scientists
  a: '#d5d9ea', B: '#a3a7c4', c: '#697099', d: '#454b70', // steel
  U: '#b98ae0', V: '#8a4fc4', v: '#5e3191', // purple band
  y: '#ffd23e', Y: '#fff8d0', M: '#5a1620', G: '#c4ecf4', g: '#a2d8e6', K: '#3a3438', q: '#6a6664',
};

/** mood: 'calm', 'laugh' or 'hit' */
function doctor(mood) {
  const g = new Grid(40, 42), hit = mood === 'hit', laugh = mood === 'laugh';
  // coat, collar and tie
  g.poly([[9, 33], [16, 28], [28, 28], [36, 34], [38, 42], [7, 42]], 'H').poly([[27, 28], [36, 34], [38, 42], [29, 42]], 'h', 'H');
  g.poly([[13, 29], [22, 29], [17, 38]], 'N').poly([[12, 30], [15, 29], [17, 38], [14, 36]], 'k').poly([[23, 29], [26, 29], [22, 38], [17, 38]], 'k');
  g.line(18, 38, 18, 41, 'm');
  // hair, standing further on end when he is hit
  const up = hit ? 3 : 0;
  const hair = [[11, 12], [7, 6 - up], [13, 7], [13, 3 - up], [18, 6], [21, 3 - up], [24, 6], [30, 3 - up], [30, 9], [37, 8 - up], [34, 14], [39, 17], [34, 20], [37, 26], [30, 27], [22, 27]];
  g.poly(hair, 'H').poly([[30, 9], [37, 8 - up], [34, 14], [39, 17], [34, 20], [37, 26], [30, 27], [27, 24], [31, 17]], 'h', 'H');
  g.line(16, 8, 20, 11, 'h').line(24, 8, 26, 12, 'h');
  // face, jaw and ear
  g.oval(16.5, 19.5, 10.5, 10.5, 'S').poly([[6, 25], [27, 23], [24, 32], [9, 32]], 's', 'S');
  g.oval(27, 20, 2.6, 3.4, 'S').oval(27.3, 20.3, 1.2, 1.8, 's');
  g.poly([[8, 11], [13, 8], [22, 9], [27, 14], [21, 12], [14, 11]], 'H', 'S');
  // goggles
  g.poly([[20, 15], [35, 14], [35, 17], [20, 18]], '#', 'SsHh');
  for (const [x, r] of [[10, 4.2], [19.5, 4.8]]) {
    g.oval(x, 17, r, r, '#').oval(x, 17, r - 1.3, r - 1.3, hit ? 'w' : 'O');
    if (hit) g.line(x - 2, 15, x + 1, 18, 'R').line(x + 1, 15, x - 2, 18, 'R');
    else g.set(x - 2, 15, 'w').set(x - 1, 15, 'w').set(x - 2, 16, 'w').poly([[x - 3, 18.4], [x + 4, 18.4], [x + 4, 21], [x - 3, 21]], 'b', 'O');
  }
  // eyebrows: angry, or shot up in surprise
  if (hit) g.line(7, 9, 11, 9, 'm').line(17, 8, 22, 9, 'm');
  else for (const j of [0, 1]) g.line(6, 10 + j, 12, 13 + j, 'm').line(16, 13 + j, 24, 9 + j, 'm');
  // mouth
  if (laugh) {
    g.poly([[8, 25], [22, 24], [20, 31], [11, 31.5]], 'M').poly([[9, 25], [21, 24], [21, 26.5], [9, 27]], 'w').poly([[12, 29.5], [19, 29], [18, 31.5], [12, 31.5]], 'R');
  } else if (hit) g.oval(14, 28, 3.4, 3, 'M').oval(14, 29.4, 2, 1.2, 'R');
  else g.line(10, 28, 18, 28, '#').line(18, 27, 20, 26, '#');
  // moustache and nose
  g.poly([[4, 22], [13, 21], [24, 23], [25, 26], [18, 25], [12, 24.5], [8, 26.5], [3, 26]], 'H').poly([[4, 25], [12, 24], [18, 24.5], [25, 25.5], [25, 26], [18, 25.5], [12, 25], [8, 26.5], [3, 26]], 'h', 'H');
  g.oval(7, 21.5, 3.6, 2.8, 's').oval(6, 20.6, 1.4, 1, 'S');
  return g.outline().rows();
}

const W = 88, H = 74, CX = 46, THRUSTERS = [19, 73]; // he sits a little right of the cannon's end
function machine(mood) {
  const g = new Grid(W, H), broken = mood === 'broken';
  // glass dome with the doctor inside
  g.oval(CX, 28, 27, 27, 'G').poly([[CX + 8, 0], [W, 0], [W, 50], [CX + 18, 50], [CX + 22, 26]], 'g', 'G').outline();
  g.poly([[0, 44], [W, 44], [W, H], [0, H]], '.');
  const man = new Grid(W, H).put(doctor(broken ? 'hit' : mood), CX - 21, 5);
  for (let y = 0; y < 44; y++) for (let x = 0; x < W; x++) if (man.at(x, y) !== '.' && 'Gg'.includes(g.at(x, y))) g.set(x, y, man.at(x, y));
  // shine on the glass, in front of him
  g.poly([[23, 21], [26, 13], [31, 8], [33, 9], [28, 15], [25, 22]], 'w', 'Gg').line(68, 18, 70, 24, 'w').line(69, 18, 71, 24, 'w');

  const b = new Grid(W, H);
  for (const x of THRUSTERS) b.poly([[x - 6, 56], [x + 7, 56], [x + 6, 70], [x - 5, 70]], 'd').poly([[x - 6, 56], [x + 7, 56], [x + 7, 64], [x - 6, 64]], 'c');
  b.oval(CX, 53, 40, 12, 'B').oval(CX, 50, 39, 9, 'a', 'B').oval(CX, 59, 34, 7, 'c', 'B');
  b.poly([[2, 50], [W, 50], [W, 56], [2, 56]], 'V', 'aBc').poly([[2, 50], [W, 50], [W, 51], [2, 51]], 'U', 'V').poly([[2, 55], [W, 55], [W, 56], [2, 56]], 'v', 'V');
  b.poly([[CX - 28, 42], [CX + 28, 42], [CX + 26, 46], [CX - 26, 46]], 'd').poly([[CX - 28, 42], [CX + 28, 42], [CX + 28, 43], [CX - 28, 43]], 'c');
  for (const x of [22, 34, 46, 58, 70, 81]) b.oval(x + 0.5, 53, 2, 2, broken ? 'd' : 'y', 'UVv');
  if (!broken) for (const x of [22, 34, 46, 58, 70, 81]) b.set(x, 52, 'Y');
  // cannon: the middle laser comes out of it
  b.poly([[4, 48], [17, 47], [17, 59], [4, 58]], 'd').poly([[4, 48], [17, 47], [17, 51], [4, 51]], 'c').poly([[1, 46], [5, 46], [5, 60], [1, 60]], 'B').poly([[1, 46], [5, 46], [5, 49], [1, 49]], 'a');
  b.poly([[1, 50], [3, 50], [3, 56], [1, 56]], broken ? 'd' : 'r');
  if (broken) {
    b.poly([[54, 57], [60, 55], [68, 58], [64, 63], [57, 62]], 'K', 'aBcVvU').poly([[57, 58], [62, 57], [65, 59], [62, 61]], 'O', 'K').line(60, 59, 62, 59, 'y');
    b.line(30, 47, 33, 50, 'K').line(33, 50, 31, 54, 'K').line(31, 54, 35, 58, 'K');
    b.oval(76, 49, 4, 2.4, 'q', 'aB').oval(16, 54, 3, 2, 'K', 'cd');
  }
  g.put(b.outline().rows(), 0, 0);
  if (broken) { // cracked glass, with a piece missing at the top
    g.poly([[50, 0], [54, 7], [58, 5], [62, 11], [68, 8], [70, 0]], '.');
    for (const [x0, y0, x1, y1] of [[50, 0, 54, 7], [54, 7, 58, 5], [58, 5, 62, 11], [62, 11, 66, 9]]) g.line(x0, y0, x1, y1, '#');
    for (const [x0, y0, x1, y1] of [[24, 17, 30, 14], [30, 14, 27, 10], [21, 32, 25, 28], [70, 30, 66, 26], [66, 26, 69, 20]]) g.line(x0, y0, x1, y1, 'w');
  }
  return g.rows();
}

function flames(f) {
  const g = new Grid(W, 22), l = [16, 21, 12][f], lean = [0, 1, -1][f];
  for (const x of THRUSTERS.map((t) => t + 0.5)) for (const [w, k, c] of [[6, 1, 'r'], [4.4, 0.72, 'O'], [2.6, 0.45, 'y']]) {
    g.poly([[x - w, 0], [x + w, 0], [x + w * 0.7, l * k * 0.5], [x + lean, l * k], [x - w * 0.7, l * k * 0.5]], c);
  }
  return g.rows();
}

const netPalette = { ...S.applePalette, '~': '#f2dcae', '-': '#a87c4a', '=': '#3c2418', '%': '#5a3c28' };
function net(full) {
  const w = 40, h = 40, g = new Grid(w, h), m = w / 2;
  const inside = (x, y) => y >= 3 && (full
    ? ((x + 0.5 - m) / 18.5) ** 2 + ((y + 0.5 - 15) / 23) ** 2 <= 1
    : y < 19 + 5 * Math.sin(x * 0.9) && Math.abs(x + 0.5 - m) < 17 - y * 0.3); // torn open at the bottom
  if (full) {
    for (let y = 3; y < h; y++) for (let x = 0; x < w; x++) if (inside(x, y)) g.set(x, y, '%');
    for (const [x, y] of [[14, 24], [4, 14], [25, 14], [14, 13], [3, 3], [26, 3], [14, 2]]) g.put(S.apple, x, y);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) g.set(x, y, '.');
    else if ((x + y) % 12 === 2 || (x - y + 120) % 12 === 2) g.set(x, y, '~');
  }
  g.outline('=');
  g.poly([[2, 0], [38, 0], [37, 3], [3, 3]], '-').line(2, 0, 37, 0, '~').line(3, 3, 36, 3, '=');
  return g.rows();
}

/** A small hovering lamp. One in the top lane and one in the bottom lane fire the outer lasers. */
function pod(hot) {
  const g = new Grid(28, 26);
  g.poly([[13, 19], [20, 19], [16.5, 25]], 'O').poly([[14.5, 19], [18.5, 19], [16.5, 22]], 'y');
  const b = new Grid(28, 26);
  b.oval(16, 11, 10, 8.5, 'B').oval(16, 8.5, 9, 5.5, 'a', 'B').oval(17, 15.5, 8, 4, 'c', 'B');
  b.poly([[14, 1], [18, 1], [18, 20], [14, 20]], 'V', 'aBc').line(14, 1, 14, 20, 'U');
  b.poly([[2, 5], [8, 3], [8, 19], [2, 17]], 'd').poly([[2, 5], [8, 3], [8, 7], [2, 8]], 'c').oval(3.5, 11, 3, 4.6, hot ? 'Y' : 'r');
  if (hot) b.oval(3.5, 11, 3, 4.6, 'y').oval(3.2, 11, 2, 3, 'Y'); else b.set(3, 8, 'S').set(3, 9, 'S');
  g.put(b.outline().rows(), 0, 0);
  return g.rows();
}

// The green flask in another colour, with a burning fuse, so nobody takes it for the dragon's
const [, flasks, flaskPalette] = others.find(([, set]) => set.flask1);
const redPalette = { ...flaskPalette, g: '#ff6a2a', G: '#d8241c', B: '#ffe27a', c: '#fbe3dc', '#': '#4a1424', y: '#ffd23e', o: '#ff8a1e', w: '#fff8d0' };
function redFlask(f) {
  const rows = flasks[`flask${f + 1}`], g = new Grid(rows[0].length + 4, rows.length + 6).put(rows, 1, 6);
  g.line(8, 5, 9, 3, 'k');
  const x = 10, y = 2;
  g.set(x, y, 'w');
  for (const [i, j] of [[[1, 0], [-1, 0], [0, 1], [0, -1]], [[1, 1], [-1, -1], [1, -1], [-1, 1]], [[2, 0], [0, -2], [1, -1], [-1, 0]]][f]) g.set(x + i, y + j, f === 1 ? 'o' : 'y');
  return g.rows();
}

// ---------------------------------------------------------------- slime, an experiment that got out
const slimePalette = { '#': '#3a1450', p: '#c04ad8', P: '#8a2cae', l: '#e88cf4', w: '#ffffff', e: '#1f1c30', m: '#5a1240', t: '#ff7aa8' };
/** shape: 'round', 'tall' (moving fast) or 'flat' (landing) */
function slime(shape) {
  const W = 34, H = 32, g = new Grid(W, H), cx = 17;
  const [rx, ry, cy] = { round: [12, 11.5, 17], tall: [10, 14, 16], flat: [15, 8, 22] }[shape];
  g.oval(cx, cy, rx, ry, 'p');
  // drips and a wobbly outline
  if (shape === 'round') g.oval(6, 22, 3, 3.5, 'p').oval(28, 21, 3, 4, 'p').oval(13, 28, 2.5, 2.5, 'p');
  if (shape === 'tall') g.oval(12, 28, 3, 3, 'p').oval(22, 27, 3, 4, 'p');
  if (shape === 'flat') g.oval(3.5, 27, 3, 2.5, 'p').oval(30.5, 27, 3, 2.5, 'p');
  g.oval(cx + 1, cy + ry * 0.75, rx * 1.1, ry * 0.6, 'P', 'p').oval(cx - rx * 0.4, cy - ry * 0.55, rx * 0.35, ry * 0.22, 'l', 'p');
  g.set(Math.round(cx - rx * 0.6), Math.round(cy - ry * 0.6), 'w').set(Math.round(cx - rx * 0.6) + 1, Math.round(cy - ry * 0.6), 'w');
  // grumpy eyes, looking left at Freddy, and a mouth
  const ey = Math.round(cy - ry * 0.1);
  for (const x of [cx - 6, cx + 3]) g.oval(x, ey, 3.2, shape === 'flat' ? 2.4 : 3.4, 'w').set(x - 2, ey, 'e').set(x - 1, ey, 'e').set(x - 2, ey - 1, 'e').set(x - 1, ey - 1, 'e');
  g.line(cx - 10, ey - 4, cx - 4, ey - 2, '#').line(cx, ey - 2, cx + 6, ey - 4, '#');
  const my = Math.round(cy + ry * 0.5);
  g.poly([[cx - 6, my], [cx + 3, my], [cx + 1, my + 3], [cx - 4, my + 3]], 'm').line(cx - 3, my + 2, cx - 1, my + 2, 't').set(cx - 5, my, 'w').set(cx + 1, my, 'w');
  return g.outline().rows();
}

/** Folder, sprites, colours. */
export const sheets = [
  ['boss', { machine: machine('calm'), machineLaugh: machine('laugh'), machineHit: machine('hit'), machineBroken: machine('broken'), flames1: flames(0), flames2: flames(1), flames3: flames(2), pod: pod(false), podHot: pod(true) }, palette],
  ['boss', { net: net(true), netTorn: net(false) }, netPalette],
  ['boss', { redFlask1: redFlask(0), redFlask2: redFlask(1), redFlask3: redFlask(2) }, redPalette],
  ['slime', { slimeRound: slime('round'), slimeTall: slime('tall'), slimeFlat: slime('flat') }, slimePalette],
];

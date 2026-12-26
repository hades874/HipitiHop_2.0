// Freddy's run: eight frames, one full stride. His head comes from the screenshots; body, arms and legs are drawn here,
// so that the legs really pass each other. The far arm and leg are darker than the near ones.
import { Grid } from './dragon-sprites.mjs';
import { freddyHead } from './sprites.mjs';

const W = 23, H = 29, FRAMES = 8;
const GROUND = 27; // the soles rest on this row; the last row stays empty, as in f1
const STANCE = 0.38; // share of the stride in which a foot is on the ground
const TURN = 2 * Math.PI;

/** Where a foot is, relative to the hip and the ground: pushed back while standing, then lifted and swung forward. */
function foot(phase) {
  const p = ((phase % 1) + 1) % 1;
  if (p < STANCE) return { x: 5.5 - (11 * p) / STANCE, up: 0 };
  const t = (p - STANCE) / (1 - STANCE), ease = t * t * (3 - 2 * t);
  return { x: -5.5 + 11 * ease, up: 5 * Math.sin(Math.PI * t) ** 0.8 * (1.15 - 0.5 * t) };
}

/** A limb as a chain of round dots, with its own outline so it stands out against the body. */
function limb(points, r, colour, extra) {
  const g = new Grid(W, H);
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1], [x1, y1] = points[i];
    for (let k = 0; k <= 8; k++) g.oval(x0 + ((x1 - x0) * k) / 8, y0 + ((y1 - y0) * k) / 8, r, r, colour);
  }
  extra?.(g);
  return g.outline().rows();
}

function leg(phase, hipX, hipY, colour, sole) {
  const f = foot(phase), x = hipX + f.x, y = GROUND - 1.6 - f.up;
  const knee = [(hipX + x) / 2 + 1.6, (hipY + y) / 2 - 0.2];
  return limb([[hipX, hipY], knee, [x, y - 0.6]], 1.5, colour, (g) => {
    g.oval(x + 0.9, y + 0.1, 2.5, 1.5, colour);
    for (let i = -1; i <= 3; i++) if (g.at(Math.floor(x) + i, Math.floor(y + 1)) === colour) g.set(Math.floor(x) + i, Math.floor(y + 1), sole);
  });
}

function arm(phase, x, y, colour, hand) {
  const swing = Math.cos(TURN * phase); // forward when the leg on the same side is back
  const elbow = [x - 1 - swing * 1.6, y + 2.6], end = [x + 0.4 - swing * 3.6, y + 3.6 - Math.abs(swing) * 0.9];
  return limb([[x, y], elbow, end], 1.3, colour, (g) => g.oval(end[0], end[1], 1.3, 1.3, hand));
}

/** Lays a near limb over the body: black outline outside him, a soft green edge where it crosses him. */
function over(g, rows) {
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === '.') return;
    const inside = c === '#' && 'gBGD'.includes(g.at(x, y));
    g.set(x, y, inside ? 'G' : c);
  }));
}

function frame(i) {
  const p = i / FRAMES, g = new Grid(W, H);
  const bob = i % 4 === 1 || i % 4 === 2 ? 1 : 0; // he sinks a pixel while a foot carries his weight, twice per stride
  g.put(arm(p + 0.5, 17.4, 16 + bob, 'G', 'D'), 0, 0);
  g.put(leg(p + 0.5, 13.6, 21 + bob, 'G', 'D'), 0, 0);
  const body = new Grid(W, H);
  body.oval(12, 17.6 + bob, 6.6, 5.6, 'g').oval(14, 18.6 + bob, 4, 3.6, 'B', 'g');
  g.put(body.outline().rows(), 0, 0);
  over(g, leg(p, 10.4, 21 + bob, 'g', 'G'));
  over(g, arm(p, 7.4, 16.6 + bob, 'g', 'G'));
  // his chin runs into his neck without a line, as in f1
  g.put(freddyHead, 0, bob);
  g.poly([[8, 13 + bob], [17, 13 + bob], [17, 15 + bob], [8, 15 + bob]], 'g', '#G');
  return g.rows();
}

export const run = Object.fromEntries(Array.from({ length: FRAMES }, (_, i) => [`run${i + 1}`, frame(i)]));

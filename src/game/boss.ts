import { BOSS, VIEW } from '../config';
import type { Course } from './course';
import type { Box } from './geometry';

export type Attack = 'slime' | 'spikes';
/** wait: the lab empties. flask: one is on its way to Freddy. throw: it is on its way back. */
export type BossPhase = 'wait' | 'enter' | 'attack' | 'flask' | 'throw' | 'broken' | 'escape' | 'gone';
export interface Boss {
  phase: BossPhase;
  /** Seconds in this phase. */
  age: number;
  hits: number;
  /** Times he was beaten before in this run. */
  round: number;
  attacks: number;
  last: Attack | null;
  /** The red flask: scrolling in, or, while thrown, the place it was thrown from. */
  flask: Box | null;
  /** Middle of the flask's bobbing. */
  flaskY: number;
}

export const newBoss = (round = 0): Boss =>
  ({ phase: 'wait', age: 0, hits: 0, round, attacks: 0, last: null, flask: null, flaskY: 0 });

function enter(b: Boss, phase: BossPhase): void {
  b.phase = phase;
  b.age = 0;
}

const size = (b: Boss, { least, most }: { least: number; most: number }) => Math.min(most, least + b.hits + b.round);
const ATTACKS: Record<Attack, (c: Course, b: Boss) => void> = {
  slime: (c, b) => { for (let i = 0; i < size(b, BOSS.slimes); i++) c.lob(i * BOSS.slimeStagger); },
  spikes: (c, b) => {
    let x = VIEW.w + 40, high = c.chance(0.5);
    for (let i = 0; i < size(b, BOSS.gates); i++, high = !high) {
      x = c.gate(x, high ? c.between(230, 300) : c.between(450, 530)) + c.speed * 0.95;
    }
  },
};

/** The next attack, never the same kind twice in a row, unless he has run out of them. */
function next(b: Boss, c: Course): void {
  if (b.attacks >= BOSS.attacks) return enter(b, 'escape');
  b.last = c.pick((Object.keys(ATTACKS) as Attack[]).filter((a) => a !== b.last));
  b.attacks++;
  ATTACKS[b.last](c, b);
  enter(b, 'attack');
}

/** From his arrival until he is beaten or leaves. */
export const fighting = (b: Boss | null): boolean => !!b && ['enter', 'attack', 'flask', 'throw'].includes(b.phase);

/** Freddy touched the flask: it flies at the machine. */
export const throwFlask = (b: Boss): void => enter(b, 'throw');

export function moveBoss(b: Boss, c: Course, dt: number): void {
  b.age += dt;
  switch (b.phase) {
    case 'wait': if (c.clear) enter(b, 'enter'); break;
    case 'enter': if (b.age >= BOSS.enter) next(b, c); break;
    case 'attack':
      if (!c.clear) break;
      b.flaskY = c.between(BOSS.flask.top, BOSS.flask.bottom);
      b.flask = { x: VIEW.w + 20, y: b.flaskY, w: BOSS.flask.w, h: BOSS.flask.h };
      enter(b, 'flask');
      break;
    case 'flask':
      b.flask!.x -= c.speed * dt;
      b.flask!.y = b.flaskY + BOSS.flask.sway * Math.sin((2 * Math.PI * b.age) / BOSS.flask.swayTime);
      if (b.flask!.x + b.flask!.w >= 0) break;
      b.flask = null;
      next(b, c);
      break;
    case 'throw':
      if (b.age < BOSS.throwTime) break;
      b.flask = null;
      if (++b.hits >= BOSS.hits) enter(b, 'broken'); else next(b, c);
      break;
    case 'broken': if (b.age >= BOSS.broken) enter(b, 'gone'); break;
    case 'escape': if (b.age >= BOSS.escape) enter(b, 'gone'); break;
  }
}

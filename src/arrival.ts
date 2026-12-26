// The dragon's entrance. This only changes what is drawn: in the rules, Freddy rides from the first moment and is
// safe until after it ends (DRAGON.safe), so flying and fairness are the same with or without it.
import { DRAGON } from './config';

/** Seconds after Freddy takes the flask. The first burst of fire follows the roar. */
export const ARRIVAL = { leap: 0.5, swoop: 0.8, roar: 0.62, end: DRAGON.slide };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** How far the dragon is drawn from its real place: in from beyond the left edge, diving, then scooping up from below.
 * Any steeper and gaps open between the parts of its body. */
export function swoop(age: number): { dx: number; dy: number } {
  const k = clamp01(age / ARRIVAL.swoop), left = 1 - k;
  return { dx: -290 * left ** 3, dy: -130 * left ** 2 + 40 * Math.sin(Math.PI * k) * left };
}

/** Freddy's jump into the saddle: how far along he is, how high above the straight line, and his somersault. */
export function leap(age: number): { along: number; up: number; turn: number } {
  const t = clamp01(age / ARRIVAL.leap);
  return { along: t * t * (3 - 2 * t), up: 460 * t * (1 - t), turn: 2 * Math.PI * t };
}

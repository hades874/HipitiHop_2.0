import { FLOOR, SLIME } from '../config';
import type { Box } from './geometry';

/** A blob that bounces through the lab. It does not aim: Freddy goes over or under it. */
export interface Slime {
  /** Seconds until it sets off. */
  delay: number;
  /** Middle of the slime. */
  x: number;
  y: number;
  vy: number;
  /** Upward speed after each landing, which decides how high it bounces. */
  bounce: number;
  landings: number;
}

const GROUND = FLOOR - SLIME.r;
const speedFor = (height: number) => Math.sqrt(2 * SLIME.gravity * height);

/** Enters at the right edge, on its way up from the floor. */
export const newSlime = (delay: number, height: number): Slime =>
  ({ delay, x: SLIME.x, y: GROUND, vy: -speedFor(height), bounce: speedFor(height), landings: 0 });

/** Shot out of the boss's cannon, reaching `height` above the floor. */
export const lobbedSlime = (delay: number, height: number, x: number, y: number): Slime =>
  ({ delay, x, y, vy: -speedFor(Math.max(0, height - (GROUND - y))), bounce: speedFor(height), landings: 0 });

export function moveSlime(s: Slime, dt: number, labSpeed: number): void {
  if (s.delay > 0) { s.delay -= dt; return; }
  s.x -= (labSpeed + SLIME.extraSpeed) * dt;
  s.vy += SLIME.gravity * dt;
  s.y += s.vy * dt;
  if (s.y < GROUND) return;
  s.y = GROUND;
  s.vy = -s.bounce;
  s.landings++;
}

export const slimeBox = (s: Pick<Slime, 'x' | 'y'>): Box =>
  ({ x: s.x - SLIME.hit / 2, y: s.y - SLIME.hit / 2, w: SLIME.hit, h: SLIME.hit });

/** Seconds from the first slime setting off until the last of `count` has passed a target at `x`. */
export const slimeTime = (count: number, labSpeed: number, x: number): number =>
  (count - 1) * SLIME.stagger + (SLIME.x + SLIME.r - x) / (labSpeed + SLIME.extraSpeed);

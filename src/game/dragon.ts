import { DRAGON, STEP } from '../config';
import type { Box } from './geometry';

export interface Flight {
  /** Height of the middle of the head. */
  y: number;
  vy: number;
}
export interface Dragon extends Flight {
  age: number;
  /** Seconds left of a burst aimed at an evil scientist. */
  aimed: number;
  /** Recent heights of the head, newest first, one per step. The body follows this path. */
  trail: number[];
}

const TRAIL = Math.ceil(1 / STEP);
const clampY = (y: number) => Math.max(DRAGON.top, Math.min(DRAGON.bottom, y));

export function newDragon(y: number): Dragon {
  const start = clampY(y);
  return { y: start, vy: -300, age: 0, aimed: 0, trail: Array<number>(TRAIL).fill(start) };
}

export function fly(f: Flight, up: boolean, dt: number): void {
  const vy = f.vy + (up ? -DRAGON.rise : DRAGON.sink) * dt;
  f.vy = Math.max(-DRAGON.maxSpeed, Math.min(DRAGON.maxSpeed, vy));
  const y = f.y + f.vy * dt;
  f.y = clampY(y);
  if (f.y !== y) f.vy = 0;
}

export function moveDragon(d: Dragon, up: boolean, dt: number): void {
  fly(d, up, dt);
  d.age += dt;
  d.aimed = Math.max(0, d.aimed - dt);
  d.trail.unshift(d.y);
  d.trail.length = TRAIL;
}

export const headBox = (f: Flight, x = DRAGON.x): Box =>
  ({ x: x + DRAGON.head.x, y: f.y + DRAGON.head.y, w: DRAGON.head.w, h: DRAGON.head.h });

/** Fire comes in regular bursts, starting once Freddy is settled in the saddle, and whenever it is aimed. */
export const breathing = (d: Dragon): boolean =>
  d.age >= DRAGON.slide && (d.aimed > 0 || (d.age - DRAGON.slide) % DRAGON.fire.every < DRAGON.fire.length);

export const fireBox = (f: Flight, x = DRAGON.x): Box =>
  ({ x: x + DRAGON.fire.x, y: f.y - DRAGON.fire.h / 2, w: DRAGON.fire.w, h: DRAGON.fire.h });

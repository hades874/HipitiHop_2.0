import { MISSILE } from '../config';
import type { Box } from './geometry';

export type MissilePhase = 'wait' | 'track' | 'lock' | 'fly';
export interface Missile {
  age: number;
  phase: MissilePhase;
  /** Nose of the missile. */
  x: number;
  /** Middle of the missile. Follows the target until it locks. */
  y: number;
}

export const newMissile = (delay = 0): Missile => ({ age: -delay, phase: 'wait', x: MISSILE.x, y: 0 });

export function moveMissile(m: Missile, dt: number, labSpeed: number): void {
  m.age += dt;
  m.phase = m.age < 0 ? 'wait' : m.age < MISSILE.track ? 'track' : m.age < MISSILE.track + MISSILE.lock ? 'lock' : 'fly';
  if (m.phase === 'fly') m.x -= (labSpeed + MISSILE.extraSpeed) * dt;
}

export const missileBox = (m: Pick<Missile, 'x' | 'y'>): Box =>
  ({ x: m.x + MISSILE.hit.x, y: m.y + MISSILE.hit.y, w: MISSILE.hit.w, h: MISSILE.hit.h });

/** Seconds from the first warning until the last of `count` missiles has passed a target at `x`. */
export const salvoTime = (count: number, labSpeed: number, x: number): number =>
  (count - 1) * MISSILE.stagger + MISSILE.track + MISSILE.lock + (MISSILE.x + MISSILE.w - x) / (labSpeed + MISSILE.extraSpeed);

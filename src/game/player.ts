import { CEILING, FLOOR, PLAYER } from '../config';
import type { Box } from './geometry';

export interface Player {
  /** Height of Freddy's feet. */
  y: number;
  vy: number;
}

export const newPlayer = (): Player => ({ y: FLOOR, vy: 0 });
export const onFloor = (p: Player): boolean => p.y >= FLOOR && p.vy >= 0;
export const hop = (p: Player): void => { p.vy = -PLAYER.hop; };

export function movePlayer(p: Player, dt: number): void {
  p.vy = Math.min(p.vy + PLAYER.gravity * dt, PLAYER.maxFall);
  p.y += p.vy * dt;
  if (p.y >= FLOOR) { p.y = FLOOR; p.vy = 0; }
  if (p.y - PLAYER.h < CEILING) { p.y = CEILING + PLAYER.h; p.vy = Math.max(p.vy, 0); }
}

export function playerBox(p: Player, x = PLAYER.x): Box {
  const { left, right, top, bottom } = PLAYER.inset;
  return {
    x: x + left,
    y: p.y - PLAYER.h + top,
    w: PLAYER.w - left - right,
    h: PLAYER.h - top - bottom,
  };
}

import { describe, expect, it } from 'vitest';
import { CEILING, FLOOR, PLAYER, SPEED, STEP } from '../src/config';
import { hazardBoxes, speedAt } from '../src/game/course';
import { hop, movePlayer, newPlayer, onFloor, playerBox } from '../src/game/player';
import { seeded } from '../src/game/random';
import { World } from '../src/game/world';

/** A world with nothing in it until the test adds something. */
function emptyWorld() {
  const w = new World(seeded(1));
  w.course.hazards = [];
  w.course.apples = [];
  return w;
}

describe('hopping', () => {
  it('rises about 90 units and lands again', () => {
    const p = newPlayer();
    hop(p);
    let top = FLOOR;
    for (let t = 0; t < 1; t += STEP) { movePlayer(p, STEP); top = Math.min(top, p.y); }
    expect(FLOOR - top).toBeGreaterThan(80);
    expect(FLOOR - top).toBeLessThan(95);
    expect(onFloor(p)).toBe(true);
  });
  it('can hop again in mid-air and stops at the ceiling', () => {
    const p = newPlayer();
    for (let i = 0; i < 400; i++) { if (i % 12 === 0) hop(p); movePlayer(p, STEP); expect(p.y - PLAYER.h).toBeGreaterThanOrEqual(CEILING); }
    expect(p.y).toBeLessThan(200);
  });
});

describe('speed', () => {
  it('ramps from start to max and never drops', () => {
    expect(speedAt(0)).toBe(SPEED.start);
    expect(speedAt(SPEED.rampTime)).toBe(SPEED.max);
    expect(speedAt(9999)).toBe(SPEED.max);
    for (let t = 1; t < 200; t++) expect(speedAt(t)).toBeGreaterThanOrEqual(speedAt(t - 1));
    // slow at first and always getting faster: the first half gains no more than the second
    const half = speedAt(SPEED.rampTime / 2);
    expect(half - SPEED.start).toBeLessThanOrEqual(SPEED.max - half + 0.001);
  });
});

describe('collisions', () => {
  it('counts each apple once', () => {
    const w = emptyWorld();
    w.course.apples = [{ x: 150, y: FLOOR - 50, w: 30, h: 33, taken: false }];
    for (let i = 0; i < 60; i++) w.step(STEP);
    expect(w.score).toBe(1);
    expect(w.takeEvents().filter((e) => e.type === 'apple')).toHaveLength(1);
  });
  it.each(['evil', 'pinUp', 'pinDown', 'pinS'] as const)('ends the run on %s', (kind) => {
    const w = emptyWorld();
    w.course.hazards = [{ kind, x: 160, y: FLOOR - 100, w: 94, h: 100 }];
    for (let i = 0; i < 60; i++) w.step(STEP);
    expect(w.crashed).toBe(true);
    const { score } = w, { distance } = w.course;
    w.press();
    for (let i = 0; i < 60; i++) w.step(STEP);
    expect(w.course.distance).toBe(distance);
    expect(w.score).toBe(score);
  });
  it('keeps hitboxes inside the sprite', () => {
    const b = playerBox(newPlayer());
    expect(b.x).toBeGreaterThan(PLAYER.x);
    expect(b.x + b.w).toBeLessThan(PLAYER.x + PLAYER.w);
    const h = { kind: 'evil' as const, x: 0, y: 0, w: 93.6, h: 165.6 };
    for (const e of hazardBoxes(h)) { expect(e.x + e.w).toBeLessThan(h.w); expect(e.y + e.h).toBeLessThanOrEqual(h.h); }
  });
});

it('starts every run clean', () => {
  const a = new World(seeded(3));
  while (!a.crashed) a.step(STEP); // never hops, so it must crash
  const b = new World(seeded(3)), c = new World(seeded(3));
  expect(b.score).toBe(0);
  expect(b.course.distance).toBe(0);
  expect(b.player).toEqual({ y: FLOOR, vy: 0 });
  expect(b.dragon).toBeNull();
  expect(b.course.slimes).toEqual([]);
  expect(b.course.hazards).toEqual(c.course.hazards);
});

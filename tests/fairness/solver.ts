import { expect, it } from 'vitest';
import { DRAGON, FLOOR, STEP } from '../../src/config';
import { Course, hazardBoxes } from '../../src/game/course';
import { fly, headBox, type Flight } from '../../src/game/dragon';
import { overlaps, type Box } from '../../src/game/geometry';
import { missileBox, type Missile } from '../../src/game/missile';
import { hop, movePlayer, newPlayer, playerBox } from '../../src/game/player';
import { seeded } from '../../src/game/random';

// Explores every reachable position of a player who can act at most six times a second and needs
// some clearance around each danger. If no position survives, that course is impossible.
// Missiles aim at the player, so every position carries its own set of aims. The dragon's fire is ignored.
const TICKS = 20; // one decision every 1/6 s
const CHECK = 4;
const MARGIN = 8;
const MOST = 1000; // positions kept; dropping some can only make a course look harder than it is

interface State extends Flight { aims: Map<Missile, number> }
/** Seconds after the start at which the dragon arrives and is lost. */
export interface Ride { from: number; to: number }

const NONE: State['aims'] = new Map();
const grow = (b: Box): Box => ({ x: b.x - MARGIN, y: b.y - MARGIN, w: b.w + 2 * MARGIN, h: b.h + 2 * MARGIN });

export function survives(seed: number, startAt: number, seconds: number, ride?: Ride): number | true {
  const course = new Course(seeded(seed), startAt);
  let alive: State[] = [{ ...newPlayer(), aims: new Map() }];
  let flying = false, safeUntil = 0;
  for (let t = 0; t < seconds; t += TICKS * STEP) {
    if (ride && !flying && t >= ride.from && t < ride.to) {
      flying = true;
      safeUntil = t + DRAGON.safe;
      course.setDragon(true);
      alive = alive.map((s) => ({ ...s, y: Math.min(s.y - 32, DRAGON.bottom), vy: -300 }));
    }
    if (ride && flying && t >= ride.to) {
      flying = false;
      safeUntil = t + DRAGON.safe;
      course.setDragon(false);
      course.clearScreen();
      alive = alive.map((s) => ({ y: Math.min(s.y + 30, FLOOR), vy: -260, aims: new Map() }));
    }
    const safe = t < safeUntil;
    const moments: { walls: Box[]; missiles: { m: Missile; phase: string; x: number }[] }[] = [];
    for (let i = 1; i <= TICKS; i++) {
      course.advance(STEP);
      if (i % CHECK) continue;
      moments.push({
        walls: course.hazards.filter((h) => h.x < 500).flatMap(hazardBoxes).map(grow),
        missiles: course.missiles.map((m) => ({ m, phase: m.phase, x: m.x })),
      });
    }
    const locked = course.missiles.filter((m) => (m.phase === 'lock' || m.phase === 'fly') && m.x > -200);
    const next = new Map<string | number, State>();
    const aiming = moments.some((now) => now.missiles.length > 0);
    for (const from of alive) for (const act of [false, true]) {
      const s: State = { ...from, aims: aiming ? new Map(from.aims) : NONE };
      if (act && !flying) hop(s);
      let ok = true;
      for (let i = 1; i <= TICKS && ok; i++) {
        if (flying) fly(s, act, STEP); else movePlayer(s, STEP);
        if (i % CHECK) continue;
        const me = flying ? headBox(s) : playerBox(s), now = moments[i / CHECK - 1]!;
        for (const { m, phase, x } of now.missiles) {
          if (phase === 'track') s.aims.set(m, me.y + me.h / 2);
          else if (phase === 'fly' && !safe && overlaps(me, grow(missileBox({ x, y: s.aims.get(m)! })))) ok = false;
        }
        if (!safe && now.walls.some((b) => overlaps(me, b))) ok = false;
      }
      if (!ok) continue;
      const place = Math.round(s.y / 10) * 1000 + Math.round(s.vy / 80);
      next.set(locked.length ? `${place} ${locked.map((m) => Math.round(s.aims.get(m)! / 40)).join()}` : place, s);
    }
    alive = [...next.values()];
    if (alive.length > MOST) { const every = alive.length / MOST; alive = Array.from({ length: MOST }, (_, i) => alive[Math.floor(i * every)]!); }
    if (!alive.length) return startAt + t;
  }
  return true;
}

/** Random courses from each starting time. Split over several files so they run in parallel. */
export function checkCourses(startAt: number, how: 'on foot' | 'on the dragon' | 'losing the dragon' = 'on foot', seeds = 60): void {
  it(`courses starting ${startAt} s into a run can always be survived ${how}`, () => {
    const failed: string[] = [];
    for (let seed = 1; seed <= seeds; seed++) {
      // the dragon is lost at a different moment in every course
      const ride = how === 'on foot' ? undefined : { from: 0, to: how === 'on the dragon' ? 99 : 3 + (seed * 0.37) % 9 };
      const r = survives(seed, startAt, 25, ride);
      if (r !== true) failed.push(`seed ${seed} at ${r.toFixed(1)} s`);
    }
    expect(failed).toEqual([]);
  }, 60_000);
}

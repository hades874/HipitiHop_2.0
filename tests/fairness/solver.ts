import { expect, it } from 'vitest';
import { BOSS, DRAGON, FLOOR, SPEED, STEP } from '../../src/config';
import { moveBoss, newBoss } from '../../src/game/boss';
import { Course, hazardBoxes } from '../../src/game/course';
import { fly, headBox, type Flight } from '../../src/game/dragon';
import { overlaps, type Box } from '../../src/game/geometry';
import { hop, movePlayer, newPlayer, playerBox } from '../../src/game/player';
import { seeded } from '../../src/game/random';
import { slimeBox } from '../../src/game/slime';

// Explores every reachable position of a player who can act at most six times a second and needs
// some clearance around each danger. If no position survives, that course is impossible.
// Stricter than the game: the dragon has no fire here, and has to avoid evil scientists too.
const TICKS = 20; // one decision every 1/6 s
const CHECK = 4;
const MARGIN = 8;

interface State extends Flight { got?: boolean }
/** Seconds after the start at which the dragon arrives and is lost. */
export interface Ride { from: number; to: number }

const grow = (b: Box): Box => ({ x: b.x - MARGIN, y: b.y - MARGIN, w: b.w + 2 * MARGIN, h: b.h + 2 * MARGIN });

/** With `fight`, the boss makes all his attacks, and only players who touch every red flask count as alive.
 * `fight` is how often he was beaten before; `wins` makes the lab as fast as after that many wins. */
export function survives(seed: number, startAt: number, seconds: number, ride?: Ride, fight?: number, wins = 0): number | true {
  const course = new Course(seeded(seed), startAt);
  course.wins = wins;
  if (wins) for (let i = 0; i < (SPEED.perWin * wins) / 10 / STEP; i++) course.advance(STEP); // up to that speed
  let alive: State[] = [newPlayer()];
  const boss = fight === undefined ? null : newBoss(fight);
  if (wins || boss) Object.assign(course, { hazards: [], salvos: [], slimes: [] });
  if (boss) course.hold();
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
      alive = alive.map((s) => ({ ...s, y: Math.min(s.y + 30, FLOOR), vy: -260 }));
    }
    const safe = t < safeUntil, hadFlask = boss?.phase === 'flask';
    const moments: { dangers: Box[]; flask: Box | null }[] = [];
    for (let i = 1; i <= TICKS; i++) {
      course.advance(STEP);
      if (boss) {
        boss.hits = Math.min(BOSS.hits - 1, boss.attacks >> 1); // his attacks grow as if he were being hit
        moveBoss(boss, course, STEP);
      }
      if (i % CHECK) continue;
      moments.push({
        dangers: [...course.hazards.filter((h) => h.x < 500).flatMap(hazardBoxes), ...course.slimes.filter((s) => s.delay <= 0 && s.x < 560).map(slimeBox)].map(grow),
        flask: boss?.flask ? { ...boss.flask } : null,
      });
    }
    const next = new Map<number, State>();
    for (const from of alive) for (const act of [false, true]) {
      const s: State = { ...from };
      if (act && !flying) hop(s);
      let ok = true;
      for (let i = 1; i <= TICKS && ok; i++) {
        if (flying) fly(s, act, STEP); else movePlayer(s, STEP);
        if (i % CHECK) continue;
        const me = flying ? headBox(s) : playerBox(s), now = moments[i / CHECK - 1]!;
        if (now.flask && overlaps(me, now.flask)) s.got = true;
        if (!safe && now.dangers.some((b) => overlaps(me, b))) ok = false;
      }
      if (ok) next.set(Math.round(s.y / 10) * 1000 + Math.round(s.vy / 80) + (s.got ? 0.5 : 0), s);
    }
    alive = [...next.values()];
    if (hadFlask && boss!.phase !== 'flask') alive = alive.filter((s) => s.got).map((s) => ({ ...s, got: false }));
    if (!alive.length) return startAt + t;
    if (boss?.phase === 'escape') return true;
  }
  return boss ? startAt + seconds : true; // a fight must have ended by now
}

export type How = 'on foot' | 'on the dragon' | 'losing the dragon';

/** Random courses from each starting time. */
export function checkCourses(startAt: number, how: How = 'on foot', wins = 0, seeds = 60): void {
  it(`courses starting ${startAt} s into a run${wins ? `, after ${wins} wins,` : ''} can always be survived ${how}`, () => {
    const failed: string[] = [];
    for (let seed = 1; seed <= seeds; seed++) {
      // the dragon is lost at a different moment in every course
      const ride = how === 'on foot' ? undefined : { from: 0, to: how === 'on the dragon' ? 99 : 3 + (seed * 0.37) % 9 };
      const r = survives(seed, startAt, 25, ride, undefined, wins);
      if (r !== true) failed.push(`seed ${seed} at ${r.toFixed(1)} s`);
    }
    expect(failed).toEqual([]);
  }, 60_000);
}

/** Whole boss fights: nobody has to get hit, and every red flask can be caught. */
export function checkFights(how: How, round: number, seeds = 20): void {
  it(`boss fights can always be won ${how}, after beating him ${round} times`, () => {
    const failed: string[] = [];
    for (let seed = 1; seed <= seeds; seed++) {
      const ride = how === 'on foot' ? undefined : { from: 0, to: how === 'on the dragon' ? 999 : 4 + (seed * 1.37) % 40 };
      const r = survives(seed, BOSS.first + 110 * round, 150, ride, round, round);
      if (r !== true) failed.push(`seed ${seed} at ${r.toFixed(1)} s`);
    }
    expect(failed).toEqual([]);
  }, 60_000);
}

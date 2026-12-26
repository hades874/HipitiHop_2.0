import { describe, expect, it } from 'vitest';
import { ARRIVAL, leap, swoop } from '../src/arrival';
import { DRAGON, FLOOR, HELPER, PLAYER, SIZE, SLIME, STEP } from '../src/config';
import { Course } from '../src/game/course';
import { breathing, newDragon } from '../src/game/dragon';
import { playerBox } from '../src/game/player';
import { seeded } from '../src/game/random';
import { newSlime, type Slime } from '../src/game/slime';
import { World } from '../src/game/world';

const run = (w: World, seconds: number) => { for (let i = 0; i < Math.round(seconds / STEP); i++) w.step(STEP); };
const types = (w: World) => w.takeEvents().map((e) => e.type);

/** A world whose course adds nothing by itself. */
function emptyWorld(dragon = false) {
  const w = new World(seeded(1));
  Object.assign(w.course, { fill: () => {}, hazards: [], apples: [], helpers: [], slimes: [], salvos: [] });
  if (dragon) {
    w.course.helpers = [{ x: PLAYER.x, y: FLOOR - SIZE.helper.h, ...SIZE.helper, given: false }];
    w.step(STEP);
    run(w, DRAGON.safe + STEP);
    w.takeEvents();
    expect(w.dragon).not.toBeNull();
    expect(w.safe).toBe(0);
  }
  return w;
}
const evil = (x: number, y = FLOOR - SIZE.evil.h) => ({ kind: 'evil' as const, x, y, ...SIZE.evil });
/** A slime that hangs at this height for a moment. */
const slimeAt = (x: number, y: number): Slime => ({ ...newSlime(0, 200), x, y, vy: 0 });
/** Keeps the dragon between bursts of fire. */
const noFire = (w: World) => { w.dragon!.age = DRAGON.slide + DRAGON.fire.length + 0.05; };

describe('the Good Scientist', () => {
  it('gives a dragon once, on touch, and does no harm', () => {
    const w = emptyWorld();
    w.course.helpers = [{ x: 200, y: FLOOR - SIZE.helper.h, ...SIZE.helper, given: false }];
    run(w, 1);
    expect(w.dragon).not.toBeNull();
    expect(w.crashed).toBe(false);
    expect(types(w).filter((t) => t === 'dragon')).toHaveLength(1);
  });
  it('gives nothing when Freddy hops over him', () => {
    const w = emptyWorld();
    w.course.helpers = [{ x: 200, y: FLOOR - SIZE.helper.h, ...SIZE.helper, given: false }];
    w.player.y = 300;
    for (let i = 0; i < 100; i++) { if (i % 40 === 0) w.press(); w.step(STEP); }
    expect(w.dragon).toBeNull();
  });
  it('comes back regularly, but not while there is a dragon', () => {
    const c = new Course(seeded(5)), seen = new Set<object>();
    const wait = (s: number) => { for (let i = 0; i < s / STEP; i++) { c.advance(STEP); c.helpers.forEach((h) => seen.add(h)); } };
    wait(HELPER.first - 1); expect(seen.size).toBe(0);
    wait(9); expect(seen.size).toBe(1);
    c.setDragon(true); wait(90); expect(seen.size).toBe(1);
    c.setDragon(false); wait(HELPER.every + 9); expect(seen.size).toBe(2);
  });
});

describe('the dragon', () => {
  it('rises while held, sinks when released, and stays inside the lab', () => {
    const w = emptyWorld(true), start = w.dragon!.y;
    w.press(); run(w, 0.5);
    expect(w.dragon!.y).toBeLessThan(start);
    run(w, 3); expect(w.dragon!.y).toBe(DRAGON.top);
    w.release(); run(w, 3); expect(w.dragon!.y).toBe(DRAGON.bottom);
    expect(types(w)).not.toContain('hop');
  });
  it('takes one hit for Freddy, clears the screen, and gives him time to recover', () => {
    const w = emptyWorld(true);
    noFire(w);
    w.course.hazards = [{ kind: 'pinS', x: 400, y: 600, ...SIZE.pinS }, evil(900), evil(1290)];
    w.step(STEP);
    expect(w.dragon).toBeNull();
    expect(w.crashed).toBe(false);
    expect(w.course.hazards).toHaveLength(1);
    expect(types(w)).toEqual(expect.arrayContaining(['lost', 'boom']));
    w.course.hazards = [evil(w.playerX)]; w.step(STEP);
    expect(w.crashed).toBe(false);
    w.course.hazards = []; run(w, DRAGON.safe + STEP);
    expect(w.playerX).toBe(PLAYER.x);
    w.course.hazards = [evil(PLAYER.x)]; w.step(STEP);
    expect(w.crashed).toBe(true);
  });
  it('burns scientists and slime but not spikes', () => {
    const w = emptyWorld(true);
    w.dragon!.age = DRAGON.slide;
    expect(breathing(w.dragon!)).toBe(true);
    w.course.hazards = [evil(480), { kind: 'pinUp', x: 460, y: FLOOR - SIZE.pinUp.h, ...SIZE.pinUp }];
    w.course.slimes = [slimeAt(500, w.dragon!.y)];
    w.step(STEP);
    expect(w.course.hazards.map((h) => h.kind)).toEqual(['pinUp']);
    expect(w.course.slimes).toEqual([]);
    expect(w.dragon).not.toBeNull();
    expect(w.score).toBe(0);
  });
  it('breathes fire at a scientist who comes within reach between bursts', () => {
    for (const speedUp of [0, 160]) { // slowest and fastest lab
      const w = emptyWorld(true);
      w.course.elapsed = speedUp;
      w.dragon!.y = DRAGON.bottom;
      noFire(w);
      w.course.hazards = [evil(w.dragonX + DRAGON.fire.x + DRAGON.fire.w + DRAGON.fire.notice + 5)];
      w.step(STEP);
      expect(breathing(w.dragon!)).toBe(false);
      run(w, 0.4);
      expect(w.course.hazards).toEqual([]);
      expect(w.dragon).not.toBeNull();
      expect(types(w).filter((t) => t === 'fire' || t === 'boom')).toEqual(['fire', 'boom']);
    }
  });
  it('does not aim at spikes, or at scientists out of its reach', () => {
    const w = emptyWorld(true);
    w.dragon!.y = DRAGON.top;
    noFire(w);
    w.course.hazards = [evil(500), { kind: 'pinUp', x: 460, y: 80, ...SIZE.pinUp }];
    w.step(STEP);
    expect(breathing(w.dragon!)).toBe(false);
  });
  it('always meets an evil scientist soon, and more of them than Freddy does on foot', () => {
    const count = (dragon: boolean) => {
      let all = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const c = new Course(seeded(seed), 30), seen = new Set<object>();
        if (dragon) c.setDragon(true);
        for (let i = 0; i < 30 / STEP; i++) {
          c.advance(STEP);
          for (const h of c.hazards) if (h.kind === 'evil') seen.add(h);
          if (dragon && i === 6 / STEP) expect(seen.size).toBeGreaterThan(0);
        }
        all += seen.size;
      }
      return all;
    };
    expect(count(true)).toBeGreaterThan(1.4 * count(false));
  });
  it('burns a scientist it touches between bursts', () => {
    const w = emptyWorld(true);
    w.dragon!.y = DRAGON.bottom;
    noFire(w);
    w.course.hazards = [evil(DRAGON.x - 40)];
    w.step(STEP);
    expect(w.course.hazards).toEqual([]);
    expect(w.dragon).not.toBeNull();
    expect(types(w)).toEqual(['boom']);
  });
  it('does not aim at slime', () => {
    const w = emptyWorld(true);
    noFire(w);
    w.course.slimes = [slimeAt(DRAGON.x + 200, w.dragon!.y)];
    w.step(STEP);
    expect(breathing(w.dragon!)).toBe(false);
    expect(w.course.slimes).toHaveLength(1);
  });
  it('is not hurt by touching a scientist, only by spikes and slime', () => {
    const touch = (add: (w: World) => void) => {
      const w = emptyWorld(true);
      w.dragon!.y = DRAGON.bottom;
      noFire(w);
      add(w);
      w.step(STEP);
      return w.dragon !== null;
    };
    const x = DRAGON.x - 40;
    expect(touch((w) => { w.course.hazards = [evil(x)]; })).toBe(true);
    for (const kind of ['pinUp', 'pinDown', 'pinS'] as const) {
      expect(touch((w) => { w.course.hazards = [{ kind, x, y: DRAGON.bottom - 20, ...SIZE[kind] }]; })).toBe(false);
    }
    expect(touch((w) => { w.course.slimes = [slimeAt(DRAGON.x, DRAGON.bottom)]; })).toBe(false);
  });
  it('breathes fire only in bursts', () => {
    const d = newDragon(400);
    expect(breathing(d)).toBe(false);
    d.age = DRAGON.slide + 0.1; expect(breathing(d)).toBe(true);
    d.age = DRAGON.slide + DRAGON.fire.length + 0.1; expect(breathing(d)).toBe(false);
    d.age = DRAGON.slide + DRAGON.fire.every + 0.1; expect(breathing(d)).toBe(true);
  });
});

describe('slime', () => {
  it('waits, then bounces to the same height each time, moving faster than the lab', () => {
    const w = emptyWorld(), s = newSlime(0.5, 300), ground = FLOOR - SLIME.r, tops: number[] = [];
    w.course.slimes = [s];
    run(w, 0.4); expect(s.x).toBe(SLIME.x);
    w.safe = 99;
    let top = ground, landings = 0;
    const from = w.course.distance, x = s.x;
    for (let i = 0; i < 1.9 / STEP; i++) {
      w.step(STEP);
      expect(s.y).toBeLessThanOrEqual(ground);
      top = Math.min(top, s.y);
      if (s.landings > landings) { landings = s.landings; tops.push(ground - top); top = ground; }
    }
    expect(tops.length).toBeGreaterThan(0);
    for (const t of tops) expect(Math.abs(t - 300)).toBeLessThan(6);
    expect(x - s.x).toBeGreaterThan(w.course.distance - from);
    expect(types(w)).toEqual(expect.arrayContaining(['lob', 'bounce']));
  });
  it('ends the run on foot, but only costs the dragon', () => {
    const a = emptyWorld(), box = playerBox(a.player);
    a.course.slimes = [slimeAt(180, box.y + 20)];
    run(a, 0.2); expect(a.crashed).toBe(true); expect(types(a)).toContain('splat');
    const b = emptyWorld(true); noFire(b);
    b.course.slimes = [slimeAt(430, b.dragon!.y)];
    run(b, 0.1); expect(b.crashed).toBe(false); expect(b.dragon).toBeNull();
  });
  it('arrives with no spikes or scientists around', () => {
    let seen = 0;
    const freddy = playerBox({ y: FLOOR, vy: 0 });
    for (let seed = 1; seed <= 20; seed++) {
      const c = new Course(seeded(seed), 80);
      for (let i = 0; i < 40 / STEP; i++) {
        c.advance(STEP);
        if (!c.slimes.some((s) => s.delay <= 0 && s.x > PLAYER.x)) continue;
        seen++;
        expect(c.hazards.filter((h) => h.x < freddy.x + freddy.w && h.x + h.w > freddy.x)).toEqual([]);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe("the dragon's entrance", () => {
  it('starts off screen and ends exactly where the dragon really is, before anything can hurt it', () => {
    expect(PLAYER.x + 30 + swoop(0).dx + 90).toBeLessThan(0); // 90: from the neck to the tip of the snout
    expect(swoop(ARRIVAL.end).dx).toBeCloseTo(0);
    expect(swoop(ARRIVAL.end).dy).toBeCloseTo(0);
    expect(ARRIVAL.end).toBeLessThan(DRAGON.safe);
  });
  it('has Freddy land upright in the saddle', () => {
    const { along, up, turn } = leap(ARRIVAL.leap);
    expect([along, up, turn % (2 * Math.PI)]).toEqual([1, 0, 0]);
  });
});

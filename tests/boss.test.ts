import { describe, expect, it } from 'vitest';
import { BOSS, SPEED, STEP } from '../src/config';
import { newBoss, type BossPhase } from '../src/game/boss';
import { seeded } from '../src/game/random';
import { World } from '../src/game/world';

const run = (w: World, seconds: number) => { for (let i = 0; i < Math.round(seconds / STEP); i++) w.step(STEP); };
/** Steps until the boss is in this phase. Freddy cannot be hurt meanwhile. */
function until(w: World, phase: BossPhase | 'away') {
  for (let i = 0; i < (BOSS.every + 20) / STEP; i++) {
    if ((w.boss?.phase ?? 'away') === phase) return;
    w.safe = 9;
    w.step(STEP);
  }
  throw new Error(`never reached ${phase}, still ${w.boss?.phase}`);
}
/** A world in which the boss is about to arrive. */
function fight(seed = 1) {
  const w = new World(seeded(seed));
  w.bossIn = 0;
  w.safe = 9;
  w.step(STEP);
  return w;
}
/** Waits for the next flask and puts it on Freddy, or moves it out of his reach. */
function flask(w: World, touch: boolean) {
  until(w, 'flask');
  if (touch) { w.boss!.flaskY = -500; Object.assign(w.boss!.flask!, { x: w.playerX, h: 2000 }); } // a flask as tall as the lab
  else w.boss!.flask!.x = -100;
  w.step(STEP);
}

describe('Dr. Rotten', () => {
  it('comes at his time, once the lab in front of Freddy is empty', () => {
    const w = new World(seeded(2));
    for (let i = 0; i < (BOSS.first - 1) / STEP; i++) { w.safe = 9; w.step(STEP); }
    expect(w.boss).toBeNull();
    until(w, 'wait');
    until(w, 'enter');
    expect(w.course.clear).toBe(true);
    until(w, 'attack');
    expect(w.boss!.attacks).toBe(1);
  });
  it('is beaten by three flasks, spills the apples, and the lab goes on', () => {
    const w = fight();
    for (let hit = 1; hit <= BOSS.hits; hit++) {
      flask(w, true);
      expect(w.boss!.phase).toBe('throw');
      run(w, BOSS.throwTime + 2 * STEP);
      expect(w.boss!.hits).toBe(hit);
    }
    expect(w.boss!.phase).toBe('broken');
    expect(w.course.apples.filter((a) => a.x >= BOSS.x).length).toBeGreaterThanOrEqual(BOSS.apples);
    const events = w.takeEvents().map((e) => e.type), count = (t: string) => events.filter((e) => e === t).length;
    expect([count('alarm'), count('hit'), count('beaten'), count('escape')]).toEqual([1, BOSS.hits - 1, 1, 0]);
    expect(w.course.wins).toBe(1);
    until(w, 'away');
    for (let i = 0; i < 10 / STEP; i++) { w.safe = 9; w.step(STEP); }
    expect(w.course.hazards.length + w.course.slimes.length + w.course.salvos.length).toBeGreaterThan(0);
    until(w, 'wait'); // and he comes back
  }, 20_000);
  it('counts a thrown flask once', () => {
    const w = fight();
    flask(w, true);
    run(w, BOSS.throwTime + 1);
    expect(w.boss!.hits).toBe(1);
  });
  it('escapes after his last attack; a missed flask costs nothing', () => {
    const w = fight();
    const { score } = w;
    for (let i = 1; i <= BOSS.attacks; i++) { expect(w.boss!.phase).not.toBe('escape'); flask(w, false); until(w, i < BOSS.attacks ? 'attack' : 'escape'); }
    expect(w.boss!.hits).toBe(0);
    expect(w.crashed).toBe(false);
    expect(w.score).toBeGreaterThanOrEqual(score);
    const events = w.takeEvents().map((e) => e.type);
    expect(events).toContain('escape');
    expect(events).not.toContain('beaten');
    until(w, 'away');
    expect(w.bossIn).toBeCloseTo(BOSS.every);
  });
  it('can still be beaten with the flask from his last attack', () => {
    const w = fight();
    for (let i = 1; i <= BOSS.attacks; i++) { flask(w, i > BOSS.attacks - BOSS.hits); if (i < BOSS.attacks) until(w, 'attack'); }
    run(w, BOSS.throwTime + 2 * STEP);
    expect(w.boss!.phase).toBe('broken');
  });
  it('never makes the same attack twice in a row', () => {
    const w = fight(), kinds: unknown[] = [];
    for (let i = 0; i < BOSS.attacks; i++) { until(w, 'attack'); kinds.push(w.boss!.last); flask(w, false); until(w, i < BOSS.attacks - 1 ? 'attack' : 'escape'); }
    kinds.forEach((k, i) => { if (i) expect(k).not.toBe(kinds[i - 1]); });
  });
  it('attacks harder after each hit and each time he was beaten', () => {
    const slimes = (hits: number, round: number) => {
      const w = fight();
      Object.assign(w.boss!, { hits, round });
      for (let i = 0; i < 2; i++) { until(w, 'attack'); if (w.boss!.last === 'slime') return w.course.slimes.length; flask(w, false); }
      throw new Error('no slime');
    };
    expect(slimes(0, 0)).toBe(BOSS.slimes.least);
    expect(slimes(1, 0)).toBe(BOSS.slimes.least + 1);
    expect(slimes(1, 1)).toBe(BOSS.slimes.least + 2);
    expect(slimes(2, 9)).toBe(BOSS.slimes.most);
  });
  it('makes the lab gradually faster when beaten, but only twice', () => {
    const w = new World(seeded(1)), c = w.course;
    c.elapsed = SPEED.rampTime;
    c.wins = 1; c.advance(STEP); expect(c.speed).toBeLessThan(SPEED.max + 1);
    for (let i = 0; i < 10 / STEP; i++) c.advance(STEP);
    expect(c.speed).toBe(SPEED.max + SPEED.perWin);
    c.wins = 5; for (let i = 0; i < 20 / STEP; i++) c.advance(STEP);
    expect(c.speed).toBe(SPEED.max + 2 * SPEED.perWin);
  });
  it('can hurt Freddy, which ends the run', () => {
    const w = fight();
    until(w, 'attack');
    w.safe = 0;
    for (let i = 0; i < 40 / STEP && !w.crashed; i++) w.step(STEP); // Freddy just runs, so something finds him
    expect(w.crashed).toBe(true);
    expect(w.boss).not.toBeNull();
  });
  it('is gone in a new run', () => {
    const w = new World(seeded(1));
    expect(w.boss).toBeNull();
    expect(w.bossIn).toBe(BOSS.first);
    expect(newBoss().hits).toBe(0);
  });
});

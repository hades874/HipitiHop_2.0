import { BOSS, COURSE, DRAGON, FLOOR, HELPER, PLAYER, SIZE, SLIME, SPEED, VIEW } from '../config';
import type { Box } from './geometry';
import type { Random } from './random';
import { lobbedSlime, moveSlime, newSlime, slimeTime, type Slime } from './slime';

export type PinKind = 'pinUp' | 'pinDown' | 'pinS';
export type HazardKind = PinKind | 'evil';
export interface Hazard extends Box { kind: HazardKind }
export interface Apple extends Box { taken: boolean }
/** A Good Scientist with a dragon flask to give. */
export interface Helper extends Box { given: boolean }

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const mix = (r: { start: number; end: number }, t: number) => r.start + (r.end - r.start) * t;

/** 0 at the start of a run, 1 at full speed; rises evenly in between. */
export const difficulty = (elapsed: number): number => clamp01(elapsed / SPEED.rampTime);
export const speedAt = (elapsed: number): number =>
  SPEED.start + (SPEED.max - SPEED.start) * difficulty(elapsed);

/** The parts of a hazard that hurt, slightly smaller than what is drawn. */
export function hazardBoxes(h: Hazard): Box[] {
  if (h.kind === 'evil') {
    return [
      { x: h.x + 10, y: h.y + 72, w: 42, h: h.h - 72 }, // the scientist
      { x: h.x + 26, y: h.y + 6, w: 40, h: 60 }, // his net
    ];
  }
  return [{ x: h.x + 5, y: h.y + 5, w: h.w - 10, h: h.h - 10 }];
}

type Pattern = (c: Course, x: number, speed: number) => number;

/** Each pattern places its pieces from x onwards and returns where it ends. */
const patterns: Record<string, { from: number; weight: number; place: Pattern }> = {
  apples: { from: 0, weight: 1, place: (c, x) => {
    const y = c.between(330, 560), rise = c.between(-22, 22);
    return c.appleRow(x, y, 5, rise);
  } },
  floorSpikes: { from: 0, weight: 2, place: (c, x) => {
    c.pin('pinUp', x, FLOOR - SIZE.pinUp.h);
    c.appleRow(x + 42, FLOOR - c.between(150, 210), 3);
    return x + SIZE.pinUp.w;
  } },
  evil: { from: 0, weight: 3, place: (c, x) => {
    c.evil(x);
    c.appleRow(x - 6, FLOOR - SIZE.evil.h - c.between(70, 130), 3);
    return x + SIZE.evil.w;
  } },
  single: { from: 0, weight: 3, place: (c, x) => {
    const kind = c.pick<PinKind>(['pinUp', 'pinDown', 'pinS']);
    const y = c.between(230, 450);
    c.pin(kind, x, y);
    const above = c.chance(0.5);
    c.appleRow(x + 6, above ? y - 85 : y + SIZE[kind].h + 52, 5);
    return x + SIZE[kind].w;
  } },
  gate: { from: 8, weight: 3, place: (c, x) => c.gate(x, c.between(230, 530)) },
  evilGate: { from: 20, weight: 2, place: (c, x) => {
    c.evil(x + 50);
    const middle = FLOOR - SIZE.evil.h - c.opening / 2;
    c.pin('pinDown', x, middle - c.opening / 2 - SIZE.pinDown.h);
    c.appleRow(x + 42, middle - SIZE.apple.h / 2, 3);
    return x + SIZE.pinDown.w;
  } },
  stairs: { from: 25, weight: 2, place: (c, x, speed) => {
    const heights = c.chance(0.5) ? [470, 355, 240] : [240, 355, 470];
    const kind = c.pick<PinKind>(['pinUp', 'pinDown', 'pinS']);
    const stride = SIZE.pinS.w + speed * 0.45;
    heights.forEach((y, i) => {
      c.pin(kind, x + i * stride, y);
      c.appleRow(x + i * stride + 42, y - 80, i === 1 ? 3 : 0);
    });
    return x + 2 * stride + SIZE.pinS.w;
  } },
  zigzag: { from: 45, weight: 2, place: (c, x, speed) => {
    const high = c.between(230, 300), low = c.between(450, 530);
    const [first, second] = c.chance(0.5) ? [high, low] : [low, high];
    const end = c.gate(x, first);
    return c.gate(end + speed * 0.95, second);
  } },
  /** An empty stretch, long enough for the slimes to come and go before the next hazard. */
  slimes: { from: SLIME.first, weight: 2.5, place: (c, x, speed) => {
    const count = c.elapsed < SLIME.severalFrom ? 1 : c.pick([1, 2, 3]);
    c.salvos.push({ x, count });
    c.appleRow(x + speed * 0.8, c.between(300, 560), 5);
    return x + speed * (slimeTime(count, speed, PLAYER.x) + 0.2) - c.gap;
  } },
};

/** The Good Scientist: time to land before him, and time to take off after him. */
const helperPattern: Pattern = (c, x, speed) => {
  c.helpers.push({ x: x + speed * 0.3, y: FLOOR - SIZE.helper.h, ...SIZE.helper, given: false });
  return x + speed * 1.3 + SIZE.helper.w;
};

/** The endless lab: decides what comes next and scrolls it towards Freddy. */
export class Course {
  hazards: Hazard[] = [];
  apples: Apple[] = [];
  helpers: Helper[] = [];
  slimes: Slime[] = [];
  /** Slimes still to come: they start once the hazard before their stretch has gone by. */
  salvos: { x: number; count: number }[] = [];
  distance = 0;
  /** Times the boss was beaten in this run. */
  wins = 0;
  private boost = 0; // extra speed, which rises gradually to what the wins are worth
  private nextX = COURSE.firstPatternX;
  private last = '';
  private helperIn = HELPER.first;
  private dragon = false;
  /** The dragon has just come: an evil scientist is next, for it to burn. */
  private prey = false;
  /** During a boss fight the lab adds nothing of its own. */
  private held = false;

  constructor(private random: Random, public elapsed = 0) { this.fill(); }

  get speed(): number { return speedAt(this.elapsed) + this.boost; }
  /** Free distance between patterns. */
  get gap(): number { return this.speed * mix(COURSE.breather, difficulty(this.elapsed)); }
  get opening(): number { return mix(COURSE.opening, difficulty(this.elapsed)); }

  advance(dt: number): void {
    const dx = this.speed * dt;
    this.elapsed += dt;
    this.boost = Math.min(this.boost + 10 * dt, SPEED.perWin * Math.min(this.wins, SPEED.wins));
    this.distance += dx;
    this.nextX -= dx;
    for (const list of [this.hazards, this.apples, this.helpers, this.salvos]) for (const o of list) o.x -= dx;
    const visible = (o: Box) => o.x + o.w > -40;
    if (this.hazards[0] && !visible(this.hazards[0])) this.hazards = this.hazards.filter(visible);
    if (this.apples[0] && !visible(this.apples[0])) this.apples = this.apples.filter(visible);
    if (this.helpers[0] && !visible(this.helpers[0])) this.helpers.shift();

    while (this.salvos[0] && this.salvos[0].x <= PLAYER.x + this.gap) {
      const { count } = this.salvos.shift()!;
      for (let i = 0; i < count; i++) this.slimes.push(newSlime(i * SLIME.stagger, this.between(SLIME.heights.low, SLIME.heights.high)));
    }
    for (const s of this.slimes) moveSlime(s, dt, this.speed);
    if (this.slimes[0] && this.slimes[0].x < -60) this.slimes.shift();

    if (this.held) return;
    if (!this.dragon) this.helperIn -= dt;
    this.fill();
  }

  /** No Good Scientist while Freddy has a dragon; the wait for the next one starts when it is gone. */
  setDragon(on: boolean): void {
    this.dragon = on;
    this.prey = on;
    this.helperIn = HELPER.every;
  }

  hold(): void { this.held = true; }
  resume(): void {
    this.held = false;
    this.nextX = VIEW.w + 60;
    this.helperIn = Math.max(this.helperIn, HELPER.afterBoss);
  }
  /** Nothing dangerous is left in front of Freddy. */
  get clear(): boolean {
    return !this.salvos.length && !this.hazards.some((h) => h.x + h.w > 0)
      && !this.slimes.some((s) => s.x > 0);
  }

  /** Removes every hazard and slime on screen and returns them. */
  clearScreen(): (Hazard | Slime)[] {
    const gone = [...this.hazards.filter((h) => h.x < VIEW.w), ...this.slimes.filter((s) => s.delay <= 0 && s.x > 0 && s.x < VIEW.w)];
    this.hazards = this.hazards.filter((h) => h.x >= VIEW.w);
    this.slimes = [];
    return gone;
  }

  private fill(): void {
    while (this.nextX < VIEW.w + 60) {
      const helper = this.helperIn <= 0 && !this.dragon;
      if (helper) this.helperIn = HELPER.every;
      const place = helper ? helperPattern : this.choose().place;
      this.nextX = place(this, this.nextX, this.speed) + this.gap;
    }
  }

  private choose() {
    if (this.prey) {
      this.prey = false;
      this.last = 'evil';
      return patterns.evil!;
    }
    const weight = (name: string) => patterns[name]!.weight * (this.dragon && name.startsWith('evil') ? DRAGON.evil : 1);
    const open = Object.entries(patterns).filter(([name, p]) => p.from <= this.elapsed && name !== this.last);
    let roll = this.random() * open.reduce((sum, [name]) => sum + weight(name), 0);
    const [name, pattern] = open.find(([name]) => (roll -= weight(name)) < 0) ?? open[0]!;
    this.last = name;
    return pattern;
  }

  // Building blocks for the patterns
  between(a: number, b: number): number { return a + this.random() * (b - a); }
  chance(p: number): boolean { return this.random() < p; }
  pick<T>(items: T[]): T { return items[Math.floor(this.random() * items.length)]!; }

  pin(kind: PinKind, x: number, y: number): void { this.hazards.push({ kind, x, y, ...SIZE[kind] }); }
  evil(x: number): void { this.hazards.push({ kind: 'evil', x, y: FLOOR - SIZE.evil.h, ...SIZE.evil }); }
  /** Slime from the boss's cannon. */
  lob(delay: number): void {
    const { x, y } = BOSS.cannon;
    this.slimes.push(lobbedSlime(delay, this.between(FLOOR - SLIME.r - y, SLIME.heights.high), x, y));
  }
  /** The boss's stolen apples, in a gentle wave starting at his broken machine. */
  spill(): void {
    const x = BOSS.x + 70;
    for (let i = 0; i < BOSS.apples; i++) {
      this.apples.push({ x: x + i * SIZE.appleGap, y: 420 + 110 * Math.sin(i / 6), ...SIZE.apple, taken: false });
    }
    this.nextX = x + BOSS.apples * SIZE.appleGap + this.gap;
  }
  appleRow(x: number, y: number, count: number, rise = 0): number {
    for (let i = 0; i < count; i++) {
      this.apples.push({ x: x + i * SIZE.appleGap, y: y + i * rise, ...SIZE.apple, taken: false });
    }
    return x + count * SIZE.appleGap;
  }
  /** Two barriers with an opening between them. */
  gate(x: number, middle: number): number {
    const upper = this.pick<PinKind>(['pinDown', 'pinS']);
    const lowerTop = middle + this.opening / 2;
    const lower = lowerTop + SIZE.pinS.h > FLOOR ? 'pinUp' : this.pick<PinKind>(['pinUp', 'pinS']);
    this.pin(upper, x, middle - this.opening / 2 - SIZE[upper].h);
    this.pin(lower, x, Math.min(lowerTop, FLOOR - SIZE[lower].h));
    this.appleRow(x + 42, middle - SIZE.apple.h / 2, 3);
    return x + SIZE.pinS.w;
  }
}

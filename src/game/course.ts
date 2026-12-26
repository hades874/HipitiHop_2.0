import { COURSE, FLOOR, HELPER, MISSILE, PLAYER, SIZE, SPEED, VIEW } from '../config';
import type { Box } from './geometry';
import { moveMissile, newMissile, salvoTime, type Missile } from './missile';
import type { Random } from './random';

export type PinKind = 'pinUp' | 'pinDown' | 'pinS';
export type HazardKind = PinKind | 'evil';
export interface Hazard extends Box { kind: HazardKind }
export interface Apple extends Box { taken: boolean }
/** A Good Scientist with a dragon flask to give. */
export interface Helper extends Box { given: boolean }

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const mix = (r: { start: number; end: number }, t: number) => r.start + (r.end - r.start) * t;

/** 0 at the start of a run, 1 at full speed; rises quickly at first and then levels off. */
export function difficulty(elapsed: number): number {
  const p = clamp01(elapsed / SPEED.rampTime);
  return p * (2 - p);
}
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
  /** An empty stretch, long enough for the missiles to come and go before the next hazard. */
  missiles: { from: MISSILE.first, weight: 2.5, place: (c, x, speed) => {
    const count = c.elapsed < MISSILE.severalFrom ? 1 : c.pick([1, 2, 3]);
    c.salvos.push({ x, count });
    c.appleRow(x + speed * 0.8, c.between(300, 560), 5);
    return x + speed * (salvoTime(count, speed, PLAYER.x) + 0.2) - c.gap;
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
  missiles: Missile[] = [];
  /** Missiles still to come: they start once the hazard before their stretch has gone by. */
  salvos: { x: number; count: number }[] = [];
  distance = 0;
  private nextX = COURSE.firstPatternX;
  private last = '';
  private helperIn = HELPER.first;
  private dragon = false;

  constructor(private random: Random, public elapsed = 0) { this.fill(); }

  get speed(): number { return speedAt(this.elapsed); }
  /** Free distance between patterns. */
  get gap(): number { return this.speed * mix(COURSE.breather, difficulty(this.elapsed)); }
  get opening(): number { return mix(COURSE.opening, difficulty(this.elapsed)); }

  advance(dt: number): void {
    const dx = this.speed * dt;
    this.elapsed += dt;
    this.distance += dx;
    this.nextX -= dx;
    for (const list of [this.hazards, this.apples, this.helpers, this.salvos]) for (const o of list) o.x -= dx;
    const visible = (o: Box) => o.x + o.w > -40;
    if (this.hazards[0] && !visible(this.hazards[0])) this.hazards = this.hazards.filter(visible);
    if (this.apples[0] && !visible(this.apples[0])) this.apples = this.apples.filter(visible);
    if (this.helpers[0] && !visible(this.helpers[0])) this.helpers.shift();

    while (this.salvos[0] && this.salvos[0].x <= PLAYER.x + this.gap) {
      const { count } = this.salvos.shift()!;
      for (let i = 0; i < count; i++) this.missiles.push(newMissile(i * MISSILE.stagger));
    }
    for (const m of this.missiles) moveMissile(m, dt, this.speed);
    if (this.missiles[0] && this.missiles[0].x < -900) this.missiles.shift(); // its smoke is gone too

    if (!this.dragon) this.helperIn -= dt;
    this.fill();
  }

  /** No Good Scientist while Freddy has a dragon; the wait for the next one starts when it is gone. */
  setDragon(on: boolean): void {
    this.dragon = on;
    this.helperIn = HELPER.every;
  }

  /** Removes every hazard and missile on screen and returns them. */
  clearScreen(): (Hazard | Missile)[] {
    const gone = [...this.hazards.filter((h) => h.x < VIEW.w), ...this.missiles.filter((m) => m.phase === 'fly' && m.x > 0)];
    this.hazards = this.hazards.filter((h) => h.x >= VIEW.w);
    this.missiles = [];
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
    const open = Object.entries(patterns).filter(([name, p]) => p.from <= this.elapsed && name !== this.last);
    let roll = this.random() * open.reduce((sum, [, p]) => sum + p.weight, 0);
    const [name, pattern] = open.find(([, p]) => (roll -= p.weight) < 0) ?? open[0]!;
    this.last = name;
    return pattern;
  }

  // Building blocks for the patterns
  between(a: number, b: number): number { return a + this.random() * (b - a); }
  chance(p: number): boolean { return this.random() < p; }
  pick<T>(items: T[]): T { return items[Math.floor(this.random() * items.length)]!; }

  pin(kind: PinKind, x: number, y: number): void { this.hazards.push({ kind, x, y, ...SIZE[kind] }); }
  evil(x: number): void { this.hazards.push({ kind: 'evil', x, y: FLOOR - SIZE.evil.h, ...SIZE.evil }); }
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

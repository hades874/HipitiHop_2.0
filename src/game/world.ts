import { DRAGON, FLOOR, MISSILE, PLAYER } from '../config';
import { Course, hazardBoxes } from './course';
import { breathing, fireBox, headBox, moveDragon, newDragon, type Dragon } from './dragon';
import { overlaps, type Box } from './geometry';
import { missileBox, type Missile, type MissilePhase } from './missile';
import { hop, movePlayer, newPlayer, playerBox, type Player } from './player';
import type { Random } from './random';

export type GameEvent =
  | { type: 'hop' | 'crash' | 'fire' | 'warn' | 'lock' | 'launch' }
  | { type: 'apple' | 'boom' | 'dragon' | 'lost'; x: number; y: number };

const SOUND: Partial<Record<MissilePhase, 'warn' | 'lock' | 'launch'>> = { track: 'warn', lock: 'lock', fly: 'launch' };
const middle = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const ease = (t: number) => t * t * (3 - 2 * t);

/** One run of the game, from the first step to the crash. A new run is a new World. */
export class World {
  readonly player: Player = newPlayer();
  readonly course: Course;
  dragon: Dragon | null = null;
  score = 0;
  crashed = false;
  /** Seconds left in which nothing can hurt Freddy. */
  safe = 0;
  private held = false;
  private slide = 0; // 0 at Freddy's place on foot, 1 at the dragon's
  private events: GameEvent[] = [];

  constructor(random: Random = Math.random) { this.course = new Course(random); }

  /** Left edge of Freddy on foot. */
  get playerX(): number { return PLAYER.x + ease(this.slide) * (DRAGON.x - 101 - PLAYER.x); }
  /** The dragon's neck. */
  get dragonX(): number { return PLAYER.x + 30 + ease(this.slide) * (DRAGON.x - PLAYER.x - 30); }

  /** Hop on foot; on the dragon, rise until release(). */
  press(): void {
    if (this.crashed) return;
    this.held = true;
    if (this.dragon) return;
    hop(this.player);
    this.events.push({ type: 'hop' });
  }
  release(): void { this.held = false; }

  step(dt: number): void {
    const { course, player } = this;
    if (this.dragon) {
      const before = breathing(this.dragon);
      moveDragon(this.dragon, this.held, dt);
      if (!before && breathing(this.dragon)) this.events.push({ type: 'fire' });
    } else movePlayer(player, dt); // after a crash Freddy still drops to the floor
    if (this.crashed) return;

    this.slide = Math.max(0, Math.min(1, this.slide + (this.dragon ? dt : -dt) / DRAGON.slide));
    this.safe = Math.max(0, this.safe - dt);
    this.advance(dt);

    const me = this.body();
    for (const apple of course.apples) {
      if (apple.taken || !overlaps(me, apple)) continue;
      apple.taken = true;
      this.score++;
      this.events.push({ type: 'apple', x: apple.x, y: apple.y });
    }
    const helper = course.helpers.find((h) => !h.given && overlaps(me, h));
    if (helper && !this.dragon) { helper.given = true; this.mount(); return; }

    if (this.dragon && breathing(this.dragon)) this.burn(fireBox(this.dragon, this.dragonX));
    if (this.safe > 0) return;
    const missile = course.missiles.find((m) => m.phase === 'fly' && overlaps(me, missileBox(m)));
    if (missile) this.explode(missile);
    if (missile || course.hazards.some((h) => hazardBoxes(h).some((b) => overlaps(me, b)))) this.hit();
  }

  private body(): Box { return this.dragon ? headBox(this.dragon, this.dragonX) : playerBox(this.player, this.playerX); }

  /** Moves the lab. Missiles aim at Freddy until they lock. */
  private advance(dt: number): void {
    const phases = new Map(this.course.missiles.map((m) => [m, m.phase]));
    this.course.advance(dt);
    const target = middle(this.body()).y;
    for (const m of this.course.missiles) {
      if (m.phase === 'wait' || m.phase === 'track') m.y = target;
      const sound = SOUND[m.phase];
      if (sound && phases.get(m) !== m.phase) this.events.push({ type: sound });
    }
  }

  private mount(): void {
    const { x, y } = middle(playerBox(this.player, this.playerX));
    this.dragon = newDragon(y);
    this.safe = DRAGON.safe;
    this.course.setDragon(true);
    this.events.push({ type: 'dragon', x, y });
  }

  private burn(fire: Box): void {
    const { course } = this;
    for (const m of course.missiles.filter((m) => m.phase === 'fly' && overlaps(fire, missileBox(m)))) this.explode(m);
    const burned = course.hazards.filter((h) => h.kind === 'evil' && hazardBoxes(h).some((b) => overlaps(fire, b)));
    if (!burned.length) return;
    course.hazards = course.hazards.filter((h) => !burned.includes(h));
    for (const h of burned) this.events.push({ type: 'boom', ...middle(h) });
  }

  private explode(m: Missile): void {
    this.course.missiles = this.course.missiles.filter((other) => other !== m);
    this.events.push({ type: 'boom', x: m.x + MISSILE.w / 2, y: m.y });
  }

  /** Costs the dragon if there is one, otherwise the run. */
  private hit(): void {
    if (!this.dragon) {
      this.crashed = true;
      this.events.push({ type: 'crash' });
      return;
    }
    const { y } = this.dragon;
    this.events.push({ type: 'lost', x: this.dragonX, y });
    this.player.y = Math.min(y + 30, FLOOR);
    this.player.vy = -260;
    this.dragon = null;
    this.safe = DRAGON.safe;
    this.course.setDragon(false);
    for (const gone of this.course.clearScreen()) {
      this.events.push({ type: 'boom', ...middle('kind' in gone ? gone : missileBox(gone)) });
    }
  }

  /** Everything that happened since the last call, for sounds and effects. */
  takeEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }
}

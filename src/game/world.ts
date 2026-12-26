import { BOSS, DRAGON, FLOOR, PLAYER } from '../config';
import { moveBoss, newBoss, throwFlask, type Boss } from './boss';
import { Course, hazardBoxes, type Hazard } from './course';
import { breathing, fireBox, headBox, moveDragon, newDragon, type Dragon } from './dragon';
import { overlaps, type Box } from './geometry';
import { hop, movePlayer, newPlayer, playerBox, type Player } from './player';
import type { Random } from './random';
import { slimeBox, type Slime } from './slime';

export type GameEvent =
  | { type: 'hop' | 'crash' | 'fire' | 'throw' | 'lob' | 'alarm' | 'escape' }
  | { type: 'apple' | 'boom' | 'dragon' | 'lost' | 'hit' | 'beaten' | 'bounce' | 'splat'; x: number; y: number };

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
  boss: Boss | null = null;
  /** Seconds until the boss comes. */
  bossIn = BOSS.first;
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
      this.aim(this.dragon);
      if (!before && breathing(this.dragon)) this.events.push({ type: 'fire' });
    } else movePlayer(player, dt); // after a crash Freddy still drops to the floor
    if (this.crashed) return;

    this.slide = Math.max(0, Math.min(1, this.slide + (this.dragon ? dt : -dt) / DRAGON.slide));
    this.safe = Math.max(0, this.safe - dt);
    this.advance(dt);
    this.fight(dt);

    const me = this.body();
    for (const apple of course.apples) {
      if (apple.taken || !overlaps(me, apple)) continue;
      apple.taken = true;
      this.score++;
      this.events.push({ type: 'apple', x: apple.x, y: apple.y });
    }
    const helper = course.helpers.find((h) => !h.given && overlaps(me, h));
    if (helper && !this.dragon) { helper.given = true; this.mount(); return; }

    if (this.dragon) {
      if (breathing(this.dragon)) this.burn(fireBox(this.dragon, this.dragonX));
      this.burnEvil(me); // evil scientists are no match for the dragon, even without fire
    }
    if (this.safe > 0) return;
    const slime = course.slimes.find((s) => s.delay <= 0 && overlaps(me, slimeBox(s)));
    if (slime) this.splat(slime);
    if (slime || course.hazards.some((h) => hazardBoxes(h).some((b) => overlaps(me, b)))) this.hit();
  }

  private body(): Box { return this.dragon ? headBox(this.dragon, this.dragonX) : playerBox(this.player, this.playerX); }

  /** Moves the lab, and notices slimes setting off and landing. */
  private advance(dt: number): void {
    const before = new Map(this.course.slimes.map((s) => [s, { waiting: s.delay > 0, landings: s.landings }]));
    this.course.advance(dt);
    for (const s of this.course.slimes) {
      const was = before.get(s);
      if (was?.waiting && s.delay <= 0) this.events.push({ type: 'lob' });
      if (was && s.landings > was.landings) this.events.push({ type: 'bounce', x: s.x, y: FLOOR });
    }
  }

  private fight(dt: number): void {
    const { course } = this;
    if (!this.boss) {
      if ((this.bossIn -= dt) > 0) return;
      this.boss = newBoss(course.wins);
      course.hold();
    }
    const b = this.boss, before = b.phase;
    moveBoss(b, course, dt);
    if (b.phase === 'flask' && overlaps(this.body(), b.flask!)) {
      throwFlask(b);
      this.events.push({ type: 'throw' });
    }
    if (b.phase === before) return;
    if (before === 'throw') this.events.push({ type: b.phase === 'broken' ? 'beaten' : 'hit', ...BOSS.target });
    if (b.phase === 'enter') this.events.push({ type: 'alarm' });
    if (b.phase === 'escape') this.events.push({ type: 'escape' });
    if (b.phase === 'broken' || b.phase === 'escape') course.resume();
    if (b.phase === 'broken') { course.wins++; course.spill(); }
    if (b.phase === 'gone') {
      this.boss = null;
      this.bossIn = BOSS.every;
    }
  }

  private mount(): void {
    const { x, y } = middle(playerBox(this.player, this.playerX));
    this.dragon = newDragon(y);
    this.safe = DRAGON.safe;
    this.course.setDragon(true);
    this.events.push({ type: 'dragon', x, y });
  }

  /** Breathes fire at an evil scientist as he comes within reach, without waiting for the next burst. */
  private aim(d: Dragon): void {
    if (d.age < DRAGON.slide || breathing(d)) return;
    const fire = fireBox(d, this.dragonX), reach = { ...fire, w: fire.w + DRAGON.fire.notice };
    if (this.evilIn(reach).length) d.aimed = DRAGON.fire.length;
  }

  private evilIn(box: Box): Hazard[] {
    return this.course.hazards.filter((h) => h.kind === 'evil' && hazardBoxes(h).some((b) => overlaps(box, b)));
  }

  private burn(fire: Box): void {
    for (const s of this.course.slimes.filter((s) => s.delay <= 0 && overlaps(fire, slimeBox(s)))) this.splat(s);
    this.burnEvil(fire);
  }

  private burnEvil(box: Box): void {
    const { course } = this, burned = this.evilIn(box);
    if (!burned.length) return;
    course.hazards = course.hazards.filter((h) => !burned.includes(h));
    for (const h of burned) this.events.push({ type: 'boom', ...middle(h) });
  }

  private splat(s: Slime): void {
    this.course.slimes = this.course.slimes.filter((other) => other !== s);
    this.events.push({ type: 'splat', x: s.x, y: s.y });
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
      this.events.push('kind' in gone ? { type: 'boom', ...middle(gone) } : { type: 'splat', x: gone.x, y: gone.y });
    }
  }

  /** Everything that happened since the last call, for sounds and effects. */
  takeEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }
}

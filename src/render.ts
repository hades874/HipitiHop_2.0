import { ARRIVAL, leap, swoop } from './arrival';
import { BOSS, DRAGON, FLOOR, PLAYER, SIZE, SLIME, SPEED, STEP, VIEW } from './config';
import type { Boss } from './game/boss';
import type { HazardKind } from './game/course';
import { breathing, type Dragon } from './game/dragon';
import { onFloor } from './game/player';
import type { Slime } from './game/slime';
import type { GameEvent, World } from './game/world';

const FILES = {
  lab: 'bg/lab.webp',
  f1: 'characters/f1.png', f2: 'characters/f2.png',
  run1: 'characters/run1.png', run2: 'characters/run2.png', run3: 'characters/run3.png', run4: 'characters/run4.png',
  run5: 'characters/run5.png', run6: 'characters/run6.png', run7: 'characters/run7.png', run8: 'characters/run8.png',
  evil: 'characters/evilscientistnet.png',
  goodOffer: 'characters/goodOffer.png', goodCheer: 'characters/goodCheer.png',
  flask1: 'characters/flask1.png', flask2: 'characters/flask2.png', flask3: 'characters/flask3.png',
  head: 'dragon/head.png', headOpen: 'dragon/headOpen.png', tail: 'dragon/tail.png',
  body1: 'dragon/body1.png', body2: 'dragon/body2.png', body3: 'dragon/body3.png', body4: 'dragon/body4.png',
  fire1: 'dragon/fire1.png', fire2: 'dragon/fire2.png', fire3: 'dragon/fire3.png',
  slimeRound: 'slime/slimeRound.png', slimeTall: 'slime/slimeTall.png', slimeFlat: 'slime/slimeFlat.png',
  boom1: 'effects/boom1.png', boom2: 'effects/boom2.png', boom3: 'effects/boom3.png', boom4: 'effects/boom4.png',
  machine: 'boss/machine.png', machineLaugh: 'boss/machineLaugh.png', machineHit: 'boss/machineHit.png', machineBroken: 'boss/machineBroken.png',
  flames1: 'boss/flames1.png', flames2: 'boss/flames2.png', flames3: 'boss/flames3.png', net: 'boss/net.png', netTorn: 'boss/netTorn.png',
  redFlask1: 'boss/redFlask1.png', redFlask2: 'boss/redFlask2.png', redFlask3: 'boss/redFlask3.png',
  apple: 'apple.png', pinUp: 'obs/pinUp.png', pinDown: 'obs/pinDown.png', pinS: 'obs/pinS.png',
} satisfies Record<string, string> & Record<HazardKind, string>;
type ImageName = keyof typeof FILES;
type Images = Record<ImageName, HTMLImageElement>;

export async function loadImages(): Promise<Images> {
  const entries = await Promise.all(Object.entries(FILES).map(async ([name, file]) => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}assets/${file}`;
    await img.decode();
    return [name, img] as const;
  }));
  return Object.fromEntries(entries) as Images;
}

const RUN = ['run1', 'run2', 'run3', 'run4', 'run5', 'run6', 'run7', 'run8'] as const;
/** Full strides per second. His steps get longer as well as faster, so his legs never turn into a blur. */
const strides = (speed: number) => 2.2 + (1.2 * (speed - SPEED.start)) / (SPEED.max - SPEED.start);
const HUD_FONT = 'bold 30px Calibri, Carlito, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
const PIXEL = 2.75 / 4; // the files are drawn at 4 times their pixel grid; one of those pixels is 2.75 units in the game
const FLASKS = ['flask1', 'flask2', 'flask3'] as const;
const RED_FLASKS = ['redFlask1', 'redFlask2', 'redFlask3'] as const;
const JETS = ['flames1', 'flames2', 'flames3'] as const;
const FIRES = ['fire1', 'fire2', 'fire3'] as const;
const BOOMS = ['boom1', 'boom2', 'boom3', 'boom4'] as const;
const BOOM_FRAME = 0.09;
/** The dragon from neck to tail: what to draw, how far behind the head. */
const BODY = (['body1', 'body1', 'body1', 'body1', 'body2', 'body2', 'body3', 'body3', 'body4', 'tail'] as const)
  .map((image, i) => ({ image, dx: -34 - i * 33 + (image === 'tail' ? 6 : 0), delay: i * 0.085 }));

interface Pop { x: number; y: number; age: number }
interface Boom extends Pop { size: number; onBoss: boolean }
interface Spark extends Pop { vx: number; vy: number; life: number; size: number; colour: string }
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const MAGIC = ['#a4d040', '#c6e86a', '#7de8f0', '#ffffff'];
const GOO = ['#c04ad8', '#8a2cae', '#e88cf4'];
const DUST = ['#fbe7a6', '#ffffff', '#c6e86a'];

export class Renderer {
  private g: CanvasRenderingContext2D;
  private pops: Pop[] = [];
  private booms: Boom[] = [];
  private sparks: Spark[] = [];
  private stride = 0;
  private lastAge = 0; // the dragon's age in the previous frame
  private clock = 0;
  private crashAge = 0;
  private sinceHit = 9; // seconds since a flask hit the boss
  private calm = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private canvas: HTMLCanvasElement, private images: Images) {
    this.g = canvas.getContext('2d', { alpha: false })!;
  }

  resize(cssWidth: number): void {
    const width = Math.round(Math.min(cssWidth * devicePixelRatio, VIEW.w * 2));
    this.canvas.width = width;
    this.canvas.height = Math.round((width * VIEW.h) / VIEW.w);
  }

  reset(): void { this.pops = []; this.booms = []; this.sparks = []; this.stride = 0; this.lastAge = 0; this.crashAge = 0; this.sinceHit = 9; }

  react(e: GameEvent): void {
    if (e.type === 'apple') this.pops.push({ x: e.x, y: e.y, age: 0 });
    const onBoss = 'x' in e && e.x === BOSS.target.x && e.y === BOSS.target.y;
    const boom = (dx: number, size: number, wait = 0) => { if ('x' in e) this.booms.push({ x: e.x + dx, y: e.y, age: -wait, size, onBoss }); };
    if (e.type === 'boom') boom(0, 1.1);
    if (e.type === 'dragon') { this.lastAge = 0; this.burst(e.x, e.y, 26, 420, MAGIC); }
    if (e.type === 'boom' && onBoss) this.sinceHit = 0;
    if (e.type === 'bounce') this.burst(e.x, e.y - 8, 5, 170, GOO);
    if (e.type === 'splat') this.burst(e.x, e.y, 26, 420, GOO);
    if (e.type === 'beaten') { boom(0, 1.5); boom(120, 1.3, 0.15); boom(40, 1.2, 0.4); boom(150, 1.4, 0.65); }
    if (e.type === 'lost') { boom(40, 1.5); boom(-90, 1.2, 0.08); boom(-210, 1, 0.16); }
  }

  /** `ahead` is time not yet simulated; drawing that far ahead keeps motion smooth on any display. */
  draw(world: World, dt: number, ahead: number, showScore: boolean): void {
    const { g, images } = this;
    const scale = this.canvas.width / VIEW.w;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';

    this.clock += dt;
    if (world.crashed) this.crashAge += dt;
    if (world.crashed && !this.calm.matches && this.crashAge < 0.3) {
      const s = (1 - this.crashAge / 0.3) * 9;
      g.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }

    const { course, dragon } = world;
    // the roar shakes the lab a little
    const roar = dragon ? dragon.age - ARRIVAL.roar : -1;
    if (roar >= 0 && roar < 0.28 && dt > 0 && !this.calm.matches) {
      const s = (1 - roar / 0.28) * 7;
      g.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    if (!world.crashed) this.stride = (this.stride + strides(course.speed) * dt) % 1;
    const shift = world.crashed ? 0 : course.speed * ahead;
    const start = -((course.distance + shift) % VIEW.w);
    // 1 unit of overlap hides hairline gaps between the two copies
    for (const x of [start, start + VIEW.w]) g.drawImage(images.lab, x, 0, VIEW.w + 1, VIEW.h);

    for (const h of course.helpers) {
      g.drawImage(images[h.given ? 'goodCheer' : 'goodOffer'], h.x - shift, h.y, h.w, h.h);
      if (!h.given) this.sprite(this.frame(FLASKS, 6), h.x - shift + 13, h.y + 20 + Math.sin(this.clock * 5) * 1.5, 0, 0.5);
    }
    for (const a of course.apples) if (!a.taken) g.drawImage(images.apple, a.x - shift, a.y, a.w, a.h);
    for (const h of course.hazards) g.drawImage(images[h.kind], h.x - shift, h.y, h.w, h.h);

    for (const s of course.slimes) this.drawSlime(s, world.crashed ? 0 : ahead, course.speed);
    if (world.boss) {
      this.drawBoss(world.boss, dt, world.crashed ? 0 : ahead);
      this.drawRedFlask(world.boss, shift, world.crashed ? 0 : ahead);
    }
    if (dragon) this.drawDragon(dragon, world.dragonX, ahead);
    else this.drawFreddy(world, ahead);
    this.drawSparks(dt, world.crashed ? 0 : course.speed * 0.5);

    this.drawBooms(dt, world.crashed ? 0 : course.speed * dt);
    this.drawPops(dt);
    if (world.boss) this.drawBossStatus(world.boss);
    if (showScore) this.drawScore(world.score);
  }

  /** Draws an image around its middle. */
  private sprite(name: ImageName, x: number, y: number, turn = 0, scale = PIXEL): void {
    const { g } = this, img = this.images[name], w = img.width * scale, h = img.height * scale;
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.drawImage(img, -w / 2, -h / 2, w, h);
    g.restore();
  }
  private frame<T>(frames: readonly T[], perSecond: number): T { return frames[Math.floor(this.clock * perSecond) % frames.length]!; }

  private drawFreddy(world: World, ahead: number): void {
    const { g, images } = this, { player } = world;
    // Freddy: runs on the floor, legs apart in the air, tumbles after a crash
    const grounded = onFloor(player);
    const frame = grounded && !world.crashed ? RUN[Math.floor(this.stride * RUN.length)]! : player.vy < 0 ? 'f1' : 'f2';
    const y = Math.min(player.y + player.vy * ahead, FLOOR) + 3; // the sprite has an empty row under the feet
    const tilt = world.crashed ? Math.min(this.crashAge * 5, Math.PI / 2) : grounded ? 0 : Math.max(-0.2, Math.min(0.25, player.vy / 2600));
    g.save();
    // see-through while nothing can hurt him; blinking, unless the player prefers less motion
    if (world.safe > 0) g.globalAlpha = this.calm.matches || Math.floor(this.clock * 14) % 2 ? 0.45 : 1;
    g.translate(world.playerX + PLAYER.w / 2, y - PLAYER.h / 2);
    g.rotate(tilt);
    g.drawImage(images[frame], -PLAYER.w / 2, -PLAYER.h / 2, PLAYER.w, PLAYER.h);
    g.restore();
  }

  private drawDragon(d: Dragon, realX: number, ahead: number): void {
    const { g } = this, calm = this.calm.matches, age = d.age + ahead;
    const arriving = !calm && age < ARRIVAL.end;
    const offset = (seconds: number) => (arriving ? swoop(age - seconds) : { dx: 0, dy: 0 });
    const past = (seconds: number) => {
      const i = Math.max(0, Math.min(d.trail.length - 1, seconds / STEP)), a = Math.floor(i);
      const from = d.trail[a]!, to = d.trail[Math.min(a + 1, d.trail.length - 1)]!;
      return from + (to - from) * (i - a);
    };
    /** Height of the body where the head was some time ago, entrance included. */
    const path = (seconds: number) => past(seconds - ahead) + offset(seconds).dy;
    const x = realX + offset(0).dx;
    const y = Math.max(DRAGON.top, Math.min(DRAGON.bottom, d.y + d.vy * ahead)) + offset(0).dy;
    const leaping = arriving && age < ARRIVAL.leap;

    if (arriving) this.drawFlash(PLAYER.x + PLAYER.w / 2, past(age), age);
    // with less motion it unrolls where it is instead of swooping in
    const grown = calm ? Math.min(BODY.length, Math.floor(d.age / 0.07) + 1) : BODY.length;
    for (let i = grown - 1; i >= 0; i--) {
      const { image, dx, delay } = BODY[i]!;
      const turn = Math.atan2(path(delay - 0.05) - path(delay + 0.05), 30) * 0.55;
      const top = path(delay);
      if (i === 1 && !leaping) this.sprite('f2', x + dx - 2, top - 52, turn * 0.6); // Freddy's legs go behind the neck
      this.sprite(image, x + dx, top + 2, turn);
    }
    const climb = arriving ? (offset(0).dy - offset(0.02).dy) / 0.02 : 0;
    const turn = Math.atan2(d.vy + climb, 300) * 0.45, fire = breathing(d);
    if (fire) {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      this.sprite(this.frame(FIRES, 14), 158, 16);
      g.restore();
    }
    const roaring = arriving && age >= ARRIVAL.roar;
    if (roaring) this.drawRoar(x + 78, y + 6, (age - ARRIVAL.roar) / (ARRIVAL.end - ARRIVAL.roar));
    this.sprite(fire || roaring ? 'headOpen' : 'head', x + 12, y - 4, turn);

    if (arriving) {
      const { dx, delay } = BODY[1]!, saddle = { x: x + dx - 2, y: path(delay) - 52 };
      if (leaping) {
        const { along, up, turn: spin } = leap(age), from = { x: PLAYER.x + PLAYER.w / 2, y: past(age) };
        this.sprite('f2', from.x + (saddle.x - from.x) * along, from.y + (saddle.y - from.y) * along - up, spin);
      }
      if (this.lastAge < ARRIVAL.leap && d.age >= ARRIVAL.leap) this.burst(saddle.x, saddle.y + 34, 12, 220, DUST);
      if (d.age > this.lastAge) this.burst(x - 30, y + 10, 1, 90, MAGIC); // a glittering wake
    }
    this.lastAge = d.age;
  }

  /** The flask's magic: a soft glow and a widening ring where Freddy took it. */
  private drawFlash(x: number, y: number, age: number): void {
    const t = age / 0.45;
    if (t >= 1) return;
    const { g } = this, r = 40 + 190 * (1 - (1 - t) ** 3);
    g.save();
    const glow = g.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(232, 255, 190, ${0.85 * (1 - t)})`);
    glow.addColorStop(1, 'rgba(164, 208, 64, 0)');
    g.fillStyle = glow;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.globalAlpha = 1 - t;
    g.lineWidth = 9 * (1 - t) + 1;
    g.strokeStyle = '#a4d040';
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.stroke();
    g.restore();
  }

  /** Sound waves leaving the dragon's mouth. */
  private drawRoar(x: number, y: number, t: number): void {
    const { g } = this;
    g.save();
    g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const k = t * 1.5 - i * 0.25;
      if (k <= 0 || k >= 1) continue;
      for (const [colour, width] of [['#1f1c30', 13], ['#ffffff', 7]] as const) {
        g.globalAlpha = 1 - k ** 3;
        g.strokeStyle = colour;
        g.lineWidth = width;
        g.beginPath();
        g.arc(x, y, 24 + 150 * k, -0.6, 0.6);
        g.stroke();
      }
    }
    g.restore();
  }

  private burst(x: number, y: number, count: number, speed: number, colours: readonly string[]): void {
    if (this.calm.matches) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * 2 * Math.PI, v = speed * (0.35 + 0.65 * Math.random());
      this.sparks.push({
        x, y, age: 0, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - speed * 0.25,
        life: 0.35 + Math.random() * 0.35, size: Math.random() < 0.4 ? 11 : 5.5, colour: colours[i % colours.length]!,
      });
    }
  }

  private drawSparks(dt: number, scroll: number): void {
    const { g } = this;
    this.sparks = this.sparks.filter((s) => (s.age += dt) < s.life);
    for (const s of this.sparks) {
      s.vy += 500 * dt;
      s.x += (s.vx - scroll) * dt;
      s.y += s.vy * dt;
      const size = s.size * (1 - (s.age / s.life) ** 2);
      g.fillStyle = s.colour;
      g.fillRect(s.x - size / 2, s.y - size / 2, size, size);
    }
  }

  /** Flat on landing, long while moving fast, round at the top of its bounce. */
  private drawSlime(s: Slime, ahead: number, labSpeed: number): void {
    if (s.delay > 0) return;
    const ground = FLOOR - SLIME.r, y = Math.min(s.y + s.vy * ahead, ground);
    const shape = s.landings && ground - y < 14 ? 'slimeFlat' : Math.abs(s.vy) > 330 ? 'slimeTall' : 'slimeRound';
    this.sprite(shape, s.x - (labSpeed + SLIME.extraSpeed) * ahead, y);
  }

  /** Dr. Rotten in his machine. He flies in from the right, and leaves upwards or falls when beaten. */
  private drawBoss(b: Boss, dt: number, ahead: number): void {
    if (b.phase === 'wait' || b.phase === 'gone') return;
    this.sinceHit += dt;
    const { g } = this, age = b.age + ahead, moving = !this.calm.matches, broken = b.phase === 'broken';
    let x = BOSS.x, y = BOSS.y + (moving ? Math.sin(this.clock * 2.6) * 7 : 0), turn = 0;
    if (b.phase === 'enter') x += 330 * (1 - clamp01(age / (BOSS.enter * 0.8))) ** 2;
    if (b.phase === 'escape') { const t = age / BOSS.escape; x += 420 * t * t; y -= 260 * t * t; }
    if (broken) {
      const fall = Math.max(0, age - 0.8);
      if (moving) x += Math.sin(this.clock * 45) * 3;
      x += 50 * fall * fall;
      y += 210 * fall * fall;
      turn = -0.12 * fall;
    }
    const face = broken ? 'machineBroken' : this.sinceHit < 0.8 ? 'machineHit' : b.phase === 'flask' || b.phase === 'throw' ? 'machine' : 'machineLaugh';
    const at = (name: ImageName, dx: number, dy: number) => { // dx and dy in pixels of the sprite's own grid
      const img = this.images[name];
      g.drawImage(img, dx * 2.75 - 121, dy * 2.75 - 102, img.width * PIXEL, img.height * PIXEL);
    };
    g.save();
    g.translate(x + 121, y + 102);
    g.rotate(turn);
    at(broken ? 'netTorn' : 'net', 26, 62);
    at(moving ? this.frame(JETS, 12) : 'flames1', 0, 69);
    at(face, 0, 0);
    g.restore();
  }

  private drawRedFlask(b: Boss, shift: number, ahead: number): void {
    if (!b.flask) return;
    const image = this.frame(RED_FLASKS, 9), x = b.flask.x + b.flask.w / 2, y = b.flask.y + b.flask.h / 2;
    if (b.phase !== 'throw') { this.sprite(image, x - shift, y, 0, 0.8); return; }
    const t = clamp01((b.age + ahead) / BOSS.throwTime), { target } = BOSS;
    this.sprite(image, x + (target.x - x) * t, y + (target.y - y) * t - 480 * t * (1 - t), t * 3 * Math.PI, 0.8);
  }

  /** His name when he arrives, and his remaining strength. */
  private drawBossStatus(b: Boss): void {
    if (b.phase === 'wait' || b.phase === 'escape' || b.phase === 'gone') return;
    const { g } = this;
    for (let i = 0; i < BOSS.hits; i++) {
      g.fillStyle = i < BOSS.hits - b.hits ? '#e64434' : '#3a3350';
      g.strokeStyle = '#ffffff';
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(VIEW.w / 2 - BOSS.hits * 33 + 4 + i * 66, 50, 58, 20, 4);
      g.fill();
      g.stroke();
    }
    if (b.phase !== 'enter') return;
    g.save();
    g.globalAlpha = clamp01((b.age - 0.3) / 0.25) * clamp01((BOSS.enter - b.age) / 0.25);
    g.font = HUD_FONT.replace('30px', '78px');
    g.textAlign = 'center';
    this.text('Dr. Rotten', 600, 330, '#5e3191', 13);
    g.restore();
  }

  private drawBooms(dt: number, scroll: number): void {
    this.booms = this.booms.filter((b) => (b.age += dt) < BOOMS.length * BOOM_FRAME);
    for (const b of this.booms) {
      if (!b.onBoss) b.x -= scroll; // he keeps his place while the lab moves on
      if (b.age >= 0) this.sprite(BOOMS[Math.floor(b.age / BOOM_FRAME)]!, b.x, b.y, 0, PIXEL * b.size);
    }
  }

  private drawPops(dt: number): void {
    const { g } = this;
    g.font = HUD_FONT;
    g.textAlign = 'left';
    this.pops = this.pops.filter((p) => (p.age += dt) < 0.6);
    for (const p of this.pops) {
      g.globalAlpha = 1 - p.age / 0.6;
      this.text('+1', p.x, p.y - p.age * 70, '#d8301c');
    }
    g.globalAlpha = 1;
  }

  private drawScore(score: number): void {
    const { g } = this;
    g.font = HUD_FONT;
    g.textAlign = 'left';
    const label = `Score: ${score}`;
    this.text(label, 70, 93, '#16202c');
    g.drawImage(this.images.apple, 70 + g.measureText(label).width + 12, 68, SIZE.apple.w, SIZE.apple.h);
  }

  private text(s: string, x: number, y: number, colour: string, edge = 5): void {
    const { g } = this;
    g.lineWidth = edge;
    g.lineJoin = 'round';
    g.strokeStyle = '#ffffff';
    g.strokeText(s, x, y);
    g.fillStyle = colour;
    g.fillText(s, x, y);
  }
}

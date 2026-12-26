import { ARRIVAL, leap, swoop } from './arrival';
import { DRAGON, FLOOR, MISSILE, PLAYER, SIZE, SPEED, STEP, VIEW } from './config';
import type { HazardKind } from './game/course';
import { breathing, type Dragon } from './game/dragon';
import type { Missile } from './game/missile';
import { onFloor } from './game/player';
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
  missile1: 'missile/missile1.png', missile2: 'missile/missile2.png', missile3: 'missile/missile3.png',
  warnTrack: 'missile/warnTrack.png', warnLock: 'missile/warnLock.png',
  smoke1: 'missile/smoke1.png', smoke2: 'missile/smoke2.png', smoke3: 'missile/smoke3.png', smoke4: 'missile/smoke4.png',
  boom1: 'missile/boom1.png', boom2: 'missile/boom2.png', boom3: 'missile/boom3.png', boom4: 'missile/boom4.png',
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
const FIRES = ['fire1', 'fire2', 'fire3'] as const;
const FLAMES = ['missile1', 'missile2', 'missile3'] as const;
const SMOKES = ['smoke1', 'smoke2', 'smoke3', 'smoke4'] as const;
const BOOMS = ['boom1', 'boom2', 'boom3', 'boom4'] as const;
const BOOM_FRAME = 0.09;
/** The dragon from neck to tail: what to draw, how far behind the head. */
const BODY = (['body1', 'body1', 'body1', 'body1', 'body2', 'body2', 'body3', 'body3', 'body4', 'tail'] as const)
  .map((image, i) => ({ image, dx: -34 - i * 33 + (image === 'tail' ? 6 : 0), delay: i * 0.085 }));

interface Pop { x: number; y: number; age: number }
interface Boom extends Pop { size: number }
interface Spark extends Pop { vx: number; vy: number; life: number; size: number; colour: string }
const MAGIC = ['#a4d040', '#c6e86a', '#7de8f0', '#ffffff'];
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
  private calm = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private canvas: HTMLCanvasElement, private images: Images) {
    this.g = canvas.getContext('2d', { alpha: false })!;
  }

  resize(cssWidth: number): void {
    const width = Math.round(Math.min(cssWidth * devicePixelRatio, VIEW.w * 2));
    this.canvas.width = width;
    this.canvas.height = Math.round((width * VIEW.h) / VIEW.w);
  }

  reset(): void { this.pops = []; this.booms = []; this.sparks = []; this.stride = 0; this.lastAge = 0; this.crashAge = 0; }

  react(e: GameEvent): void {
    if (e.type === 'apple') this.pops.push({ x: e.x, y: e.y, age: 0 });
    const boom = (dx: number, size: number, wait = 0) => { if ('x' in e) this.booms.push({ x: e.x + dx, y: e.y, age: -wait, size }); };
    if (e.type === 'boom') boom(0, 1.1);
    if (e.type === 'dragon') { this.lastAge = 0; this.burst(e.x, e.y, 26, 420, MAGIC); }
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

    const locked = course.missiles.filter((m) => m.phase === 'lock');
    for (const m of course.missiles) {
      if (m.phase === 'track' && locked.some((l) => Math.abs(l.y - m.y) < 70)) continue; // two signs would smudge together
      this.drawMissile(m, m.phase === 'fly' && !world.crashed ? (course.speed + MISSILE.extraSpeed) * ahead : 0);
    }
    if (dragon) this.drawDragon(dragon, world.dragonX, ahead);
    else this.drawFreddy(world, ahead);
    this.drawSparks(dt, world.crashed ? 0 : course.speed * 0.5);

    this.drawBooms(dt, world.crashed ? 0 : course.speed * dt);
    this.drawPops(dt);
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

  private drawMissile(m: Missile, shift: number): void {
    if (m.phase === 'track' || m.phase === 'lock') {
      const locked = m.phase === 'lock', steady = this.calm.matches;
      if (!locked && !steady && Math.floor(this.clock * 12) % 3 === 0) return;
      const pulse = locked && !steady ? 1.08 + 0.08 * Math.sin(this.clock * 30) : 1;
      this.sprite(locked ? 'warnLock' : 'warnTrack', VIEW.w - 62, m.y, 0, PIXEL * pulse);
      return;
    }
    if (m.phase !== 'fly') return;
    const x = m.x - shift, flown = m.age - MISSILE.track - MISSILE.lock;
    for (let i = 14; i > 0; i--) { // smoke stays behind in the lab, so it falls back at the extra speed
      const age = i * 0.045;
      if (age < flown) this.sprite(SMOKES[Math.min(3, Math.floor(i / 4))]!, x + 125 + age * MISSILE.extraSpeed, m.y + Math.sin((m.age - age) * 40) * 5);
    }
    this.sprite(this.frame(FLAMES, 14), x + 77, m.y);
  }

  private drawBooms(dt: number, scroll: number): void {
    this.booms = this.booms.filter((b) => (b.age += dt) < BOOMS.length * BOOM_FRAME);
    for (const b of this.booms) {
      b.x -= scroll;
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

  private text(s: string, x: number, y: number, colour: string): void {
    const { g } = this;
    g.lineWidth = 5;
    g.lineJoin = 'round';
    g.strokeStyle = '#ffffff';
    g.strokeText(s, x, y);
    g.fillStyle = colour;
    g.fillText(s, x, y);
  }
}

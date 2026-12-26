import { ARRIVAL } from './arrival';
import type { GameEvent } from './game/world';

/** Looping music plus short generated sounds. Browsers only allow audio after a click or key press. */
export class GameAudio {
  private music = new Audio(`${import.meta.env.BASE_URL}assets/music/videoplayback.m4a`);
  private ctx?: AudioContext;
  private hiss?: AudioBuffer;
  private started = false;
  musicOn = true;
  soundOn = true;

  constructor() {
    this.music.loop = true;
    this.music.volume = 0.5;
    document.addEventListener('visibilitychange', () => this.sync());
  }

  /** Call from the first user gesture. */
  start(): void {
    this.started = true;
    this.ctx ??= new AudioContext();
    this.sync();
  }

  sync(): void {
    if (this.started && this.musicOn && !document.hidden) this.music.play().catch(() => { /* retried on the next sync */ });
    else this.music.pause();
  }

  /** The music plays a little faster during a boss fight. The browser keeps its pitch. */
  hurry(on: boolean): void {
    const rate = on ? 1.12 : 1;
    if (this.music.playbackRate !== rate) this.music.playbackRate = rate;
  }

  play(type: GameEvent['type']): void {
    if (!this.soundOn || !this.ctx) return;
    if (this.ctx.state !== 'running') void this.ctx.resume();
    if (type === 'hop') this.tone('sine', 300, 620, 0.12, 0.16);
    if (type === 'apple') { this.tone('square', 880, 880, 0.06, 0.05); this.tone('square', 1320, 1320, 0.1, 0.05, 0.06); }
    if (type === 'dragon') { // the flask's sparkle, then the roar, in time with the drawing
      this.tone('triangle', 220, 880, 0.35, 0.16);
      this.tone('sawtooth', 210, 75, 0.5, 0.16, ARRIVAL.roar);
      this.tone('square', 105, 48, 0.5, 0.07, ARRIVAL.roar);
    }
    if (type === 'fire') this.noise(1400, 400, 0.6, 0.16);
    if (type === 'throw') this.noise(500, 2600, 0.5, 0.12);
    if (type === 'lob') this.tone('sine', 160, 420, 0.16, 0.16);
    if (type === 'bounce') this.tone('sine', 190, 80, 0.12, 0.12);
    if (type === 'splat') { this.noise(900, 200, 0.25, 0.2); this.tone('sine', 260, 60, 0.22, 0.16); }
    if (type === 'boom') this.noise(1100, 90, 0.4, 0.22);
    if (type === 'alarm') for (let i = 0; i < 3; i++) { // a siren, up and down
      this.tone('square', 440, 700, 0.28, 0.05, i * 0.6);
      this.tone('square', 700, 440, 0.28, 0.05, i * 0.6 + 0.3);
    }
    if (type === 'hit') { // glass, then a clang
      this.noise(6000, 1200, 0.25, 0.16);
      this.tone('square', 520, 180, 0.22, 0.08, 0.04);
      this.tone('triangle', 1250, 1180, 0.3, 0.08);
    }
    if (type === 'beaten') { // the machine winds down between explosions
      this.noise(1600, 70, 0.7, 0.3);
      this.noise(1100, 90, 0.5, 0.2, 0.4);
      this.noise(900, 60, 0.7, 0.22, 0.7);
      this.tone('sawtooth', 620, 45, 1.6, 0.1, 0.1);
    }
    if (type === 'escape') for (let i = 0; i < 4; i++) this.tone('sawtooth', 330 - i * 35, 230 - i * 30, 0.13, 0.08, i * 0.17); // ha ha ha ha
    if (type === 'lost') { this.noise(1600, 70, 0.7, 0.3); this.tone('sawtooth', 260, 70, 0.5, 0.14); }
    if (type === 'crash') { this.tone('sawtooth', 320, 60, 0.45, 0.18); this.tone('square', 110, 45, 0.3, 0.12); }
  }

  /** Filtered noise, for fire, engines and explosions. */
  private noise(from: number, to: number, length: number, volume: number, delay = 0): void {
    const ctx = this.ctx!, t = ctx.currentTime + delay;
    if (!this.hiss) {
      this.hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = this.hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = this.hiss;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t);
    source.stop(t + length);
  }

  private tone(shape: OscillatorType, from: number, to: number, length: number, volume: number, delay = 0): void {
    const ctx = this.ctx!, t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = shape;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length);
  }
}

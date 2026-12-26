import './style.css';
import { GameAudio } from './audio';
import { BOSS, CRASH_PAUSE, SPEED, STEP, VIEW } from './config';
import { fighting } from './game/boss';
import { World } from './game/world';
import { listen } from './input';
import { loadImages, Renderer } from './render';
import { Screens, type ScreenName } from './screens/screens';
import { addScore, cleanName, load, save } from './storage';

const stage = document.querySelector<HTMLElement>('#stage')!;
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const saved = load();
const audio = new GameAudio();
const renderer = new Renderer(canvas, await loadImages());

let world = new World();
const empty = new World(); // the title screen: Freddy jogging through a lab with nothing in it
/** While developing, adding ?boss to the address starts every run 5 seconds before he comes, at the speed of that moment. */
const testBoss = new URLSearchParams(location.search).has('boss');
let backTo: ScreenName = 'menu';
let sinceCrash = 0;

const screens = new Screens(document.querySelector('#screens')!, go, (name) => {
  saved.name = cleanName(name) || 'Player';
  save(saved);
  screens.setName(saved.name);
  startRun();
}, (which, on) => { saved[which] = on; applySettings(); });

function applySettings(): void {
  audio.musicOn = saved.music;
  audio.soundOn = saved.sound;
  audio.sync();
  screens.setSettings(saved.music, saved.sound);
  save(saved);
}

function startRun(): void {
  world = new World();
  if (import.meta.env.DEV && testBoss) { world.course.elapsed = BOSS.first - 5; world.bossIn = 5; }
  renderer.reset();
  sinceCrash = 0;
  screens.show('play');
}

function finishRun(): void {
  const { score } = world;
  const best = score > (saved.scores[0]?.score ?? 0);
  saved.scores = addScore(saved.scores, { name: saved.name || 'Player', score });
  save(saved);
  screens.setScores(saved.scores);
  screens.setResult(score, best, world.course.wins);
  screens.show('over');
}

function go(action: string): void {
  switch (action) {
    case 'enter': audio.start(); screens.show('menu'); break;
    case 'exit': screens.show('title'); break;
    case 'start': screens.show('name'); break;
    case 'restart': startRun(); break;
    case 'resume': if (screens.current === 'pause') screens.show('play'); break;
    case 'pause': if (screens.current === 'play' && !world.crashed) { world.release(); screens.show('pause'); } break;
    case 'music': saved.music = !saved.music; applySettings(); break;
    case 'settings': backTo = screens.current; screens.show('settings'); break;
    case 'back':
      if (screens.current === 'characters') screens.show('tutorial');
      else { screens.show(backTo); backTo = 'menu'; }
      break;
    default: screens.show(action as ScreenName);
  }
}

listen({ screen: () => screens.current, press: () => world.press(), release: () => world.release(), go });

const portrait = matchMedia('(orientation: portrait) and (pointer: coarse)');
portrait.addEventListener('change', () => { if (portrait.matches) go('pause'); });
document.addEventListener('visibilitychange', () => { if (document.hidden) go('pause'); });

function fit(): void {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  stage.style.transform = `scale(${scale}) translate(-50%, -50%)`;
  renderer.resize(VIEW.w * scale);
}
addEventListener('resize', fit);

let last = performance.now(), owed = 0;
function frame(now: number): void {
  // The first frame's timestamp can be earlier than `last`, so never let time run backwards
  const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
  last = now;
  if (screens.current === 'play') {
    for (owed += dt; owed >= STEP; owed -= STEP) world.step(STEP);
    for (const e of world.takeEvents()) { audio.play(e.type); renderer.react(e); }
    if (world.crashed && (sinceCrash += dt) >= CRASH_PAUSE) finishRun();
  }
  audio.hurry(['play', 'pause'].includes(screens.current) && !world.crashed && fighting(world.boss));
  if (screens.current === 'title') {
    empty.course.distance += SPEED.start * dt;
    empty.course.hazards = empty.course.apples = empty.course.helpers = [];
    renderer.draw(empty, dt, 0, false);
  } else {
    const running = screens.current === 'play';
    renderer.draw(world, running ? dt : 0, running ? owed : 0, true);
  }
  requestAnimationFrame(frame);
}

screens.setName(saved.name);
screens.setScores(saved.scores);
applySettings();
fit();
screens.show('title');
requestAnimationFrame(frame);

// Lets automated checks read the game while developing; removed from the built version.
if (import.meta.env.DEV) Object.assign(window, { hipitihop: { world: () => world, screen: () => screens.current } });

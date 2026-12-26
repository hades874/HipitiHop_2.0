# HipitiHop 2.0

A browser remake of HipitiHop 1.0, a 2025 desktop game made with C++ and iGraphics. You are Freddy, a mutant frog, saving the lab's apples from evil scientists and their traps.

Touch the Good Scientist to get his flask, which calls Mr. Cuddles, the dragon. He flies, burns evil scientists and slime, and takes one hit for you from spikes or slime. Evil scientists cannot hurt him. Slime bounces through the lab at different heights: go over or under it.

After 90 seconds Dr. Rotten, the boss, arrives with a net of stolen apples. Dodge his attacks and touch the red flasks to throw them at him. Three hits break his machine and the apples spill out; if you take too long, he escapes.

## Play

Needs [Node.js](https://nodejs.org) 22 or newer.

```sh
git clone https://github.com/hades874/HipitiHop_2.0.git
cd HipitiHop_2.0
npm install
npm run dev
```

Then open the address it prints, usually http://localhost:5173.

| Action | Control |
|---|---|
| Hop (works in mid-air) | F, Space, ↑, click or tap |
| On the dragon: rise / sink | Hold / let go of the same keys, mouse button or finger |
| Pause / resume | P or Esc / R |
| Music on or off | M |

Scores and settings are kept in your browser.

## Commands

| Command | What it does |
|---|---|
| `npm run dev`, then add `?boss` to the address | Starts every run 5 seconds before the boss, for testing |
| `npm run build` | Makes a static site in `dist/` that any web host can serve |
| `npm run preview` | Serves that build locally |
| `npm test` | Runs the tests, including a check that random courses can always be survived |
| `npm run assets` | Rebuilds the images from the 1.0 screenshots in `tools/source/` |

## Where things are

- `src/config.ts`: speed, gravity, hop height, spacing, and how often the Good Scientist and slime come. Start here to change the feel.
- `src/game/`: the rules, with no drawing code. Obstacle patterns are in `course.ts`, the dragon in `dragon.ts`, slime in `slime.ts`, the boss in `boss.ts`.
- `src/arrival.ts`: timing and path of the dragon's entrance.
- `src/render.ts`, `src/audio.ts`, `src/input.ts`, `src/screens/`: drawing, sound, controls and menus.
- `tools/sprites.mjs`: the characters and spikes as editable text grids.
- `tools/freddy-run.mjs`: the eight frames of Freddy's run.
- `tools/boss-sprites.mjs`: Dr. Rotten, his machine, the red flask and the slime.
- `tools/dragon-sprites.mjs`: the dragon, explosions and flask, drawn with simple shapes.
- `public/assets/`: the finished images and music the game loads.
- `tests/`: rule and storage tests, plus `tests/fairness/`, which plays random courses to prove they can be survived.
- `docs/`: the design plans, [the remake](docs/PLAN.md) and [the dragon and missiles](docs/PLAN-dragon-missiles.md).

## About the art

The original image files were lost, so the art was rebuilt from five screenshots of 1.0. The dragon, slime, explosions, flasks and boss are new drawings. Files keep their original base names, but some formats differ (`.png` and `.webp` instead of `.bmp`). The origin of the music and background art is unrecorded: check the rights before publishing the game.

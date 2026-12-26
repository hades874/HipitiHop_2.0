# HipitiHop 2.0: browser remake plan

## Context

HipitiHop 1.0 (`iMain.cpp`, 1,100 lines, C++ and iGraphics, Windows only) is a side-scroller. Freddy, a mutant frog, saves apples from evil scientists' traps in a lab. The goal is a modern version that plays in the browser and keeps the original look, music, story and tap-to-hop idea.

**Blocker found:** the `pics\` folder the code loads was never committed and is not on this Mac. The music and five README screenshots are all that survive.

### Decisions made
| Topic | Decision |
|---|---|
| Art | Rebuild from the five screenshots |
| Movement | Tap to hop, unlimited in mid-air, with smooth gravity |
| Added | Speed ramp, all three spike barrier types, touch controls |
| Not added | Good Scientist stays decorative, as in 1.0 (changed later, see `PLAN-dragon-missiles.md`) |
| Scores | Top 5, saved in the browser |

## What 1.0 does, and what changes

| 1.0 behaviour | 2.0 |
|---|---|
| F lifts Freddy 50px instantly; he sinks 7px per drawn frame, so speed depends on the PC | Velocity and gravity at a fixed 120 Hz step, same on every screen |
| Background moves at about 267 px/s, apples 150, scientists and spikes about 50 | Everything in the world scrolls together |
| Speed never changes, although the README says it does | Speed ramps up |
| Obstacles loop in fixed positions | Randomised patterns, always passable |
| Only two corners of Freddy are tested; the second evil scientist is harmless | Proper box overlap for every hazard |
| Apples in the row of 5 score again on every frame of contact | One apple = one point |
| Restart keeps old obstacle positions; pause does not stop the spikes | Full reset; pause stops everything |
| Typed name is wiped on each key; score saving is commented out | Name entry and scoreboard work |
| Settings opened from pause exits to the main menu | Returns to pause |
| Down arrow closes the game | Removed |

## Art and audio

| Asset | Source | Work needed |
|---|---|---|
| Lab background | Gameplay screenshot (exactly one 1280px loop) | Crop window frame, rescale, paint out sprites and score, fix the seam |
| Freddy, 4 run frames | Characters, gameplay and menu shots | Snap to pixel grid, limit palette, draw the missing frames |
| Good and Evil Scientist | Characters shot | Snap to pixel grid; redraw the red weapon, which is half cut off in the gameplay shot |
| Apple, 3 spike types | Gameplay and Characters shots | Clean up; spikes redrawn as a repeating tile |
| Main menu | Menu shot | Use as is, with live buttons over the drawn ones |
| Story | Story shot | Use as is |
| Scoreboard | Scoreboard shot | Paint out the sample names and scores |
| Credits, tutorial, settings, name entry, pause, game over | **No surviving picture** | New, in the same blurred-lab and white-button style; layout follows the click areas in `iMain.cpp` |
| Music | `videoplayback.wav` from 1.0 (92s, 16 MB) | Convert to AAC with `afconvert`, about 1.5 MB, looped |
| Sound effects | None in 1.0, though Settings has a sound switch | Short generated sounds: hop, apple, crash |

Art keeps the original file names (`goodscientist`, `apple`, `f1`–`f4`), so the real files can replace it if they turn up.

## Gameplay (starting values, tuned by playing)

- **Playfield:** 1280×720, scaled to fit the window. Freddy stays at x = 80 and can run safely on the floor.
- **Hop:** sets upward speed to 520 px/s; gravity 1500 px/s², about 90px per hop. The ceiling stops him without killing him.
- **Speed:** 260 px/s, rising smoothly to 620 px/s over about two minutes.
- **Hazards:** Evil Scientist on the floor; spike barriers (up, down, double) at varied heights. One hit ends the run.
- **Apples:** rows of 3 and 5 as in 1.0, sometimes placed near danger.
- **Fairness:** patterns are spaced by travel time, not pixels, so there is always time to reach the next gap. Hitboxes are slightly smaller than the sprites.
- **Controls:** F, Space, Up, click or tap to hop; P pause, R resume, M music. On-screen pause button. Phones in portrait see a "rotate" prompt. The game pauses itself when the tab is hidden.

**Screens:** title → menu → name entry → play → pause or game over, plus scoreboard, credits, story, tutorial and settings. The red X returns to the title, since a web page cannot close itself. The title click also lets the browser start the music.

## Technical approach

TypeScript, Vite and Canvas 2D, with no game engine: there are few moving objects and simple collisions. Menus are HTML over the canvas, so text stays sharp and buttons work by keyboard and touch. The build is static files that any host can serve.

```
./
  index.html, package.json
  public/assets/       images and music
  tools/               asset extraction script
  src/main.ts          startup and loop
  src/config.ts        all tuning values
  src/game/            world, player, spawner, collision (no drawing code, so testable)
  src/render.ts  src/input.ts  src/audio.ts  src/storage.ts
  src/screens/         menu and overlays
  tests/
```

The 1.0 source is not part of this repository.

## Steps

1. Save this plan as `docs/PLAN.md`.
2. Extract and clean the art, convert the music. **Checkpoint: you see the sprites and background before I build on them.**
3. Project setup, game loop, scrolling lab, Freddy hopping.
4. Hazards, apples, collisions, score, speed ramp.
5. All screens, name entry, scoreboard, settings.
6. Music, sound effects, touch and phone scaling.
7. Tests, tuning, and a README with run instructions.

## Verification

- **Unit tests (Vitest):** hop physics, collisions, one point per apple, full reset, top-5 sorting, missing or corrupt saved data.
- **Fairness test:** an automated player runs hundreds of random seeds at every speed; any impossible pattern fails the test.
- **In Chrome:** visit every screen, play, pause, crash, restart; reload and confirm scores and settings persist; check phone size and console errors.
- **By you:** hop feel and difficulty. Tests cannot judge these; the values are all in `config.ts`.

## Confidence and open points

About 95% on code and gameplay. The art is the least certain part, hence the checkpoint in step 2.

- **Credits text:** the original wording is lost. I will use "Created by hades874" until you send the names you want.
- **Before publishing publicly:** `videoplayback.wav` looks like a downloaded track, and I cannot tell where the background art came from. Fine for private play; check the rights first if you put it online.

# HipitiHop 2.0: Good Scientist, dragon and missiles

**Update, later on 2026-12-26:** missiles were replaced by bouncing slime, because they felt too much like Jetpack Joyride. See `PLAN-boss.md`. The missile parts below are history.

**Status:** built. The art and all four proposals below were approved on 2026-12-26.

This replaces one line of `PLAN.md`: "Good Scientist stays decorative".

## The idea

The story screen already says Freddy is being researched "to become a huge DRAGON", called Mr. Cuddles. So the three additions become one loop:

1. The **Good Scientist** holds up a glowing flask. Touch him to take it.
2. The flask brings **Mr. Cuddles**. Freddy flies, breathes fire, and can survive one hit.
3. **Missiles** are the new danger, on foot and on the dragon.

## Decisions

| # | Question | Decision |
|---|---|---|
| 1 | Does Freddy ride the dragon or become it? | Rides, as in the reference |
| 2 | Dragon controls | Hold to rise, release to sink |
| 3 | How long does the dragon last? | Until it is hit |
| 4 | Does it breathe fire? | Yes, in automatic bursts |

## Rules (starting values, all in `config.ts`)

**Good Scientist**
- First appears about 20 s into a run, then about every 35 s while Freddy has no dragon. Missing him costs nothing.
- Stands on the floor in a clear stretch, so he can always be reached.
- Scientists without a flask are removed, so seeing him always means help.

**Dragon**
- Freddy moves from x = 80 to about x = 345, so the body has room to trail behind him.
- Only the head can be hit, including the jaw. The body and Freddy are safe.
- Fire bursts for about 0.6 s every 1.8 s, and also whenever an evil scientist comes within reach. It burns evil scientists and missiles. Steel spikes are not affected.
- Evil scientists cannot hurt the dragon and burn when it touches them; only spikes and slime can hurt it. It does not aim its fire at slime.
- An evil scientist always comes soon after the dragon does, and they are more common while Freddy has it.
- After a hit: explosion, every hazard on screen is cleared, Freddy drops back to x = 80 and cannot be hurt for 1.5 s.
- The score stays "apples saved". Burning things gives no points, so old scores remain comparable.

**Missiles**
- Start about 30 s into a run: one at a time, then up to three in a row after about 80 s.
- A sign at the right edge follows Freddy's height for 1.2 s, flashes for 0.5 s when it locks, then the missile flies along that line, 430 px/s faster than the lab scrolls.
- They get their own stretch of empty lab, so a missile never arrives together with spikes.
- On foot, a hit ends the run. On the dragon, it costs the dragon.

## Code changes

| File | Change |
|---|---|
| `src/config.ts` | Dragon, missile and scientist values |
| `src/game/dragon.ts` (new) | Flight, head hitbox, fire, body that follows the head's path |
| `src/game/missile.ts` (new) | Follow, lock, fly |
| `src/game/course.ts` | Good Scientist and missile stretches as new patterns; the random scientists go |
| `src/game/world.ts` | Switching between foot and dragon, taking a hit, clearing the screen, new events |
| `src/input.ts`, `src/main.ts` | Key and touch release, reset when paused or unfocused |
| `src/render.ts`, `src/audio.ts` | Drawing and generated sounds: flask, roar, fire, warning beep, missile, explosion |
| `src/screens/screens.ts` | Tutorial lines for the flask, dragon and missiles |
| `tools/dragon-sprites.mjs` (new), `tools/extract-assets.mjs` | The approved art |

## Steps

1. You approve the art and answer the questions.
2. Move the art in; add missiles on foot. Playable on its own.
3. Good Scientist, dragon flight, taking a hit.
4. Fire, sounds, tutorial.
5. Tests, tuning, README.

## Verification

- **Already tried, in a throwaway prototype:**
  - The dragon got through all 360 random courses (60 each from 0, 20, 45, 70, 100 and 150 s), without using fire.
  - A missile could be dodged from every height and speed tested, with the first input 0.35 s late. Lock to impact takes 1.4 to 2.2 s.
- **New unit tests:** one hit costs only the dragon; safe time after a hit; fire burns the right things; a missile keeps its locked height; restart clears everything. The current test "ignores the good scientist" is replaced.
- **Fairness tests extended:** the same solver, now with missiles, the dragon, and losing the dragon at random moments.
- **In a browser:** play every state with keyboard and touch, including pausing mid-flight.
- **By you:** how flying feels, and how often the scientist and missiles appear.

## Confidence

The prototype did not cover several missiles in a row or losing the dragon; the extended fairness tests now do, and pass. Feel and frequency need your playtesting.

The new sprites are original drawings in Freddy's colours, guided by the references but not copied from them.

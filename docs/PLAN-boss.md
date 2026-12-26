# HipitiHop 2.0: boss fight

**Status:** done, with changes after the first playtest (2026-12-26). Where this section and the rest differ, this section is right.

## Changes after the first playtest

Feedback: too easy; the speed should start slow and build up; missiles feel like Jetpack Joyride.

| Topic | Now |
|---|---|
| Missiles | Gone from the whole game. **Slime** replaces them: it bounces across the lab at different heights and does not aim. The boss lobs it from his cannon, and the dragon's fire burns it |
| Speed | Rises evenly from 260 to 700 over 160 s. Before, it jumped up early and levelled off at 620 |
| Spacing | Gaps between obstacles shrink further late in a run (1.0 s, was 1.2 s), and openings are tighter (180, was 190) |
| Boss attacks | Grow with every hit he takes and every earlier win: 3 to 6 slimes, 2 to 5 spike gates |
| Red flasks | Bob up and down |
| After a win | The lab gets 30 faster, at most twice |
| Good Scientist | Comes at least 15 s after a boss fight |
| Third attack | None for now. The lasers were dropped (also a Jetpack Joyride idea), and so was a giant fan |
| Dragon's name | Stays Mr. Cuddles |

**Second playtest (2026-12-26):** approved. The finishing touches are in too: his own sounds, faster music during the fight, a tutorial line for the red flask, and "Dr. Rotten beaten" on the game over screen. The plan is complete.

## The idea

About 90 seconds into a run, the head evil scientist arrives in a flying machine with a net full of the lab's apples. Freddy dodges his attacks and knocks fizzing red flasks back at him. Three hits break the machine and the apples spill out for Freddy to catch. The lab then gets faster, and the boss returns later with harder attacks.

This fills the gap late in a run: today nothing new appears after 80 seconds.

![Six moments of the fight](boss-art.png)

*Mock frames using the finished sprites, not the running game. He arrives; two lanes are about to be hit; the lasers fire; Freddy touches a red flask; a hit; the machine breaks and the apples spill. All sprites up close: [boss-sprites.png](boss-sprites.png).*

## Decisions

| # | Question | Decision |
|---|---|---|
| 1 | How does Freddy hurt the boss? | Red flasks: touching one throws it at him, on foot and on the dragon |
| 2 | Does the lab get faster after each win? | Yes: top speed goes from 620 to 660, then 700, and stays there |
| 3 | What does he look like? | A purple flying saucer with a glass dome |
| 4 | What is his name? | Dr. Rotten, shown when he arrives |

## Rules (starting values, all in `config.ts`)

**When he comes**
- First at 90 s, then 75 s after each fight ends.
- The lab stops adding obstacles. He enters once the last ones have passed, with a 2 s alarm.
- The Good Scientist's timer pauses during the fight. A dragon Freddy already has comes along.

**The fight**
1. The boss makes one attack, never the same kind twice in a row.
2. When it is over, a red flask scrolls in at a random height.
3. Touch it and it flies at the boss: one hit. Miss it and nothing bad happens, but he attacks again.

Three hits win. After 8 attacks without three hits, he escapes with the apples and the run goes on.

| Attack | First fight | Second | Third and later |
|---|---|---|---|
| **Missiles**, as now | 2 | 3 | 4 |
| **Spike gates**, alternating high and low | 2 | 3 | 3 |
| **Lasers** (new): two of three lanes light up for 1.1 s, then fire for 0.45 s | 2 rounds | 3 rounds | 3 rounds |

**Getting hit** works as it does now: it ends the run on foot and costs the dragon when riding. Losing the dragon also cancels the lasers. The dragon's fire burns missiles but cannot reach the boss.

**Apples**
- He never takes apples from the player's score.
- Winning releases 40 apples in a wave.
- The score stays "apples saved", with no bonus for the win. A won fight offers about as many apples as the same time in the normal lab (about 51 against 50), so old and new scores stay comparable.

**On screen:** three red bars at the top show his remaining strength. The game over screen adds "Dr. Rotten beaten: 2" if there was a win. Nothing new is saved in the browser.

## Art and sound

| Item | Work |
|---|---|
| Machine | Drawn: calm, laughing (while attacking), hit, and broken, plus three flame frames |
| Net of apples | Drawn: full and torn |
| Laser pods | Drawn: small hovering lamps for the top and bottom lanes. The middle laser comes from the machine's own cannon |
| Red flask | Drawn: the green flask recoloured, with a burning fuse, so it cannot be mistaken for the dragon flask |
| Lasers | Drawn in code. They fade in and out instead of flashing. With "reduce motion" on, nothing pulses or shakes |
| Missile warning signs | Must be drawn in front of the machine, because both sit near the right edge |
| Sounds | Generated: alarm, laser charging, laser, hit, machine breaking |
| Music | The same track, about 10% faster during the fight |

## Code changes

| File | Change |
|---|---|
| `src/config.ts` | Boss values |
| `src/game/boss.ts` (new) | Phases, attacks, lasers and flask; no drawing code |
| `src/game/course.ts` | Pause and resume the lab, "is it clear?", the apple wave, a top speed that can rise gradually |
| `src/game/world.ts` | When he comes, hits both ways, winning and escaping, new events |
| `src/render.ts`, `src/audio.ts` | Boss, lasers, flask, strength bars, sounds |
| `src/screens/screens.ts`, `src/main.ts` | Tutorial line, game over line, music speed |
| `tools/boss-sprites.mjs` (new), `tools/extract-assets.mjs` | The approved art |
| `tests/`, `README.md` | See below |

The boss lives in `world.ts`, not in the course, so the current fairness tests keep checking the normal lab unchanged.

## Steps

1. Finish the art. Done and approved.
2. The fight with missiles and spikes, flasks, winning and escaping. Playable on its own. **Done**, with unit and fairness tests. To try it, run `npm run dev` and add `?boss` to the address.
3. Lasers, then the harder second and third fights and the faster lab.
4. Sounds, music, tutorial and game over line.
5. Tests, tuning, README.

## Verification

**Already tried, in a throwaway prototype outside the project:**

| Check | Result |
|---|---|
| Can every fight be won, catching every flask and never being hit? On foot, on the dragon and losing it mid-fight; first, second and third fights | Yes, in all 270 random fights |
| The same at the faster 660 and 700 speeds | Yes, in all 144 |
| The same for a slower player, who acts 3 times a second instead of 6 | Yes, in all 100, on foot and on the dragon |
| Does the check notice an unfair fight? With the laser warning cut to 0.2 s | Yes, it fails 2 of 20 |
| Is the normal lab still survivable at higher top speeds? | Yes, up to 760 |
| Can all 40 reward apples be caught? | Yes, on foot and on the dragon |
| Whole 7-minute runs with an automatic player | The boss always came back and the lab always resumed. Won fights took 19 to 47 s, 28 on average; escapes took about 50 s |
| The current 49 tests with the boss added | All pass |

**To add:**
- **Unit tests:** three hits win; a missed flask costs nothing; he escapes after 8 attacks; lasers hurt only while firing; losing the dragon clears them; restart clears the boss.
- **Fairness tests:** the prototype's search, split over several files to run in parallel.
- **In a browser:** the whole fight with keyboard and touch, pausing during a laser, phone size, reduced motion.
- **By you:** difficulty, and whether 90 seconds is the right moment.

## Confidence

About 95% on rules, fairness and code. Two things cannot be proven in advance:

- **Difficulty for people.** The tests prove a fight can be won, not that it feels right. If it is too hard or easy, the laser warning, number of attacks and hits needed are single values to change.
- **When players meet him.** If most runs end before 90 s, few will see him, and he should come at 60 s instead.

## Not included

Several different bosses, new music, and online scores.

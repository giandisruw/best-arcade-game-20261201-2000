# GLOAM — the Lantern Moth

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/giandisruw/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/giandisruw/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original 2D arcade game that runs entirely offline in a desktop browser,
from the static files under `game/`. You are a lantern moth flying a night
garden: gather glow-spores, chain them into combos, and burn the shadow wisps
away with bursts of light before they snuff your lantern out.

## How to play

- **Fly** with `WASD` / arrow keys, or move the mouse — the moth drifts toward
  the pointer. Keyboard overrides while held.
- **Gather spores**: fly through the glowing spores drifting down the garden.
  Each catch is worth 10 points times your combo; catches within 3 seconds of
  each other keep the combo climbing.
- **Light pulse**: `Space` or click fires a ring of light (costs 25 energy,
  energy recharges over time). Any wisp caught in the ring pops for 15 points
  times your combo.
- **Wisps**: shadow wisps spawn at the edges and hunt the moth. One touch
  costs a lantern (you have 3) and resets your combo — and flings you back to
  the centre of the garden.
- **Waves**: clear every wisp of a wave for a bonus (50 + 25 per wave), then
  the next wave arrives faster and in greater numbers.
- **Game over** when your last lantern goes out; the final score, wave reached
  and best score are shown. `P` pauses, `M` mutes.

## Scoring

- Spore: 10 × combo · Wisp popped: 15 × combo · Wave clear: 50 + 25 × (wave − 1)
- Combo grows with every catch or pop inside the 3-second window, and resets
  when a wisp touches you.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no libraries, no network requests — plain ES modules and
WebAudio bleeps synthesised at runtime. The best score is kept in the
browser's local storage only.

## Entry

Built for the make.fun bounty
[best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000).
`main.ts` (Node 22) hands the game in; `vendor/makefun-game.ts` is the kit's
copy, unchanged. Screenshots in `screenshots/` are real renders of the game's
own code, staged deterministically with `?shot=start|play|wave|end&seed=7`
(see `shots.json`).

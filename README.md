# Lantern Market: Spot the Shift

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Icesage101/lantern-market-spot-shift/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Icesage101/lantern-market-spot-shift/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Two pictures hang side by side. They look identical. They are not. **Lantern Market: Spot the Shift** is a complete spot-the-difference game that runs offline in a desktop browser from its own files: three hand-drawn scenes (a lantern-lit night market, a harbour at dawn, a glasshouse), seven quiet changes hiding in each, a big found-and-remaining counter, a timer, misses, three hints per scene, a zoom lens, and a calm star-rated finish. Every picture is drawn in code as SVG, every sound is synthesized with WebAudio, and nothing loads over the network.

## How to play

- Click a difference on **either** picture. A thick ring marks it on both, and the counter at the top tells you how many remain.
- A wrong click shakes the picture and counts a miss. There is no harsh lockout; the clock and your star rating are the pressure.
- Stuck? Press **Hint** (or **H**) and a gold ring pulses around one hiding place. Three hints per scene.
- **Zoom** (**Z**) magnifies both pictures and follows your mouse for close inspection.
- Keyboard play is first class: arrow keys move a marker, **Enter** guesses, **Tab** swaps picture, **1 2 3** pick a scene, **M** mutes, **R** restarts.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in desktop Chrome. Any static server works; `game/index.html` loads only files under `game/`.

Screenshot states for the maker: `?shot=1` (market, 3 of 7 found), `?shot=2` (harbour, fresh), `?shot=3` (glasshouse with a hint ring), `?shot=4` (the finish card).

## How it is built

Each scene is defined once in code and rendered twice. Picture B is the same drawing with exactly seven declared changes applied: a lantern changes colour, the cat curls its tail the other way, a bunting flag goes missing, the noodle sign loses its spelling, and so on. Every change is a row in a data table with a centre and radius, and the drawing, the click detection, the hint pulse and the screenshot states all read that same table, so they can never disagree about where a difference lives.

- `game/index.html` — page shell, HUD, counter, overlays
- `game/src/scenes.js` — the three scenes, drawn in code, and their seven differences each
- `game/src/main.js` — the engine: guessing, rings, timer, hints, zoom, keyboard, sound, screenshot states
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders of the game in a browser

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

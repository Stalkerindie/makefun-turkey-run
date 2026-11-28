# Gobble Dash — The Great Thanksgiving Escape

[![make.fun turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![make.fun rank](https://make.fun/badge/turkey-run-game-01/Stalkerindie/makefun-turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![make.fun reward](https://make.fun/badge/turkey-run-game-01/Stalkerindie/makefun-turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

You are Wattle the turkey, and the farmer wants you for Thanksgiving dinner.
Outrun his net, dodge the carving knives he throws, keep clear of the glowing
ovens, hide in the hay when he loses your trail, and run the distance to open
the escape gate — through the Farmyard, the Barnyard at dusk, and finally the
Kitchen itself.

A complete desktop browser game from static files: title screen, HUD with
score, distance, lives, stamina and a gate progress bar, three stages that
grow harder, and caught or escaped end screens with a restart. No build step
and no network requests: every script, sound and picture is drawn or
synthesized by the game's own code.

## How to play

- Move: WASD, arrow keys, or hold the mouse and Wattle runs to the pointer
- Sprint: Shift (drains stamina) · Dash: Space or click (brief knife dodge)
- Pause: P · Restart: R · Mute: M
- Corn is worth +25 score and stamina; a dashing near-miss past a knife is +15.
  Chaining corn and near-misses builds a combo that pays a growing bonus
- The farmer chases what he sees, searches where he last saw you, and cuts
  corners when you hug a wall. His knife throw is telegraphed: he raises the
  carving knife for a beat before it flies, so a timed dash always beats it
- Ovens vent on a cycle: steam warns first, then the heat ring bursts wider.
  Dash through the burst or wait it out. Hay bales (crates in the kitchen)
  hide you; oven heat and knives cost a life. Three lives, then dinner is served

## Run it

Serve the `game/` folder with any static file server, or from this repository:

```sh
node serve.ts
```

then open the local address it prints. To build the entry dossier exactly as
the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/config.js` — tuning numbers and the autumn palette
- `game/src/world.js` — the simulation: turkey, farmer AI, knives, ovens, stages
- `game/src/render.js` — all canvas art: farm, kitchen, HUD, title and end screens
- `game/src/input.js` — keyboard and mouse steering, dash, pause, restart
- `game/src/audio.js` — synthesized WebAudio sound effects (no audio files)
- `game/src/shots.js` — the deterministic screenshot scenes (`?shot=…&seed=N`)
- `main.ts` — copies `game/` and `screenshots/` to the output and writes the dossier
- `screenshots/` — real browser renders of this game

Entered in the make.fun bounty
[turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01). MIT licensed;
see `LICENSE`.

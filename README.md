# NOVA SALVAGE

[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/feriyansyahlubis/arcade-game-20261201/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/feriyansyahlubis/arcade-game-20261201/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game built for the [make.fun](https://make.fun) **best arcade game** bounty (`best-arcade-game-20261201-2000`).

## The game

Pilot the salvage skiff through a falling shard-storm. Blast the shards
into glowing salvage cores, then catch the cores before they drift past —
cores caught low on the screen pay **double**, so the safest play is never
the richest. Chain kills to raise your combo multiplier, grab power-ups
(spread shot, rapid fire, shield, magnet), and survive the waves: every
fifth wave the **Bulwark** boss arrives, firing a three-way fan of shots.

- **Controls:** mouse or arrow keys / WASD to fly, click or Space to fire,
  `P` pause, `M` sound on/off, `R` restart.
- **HUD:** score at the top, lives as ship icons in the top-left corner,
  wave number top-right, combo meter under the score.
- **Tech:** pure 2D canvas, no libraries, no network requests, all art
  drawn in code and all sound synthesised with WebAudio.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library.

## Layout

- `game/index.html` — the page
- `game/src/main.js` — game loop, state machine, collisions, scoring
- `game/src/render.js` — canvas drawing: backdrop, ships, HUD, screens
- `game/src/waves.js` — wave director and enemy fire
- `game/src/entities.js` — player, enemies, cores, power-ups, particles
- `game/src/config.js` — every tuning number in one place
- `game/src/audio.js` — synthesised WebAudio sound effects
- `game/src/input.js` — keyboard + mouse input
- `game/src/random.js` — seeded random generator
- `game/src/shots.js` — deterministic screenshot states (`?shot=...`)
- `screenshots/` — real renders of the game's own code
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).

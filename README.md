# LUMEN REEF — Tide Lantern

![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![rank](https://make.fun/badge/best-arcade-game-20261201-2000/fhrianata-muse/lumen-reef-arcade/rank.svg)
![reward](https://make.fun/badge/best-arcade-game-20261201-2000/fhrianata-muse/lumen-reef-arcade/reward.svg)

An original arcade game for the make.fun bounty
[Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).

You are the Tide Lantern, a lantern-diver swimming a night reef. Collect
glowing pearls, dodge the spined urchins. Pearls build your CHAIN (up to
×8); gold pearls growing beside the spines pay ×3. Graze a spine without
touching it and the game pays BRAVE +25. Three lanterns (lives); every
tide brings more urchins and a faster current.

## Play

Open `game/index.html` from any static file server. No build step, no
network, no files loaded from outside `game/`.

- Swim: WASD / arrow keys, or move the mouse
- Dash: Space, click, or tap (1.2 s cooldown)
- Restart instantly: R (anytime)
- Pause: P · Start: Enter

## Layout

- `game/` — the game itself (plain canvas JS, no library)
  - `game/src/config.js` — palette, wave table, scoring
  - `game/src/random.js` — seeded RNG
  - `game/src/audio.js` — synthesized WebAudio sounds, no files
  - `game/src/input.js` — keyboard + mouse + touch
  - `game/src/world.js` — rules: pearls, chain, urchins, tides, deaths
  - `game/src/render.js` — all drawing: reef, HUD, title, game over
  - `game/src/shots.js` — deterministic screenshot scenes
  - `game/src/main.js` — loop and state machine
- `screenshots/` — four renders of the game, taken from its own code
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed.

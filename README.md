# Starlane Cartographer

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jjb81620101-cloud/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jjb81620101-cloud/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A space exploration game built for make.fun's "Make the best space exploration game" bounty.

Pilot a survey ship across a star map: thrust and drift with WASD or the arrow
keys (or hold the mouse to thrust toward the pointer), scan with Space to
reveal nearby planets and sites, slow down beside a site to chart it, watch
your fuel and hull, use fuel depots, avoid radiation hazards, chart 8
discoveries, and return to the Home Beacon before the survey window closes.

Play locally:

```sh
node serve.ts
# open http://localhost:8080
```

Hand in / build the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Tests:

```sh
node --test tests/logic.test.mjs
```

Made with [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

2D space shooter in vanilla TypeScript and HTML canvas, with no game engine. A hobby/learning project; live at https://attack-of-the-space-nerds.kurt-cdf.workers.dev/.

## Commands

Use pnpm.

- `pnpm run dev`: Vite dev server. It also starts the Worker with `wrangler dev` on port 8787, and passes `/api` on to it.
- `pnpm run dev:phone`: the same, but reachable from other devices on the local network, to test the phone controller with a real phone
- `pnpm run build`: type check, then `vite build` to `dist/`
- `pnpm run check`: type check, lint and tests; run it before finishing a change
- `pnpm run typecheck`: writes the Worker's types (`wrangler types`), then `tsc` for `src` and for `worker`
- `pnpm run deploy`: build, then `wrangler deploy` to Cloudflare (needs `wrangler login` first; ask before running it)
- `pnpm test`: Vitest, run once (`pnpm run test:watch` to watch)
- `pnpm vitest run src/classes/game.test.ts`: one test file; add `-t "name"` for one test
- `pnpm run art`: draws all the artwork again with Aseprite (see Artwork)
- `pnpm run lint`: XO, then a Prettier format check. `pnpm run format` fixes formatting. XO rules and ignored files are in `xo.config.js`.

TypeScript stays on version 6 until XO supports version 7.

## Testing

Tests sit next to the code as `*.test.ts` and run in jsdom, with no canvas context and ZzFX mocked (`src/test/setup.ts`). Create a game with `createTestGame()` (pass your own small list of worlds to test level flow, and use `holdWaves()` to keep the level from sending in enemies) and step it with `game.update(delta)` or `advance()` from `src/test/create-game.ts`. Enemies move before collisions are checked, so position them with that in mind (an `EnemyBomb` only falls straight down).

## Architecture

`src/main.ts` creates the `Game`, wires up the intro screens and music, and runs the `requestAnimationFrame` loop. The loop calls only `Game.update(delta)` and `Game.draw(context)` (or the splash screen's), and `Game` (`src/classes/game.ts`) calls the same methods on everything it owns: player, enemies, particles, background and UI. Every entity receives the `Game` instance in its constructor and reads shared state (`keys`, `level`, `gameSpeed`, `audioEnabled`, dimensions) from it.

**Game modes.** `game.gameMode` is a state machine that `main.ts` branches on each frame:

- `IDLE`: intro screen with music. The game starts here.
- `PLAYING`
- `PAUSED`: only entered from `PLAYING` (P, Escape or the window losing focus); the game is drawn but not updated
- `DIETRANSITION` / `LEVELTRANSITION`: return to `PLAYING` after 2 seconds
- `UPGRADE`: the player chooses an upgrade after the boss of a world; the game is still updated and drawn, but the level stands still
- `GAMEOVER`: also used when the game is won (`game.hasWon`). `PlayAgain` (`src/classes/play-again.ts`, updated from the loop) shows the question `#play-again` (in `index.html`) a second after the game ended, and after the name form: yes (Y, P or Enter) starts a new game, no (N or Escape) sets `IDLE`, as the mode timer does after 20 seconds without an answer.

Do not use `setTimeout` for game logic. Timed mode changes go through `Game.setTimedGameMode`, and are counted down with `delta` in `Game.updateTimers`, as is the player respawn. Assigning `game.gameMode` cancels a pending timed change.

**Two rendering layers.** Gameplay and the splash image are drawn on the canvas. The intro screens are HTML strings (`src/html/`) injected into `#intro` on top of it. Emptying `#intro` hides them, and the loop rebuilds the intro when it is `IDLE` with `#intro` empty. The intro has two pages that take turns, `#title-page` and `#scores-page` (the global high score list): `setupIntroScreen` returns an `update(delta)` that the loop calls, which fetches the list and changes page. The list is skipped when it is empty or can not be reached.

**Types.** Classes implement matching `I*` types in `src/types/index.ts`, and entities depend on `IGame` rather than importing `Game`. This avoids circular imports. When adding a public member to a class that others use through `IGame`, update its `I*` type too.

**Entity removal.** Entities set `markedForDeletion = true`, and the owning array is filtered during the owner's update. Player projectiles are owned by `Player.projectiles`, not `Game`.

**Collisions.** `Game.detectCollision` compares two rectangles. Player against enemy uses the smaller `hitbox` of both; projectiles use the full enemy rectangle. A destroyed or invincible player is skipped. The player is hidden with `isDestroyed`, not moved off screen.

**Effects.** `Game.createExplosion`, `createSparks`, `shakeScreen` and `freeze` (a short stop of the whole update, for impact) are the building blocks for game feel. Sparks, shockwaves and explosion sprites (`src/classes/effects.ts`) live in `Game.effects`; sparks and shockwaves are drawn with additive blending. What is drawn in code (sparks, shockwave rings, debris in `particle.ts`) is drawn as squares on the pixel grid of the artwork, with `snapToPixel` and colors from the palette, so that it matches the pixel art: no circles, gradients or smooth fades. The engine flame is a sprite that `Player` draws.

**Levels.** The levels are data in `src/levels/worlds.ts` (types in `src/levels/types.ts`): worlds contain levels, levels contain waves, and a wave is a list of enemy groups with a formation (`src/lib/formations.ts`) and an arrival time. `LevelRunner` (`src/classes/level-runner.ts`) plays them: a wave starts when `Game.enemyWave` is empty and ends when all its groups have arrived and it is empty again; after the last wave comes the level's boss, if it has one, and then `Game.completeLevel`. Losing a life restarts the current wave. `game.level` is the level number across all worlds, and `game.difficulty` (from the level data) is what enemies scale their speed with. A world also sets the background picture and scroll speed.

**Difficulty.** The player chooses easy, normal or hard on the intro screen. In the code this is `game.skill`, because `game.difficulty` is the number each level has. `game.rules` (`src/lib/skills.ts`) is what the choice does: enemy speed (the enemies get a larger `delta`), enemies per group, boss lives, power-up chance and a score bonus. `Game` starts on easy, which is what the tests run on; the intro screen sets the saved choice.

**Upgrades.** When the last level of a world is completed, `Game.completeLevel` offers three random upgrades (`src/lib/upgrades.ts`) and changes to `UPGRADE` mode after the boss has blown up. `Game.chooseUpgrade` (number keys, or a click or tap on a card) raises the level in `game.upgrades` and starts the next level. The code that an upgrade changes reads `game.upgrades` itself, for example `Player.fireRate`. A new game clears them.

**Bosses.** A boss (`src/classes/boss.ts`) is an `Enemy` with `isBoss`, so damage and collisions work as for other enemies, but it is not removed when the player crashes into it or dies. It can not be damaged while it flies in, and it reaches phase 2 and 3 at two thirds and one third of its lives. Subclasses implement `movePattern` and `attack`, using the `every`, `fire`, `fireAtPlayer`, `fireRing` and `fireWall` helpers.

**Enemies.** Each enemy subclass overrides `move(delta)` for its own movement (helpers in `src/lib/movements.ts`), and can override `shoot()`, `blocks(projectile)` and `onDestroyed()`. Bombs are themselves `Enemy` objects (`isBomb`) in `Game.enemyWave`, so they collide with the player, can be shot, and must be gone before the next wave spawns. Bombs are drawn underneath the other enemies. `canShoot` only decides whether `Game` calls `shoot()` on a timer. A new enemy type or boss must be added to `ENEMIES` or `BOSSES` in `level-runner.ts`, to the names in `src/levels/types.ts`, and its image to `assets.ts`.

**Damage and score.** All damage to enemies goes through `Game.damageEnemy` and `Game.killEnemy`, which handle score (`addScore` applies the combo multiplier), effects, combo, splitting and power-up drops. The high score is kept in `localStorage` (`src/lib/high-score.ts`).

**Global high scores.** The Worker keeps one list for all players in a second Durable Object, `Leaderboard` (`worker/index.ts`), with the scores in its own SQLite database: `GET /api/scores` gives the list, best first, and `POST /api/scores` saves a score and answers with its place. The 100 best are kept, and that is the list. The high score page of the intro screen shows as many rows as it has room for (it measures); when the player's own row (the saved name) is further down, `chooseRows` gives the best rows, then the player's row and the ones after it. `src/lib/leaderboard.ts` (no DOM; the Worker imports it too) has the types and the `parse*` checks for both directions, and `src/lib/global-scores.ts` makes the requests. `NameEntry` (`src/classes/name-entry.ts`, updated from the loop in `main.ts`) notices when a game ends, fetches the list, and shows the form `#name-entry` (in `index.html`) when the score is good enough for the list; a score that is not is never sent. While the form is open `game.isEnteringName` holds the game over screen and the question about a new game. The name is remembered in `localStorage` for the next time, and the game over screen shows `game.globalRank` when the score is saved. The score is counted in the browser, so cheating can only be made harder, not impossible. When a game starts (`game.gameCount` changes), `NameEntry` gets a ticket from `POST /api/games`, and the Worker takes a score only with that ticket, once, for the same difficulty, and when it is not higher or faster than `src/lib/score-limits.ts` allows for the level the game ended on. Those limits are worked out from the level data and the tables of points per enemy and boss in that file; a test compares the tables with the enemy classes, so update them when the points of an enemy change. A rejected score is logged with its reason (`wrangler tail`), and the player sees "The score could not be saved" (`globalRank` 0). The owner lists and removes scores with `GET` and `DELETE /api/admin/scores` (`?id=` or `?name=`), with the header `Authorization: Bearer <key>`; the key is the secret `ADMIN_KEY` (`wrangler secret put ADMIN_KEY`), and without it these requests are refused. Tests of `Game` create no `NameEntry`, so they send nothing.

**Power-ups.** `Game.collectPowerUp` applies the `PowerUp` objects in `Game.powerUps`: a timed weapon (`Player.setWeapon`), a shield that takes one hit, or a bomb (`Game.useBomb`, B key or a second finger). A piercing projectile (the laser) hits each enemy once and ignores enemy shields.

**Timing.** `delta` is milliseconds since the last frame, capped at 50 in `main.ts`. Scale all movement, animation and timers by it, so the game runs the same on every screen refresh rate.

**Artwork.** All artwork is pixel art that is drawn by Lua scripts, run through Aseprite: `art/sprites/*.lua` draw the pictures with the helpers in `art/lib/pixel.lua` (text maps with one palette character per pixel, shapes, shaded balls, outlines), and `pnpm run art` writes PNG sprite sheets and `sprites.json` (sizes, frame counts, frame times) to `src/artwork/pixel/`, and the browser tab icon to `public/favicon.png`. Change a picture by editing its script and running `pnpm run art`, not by editing the PNG. Everything uses the one palette in `pixel.lua`. The exception is the five world backgrounds: they are finished PNG files in `art/backgrounds/` with darker colors than the palette has, and the build copies them as they are (`P.copy`), so change those files, not the copies in `src/artwork/pixel/`. The Aseprite program is found through the `ASEPRITE` environment variable, or in `~/Development/aseprite/build/bin/`. `art/aseprite/` gets a copy of each picture as an Aseprite file to look at; it is not in git. To see what a picture looks like, run `PREVIEW=/some/file.png NAMES=player,diver SCALE=8 art/build.sh`.

**Sprites.** `src/lib/assets.ts` makes one shared `Sprite` for each entry in `sprites.json` (`sprites.scaryGeek` is `scary-geek.png`); the game loop starts when they have loaded. One pixel of artwork is `PIXEL_SCALE` (4) canvas pixels, so the 960x1600 canvas is a 240x400 grid. Draw with `drawSprite`, which enlarges the frame and rounds the position; image smoothing is turned off on the canvas in `main.ts`. An entity gets its size from its sprite (`Enemy.setSprite`), so do not write sizes in the classes.

**Debugging.** In development the game is available as `game` in the browser console, for example `game.startLevel(8)` (the levels are numbered from 1 across all worlds, four in each world), `game.levelRunner.skipWaves()` to go straight to the boss, or `game.player.setWeapon('laser')`.

**Phone controller.** A phone can be the controller for a game on a computer. The intro screen shows a QR code with a link to `controller.html#CODE`, a second page in the same Vite project (`src/controller/`). The game ("host") and the phone ("controller") each open a WebSocket to the room with that code: a Durable Object in the Cloudflare Worker (`worker/index.ts`, configured in `wrangler.jsonc`), which passes everything from one on to the other. `Link` (`src/remote/link.ts`, used by both pages) also uses the room to set up a WebRTC data channel, and sends on that when it is open, so that the button presses go straight from the phone to the computer; the room is the way around when that fails. `RemoteController` (`src/remote/remote-controller.ts`, created in `main.ts`, `remote` in the dev console) does what the phone asks for: it writes the held keys to `game.keys`, like touch input does, and calls `useBomb`, `togglePause`, `chooseUpgrade` and `initGame`. It sends the phone a status (mode, lives, bombs, score, upgrade choices) when that changes, and pauses the game when the phone disappears. The messages are in `src/remote/protocol.ts`; everything that arrives is checked with the `parse*` functions there before it is used. The Worker has its own `worker/tsconfig.json` (no DOM), and may only import files from `src` that work without the DOM (`room-code.ts`, `leaderboard.ts`, `score-limits.ts`, `skills.ts`, `constants.ts`, the level data); list them in its `include`.

**Coordinates and screen sizes.** The canvas is a fixed 960x1600 and is scaled by CSS. Convert pointer positions with `InputHandler.getMousePosition`, which measures the canvas each time. The canvas and all the HTML on top of it (the intro, the name form, the play again question) are inside `#stage`, a box that CSS alone keeps as large as the window has room for, so the window can change size at any time; do not set sizes from code. `#stage` is a CSS size container: size the HTML on it with `calc(N * var(--u))`, where `--u` is one pixel on a stage between 360px and 540px wide and follows the width outside that, and use `@container` instead of `@media` for a narrow stage.

**Touch.** `InputHandler` listens for touches on the whole page, so that a finger can also be outside the canvas. The first finger steers: `Player.steerBy` moves `player.dragTarget` as far as the finger moves, and the ship flies straight to it (faster than with the keys, and without their acceleration); the space key is held in `game.keys` while that finger is down. A second finger sets off a bomb, and a touch continues a paused game. The first touch sets `game.usesTouch`, which shows the pause and bomb buttons (`src/classes/touch-controls.ts`, HTML in `index.html`, updated from the loop in `main.ts`) and changes the texts that name keys. Touches on a `<button>` and on the intro screen are left to the page. On a phone held sideways `main.ts` pauses the game and shows `#rotate-notice`, which covers the page; a page can not lock the orientation.

**Sound.** Effects in `src/classes/sfx.ts` are ZzFX parameter arrays with intentional holes; leave the empty slots alone. Callers check `game.audioEnabled` before playing. The speaker button on the intro screen changes it, and the choice is saved (`src/lib/audio-setting.ts`). A browser refuses to play sound before the player has clicked, tapped or pressed a key on the page, so `IntroMusic` (`src/classes/intro-music.ts`) starts the intro music at the first interaction when it was refused, and fades it in; do not add a screen that asks for a click.

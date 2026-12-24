# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

2D space shooter in vanilla TypeScript and HTML canvas, with no game engine. A hobby/learning project; live at https://attack-of-the-space-nerds.netlify.app/.

## Commands

Use npm.

- `npm run dev`: Vite dev server
- `npm run build`: type check (`tsc`, no emit), then `vite build` to `dist/`
- `npm run check`: type check, lint and tests; run it before finishing a change
- `npm test`: Vitest, run once (`npm run test:watch` to watch)
- `npx vitest run src/classes/game.test.ts`: one test file; add `-t "name"` for one test
- `npm run lint`: XO, then a Prettier format check. `npm run format` fixes formatting. XO rules and ignored files are in `xo.config.js`.

TypeScript stays on version 6 until XO supports version 7.

## Testing

Tests sit next to the code as `*.test.ts` and run in jsdom, with no canvas context and ZzFX mocked (`src/test/setup.ts`). Create a game with `createTestGame()` and step it with `game.update(delta)` or `advance()` from `src/test/create-game.ts`. Enemies move before collisions are checked, so position them with that in mind (an `EnemyBomb` only falls straight down).

## Architecture

`src/main.ts` creates the `Game`, wires up the intro screens and music, and runs the `requestAnimationFrame` loop. The loop calls only `Game.update(delta)` and `Game.draw(context)` (or the splash screen's), and `Game` (`src/classes/game.ts`) calls the same methods on everything it owns: player, enemies, particles, background and UI. Every entity receives the `Game` instance in its constructor and reads shared state (`keys`, `level`, `gameSpeed`, `audioEnabled`, dimensions) from it.

**Game modes.** `game.gameMode` is a state machine that `main.ts` branches on each frame:

- `INTRO`: audio/no-audio choice, needed so a user click unlocks audio playback
- `IDLE`: intro screen with music
- `PLAYING`
- `PAUSED`: only entered from `PLAYING` (P, Escape or the window losing focus); the game is drawn but not updated
- `DIETRANSITION` / `LEVELTRANSITION`: return to `PLAYING` after 2 seconds
- `GAMEOVER`: returns to `IDLE` after 20 seconds

Do not use `setTimeout` for game logic. Timed mode changes go through `Game.setTimedGameMode`, and are counted down with `delta` in `Game.updateTimers`, as is the player respawn. Assigning `game.gameMode` cancels a pending timed change.

**Two rendering layers.** Gameplay and the splash image are drawn on the canvas. The intro screens are HTML strings (`src/html/`) injected into `#intro` on top of it. Emptying `#intro` hides them, and the loop rebuilds the intro when it is `IDLE` with `#intro` empty.

**Types.** Classes implement matching `I*` types in `src/types/index.ts`, and entities depend on `IGame` rather than importing `Game`. This avoids circular imports. When adding a public member to a class that others use through `IGame`, update its `I*` type too.

**Entity removal.** Entities set `markedForDeletion = true`, and the owning array is filtered during the owner's update. Player projectiles are owned by `Player.projectiles`, not `Game`.

**Collisions.** `Game.detectCollision` compares two rectangles. Player against enemy uses the smaller `hitbox` of both; projectiles use the full enemy rectangle. A destroyed or invincible player is skipped. The player is hidden with `isDestroyed`, not moved off screen.

**Effects.** `Game.createExplosion`, `createSparks`, `shakeScreen` and `freeze` (a short stop of the whole update, for impact) are the building blocks for game feel. Sparks and shockwaves (`src/classes/effects.ts`) live in `Game.effects` and are drawn with additive blending. The engine flame belongs to `Player`.

**Enemies.** Each enemy subclass overrides `move(delta)` for its own movement (helpers in `src/lib/movements.ts`), and can override `shoot()`, `blocks(projectile)` and `onDestroyed()`. Bombs are themselves `Enemy` objects (`isBomb`) in `Game.enemyWave`, so they collide with the player, can be shot, and must be gone before the next wave spawns. `canShoot` also decides draw order: enemies with `canShoot = false` are drawn underneath the others. A new enemy type must be added to `ENEMY_TYPES` in `game.ts` (with the level it appears from) and its image to `assets.ts`.

**Damage and score.** All damage to enemies goes through `Game.damageEnemy` and `Game.killEnemy`, which handle score (`addScore` applies the combo multiplier), effects, combo, splitting and power-up drops. The high score is kept in `localStorage` (`src/lib/high-score.ts`).

**Power-ups.** `PowerUp` objects in `Game.powerUps` are drawn in code, not from images. `Game.collectPowerUp` applies them: a timed weapon (`Player.setWeapon`), a shield that takes one hit, or a bomb (`Game.useBomb`, B key or a second finger). A piercing projectile (the laser) hits each enemy once and ignores enemy shields.

**Timing.** `delta` is milliseconds since the last frame, capped at 50 in `main.ts`. Scale all movement, animation and timers by it, so the game runs the same on every screen refresh rate.

**Images.** All images are created once in `src/lib/assets.ts` and shared; the game loop starts when they have loaded. Add new artwork there instead of calling `new Image()` in a class.

**Debugging.** In development the game is available as `game` in the browser console, for example `game.level = 4` or `game.player.setWeapon('laser')`.

**Coordinates.** The canvas is a fixed 960x1600 and is scaled by CSS. Convert pointer positions with `InputHandler.getMousePosition`. Touch input works by writing the equivalent key names to `game.keys`. Resizing the window during play is a known problem.

**Sound.** Effects in `src/classes/sfx.ts` are ZzFX parameter arrays with intentional holes; leave the empty slots alone. Callers check `game.audioEnabled` before playing.

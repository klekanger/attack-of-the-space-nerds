import { Game } from '../classes/game';
import type { WorldDefinition } from '../levels/types';

/**
 * Creates a game in PLAYING mode without a canvas context, for use in tests.
 * Call `game.update(delta)` to step the game forward.
 *
 * @param worlds { WorldDefinition[] } - The levels of the game. The real levels if left out.
 */
export function createTestGame(worlds?: WorldDefinition[]): Game {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 1600;

  localStorage.clear();

  const game = new Game(canvas, undefined, worlds);
  game.initGame(true); // Also sets the game mode to PLAYING

  return game;
}

/**
 * Steps the game forward a given time, in frames of 10 milliseconds.
 */
export function advance(game: Game, milliseconds: number) {
  for (let elapsed = 0; elapsed < milliseconds; elapsed += 10) {
    game.update(10);
  }
}

/**
 * Stops the level from sending in enemies, for tests that need an empty screen.
 */
export function holdWaves(game: Game) {
  game.levelRunner.update = () => undefined;
}

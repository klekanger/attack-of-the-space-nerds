import { Game } from '../classes/game';
import { GameMode } from '../types';

/**
 * Creates a game in PLAYING mode without a canvas context, for use in tests.
 * Call `game.update(delta)` to step the game forward.
 */
export function createTestGame(): Game {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 1600;

  localStorage.clear();

  const game = new Game(canvas, undefined);
  game.initGame(true);
  game.gameMode = GameMode.PLAYING;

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

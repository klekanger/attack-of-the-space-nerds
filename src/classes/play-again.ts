import { GameMode, type IGame } from '../types';

// How long the game over screen is shown before the question, in milliseconds.
// Long enough that a key or a finger from the game does not answer it.
const DELAY = 1000;

const YES_KEYS = new Set(['y', 'p', 'enter']);
const NO_KEYS = new Set(['n', 'escape']);

/**
 * Asks whether the player wants to play again when a game is over. Yes starts a new game, and no
 * returns to the title screen, as the game does by itself when nobody answers.
 * The question is HTML on top of the canvas.
 */
export class PlayAgain {
  // How long the game has been over
  private time = 0;

  constructor(
    private readonly game: IGame,
    private readonly panel: HTMLElement
  ) {
    panel.querySelector('#btn-again-yes')!.addEventListener('click', () => {
      this.answer(true);
    });
    panel.querySelector('#btn-again-no')!.addEventListener('click', () => {
      this.answer(false);
    });

    window.addEventListener('keydown', (event) => {
      if (panel.hidden || event.repeat) return;

      const key = event.key.toLowerCase();

      if (YES_KEYS.has(key)) this.answer(true);
      else if (NO_KEYS.has(key)) this.answer(false);
    });
  }

  // Shows the question when the game is over, after the name is entered. Run on every frame.
  update(delta: number) {
    const { game } = this;
    const isGameOver = game.gameMode === GameMode.GAMEOVER;
    this.time = isGameOver ? this.time + delta : 0;

    const hidden = !isGameOver || game.isEnteringName || this.time < DELAY;

    if (this.panel.hidden !== hidden) this.panel.hidden = hidden;
  }

  private answer(playAgain: boolean) {
    if (this.game.gameMode !== GameMode.GAMEOVER) return;

    this.panel.hidden = true;

    if (playAgain) this.game.initGame(true);
    else this.game.gameMode = GameMode.IDLE;
  }
}

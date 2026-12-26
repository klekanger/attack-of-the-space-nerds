import bombIcon from '../artwork/pixel/bomb-icon.png';
import { GameMode, type IGame } from '../types';

// The modes where there is something to pause or to bomb
const PLAY_MODES = new Set([
  GameMode.PLAYING,
  GameMode.PAUSED,
  GameMode.DIETRANSITION,
  GameMode.LEVELTRANSITION,
]);

/**
 * The pause and bomb buttons for touch screens. They are HTML on top of the canvas,
 * and are shown when the player has touched the screen during a game.
 */
export class TouchControls {
  private readonly bombButton: HTMLButtonElement;
  private readonly bombCount: HTMLElement;
  private shownBombs: number | undefined;
  private shownTouch = false;

  constructor(
    private readonly game: IGame,
    private readonly container: HTMLElement
  ) {
    const pauseButton: HTMLButtonElement =
      container.querySelector('#btn-touch-pause')!;
    this.bombButton = container.querySelector('#btn-touch-bomb')!;
    this.bombCount = container.querySelector('#touch-bomb-count')!;
    container.querySelector<HTMLImageElement>('#touch-bomb-icon')!.src =
      bombIcon;

    // On the way down, because a bomb is needed at once
    pauseButton.addEventListener('pointerdown', () => {
      game.usesTouch = true;
      game.togglePause();
    });
    this.bombButton.addEventListener('pointerdown', () => {
      game.usesTouch = true;
      game.useBomb();
    });
  }

  // Shows or hides the buttons, and the number of bombs. Run on every frame.
  update() {
    const { game } = this;
    const hidden = !game.usesTouch || !PLAY_MODES.has(game.gameMode);

    // The page makes room for the buttons below the stage (see style.css)
    if (game.usesTouch !== this.shownTouch) {
      this.shownTouch = game.usesTouch;
      document.documentElement.classList.toggle('uses-touch', game.usesTouch);
    }

    if (this.container.hidden !== hidden) this.container.hidden = hidden;

    if (this.shownBombs !== game.bombs) {
      this.shownBombs = game.bombs;
      this.bombCount.textContent = String(game.bombs);
      this.bombButton.disabled = game.bombs < 1;
    }
  }
}

import {
  fetchScores,
  loadPlayerName,
  savePlayerName,
  submitScore,
} from '../lib/global-scores';
import {
  cleanName,
  MAX_NAME_LENGTH,
  reachesList,
  type ScoreSubmission,
} from '../lib/leaderboard';
import { GameMode, type IGame } from '../types';

/**
 * Asks for the player's name when a game ends with a score that is good enough for the global
 * high score list, and sends the score there. The form is HTML on top of the canvas.
 */
export class NameEntry {
  private readonly input: HTMLInputElement;
  private wasGameOver = false;
  // Counts the games that have ended, so that a slow answer about an old game can be told apart
  private gameOverCount = 0;
  // The score that the name is asked for
  private result: Omit<ScoreSubmission, 'name'> | undefined;

  constructor(
    private readonly game: IGame,
    private readonly form: HTMLFormElement
  ) {
    this.input = form.querySelector('#player-name')!;
    this.input.maxLength = MAX_NAME_LENGTH;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void this.send();
    });

    form.querySelector('#btn-name-skip')!.addEventListener('click', () => {
      this.close();
    });
  }

  // Notices when a game ends, and when the game over screen is left. Run on every frame.
  update() {
    const isGameOver = this.game.gameMode === GameMode.GAMEOVER;

    if (isGameOver && !this.wasGameOver) {
      void this.askIfGoodEnough();
    } else if (!isGameOver && this.wasGameOver) {
      this.gameOverCount++;
      this.close();
    }

    this.wasGameOver = isGameOver;
  }

  // Shows the form if the score of the game that just ended reaches the list
  private async askIfGoodEnough() {
    const { game } = this;
    const { score, skill, level, hasWon } = game;
    if (score <= 0) return;

    const { gameOverCount } = this;
    const top = await fetchScores();

    // The player may have started a new game while the list answered
    if (
      !top ||
      gameOverCount !== this.gameOverCount ||
      !reachesList(score, top)
    ) {
      return;
    }

    this.result = { score, skill, level, hasWon };
    game.isEnteringName = true;
    this.input.value = loadPlayerName();
    this.form.hidden = false;
    this.input.focus();
    this.input.select();
  }

  // Sends the score with the name that is typed, and gives the game the place it got
  private async send() {
    const name = cleanName(this.input.value);
    const { result, gameOverCount } = this;
    if (!name || !result) return;

    savePlayerName(name);
    this.close();

    const answer = await submitScore({ ...result, name });

    if (gameOverCount === this.gameOverCount) {
      this.game.globalRank = answer?.rank;
    }
  }

  private close() {
    this.result = undefined;
    this.game.isEnteringName = false;
    this.form.hidden = true;
  }
}

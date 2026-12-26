import {
  fetchScores,
  loadPlayerName,
  requestTicket,
  savePlayerName,
  submitScore,
} from '../lib/global-scores';
import {
  cleanName,
  MAX_NAME_LENGTH,
  reachesList,
  type ScoreEntry,
  type ScoreSubmission,
} from '../lib/leaderboard';
import { GameMode, type IGame } from '../types';

/**
 * Asks for the player's name when a game ends with a score that is good enough for the global
 * high score list, and sends the score there. The form is HTML on top of the canvas.
 *
 * It also gets a ticket from the Worker each time a game starts. The Worker only takes
 * a score together with the ticket of its game, to make it harder to send made-up scores.
 */
export class NameEntry {
  // The global list as it was when the game ended, or as it is after the score was saved.
  // Nothing during a game, and when the list can not be reached.
  list: ScoreEntry[] | undefined;
  private readonly input: HTMLInputElement;
  private wasGameOver = false;
  // Counts the games that have ended, so that a slow answer about an old game can be told apart
  private gameOverCount = 0;
  // The score that the name is asked for, and the ticket of its game
  private result:
    { score: Omit<ScoreSubmission, 'name'>; ticket: string } | undefined;

  private seenGameCount: number;
  // The ticket of the game that is played now, when the Worker has answered
  private ticket: Promise<string | undefined> | undefined;

  constructor(
    private readonly game: IGame,
    private readonly form: HTMLFormElement
  ) {
    this.input = form.querySelector('#player-name')!;
    this.input.maxLength = MAX_NAME_LENGTH;
    this.seenGameCount = game.gameCount;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void this.send();
    });

    // The button is next to the form on the game over screen
    document.querySelector('#btn-name-skip')!.addEventListener('click', () => {
      this.close();
    });
  }

  // Notices when a game ends, and when the game over screen is left. Run on every frame.
  update() {
    if (this.game.gameCount !== this.seenGameCount) {
      this.seenGameCount = this.game.gameCount;
      this.ticket = requestTicket(this.game.skill);
    }

    const isGameOver = this.game.gameMode === GameMode.GAMEOVER;

    if (isGameOver && !this.wasGameOver) {
      void this.askIfGoodEnough();
    } else if (!isGameOver && this.wasGameOver) {
      this.gameOverCount++;
      this.list = undefined;
      this.close();
    }

    this.wasGameOver = isGameOver;
  }

  // Shows the form if the score of the game that just ended reaches the list
  private async askIfGoodEnough() {
    const { game } = this;
    const { score, skill, level, hasWon } = game;
    const { gameOverCount } = this;
    // Without a ticket the score can not be sent, so there is nothing to ask a name for
    const [top, ticket] = await Promise.all([fetchScores(), this.ticket]);

    // The player may have started a new game while the list answered
    if (gameOverCount !== this.gameOverCount) return;

    this.list = top;

    if (!top || !ticket || !reachesList(score, top)) return;

    this.result = { score: { score, skill, level, hasWon }, ticket };
    game.isEnteringName = true;
    this.input.value = loadPlayerName();
    this.form.hidden = false;
  }

  // Sends the score with the name that is typed, and gives the game the place it got
  private async send() {
    const name = cleanName(this.input.value);
    const { result, gameOverCount } = this;
    if (!name || !result) return;

    savePlayerName(name);
    this.close();

    const answer = await submitScore({ ...result.score, name }, result.ticket);

    // 0 tells the player that the score was not saved
    if (gameOverCount === this.gameOverCount) {
      if (answer) this.list = answer.top;
      this.game.globalRank = answer?.rank ?? 0;
    }
  }

  private close() {
    this.result = undefined;
    this.game.isEnteringName = false;
    this.form.hidden = true;
  }
}

import { spriteUrl } from '../lib/assets';
import { chooseRows, type ScoreEntry } from '../lib/leaderboard';
import { padScore } from '../lib/util';
import { GameMode, type IGame } from '../types';

// How long the end of the game is watched before the screen covers it, in milliseconds
const DELAY = 1000;
// How many rows of the high score list there is room for
const ROWS = 6;

// What the screen reads from the name entry: the list, and the form to put in the player's row
type Scores = {
  list: ScoreEntry[] | undefined;
};

/**
 * The screen after a game: the game over lettering (or that the game is won), the global high
 * score list with the player's row marked, and the buttons to play again or quit. It is HTML on
 * top of the canvas (`#game-over` in index.html).
 *
 * The name form of `NameEntry` and the question of `PlayAgain` are parts of it, and still run
 * themselves. This class shows the screen and fills in the list and the texts.
 */
export class GameOverScreen {
  private time = 0;
  // What the screen was last drawn from. It is drawn again when any of it changes.
  private shown: unknown[] = [];
  private readonly form: HTMLFormElement;
  private readonly input: HTMLInputElement;

  constructor(
    private readonly game: IGame,
    private readonly container: HTMLElement,
    private readonly scores: Scores
  ) {
    this.form = container.querySelector('#name-entry')!;
    this.input = container.querySelector('#player-name')!;

    this.image('#game-over-background').src = spriteUrl('gameOverBackground');
    this.image('#game-over-lettering').src = spriteUrl('letteringGameOver');
    this.find('#game-over-boss-picture').style.backgroundImage =
      `url("${spriteUrl('megaGeek')}")`;
  }

  // Shows the screen a moment after the game is over, and keeps it up to date. Run on every frame.
  update(delta: number) {
    const { game, container } = this;
    const isGameOver = game.gameMode === GameMode.GAMEOVER;
    this.time = isGameOver ? this.time + delta : 0;

    const hidden = !isGameOver || this.time < DELAY;

    if (container.hidden !== hidden) container.hidden = hidden;

    if (hidden) {
      this.shown = [];
      return;
    }

    const state = [
      this.scores.list,
      game.isEnteringName,
      game.globalRank,
      game.hasWon,
      game.isNewHighScore,
    ];

    if (state.some((value, index) => value !== this.shown[index])) {
      this.shown = state;
      this.render();
    }
  }

  private find(selector: string): HTMLElement {
    return this.container.querySelector<HTMLElement>(selector)!;
  }

  private image(selector: string): HTMLImageElement {
    return this.container.querySelector<HTMLImageElement>(selector)!;
  }

  private render() {
    const { game } = this;
    const { list } = this.scores;
    const { globalRank, isEnteringName, isNewHighScore, hasWon, score } = game;
    const isSaved = globalRank !== undefined && globalRank > 0;

    this.find('#game-over-lettering').hidden = hasWon;
    this.find('#game-over-won').hidden = !hasWon;
    this.find('#game-over-new').hidden = !isNewHighScore;
    this.find('#game-over-boss').hidden = !isNewHighScore;
    this.find('#name-buttons').hidden = !isEnteringName;

    // The score is in the list when the player is. Otherwise it gets a line of its own.
    const status = this.find('#game-over-status');
    let text = `Score ${padScore(score)}`;
    if (isEnteringName) text = 'Enter your name';
    else if (isSaved) text = `Global rank ${globalRank}`;
    else if (globalRank === 0) text = 'The score could not be saved';
    status.textContent = text;

    this.renderList(list, isSaved ? globalRank - 1 : -1);
  }

  /**
   * Fills in the high score list.
   *
   * @param list { ScoreEntry[] | undefined } - The list, or nothing when it could not be fetched
   * @param saved { number } - The index of the row that this game got, or -1 when it is not saved
   */
  private renderList(list: ScoreEntry[] | undefined, saved: number) {
    const { game, form } = this;
    const table = this.find('#game-over-scores');
    // The form is kept when the rows are thrown away
    this.find('#game-over-form-home').append(form);

    table.hidden = !list || (list.length === 0 && !game.isEnteringName);
    if (!list) return;

    // While the name is typed, the row is where the score will be on the list
    const rows: Array<ScoreEntry | undefined> = [...list];
    let own = saved < list.length ? saved : -1;

    if (game.isEnteringName) {
      own = list.filter((entry) => entry.score >= game.score).length;
      rows.splice(own, 0, undefined);
    }

    const items: HTMLElement[] = [];
    let previous = -1;

    for (const index of chooseRows(rows.length, ROWS, own)) {
      const entry = rows[index];
      const item = document.createElement('li');
      item.classList.toggle('own', index === own);

      const rank = document.createElement('span');
      // A dot marks that rows are left out above this one
      rank.textContent =
        index === previous + 1 ? String(index + 1) : `.${index + 1}`;
      const name = document.createElement('span');
      name.className = 'name';
      const points = document.createElement('span');
      points.textContent = padScore(entry ? entry.score : game.score);

      if (entry) name.textContent = entry.name;
      else name.append(form);

      item.append(rank, name, points);
      items.push(item);
      previous = index;
    }

    table.replaceChildren(...items);

    if (game.isEnteringName) {
      this.input.focus();
      this.input.select();
    }
  }
}

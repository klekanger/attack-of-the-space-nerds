import { describe, expect, it } from 'vitest';
import type { ScoreEntry } from '../lib/leaderboard';
import { createTestGame, holdWaves } from '../test/create-game';
import { GameOverScreen } from './game-over-screen';

describe('The game over screen', () => {
  const entry = (name: string, score: number): ScoreEntry => ({
    name,
    score,
    skill: 'normal',
    level: 3,
    hasWon: false,
    time: 1,
  });

  function createScreen(list: ScoreEntry[] | undefined) {
    document.body.innerHTML = `
      <div id="game-over" hidden>
        <img id="game-over-background" />
        <img id="game-over-lettering" />
        <span id="game-over-won" hidden></span>
        <p id="game-over-new" hidden></p>
        <div id="game-over-status"></div>
        <ol id="game-over-scores" hidden></ol>
        <div id="game-over-boss" hidden><div id="game-over-boss-picture"></div></div>
        <div id="game-over-form-home" hidden>
          <form id="name-entry" hidden><input id="player-name" /></form>
        </div>
        <div id="name-buttons" hidden></div>
      </div>`;
    const container = document.querySelector<HTMLElement>('#game-over')!;
    const game = createTestGame();
    holdWaves(game);
    const scores = { list };
    const screen = new GameOverScreen(game, container, scores);
    const find = (selector: string) =>
      container.querySelector<HTMLElement>(selector)!;
    // The columns of each row, with a space between them
    const rows = () =>
      [...find('#game-over-scores').children].map((row) =>
        [...row.children]
          .map((column) => column.textContent.trim())
          .filter(Boolean)
          .join(' ')
      );

    return { game, container, scores, screen, find, rows };
  }

  it('is shown a moment after the game is over, with the score and the list', () => {
    const { game, container, screen, find, rows } = createScreen([
      entry('ADA', 900),
      entry('BOB', 500),
    ]);

    screen.update(2000);
    expect(container.hidden).toBe(true);

    game.highScore = 1000;
    game.score = 120;
    game.endGame(false);
    screen.update(500);
    expect(container.hidden).toBe(true);

    screen.update(500);
    expect(container.hidden).toBe(false);
    expect(find('#game-over-status').textContent).toBe('Score 000120');
    expect(rows()).toEqual(['1 ADA 000900', '2 BOB 000500']);
    expect(find('#game-over-new').hidden).toBe(true);
    expect(find('#game-over-boss').hidden).toBe(true);
  });

  it('puts the name form in the row the score will get', () => {
    const { game, screen, find, rows } = createScreen([
      entry('ADA', 900),
      entry('BOB', 500),
    ]);

    game.score = 700;
    game.endGame(false);
    game.isEnteringName = true;
    screen.update(1000);

    expect(rows()).toEqual(['1 ADA 000900', '2 000700', '3 BOB 000500']);
    expect(find('li.own').querySelector('#name-entry')).not.toBeNull();
    expect(find('#name-buttons').hidden).toBe(false);
  });

  it('marks the row of a saved score, and shows its place', () => {
    const { game, scores, screen, find } = createScreen([entry('ADA', 900)]);

    game.score = 700;
    game.endGame(false);
    screen.update(1000);

    scores.list = [entry('ADA', 900), entry('KURT', 700)];
    game.globalRank = 2;
    screen.update(16);

    expect(find('li.own').textContent).toContain('KURT');
    expect(find('#game-over-status').textContent).toBe('Global rank 2');
    // The form is kept for the next game
    expect(find('#game-over-form-home #name-entry')).not.toBeNull();
  });

  it('has no list when it can not be reached, and says when the game is won', () => {
    const { game, screen, find } = createScreen(undefined);

    game.endGame(true);
    screen.update(1000);

    expect(find('#game-over-scores').hidden).toBe(true);
    expect(find('#game-over-won').hidden).toBe(false);
    expect(find('#game-over-lettering').hidden).toBe(true);
  });
});

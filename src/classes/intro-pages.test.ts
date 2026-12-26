import { afterEach, describe, expect, it, vi } from 'vitest';
import { introScreenHtml } from '../html/intro';
import { setupIntroScreen } from '../setup-intro-screen';
import { createTestGame, holdWaves } from '../test/create-game';
import { GameMode } from '../types';
import { PlayAgain } from './play-again';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('The pages of the intro screen', () => {
  const entry = {
    name: 'KURT',
    score: 1200,
    skill: 'normal',
    level: 3,
    hasWon: false,
    time: 1,
  };

  function createIntro(scores: unknown) {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () => Response.json(scores))
    );
    document.body.innerHTML = '<div id="intro"></div>';
    const game = createTestGame();
    game.gameMode = GameMode.IDLE;

    const intro = setupIntroScreen({
      introPlaceholder: document.querySelector<HTMLElement>('#intro')!,
      introMusic: {
        play: vi.fn<() => void>(),
        pause: vi.fn<() => void>(),
      },
      introScreenHtml,
      game,
      remote: {
        status: 'waiting' as const,
        url: 'https://example.com/controller#ABCDEF',
        isOpen: true,
        onStatus: undefined,
        open: vi.fn<() => void>(),
      },
    });

    return {
      game,
      intro,
      titlePage: document.querySelector<HTMLElement>('#title-page')!,
      scoresPage: document.querySelector<HTMLElement>('#scores-page')!,
    };
  }

  it('shows the high scores after a while, and then the title again', async () => {
    const { intro, titlePage, scoresPage } = createIntro([entry, entry]);

    intro.update(5000);
    expect(scoresPage.hidden).toBe(true);

    intro.update(7000);
    await vi.waitFor(() => {
      expect(scoresPage.hidden).toBe(false);
    });
    expect(titlePage.hidden).toBe(true);
    expect(document.querySelectorAll('#scores-list li')).toHaveLength(2);

    intro.update(15_000);
    expect(scoresPage.hidden).toBe(true);
    expect(titlePage.hidden).toBe(false);
  });

  it('moves through the menu with the arrow keys, and starts a game with Space', () => {
    const { game } = createIntro([]);
    const press = (key: string) =>
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    const selected = () => document.querySelector('.menu-item.selected')!.id;

    expect(selected()).toBe('btn-play');

    press('ArrowDown');
    expect(selected()).toBe('btn-skill');

    const { skill } = game;
    press('ArrowRight');
    expect(game.skill).not.toBe(skill);
    press('ArrowLeft');
    expect(game.skill).toBe(skill);

    press('ArrowUp');
    press(' ');
    expect(game.gameMode).toBe(GameMode.PLAYING);
    expect(document.querySelector('#intro')!.innerHTML).toBe('');
  });

  it('changes to the high scores from the menu', async () => {
    const { titlePage, scoresPage } = createIntro([entry]);

    document.querySelector<HTMLButtonElement>('#btn-scores')!.click();
    await vi.waitFor(() => {
      expect(scoresPage.hidden).toBe(false);
    });
    expect(titlePage.hidden).toBe(true);
  });

  it('stays on the title page when there are no scores to show', async () => {
    const { intro, scoresPage } = createIntro([]);

    intro.update(12_000);
    await vi.waitFor(() => {
      expect(fetch).toHaveBeenCalledOnce();
    });
    intro.update(1);

    expect(scoresPage.hidden).toBe(true);
  });

  it('returns to the title page at a click, and starts a game from the high scores', async () => {
    const { game, intro, titlePage, scoresPage } = createIntro([entry]);

    intro.update(12_000);
    await vi.waitFor(() => {
      expect(scoresPage.hidden).toBe(false);
    });

    scoresPage.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(titlePage.hidden).toBe(false);

    document.querySelector<HTMLButtonElement>('#btn-scores-play')!.click();
    expect(game.gameMode).toBe(GameMode.PLAYING);
    expect(document.querySelector('#intro')!.innerHTML).toBe('');
  });
});

describe('The question after a game', () => {
  function createPlayAgain() {
    document.body.innerHTML = `
      <div id="play-again" hidden>
        <button id="btn-again-yes"></button>
        <button id="btn-again-no"></button>
      </div>`;
    const panel = document.querySelector<HTMLElement>('#play-again')!;
    const game = createTestGame();
    holdWaves(game);

    return { game, panel, playAgain: new PlayAgain(game, panel) };
  }

  const press = (key: string) =>
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));

  it('is asked a moment after the game is over', () => {
    const { game, panel, playAgain } = createPlayAgain();

    playAgain.update(2000);
    expect(panel.hidden).toBe(true);

    game.endGame(false);
    playAgain.update(500);
    expect(panel.hidden).toBe(true);

    // Keys from the game do not answer before the question is there
    press('p');
    expect(game.gameMode).toBe(GameMode.GAMEOVER);

    playAgain.update(500);
    expect(panel.hidden).toBe(false);
  });

  it('waits while the name is entered', () => {
    const { game, panel, playAgain } = createPlayAgain();
    game.endGame(false);
    game.isEnteringName = true;

    playAgain.update(2000);
    expect(panel.hidden).toBe(true);

    game.isEnteringName = false;
    playAgain.update(10);
    expect(panel.hidden).toBe(false);
  });

  it('starts a new game at yes', () => {
    const { game, panel, playAgain } = createPlayAgain();
    game.score = 500;
    game.endGame(false);
    playAgain.update(1000);

    press('y');

    expect(game.gameMode).toBe(GameMode.PLAYING);
    expect(game.score).toBe(0);
    expect(panel.hidden).toBe(true);
  });

  it('returns to the title screen at no', () => {
    const { game, panel, playAgain } = createPlayAgain();
    game.endGame(false);
    playAgain.update(1000);

    panel.querySelector<HTMLButtonElement>('#btn-again-no')!.click();

    expect(game.gameMode).toBe(GameMode.IDLE);
  });
});

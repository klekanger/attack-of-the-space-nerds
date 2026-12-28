import { afterEach, describe, expect, it, vi } from 'vitest';
import { NameEntry } from '../classes/name-entry';
import { advance, createTestGame, holdWaves } from '../test/create-game';
import { GameMode } from '../types';
import { loadPlayerName } from './global-scores';
import {
  chooseRows,
  cleanName,
  isTicket,
  parseEntries,
  parseResult,
  parseSubmission,
  parseTicket,
  reachesList,
  type ScoreSubmission,
} from './leaderboard';

const submission: ScoreSubmission = {
  name: 'KURT',
  score: 1200,
  skill: 'normal',
  level: 3,
  hasWon: false,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Names on the high score list', () => {
  it('makes a name upper case, without signs that do not belong, and not too long', () => {
    expect(cleanName('  kurt  ')).toBe('KURT');
    expect(cleanName('<b>é</b> a  b')).toBe('BB A B');
    expect(cleanName('abcdefghijklmnop')).toBe('ABCDEFGHIJ');
    expect(cleanName('💥')).toBe('');
  });

  it('keeps the Norwegian letters', () => {
    expect(cleanName('Kåre Sæbø')).toBe('KÅRE SÆBØ');
    // Å as an A followed by a ring
    expect(cleanName('Ka\u{30A}re')).toBe('KÅRE');
    expect(parseSubmission({ ...submission, name: 'KÅRE' })?.name).toBe('KÅRE');
  });
});

describe('What the high score list accepts', () => {
  it('accepts a score from the game', () => {
    expect(parseSubmission(submission)).toEqual(submission);
  });

  it('rejects what makes no sense', () => {
    expect(parseSubmission({ ...submission, name: 'kurt' })).toBeUndefined();
    expect(parseSubmission({ ...submission, name: '' })).toBeUndefined();
    expect(parseSubmission({ ...submission, score: 0 })).toBeUndefined();
    expect(parseSubmission({ ...submission, score: 1.5 })).toBeUndefined();
    expect(parseSubmission({ ...submission, score: 1e9 })).toBeUndefined();
    expect(parseSubmission({ ...submission, skill: 'god' })).toBeUndefined();
    expect(parseSubmission({ ...submission, level: 0 })).toBeUndefined();
    expect(parseSubmission({ ...submission, hasWon: 1 })).toBeUndefined();
    expect(parseSubmission('KURT')).toBeUndefined();
  });

  it('rejects a list or an answer with a broken entry', () => {
    const entry = { ...submission, time: 1 };

    expect(parseEntries([entry])).toEqual([entry]);
    expect(parseEntries([entry, submission])).toBeUndefined();
    expect(parseResult({ rank: 2, top: [entry] })).toEqual({
      rank: 2,
      top: [entry],
    });
    expect(parseResult({ rank: 0, top: [entry] })).toBeUndefined();
  });
});

describe('Choosing the rows to show', () => {
  it('shows the whole list when there is room', () => {
    expect(chooseRows(3, 10, -1)).toEqual([0, 1, 2]);
    expect(chooseRows(3, 3, 2)).toEqual([0, 1, 2]);
  });

  it('shows the best when the player is among them, or not on the list', () => {
    expect(chooseRows(50, 5, -1)).toEqual([0, 1, 2, 3, 4]);
    expect(chooseRows(50, 5, 4)).toEqual([0, 1, 2, 3, 4]);
  });

  it('shows the best, then the player and the rows that follow', () => {
    // Seven rows of room: three of the best, the mark, and three from the player's row
    expect(chooseRows(50, 7, 20)).toEqual([0, 1, 2, 20, 21, 22]);
    expect(chooseRows(50, 7, 7)).toEqual([0, 1, 2, 7, 8, 9]);
  });

  it('fills the room when the player is near the end of the list', () => {
    expect(chooseRows(50, 7, 49)).toEqual([0, 1, 2, 47, 48, 49]);
  });
});

describe('Asking for a name after a game', () => {
  const entry = { ...submission, time: 1 };
  const TICKET = '123e4567-e89b-42d3-a456-426614174000';
  let sent: unknown[] = [];

  // The list answers with the given scores, and gives every new score second place
  function listWith(top: unknown[]) {
    sent = [];
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async (_path, request) => {
        if (request?.method !== 'POST') return Response.json(top);

        if (_path === '/api/games') return Response.json({ ticket: TICKET });

        sent.push(JSON.parse(request.body as string));
        return Response.json({ rank: 2, top: [] });
      })
    );
  }

  function createNameEntry() {
    document.body.innerHTML = `
      <form id="name-entry" hidden>
        <input id="player-name" />
        <button id="btn-name-skip" type="button"></button>
      </form>`;
    const form = document.querySelector<HTMLFormElement>('#name-entry')!;
    const game = createTestGame();
    holdWaves(game);
    const nameEntry = new NameEntry(game, form);
    // A new game, which the name entry gets a ticket for
    game.initGame(true);
    nameEntry.update();

    return { game, form, nameEntry, input: form.querySelector('input')! };
  }

  it('says which scores reach the list', () => {
    const full = Array.from({ length: 100 }, () => entry);

    expect(reachesList(1, [])).toBe(true);
    expect(reachesList(0, [])).toBe(false);
    expect(reachesList(1201, full)).toBe(true);
    expect(reachesList(1200, full)).toBe(false);
  });

  it('asks for a name when the score reaches the list, and sends it', async () => {
    listWith([entry]);
    const { game, form, nameEntry, input } = createNameEntry();
    game.score = 500;
    game.endGame(false);
    nameEntry.update();

    await vi.waitFor(() => {
      expect(form.hidden).toBe(false);
    });
    expect(game.isEnteringName).toBe(true);

    // The game over screen waits while the name is typed
    advance(game, 30_000);
    expect(game.gameMode).toBe(GameMode.GAMEOVER);

    input.value = ' kurt ';
    form.dispatchEvent(new Event('submit', { cancelable: true }));

    await vi.waitFor(() => {
      expect(game.globalRank).toBe(2);
    });
    expect(form.hidden).toBe(true);
    expect(game.isEnteringName).toBe(false);
    expect(sent).toEqual([
      {
        name: 'KURT',
        score: 500,
        skill: 'easy',
        level: 1,
        hasWon: false,
        ticket: TICKET,
      },
    ]);

    // The name is there the next time
    expect(loadPlayerName()).toBe('KURT');
  });

  it('does not ask when the score is too low for the list', async () => {
    listWith(Array.from({ length: 100 }, () => entry));
    const { game, form, nameEntry } = createNameEntry();
    game.score = 500;
    game.endGame(false);
    nameEntry.update();
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(form.hidden).toBe(true);
    expect(sent).toEqual([]);
  });

  it('sends nothing when the player skips, or starts a new game', async () => {
    listWith([]);
    const { game, form, nameEntry } = createNameEntry();
    game.score = 500;
    game.endGame(false);
    nameEntry.update();
    await vi.waitFor(() => {
      expect(form.hidden).toBe(false);
    });

    form.querySelector('button')!.click();
    expect(form.hidden).toBe(true);
    expect(game.isEnteringName).toBe(false);

    // A new game that starts before the list has answered
    game.endGame(false);
    nameEntry.update();
    nameEntry.update();
    game.initGame(true);
    nameEntry.update();
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(form.hidden).toBe(true);
    expect(sent).toEqual([]);
  });
});

describe('Tickets', () => {
  it('knows a ticket from other texts', () => {
    expect(isTicket(crypto.randomUUID())).toBe(true);
    expect(isTicket('123')).toBe(false);
    expect(isTicket(undefined)).toBe(false);
    expect(parseTicket({ ticket: crypto.randomUUID() })).toBeDefined();
    expect(parseTicket({ ticket: 'x' })).toBeUndefined();
  });
});

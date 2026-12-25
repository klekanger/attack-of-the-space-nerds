import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTestGame, holdWaves } from '../test/create-game';
import {
  cleanName,
  parseEntries,
  parseResult,
  parseSubmission,
  type ScoreSubmission,
} from './leaderboard';

const submission: ScoreSubmission = {
  name: 'KURT',
  score: 1200,
  skill: 'normal',
  level: 3,
  hasWon: false,
};

// Makes `fetch` answer with the given value as JSON, and returns the mock to see what was sent
function answerWith(value: unknown) {
  const fetchMock = vi.fn<typeof fetch>(async () => Response.json(value));
  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Names on the high score list', () => {
  it('makes a name upper case, without signs that do not belong, and not too long', () => {
    expect(cleanName('  kurt  ')).toBe('KURT');
    expect(cleanName('<b>ø</b> a  b')).toBe('BB A B');
    expect(cleanName('abcdefghijklmnop')).toBe('ABCDEFGHIJ');
    expect(cleanName('💥')).toBe('');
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

describe('The game and the high score list', () => {
  it('sends the score when the game is over, and keeps the place it got', async () => {
    const fetchMock = answerWith({ rank: 4, top: [] });
    const game = createTestGame();
    holdWaves(game);
    game.playerName = 'KURT';
    game.score = 1200;

    game.endGame(false);
    await vi.waitFor(() => {
      expect(game.globalRank).toBe(4);
    });

    const [path, request] = fetchMock.mock.calls[0];
    expect(path).toBe('/api/scores');
    expect(JSON.parse(request?.body as string)).toEqual({
      name: 'KURT',
      score: 1200,
      skill: 'easy',
      level: 1,
      hasWon: false,
    });
  });

  it('sends nothing without a name or without points', () => {
    const fetchMock = answerWith({ rank: 1, top: [] });
    const game = createTestGame();
    game.score = 1200;
    game.endGame(false);

    game.initGame(true);
    game.playerName = 'KURT';
    game.endGame(false);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('forgets the place when a new game has started before the list answered', async () => {
    const answer = Promise.withResolvers<Response>();
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () => answer.promise)
    );
    const game = createTestGame();
    game.playerName = 'KURT';
    game.score = 1200;

    game.endGame(false);
    game.initGame(true);
    answer.resolve(Response.json({ rank: 4, top: [] }));
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(game.globalRank).toBeUndefined();
  });
});

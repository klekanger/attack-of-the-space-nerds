import { describe, expect, it, vi } from 'vitest';
import { stickKeys } from '../controller/stick';
import { introScreenHtml } from '../html/intro';
import { setupIntroScreen } from '../setup-intro-screen';
import { createTestGame, holdWaves } from '../test/create-game';
import { GameMode } from '../types';
import { parseControllerMessage, parseStatusMessage } from './protocol';
import { createStatus, RemoteController } from './remote-controller';
import { createRoomCode, isRoomCode } from './room-code';

function createRemote() {
  const game = createTestGame();
  holdWaves(game);
  const startGame = vi.fn<() => void>();

  return { game, startGame, remote: new RemoteController(game, startGame) };
}

describe('Room codes', () => {
  it('creates codes that are accepted', () => {
    for (let i = 0; i < 50; i++)
      expect(isRoomCode(createRoomCode())).toBe(true);
  });

  it('rejects everything else', () => {
    expect(isRoomCode('ABC')).toBe(false);
    expect(isRoomCode('abcdef')).toBe(false);
    expect(isRoomCode('ABCDE0')).toBe(false);
    expect(isRoomCode('ABCDEFG')).toBe(false);
    expect(isRoomCode(123_456)).toBe(false);
  });
});

describe('Messages from the phone', () => {
  it('keeps the known keys, once each', () => {
    const message = parseControllerMessage({
      type: 'keys',
      keys: [' ', 'ArrowLeft', 'ArrowLeft', 'p', 42],
      seq: 3,
    });

    expect(message).toEqual({ type: 'keys', keys: ['ArrowLeft', ' '], seq: 3 });
  });

  it('rejects messages it does not understand', () => {
    expect(parseControllerMessage(undefined)).toBeUndefined();
    expect(parseControllerMessage('bomb')).toBeUndefined();
    expect(parseControllerMessage({ type: 'cheat' })).toBeUndefined();
    expect(
      parseControllerMessage({ type: 'keys', keys: 'x', seq: 1 })
    ).toBeUndefined();
    expect(
      parseControllerMessage({ type: 'keys', keys: [], seq: -1 })
    ).toBeUndefined();
    expect(
      parseControllerMessage({ type: 'upgrade', index: 1.5 })
    ).toBeUndefined();
    expect(
      parseControllerMessage({ type: 'upgrade', index: 99 })
    ).toBeUndefined();
  });
});

describe('Status for the phone', () => {
  it('survives the trip to the phone', () => {
    const { game } = createRemote();
    game.upgradeChoices = ['rapidFire', 'extraLife'];
    const status = createStatus(game);

    expect(status.mode).toBe('playing');
    expect(status.choices[0].title).toBe('Rapid fire');
    expect(parseStatusMessage(structuredClone(status))).toEqual(status);
  });

  it('is rejected when something is missing or wrong', () => {
    const { game } = createRemote();
    const status = createStatus(game);

    expect(parseStatusMessage({ ...status, mode: 'flying' })).toBeUndefined();
    expect(parseStatusMessage({ ...status, lives: '3' })).toBeUndefined();
    expect(
      parseStatusMessage({ ...status, choices: [{ title: 1 }] })
    ).toBeUndefined();
  });
});

describe('Remote controller', () => {
  it('holds down the keys that the phone holds down', () => {
    const { game, remote } = createRemote();
    game.keys = ['a'];

    remote.handle({ type: 'keys', keys: ['ArrowLeft', ' '], seq: 0 });
    expect(game.keys).toEqual(['a', 'ArrowLeft', ' ']);

    remote.handle({ type: 'keys', keys: ['ArrowRight'], seq: 1 });
    expect(game.keys).toEqual(['a', 'ArrowRight']);
  });

  it('ignores a message about keys that arrives late', () => {
    const { game, remote } = createRemote();

    remote.handle({ type: 'keys', keys: [], seq: 5 });
    remote.handle({ type: 'keys', keys: ['ArrowLeft'], seq: 4 });

    expect(game.keys).toEqual([]);
  });

  it('listens to a new phone that takes the place of another', () => {
    const { game, remote } = createRemote();

    // The first phone has sent many messages, and holds a key down
    remote.handle({ type: 'keys', keys: ['ArrowLeft'], seq: 300 });
    remote.phoneConnected();
    expect(game.keys).toEqual([]);

    // The new phone counts from zero
    remote.handle({ type: 'keys', keys: [' '], seq: 0 });
    expect(game.keys).toEqual([' ']);
  });

  it('draws the QR code again when the intro screen is built again', () => {
    const { game } = createRemote();
    document.body.innerHTML = '<div id="intro"></div>';
    const options = {
      introPlaceholder: document.querySelector<HTMLElement>('#intro')!,
      introMusic: {
        play: vi.fn<() => void>(),
        pause: vi.fn<() => void>(),
        update: vi.fn<() => void>(),
      },
      introScreenHtml,
      game,
      // A connection that was opened before the first game
      remote: {
        status: 'waiting' as const,
        url: 'https://example.com/controller#ABCDEF',
        isOpen: true,
        isConnected: false,
        onStatus: undefined,
        open: vi.fn<() => void>(),
        update: vi.fn<() => void>(),
      },
    };

    for (let build = 0; build < 2; build++) {
      setupIntroScreen(options);
      document.querySelector<HTMLButtonElement>('#btn-phone')!.click();

      expect(document.querySelector('#phone-qr svg')).not.toBeNull();
    }
  });

  it('pauses and continues the game', () => {
    const { game, remote } = createRemote();

    remote.handle({ type: 'pause' });
    expect(game.gameMode).toBe(GameMode.PAUSED);

    remote.handle({ type: 'pause' });
    expect(game.gameMode).toBe(GameMode.PLAYING);
  });

  it('sets off a bomb', () => {
    const { game, remote } = createRemote();
    game.bombs = 2;

    remote.handle({ type: 'bomb' });

    expect(game.bombs).toBe(1);
  });

  it('starts a game from the intro screen, and a new one when the game is over', () => {
    const { game, startGame, remote } = createRemote();

    remote.handle({ type: 'start' });
    expect(startGame).not.toHaveBeenCalled();

    game.gameMode = GameMode.IDLE;
    remote.handle({ type: 'start' });
    expect(startGame).toHaveBeenCalledOnce();

    game.gameMode = GameMode.GAMEOVER;
    game.score = 500;
    remote.handle({ type: 'start' });
    expect(game.gameMode).toBe(GameMode.PLAYING);
    expect(game.score).toBe(0);
  });

  it('returns to the title screen when the game is over', () => {
    const { game, remote } = createRemote();

    remote.handle({ type: 'quit' });
    expect(game.gameMode).toBe(GameMode.PLAYING);

    game.endGame(false);
    remote.handle({ type: 'quit' });
    expect(game.gameMode).toBe(GameMode.IDLE);
  });

  it('chooses an upgrade', () => {
    const { game, remote } = createRemote();
    game.upgradeChoices = ['rapidFire', 'twinShot'];
    game.gameMode = GameMode.UPGRADE;

    remote.handle({ type: 'upgrade', index: 1 });

    expect(game.upgrades.twinShot).toBe(1);
  });
});

describe('The stick', () => {
  it('does nothing in the middle', () => {
    expect(stickKeys(0.1, -0.1)).toEqual([]);
  });

  it('has eight directions', () => {
    expect(stickKeys(-1, 0)).toEqual(['ArrowLeft']);
    expect(stickKeys(1, 0.2)).toEqual(['ArrowRight']);
    expect(stickKeys(0, -0.5)).toEqual(['ArrowUp']);
    expect(stickKeys(0.1, 1)).toEqual(['ArrowDown']);
    expect(stickKeys(-0.7, -0.7)).toEqual(['ArrowLeft', 'ArrowUp']);
    expect(stickKeys(0.5, 0.4)).toEqual(['ArrowRight', 'ArrowDown']);
  });
});

import { UPGRADES } from '../lib/upgrades';
import { GameMode, type IGame, type IRemoteController } from '../types';
import { Link, type LinkStatus } from './link';
import {
  type ControllerKey,
  type ControllerMessage,
  parseControllerMessage,
  type StatusMessage,
  type StatusMode,
} from './protocol';
import { createRoomCode } from './room-code';

// The game's side of the phone controller: opens the connection, does what the phone asks for,
// and tells the phone what it needs to show.

// Shortest time between two status messages to the phone, in milliseconds
const STATUS_INTERVAL = 150;

const STATUS_MODES: Partial<Record<GameMode, StatusMode>> = {
  [GameMode.IDLE]: 'menu',
  [GameMode.PAUSED]: 'paused',
  [GameMode.UPGRADE]: 'upgrade',
  [GameMode.GAMEOVER]: 'gameover',
};

/**
 * What the phone needs to know about the game.
 *
 * @param game { IGame } - The game
 * @returns The message to send
 */
export function createStatus(game: IGame): StatusMessage {
  return {
    type: 'status',
    mode: STATUS_MODES[game.gameMode] ?? 'playing',
    lives: Math.max(0, game.lives),
    bombs: game.bombs,
    score: game.score,
    level: game.level,
    choices: game.upgradeChoices.map((name) => ({
      title: UPGRADES[name].title,
      text: UPGRADES[name].lines.join(' '),
    })),
  };
}

export class RemoteController implements IRemoteController {
  // The code in the link that the phone opens
  readonly code = createRoomCode();
  status: LinkStatus = 'connecting';
  // Called when `status` changes
  onStatus: (() => void) | undefined;
  private link: Link | undefined;
  private keys: ControllerKey[] = [];
  private lastSeq = -1;
  private sentStatus = '';
  private sinceStatus = 0;

  /**
   * Nothing is connected before `open` is called.
   *
   * @param game { IGame } - The game to control
   * @param startGame { function } - Starts a new game from the intro screen
   */
  constructor(
    private readonly game: IGame,
    private readonly startGame: () => void
  ) {}

  // The link to the controller page, which the phone gets from the QR code
  get url(): string {
    // The dev server needs the file name. The built site serves the page as /controller.
    const path = import.meta.env.DEV ? '/controller.html' : '/controller';
    const url = new URL(path, window.location.href);

    // A phone can not open "localhost" on the computer. During development the link gets
    // the computer's address on the local network (start the server with `pnpm run dev:phone`).
    if (__LAN_ADDRESS__ && ['localhost', '127.0.0.1'].includes(url.hostname)) {
      url.hostname = __LAN_ADDRESS__;
    }

    url.hash = this.code;
    return url.href;
  }

  get isOpen(): boolean {
    return this.link !== undefined;
  }

  get isConnected(): boolean {
    return this.status === 'connected';
  }

  // Starts waiting for a phone
  open() {
    this.link ??= new Link({
      role: 'host',
      code: this.code,
      onMessage: (message) => {
        const parsed = parseControllerMessage(message);
        if (parsed) this.handle(parsed);
      },
      onStatus: (status) => {
        this.setStatus(status);
      },
      onPeer: () => {
        this.phoneConnected();
      },
    });
  }

  /**
   * Keeps the phone up to date. Called on every frame.
   *
   * @param delta { number } - Milliseconds since the last frame
   */
  update(delta: number) {
    if (!this.link || !this.isConnected) return;

    this.sinceStatus += delta;
    if (this.sinceStatus < STATUS_INTERVAL) return;

    const status = createStatus(this.game);
    const text = JSON.stringify(status);
    if (text === this.sentStatus) return;

    this.sentStatus = text;
    this.sinceStatus = 0;
    this.link.send(status);
  }

  /**
   * Does what a message from the phone asks for.
   *
   * @param message { ControllerMessage } - The checked message
   */
  handle(message: ControllerMessage) {
    const { game } = this;

    switch (message.type) {
      case 'keys': {
        if (message.seq <= this.lastSeq) return;

        this.lastSeq = message.seq;
        this.setKeys(message.keys);
        break;
      }

      case 'start': {
        if (game.gameMode === GameMode.IDLE) this.startGame();
        else if (game.gameMode === GameMode.GAMEOVER) game.initGame(true);
        break;
      }

      case 'quit': {
        if (game.gameMode === GameMode.GAMEOVER) game.gameMode = GameMode.IDLE;
        break;
      }

      case 'pause': {
        game.togglePause();
        break;
      }

      case 'bomb': {
        game.useBomb();
        break;
      }

      case 'upgrade': {
        game.chooseUpgrade(message.index);
        break;
      }
    }
  }

  /**
   * A phone has connected. It may be a new one that takes the place of another, which the game
   * is not told has left. It starts counting its messages from zero, holds nothing down yet,
   * and needs to hear how the game is going.
   */
  phoneConnected() {
    this.setKeys([]);
    this.lastSeq = -1;
    this.sentStatus = '';
    this.sinceStatus = STATUS_INTERVAL;
  }

  private setStatus(status: LinkStatus) {
    const wasConnected = this.isConnected;
    this.status = status;

    if (wasConnected && status !== 'connected') {
      // The phone is gone: let go of what it held down, and wait for it
      this.setKeys([]);
      this.game.pause();
    }

    this.onStatus?.();
  }

  // Swaps the keys that the phone held down for the ones it holds down now
  private setKeys(keys: ControllerKey[]) {
    const { game } = this;
    const released = new Set<string>(this.keys);

    game.keys = game.keys.filter((key) => !released.has(key));
    for (const key of keys) {
      if (!game.keys.includes(key)) game.keys.push(key);
    }

    this.keys = keys;
  }
}

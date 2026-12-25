import { GameMode, type IGame, type IInputHandler } from '../types';

// The keys that control the spaceship
const GAME_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'a',
  'd',
  'w',
  's',
  ' ',
]);

// Makes letter keys work the same with and without caps lock or shift
function normalizeKey(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key;
}

export class InputHandler implements IInputHandler {
  canvas: HTMLCanvasElement;
  mouseX: number;
  mouseY: number;
  isMouseDown: boolean;
  intervalId: number | undefined;
  previousMouseX: number;

  constructor(private readonly game: IGame) {
    this.canvas = game.canvas;
    this.mouseX = 0;
    this.mouseY = 0;
    this.isMouseDown = false;
    this.intervalId = undefined;
    this.previousMouseX = 0;

    this.setKeyboardEventListeners();
    this.setMouseEventListeners();
    this.setTouchEventListeners();
  }

  // Add touch event listeners
  setTouchEventListeners() {
    this.canvas.addEventListener('touchstart', (event) => {
      event.preventDefault();

      // A touch continues a paused game
      if (this.game.gameMode === GameMode.PAUSED) {
        this.game.togglePause();
        return;
      }

      const { x, y } = this.getMousePosition(event.touches[0], this.canvas);

      if (this.game.gameMode === GameMode.UPGRADE) {
        this.game.chooseUpgradeAt(x, y);
        return;
      }

      // A second finger on the screen sets off a bomb
      if (event.touches.length > 1) {
        this.game.useBomb();
        return;
      }

      if (x < this.game.player.x) {
        this.game.keys = ['ArrowLeft', ' '];
      } else if (x > this.game.player.x) {
        this.game.keys = ['ArrowRight', ' '];
      }
    });

    this.canvas.addEventListener('touchend', (event) => {
      event.preventDefault();

      // Keep moving and shooting when a second finger (that set off a bomb) is lifted
      if (event.touches.length === 0) this.game.keys = [];
    });

    this.canvas.addEventListener('touchcancel', (event) => {
      event.preventDefault();

      this.isMouseDown = false;
    });
  }

  // Add keyboard event listeners
  setKeyboardEventListeners() {
    window.addEventListener('keydown', (event) => {
      const key = normalizeKey(event.key);

      if (key === 'p' || key === 'Escape') {
        if (event.repeat) return;

        if (
          this.game.gameMode === GameMode.PLAYING ||
          this.game.gameMode === GameMode.PAUSED
        ) {
          this.game.togglePause();
        } else if (key === 'p' && this.game.gameMode === GameMode.GAMEOVER) {
          // Resets game and changes game mode to PLAYING
          this.game.initGame(true);
        }
      } else if (
        this.game.gameMode === GameMode.UPGRADE &&
        /^[1-9]$/.test(key)
      ) {
        this.game.chooseUpgrade(Number(key) - 1);
      } else if (key === 'b') {
        if (!event.repeat) this.game.useBomb();
      } else if (GAME_KEYS.has(key)) {
        event.preventDefault(); // Don't scroll the page with space and arrow keys
        if (!this.game.keys.includes(key)) this.game.keys.push(key);
      }
    });

    window.addEventListener('keyup', (event) => {
      const key = normalizeKey(event.key);

      if (this.game.keys.includes(key)) {
        this.game.keys.splice(this.game.keys.indexOf(key), 1);
      }
    });

    // Pause when the player leaves the window. The keyup events are not received then, so release all keys.
    window.addEventListener('blur', () => {
      this.game.keys = [];
      this.game.pause();
    });
  }

  // Add event listener for mouse movements on canvas
  setMouseEventListeners() {
    this.canvas.addEventListener('mousemove', (event) => {
      const { x, y } = this.getMousePosition(event, this.canvas);
      this.mouseX = x;
      this.mouseY = y;
    });

    // Set this.clicked to true when mouse button is pressed
    this.canvas.addEventListener('mousedown', (event) => {
      this.isMouseDown = true;

      if (this.game.gameMode === GameMode.UPGRADE) {
        const { x, y } = this.getMousePosition(event, this.canvas);
        this.game.chooseUpgradeAt(x, y);
      }
    });
    // Set this.clicked to false when mouse button is released
    this.canvas.addEventListener('mouseup', () => {
      this.isMouseDown = false;
    });
  }

  getMousePosition(event: MouseEvent | TouchInit, canvas: HTMLCanvasElement) {
    const canvasRect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / canvasRect.width;
    const scaleY = canvas.height / canvasRect.height;

    const x = ((event.clientX ?? 0) - canvasRect.left) * scaleX;
    const y = ((event.clientY ?? 0) - canvasRect.top) * scaleY;

    return { x, y };
  }
}

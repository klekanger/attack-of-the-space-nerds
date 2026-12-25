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
  // The finger that steers the ship, and where on the screen it was last
  steeringTouch: { id: number; x: number; y: number } | undefined;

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

  /**
   * Touch: the ship follows the movement of the first finger, and shoots while it is down.
   * The listeners are on the whole page, so that the finger can also be outside the canvas.
   */
  setTouchEventListeners() {
    // Not passive, to be able to stop the browser from scrolling and zooming
    const options = { passive: false };

    document.addEventListener(
      'touchstart',
      (event) => {
        if (this.ignoresTouch(event)) return;

        event.preventDefault();
        this.game.usesTouch = true;

        const touch = event.changedTouches[0];
        const { gameMode } = this.game;

        if (gameMode === GameMode.UPGRADE) {
          const { x, y } = this.getMousePosition(touch, this.canvas);
          this.game.chooseUpgradeAt(x, y);
          return;
        }

        if (gameMode === GameMode.GAMEOVER) {
          // Only a new touch starts a new game, not a finger next to the one that steered
          if (event.touches.length === 1 && !this.game.isEnteringName) {
            this.game.initGame(true);
          }

          return;
        }

        // A second finger on the screen sets off a bomb
        if (this.steeringTouch) {
          this.game.useBomb();
          return;
        }

        // A touch continues a paused game
        if (gameMode === GameMode.PAUSED) this.game.togglePause();

        this.steeringTouch = {
          id: touch.identifier,
          x: touch.clientX,
          y: touch.clientY,
        };
        if (!this.game.keys.includes(' ')) this.game.keys.push(' ');
      },
      options
    );

    document.addEventListener(
      'touchmove',
      (event) => {
        if (this.ignoresTouch(event)) return;

        event.preventDefault();

        const steering = this.steeringTouch;
        const touch = [...event.changedTouches].find(
          (touch) => touch.identifier === steering?.id
        );

        if (!steering || !touch) return;

        const scale = this.canvasScale;

        this.game.player.steerBy(
          (touch.clientX - steering.x) * scale,
          (touch.clientY - steering.y) * scale
        );
        steering.x = touch.clientX;
        steering.y = touch.clientY;
      },
      options
    );

    const endTouch = (event: TouchEvent) => {
      const id = this.steeringTouch?.id;

      if ([...event.changedTouches].some((touch) => touch.identifier === id)) {
        this.stopSteering();
      }
    };

    document.addEventListener('touchend', endTouch);
    document.addEventListener('touchcancel', endTouch);
  }

  // The intro screen and the buttons on the page handle their own touches, and the notice to rotate the phone takes none
  ignoresTouch(event: TouchEvent): boolean {
    return (
      this.game.gameMode === GameMode.IDLE ||
      (event.target instanceof Element &&
        event.target.closest('button, #rotate-notice, #name-entry') !== null)
    );
  }

  // The steering finger is gone: stop the ship and the shooting
  stopSteering() {
    if (!this.steeringTouch) return;

    this.steeringTouch = undefined;
    this.game.player.stopSteering();
    this.game.keys = this.game.keys.filter((key) => key !== ' ');
  }

  // How many canvas pixels one pixel on the screen is
  get canvasScale(): number {
    const { width } = this.canvas.getBoundingClientRect();

    return width > 0 ? this.canvas.width / width : 1;
  }

  // Add keyboard event listeners
  setKeyboardEventListeners() {
    window.addEventListener('keydown', (event) => {
      // Typing a name on the intro screen is not playing
      if (event.target instanceof HTMLInputElement) return;

      const key = normalizeKey(event.key);

      if (key === 'p' || key === 'Escape') {
        if (event.repeat) return;

        if (
          this.game.gameMode === GameMode.PLAYING ||
          this.game.gameMode === GameMode.PAUSED
        ) {
          this.game.togglePause();
        } else if (
          key === 'p' &&
          this.game.gameMode === GameMode.GAMEOVER &&
          !this.game.isEnteringName
        ) {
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
      this.stopSteering();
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

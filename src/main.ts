import startScreenMusic from './audio/Raining Bits.mp3';
import { Game } from './classes/game';
import { GameOverScreen } from './classes/game-over-screen';
import { IntroMusic } from './classes/intro-music';
import { NameEntry } from './classes/name-entry';
import { PlayAgain } from './classes/play-again';
import { SidePanels } from './classes/side-panels';
import { TouchControls } from './classes/touch-controls';
import { introScreenHtml } from './html/intro';
import { loadImages } from './lib/assets';
import { loadAudioEnabled } from './lib/audio-setting';
import { RemoteController } from './remote/remote-controller';
import { setupIntroScreen } from './setup-intro-screen';
import { GameMode, type IIntroScreen } from './types';

// A phone held sideways: a touch screen that is wider than it is high, and too low for a tablet
const SIDEWAYS_PHONE =
  '(orientation: landscape) and (pointer: coarse) and (height <= 500px)';

// Longest time (in milliseconds) the game moves forward in one frame
const MAX_DELTA = 50;

window.addEventListener('load', () => {
  // Set up main game canvas
  const canvas: HTMLCanvasElement = document.querySelector('#canvas1')!;
  const context = canvas.getContext('2d')!;
  canvas.width = 960;
  canvas.height = 1600;
  // The artwork is pixel art, which must be enlarged without being blurred.
  // This has to be set after the size, because changing the size resets it.
  context.imageSmoothingEnabled = false;

  // Create game instance
  // Almost all game logic is contained in the Game class
  const game = new Game(canvas, context);
  // Start on the intro screen, with the sound setting from the last visit
  game.gameMode = GameMode.IDLE;
  game.audioEnabled = loadAudioEnabled();

  const introPlaceholder: HTMLElement = document.querySelector('#intro')!;
  const introMusic = new IntroMusic(startScreenMusic);

  const touchControls = new TouchControls(
    game,
    document.querySelector('#touch-controls')!
  );

  const nameEntry = new NameEntry(game, document.querySelector('#name-entry')!);
  const playAgain = new PlayAgain(game, document.querySelector('#play-again')!);
  const gameOverScreen = new GameOverScreen(
    game,
    document.querySelector('#game-over')!,
    nameEntry
  );
  const sidePanels = new SidePanels(
    game,
    document.querySelector('#side-left')!,
    document.querySelector('#side-right')!
  );
  let introScreen: IIntroScreen | undefined;

  // The game does not fit on a phone held sideways, and a page can not stop the phone from turning.
  // So pause, and ask the player to turn it back.
  const rotateNotice: HTMLElement = document.querySelector('#rotate-notice')!;
  const sidewaysPhone = matchMedia(SIDEWAYS_PHONE);
  const showRotateNotice = () => {
    // The keyboard on the screen can make an upright phone look like a sideways one,
    // so not while the player types a name
    const isTyping = document.activeElement instanceof HTMLInputElement;
    const isSideways = sidewaysPhone.matches && !isTyping;

    rotateNotice.hidden = !isSideways;
    if (isSideways) game.pause();
  };

  sidewaysPhone.addEventListener('change', showRotateNotice);
  showRotateNotice();

  // A phone can be used as controller. It can also start a game from the intro screen.
  const remote = new RemoteController(game, () => {
    introPlaceholder.innerHTML = '';
    game.initGame(true);
  });

  // Makes it possible to inspect and change the game from the browser console during development
  if (import.meta.env.DEV)
    Object.assign(globalThis, { game, remote, introMusic });

  let previousTimestamp: number | undefined;

  // *******************
  // Game animation loop
  // *******************
  function gameLoop(timestamp: number) {
    const elapsed = timestamp - (previousTimestamp ?? timestamp);
    previousTimestamp = timestamp;

    // Cap delta, so that nothing jumps across the screen after a long frame (for example when returning from another tab)
    const delta = Math.min(elapsed, MAX_DELTA);

    const { gameMode } = game;

    remote.update(elapsed);
    introMusic.update(delta);
    touchControls.update();
    nameEntry.update();
    playAgain.update(delta);
    gameOverScreen.update(delta);
    sidePanels.update();

    // Show intro screen
    if (gameMode === GameMode.IDLE) {
      game.splashScreen.draw(context);

      if (game.audioEnabled) introMusic.play();

      // WHen returning to the intro screen from game play, we need to set up the intro screen again
      if (introPlaceholder.innerHTML === '') {
        introScreen = setupIntroScreen({
          introPlaceholder,
          introMusic,
          introScreenHtml,
          game,
          remote,
        });
      }

      introScreen?.update(delta);
    }

    // The game stands still while paused, but is still drawn
    if (gameMode === GameMode.PAUSED) game.draw(context);

    // We're playing - run update and render methods for normal gameplay
    if (
      gameMode === GameMode.PLAYING ||
      gameMode === GameMode.LEVELTRANSITION ||
      gameMode === GameMode.UPGRADE ||
      gameMode === GameMode.DIETRANSITION ||
      gameMode === GameMode.GAMEOVER
    ) {
      introMusic.pause();

      game.update(delta);
      if (context) game.draw(context);
    }

    // Call gameLoop again on the next frame
    requestAnimationFrame(gameLoop);
  }

  // Start the game loop when all images are ready to draw
  void loadImages().then(() => {
    requestAnimationFrame(gameLoop);
  });
});

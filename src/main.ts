import '@fortawesome/fontawesome-free/css/all.css';
import startScreenMusic from './audio/Raining Bits.mp3';
import { Game } from './classes/game';
import { introScreenHtml } from './html/intro';
import { preIntroScreenHtml } from './html/pre-intro';
import { FA_AUDIO_OFF, FA_AUDIO_ON } from './html/speaker-symbols';
import { loadImages } from './lib/assets';
import { setupIntroScreen } from './setup-intro-screen';
import { GameMode } from './types';

// Longest time (in milliseconds) the game moves forward in one frame
const MAX_DELTA = 50;

window.addEventListener('load', () => {
  // Set up main game canvas
  const canvas: HTMLCanvasElement = document.querySelector('#canvas1')!;
  const context = canvas.getContext('2d')!;
  canvas.width = 960;
  canvas.height = 1600;

  // Create game instance
  // Almost all game logic is contained in the Game class
  const game = new Game(canvas, context);
  // Start on the pre-intro-screen so that the user can interact with the page to be able to start the music
  game.gameMode = GameMode.INTRO;

  // Makes it possible to inspect and change the game from the browser console during development
  if (import.meta.env.DEV) Object.assign(globalThis, { game });

  // Show the pre-intro screen with audio/no audio buttons
  const introPlaceholder: HTMLElement = document.querySelector('#intro')!;
  introPlaceholder.innerHTML = preIntroScreenHtml;

  const container: HTMLElement = document.querySelector('#container')!;
  if (container) {
    container.style.width = `${canvas.clientWidth}px`;
    container.style.height = `${canvas.clientHeight}px`;
  }

  const startWithAudioBtn: HTMLButtonElement =
    document.querySelector('#btn-audio-yes')!;
  const startWithNoAudioBtn: HTMLButtonElement =
    document.querySelector('#btn-audio-no')!;

  // Initialize intro screen music
  const introMusic = new Audio();
  introMusic.src = startScreenMusic;
  introMusic.loop = true;

  // Event listener for play with AUDIO button
  startWithAudioBtn.addEventListener('click', () => {
    const audioToggleButton: HTMLElement =
      document.querySelector('#speaker-symbol')!;
    audioToggleButton.innerHTML = FA_AUDIO_ON;
    game.audioEnabled = true;
    game.gameMode = GameMode.IDLE;
    game.audioEnabled = true;
    setupIntroScreen({
      introPlaceholder,
      introMusic,
      introScreenHtml,
      game,
    });
  });

  // Event listener for play with NO AUDIO button
  startWithNoAudioBtn.addEventListener('click', () => {
    const audioToggleButton: HTMLElement =
      document.querySelector('#speaker-symbol')!;
    audioToggleButton.innerHTML = FA_AUDIO_OFF;
    game.audioEnabled = false;

    game.gameMode = GameMode.IDLE;
    game.audioEnabled = false;
    setupIntroScreen({
      introPlaceholder,
      introMusic,
      introScreenHtml,
      game,
    });
  });

  let previousTimestamp: number | undefined;

  // *******************
  // Game animation loop
  // *******************
  function gameLoop(timestamp: number) {
    const elapsed = timestamp - (previousTimestamp ?? timestamp);
    previousTimestamp = timestamp;
    game.fps = elapsed > 0 ? Math.round(1000 / elapsed) : 0;

    // Cap delta, so that nothing jumps across the screen after a long frame (for example when returning from another tab)
    const delta = Math.min(elapsed, MAX_DELTA);

    const { gameMode } = game;

    // Show pre-intro screen - the user can choose to play with or without audio
    if (gameMode === GameMode.INTRO) {
      game.splashScreen.update(delta);
      game.splashScreen.draw(context);
    }

    // Show intro screen
    if (gameMode === GameMode.IDLE) {
      game.splashScreen.update(delta);
      game.splashScreen.draw(context);

      if (introMusic.paused && game.audioEnabled) {
        void introMusic.play();
      }

      // WHen returning to the intro screen from game play, we need to set up the intro screen again
      if (introPlaceholder.innerHTML === '') {
        setupIntroScreen({
          introPlaceholder,
          introMusic,
          introScreenHtml,
          game,
        });
      }
    }

    // Clears all enemies and particles
    if (
      (gameMode === GameMode.DIETRANSITION || gameMode === GameMode.GAMEOVER) &&
      game.enemyWave.length > 0
    ) {
      game.explodeAllEnemies();
    }

    // The game stands still while paused, but is still drawn
    if (gameMode === GameMode.PAUSED) game.draw(context);

    if (gameMode === GameMode.LEVELTRANSITION) {
      game.update(delta);
      if (context) game.draw(context);
      game.levelTransition(delta);
    }

    // We're playing - run update and render methods for normal gameplay
    if (
      gameMode === GameMode.PLAYING ||
      gameMode === GameMode.DIETRANSITION ||
      gameMode === GameMode.GAMEOVER
    ) {
      if (!introMusic.paused) introMusic.pause();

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

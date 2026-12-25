import { SPEAKER_OFF, SPEAKER_ON } from './html/speaker-symbols';
import { loadSkill, saveSkill, SKILL_NAMES, SKILLS } from './lib/skills';
import { isMobile } from './lib/util';
import { type ISetupIntroScreen } from './types';

/**
 * Sets up the intro screen HTML and music, passed in as arguments.
 *
 * @param {ISetupIntroScreen} options - An object containing the following properties:
 * @param {HTMLElement} options.introPlaceholder - The HTML element where the intro screen will be displayed.
 * @param {HTMLAudioElement} options.introMusic - The audio element for the intro music.
 * @param {string} options.introScreenHtml - The HTML string for the intro screen.
 * @param {Game} options.game - The game instance.
 *
 * @returns {void}
 */
export function setupIntroScreen({
  introPlaceholder,
  introMusic,
  introScreenHtml,
  game,
}: ISetupIntroScreen): void {
  introPlaceholder.innerHTML = introScreenHtml;
  const container: HTMLElement = document.querySelector('#container')!;

  if (container) {
    container.style.width = `${game.canvas.clientWidth}px`;
    container.style.height = `${game.canvas.clientHeight}px`;
  }

  const playButton: HTMLButtonElement = document.querySelector('#btn-play')!;

  playButton.textContent = isMobile() ? 'Tap to Play' : 'Click to Play';

  // One button for each difficulty. The one that is chosen is remembered until the next visit.
  const skillButtons: HTMLElement = document.querySelector('#skill-buttons')!;
  game.skill = loadSkill();

  for (const name of SKILL_NAMES) {
    const button = document.createElement('button');
    button.className = 'btn-skill';
    button.textContent = SKILLS[name].label;
    button.setAttribute('aria-pressed', String(name === game.skill));
    button.addEventListener('click', () => {
      game.skill = name;
      saveSkill(name);

      for (const other of skillButtons.children) {
        other.setAttribute('aria-pressed', String(other === button));
      }
    });
    skillButtons.append(button);
  }

  const audioToggleButton: HTMLButtonElement =
    document.querySelector('#speaker-symbol')!;
  audioToggleButton.innerHTML = game.audioEnabled ? SPEAKER_ON : SPEAKER_OFF;

  if (game.audioEnabled) {
    void introMusic.play();
  }

  // Add event listener to audio toggle button
  audioToggleButton.addEventListener('click', () => {
    game.audioEnabled = !game.audioEnabled;
    audioToggleButton.innerHTML = game.audioEnabled ? SPEAKER_ON : SPEAKER_OFF;

    if (game.audioEnabled) {
      void introMusic.play();
    } else {
      introMusic.pause();
    }
  });

  playButton.addEventListener('click', () => {
    introPlaceholder.innerHTML = '';
    game.initGame(true); // Starts a new game from the first level
  });
}

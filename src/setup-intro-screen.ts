import qrcode from 'qrcode-generator';
import { SPEAKER_OFF, SPEAKER_ON } from './html/speaker-symbols';
import { saveAudioEnabled } from './lib/audio-setting';
import { fetchScores, savePlayerName } from './lib/global-scores';
import { cleanName, MAX_NAME_LENGTH } from './lib/leaderboard';
import { loadSkill, saveSkill, SKILL_NAMES, SKILLS } from './lib/skills';
import { isMobile } from './lib/util';
import {
  type IGame,
  type IRemoteController,
  type ISetupIntroScreen,
} from './types';

const PHONE_STATUS_TEXTS: Record<IRemoteController['status'], string> = {
  connecting: 'Connecting...',
  waiting: 'Scan the code with the camera on your phone',
  connected: 'Phone connected!',
  replaced: 'The game is open in another window',
};

/**
 * Sets up the button and the panel with the QR code that connects a phone as controller.
 *
 * @param remote { IRemoteController } - The connection to the phone
 */
function setupPhoneController(remote: IRemoteController) {
  const phoneButton: HTMLButtonElement = document.querySelector('#btn-phone')!;
  const panel: HTMLElement = document.querySelector('#phone-panel')!;
  const qr: HTMLElement = document.querySelector('#phone-qr')!;
  const status: HTMLElement = document.querySelector('#phone-status')!;
  const closeButton: HTMLButtonElement =
    document.querySelector('#btn-phone-close')!;

  // Someone who plays on a phone has no use for a second phone
  phoneButton.hidden = isMobile();

  const showStatus = () => {
    const isConnected = remote.status === 'connected';

    phoneButton.textContent = isConnected
      ? 'Phone connected'
      : 'Phone controller';
    phoneButton.classList.toggle('connected', isConnected);
    status.textContent = PHONE_STATUS_TEXTS[remote.status];
    // The code has done its job when the phone is connected
    qr.hidden = isConnected;
  };

  remote.onStatus = showStatus;
  showStatus();

  phoneButton.addEventListener('click', () => {
    if (!remote.isOpen) {
      remote.open();

      // Draw the QR code as an SVG picture, which stays sharp at any size
      const code = qrcode(0, 'M');
      code.addData(remote.url);
      code.make();
      qr.innerHTML = code.createSvgTag({ margin: 2, scalable: true });
    }

    panel.hidden = false;
    closeButton.focus();
  });

  closeButton.addEventListener('click', () => {
    panel.hidden = true;
    phoneButton.focus();
  });
}

/**
 * Sets up the button and the panel with the global high score list, where the player also
 * chooses the name that their own scores get on it.
 *
 * @param game { IGame } - The game instance
 */
function setupHighScores(game: IGame) {
  const scoresButton: HTMLButtonElement =
    document.querySelector('#btn-scores')!;
  const panel: HTMLElement = document.querySelector('#scores-panel')!;
  const list: HTMLElement = document.querySelector('#scores-list')!;
  const status: HTMLElement = document.querySelector('#scores-status')!;
  const nameInput: HTMLInputElement = document.querySelector('#player-name')!;
  const closeButton: HTMLButtonElement =
    document.querySelector('#btn-scores-close')!;

  const showScores = async () => {
    list.replaceChildren();
    status.textContent = 'Loading...';

    const scores = await fetchScores();

    if (!scores) {
      status.textContent = 'The list can not be reached right now';
      return;
    }

    status.textContent = scores.length === 0 ? 'No scores yet' : '';

    list.replaceChildren(
      ...scores.map((entry, index) => {
        const row = document.createElement('li');
        row.classList.toggle('own', entry.name === game.playerName);

        const columns = {
          rank: `${index + 1}.`,
          name: entry.name,
          score: String(entry.score),
          skill: SKILLS[entry.skill].label,
        };

        for (const [className, text] of Object.entries(columns)) {
          const column = document.createElement('span');
          column.className = className;
          column.textContent = text;
          row.append(column);
        }

        return row;
      })
    );
  };

  const close = () => {
    panel.hidden = true;
    scoresButton.focus();
  };

  nameInput.maxLength = MAX_NAME_LENGTH;
  nameInput.value = game.playerName;

  nameInput.addEventListener('input', () => {
    game.playerName = cleanName(nameInput.value);
    savePlayerName(game.playerName);
  });

  // Show the name as it will be on the list
  nameInput.addEventListener('change', () => {
    nameInput.value = game.playerName;
  });

  nameInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;

    // Without this, the same key press clicks the button that gets the focus, and opens the panel again
    event.preventDefault();
    close();
  });

  scoresButton.addEventListener('click', () => {
    panel.hidden = false;
    void showScores();
  });

  closeButton.addEventListener('click', close);
}

/**
 * Sets up the intro screen HTML and music, passed in as arguments.
 *
 * @param {ISetupIntroScreen} options - An object containing the following properties:
 * @param {HTMLElement} options.introPlaceholder - The HTML element where the intro screen will be displayed.
 * @param {IIntroMusic} options.introMusic - Plays the music of the intro screen.
 * @param {string} options.introScreenHtml - The HTML string for the intro screen.
 * @param {Game} options.game - The game instance.
 * @param {IRemoteController} options.remote - The connection to a phone that is used as controller.
 *
 * @returns {void}
 */
export function setupIntroScreen({
  introPlaceholder,
  introMusic,
  introScreenHtml,
  game,
  remote,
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

  setupHighScores(game);
  setupPhoneController(remote);

  const audioToggleButton: HTMLButtonElement =
    document.querySelector('#speaker-symbol')!;
  audioToggleButton.innerHTML = game.audioEnabled ? SPEAKER_ON : SPEAKER_OFF;

  if (game.audioEnabled) introMusic.play();

  // Add event listener to audio toggle button
  audioToggleButton.addEventListener('click', () => {
    game.audioEnabled = !game.audioEnabled;
    saveAudioEnabled(game.audioEnabled);
    audioToggleButton.innerHTML = game.audioEnabled ? SPEAKER_ON : SPEAKER_OFF;

    if (game.audioEnabled) {
      introMusic.play();
    } else {
      introMusic.pause();
    }
  });

  playButton.addEventListener('click', () => {
    introPlaceholder.innerHTML = '';
    game.initGame(true); // Starts a new game from the first level
  });
}

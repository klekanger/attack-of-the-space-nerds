import qrcode from 'qrcode-generator';
import { SPEAKER_OFF, SPEAKER_ON } from './html/speaker-symbols';
import { saveAudioEnabled } from './lib/audio-setting';
import { fetchScores, loadPlayerName } from './lib/global-scores';
import { chooseRows, type ScoreEntry } from './lib/leaderboard';
import { loadSkill, saveSkill } from './lib/skill-setting';
import { SKILL_NAMES, SKILLS } from './lib/skills';
import { isMobile } from './lib/util';
import {
  type IIntroScreen,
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
    remote.open();

    // The intro screen is built again after every game, so the code is drawn every time.
    // As an SVG picture, which stays sharp at any size.
    const code = qrcode(0, 'M');
    code.addData(remote.url);
    code.make();
    qr.innerHTML = code.createSvgTag({ margin: 2, scalable: true });

    panel.hidden = false;
    closeButton.focus();
  });

  closeButton.addEventListener('click', () => {
    panel.hidden = true;
    phoneButton.focus();
  });
}

// How long each page of the intro screen is shown, in milliseconds
const TITLE_TIME = 12_000;
const SCORES_TIME = 15_000;

function createScoreRow(entry: ScoreEntry, index: number, isOwn: boolean) {
  const row = document.createElement('li');
  row.classList.toggle('own', isOwn);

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
}

/**
 * Fills the high score list with as many rows as it has room for. The list must be visible,
 * because the room is measured.
 */
function showScoreRows(list: HTMLElement, scores: ScoreEntry[]) {
  // The name the player used the last time they got on the list
  const playerName = loadPlayerName();
  const rows = scores.map((entry, index) =>
    createScoreRow(entry, index, entry.name === playerName)
  );

  list.replaceChildren(rows[0]);
  const row = rows[0].getBoundingClientRect();
  const rowHeight = row.height;
  // The list has the same padding below the rows as above them
  const padding = row.top - list.getBoundingClientRect().top;
  const height = list.clientHeight - 2 * padding;
  const room = rowHeight > 0 ? Math.floor(height / rowHeight) : rows.length;
  // The player's best score
  const own = scores.findIndex((entry) => entry.name === playerName);

  const shown: HTMLElement[] = [];
  let previous = -1;

  for (const index of chooseRows(rows.length, room, own)) {
    if (index !== previous + 1) {
      const gap = document.createElement('li');
      gap.className = 'gap';
      gap.textContent = '...';
      shown.push(gap);
    }

    shown.push(rows[index]);
    previous = index;
  }

  // The column with the places is as wide as the longest place that is shown, and its full stop
  list.style.setProperty(
    '--rank-width',
    `${String(previous + 1).length + 1}em`
  );
  list.replaceChildren(...shown);
}

/**
 * Sets up the two pages of the intro screen, which take turns: the title page, and the
 * global high score list when there is one to show.
 *
 * @returns The function that moves the time forward, to be called on every frame
 */
function setupPages(): (delta: number) => void {
  const container: HTMLElement = document.querySelector('#intro-screen')!;
  const titlePage: HTMLElement = document.querySelector('#title-page')!;
  const scoresPage: HTMLElement = document.querySelector('#scores-page')!;
  const list: HTMLElement = document.querySelector('#scores-list')!;
  const phonePanel: HTMLElement = document.querySelector('#phone-panel')!;

  // How long the page has been shown
  let time = 0;
  let isLoading = false;
  let shownScores: ScoreEntry[] | undefined;

  const showTitle = () => {
    time = 0;
    scoresPage.hidden = true;
    titlePage.hidden = false;
  };

  const showScores = async () => {
    isLoading = true;
    const scores = await fetchScores();
    isLoading = false;
    time = 0;

    // Nothing to show, or the player did something on the title page while the list was fetched
    if (!scores || scores.length === 0 || !phonePanel.hidden) return;

    titlePage.hidden = true;
    scoresPage.hidden = false;
    shownScores = scores;
    showScoreRows(list, scores);
  };

  // A window that changes size has room for more or fewer rows
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => {
      if (shownScores && !scoresPage.hidden) showScoreRows(list, shownScores);
    }).observe(scoresPage);
  }

  // The title page stays while the player uses it, and comes back at a click or a key
  const onInput = (event: Event) => {
    if (scoresPage.hidden) {
      time = 0;
    } else if (!(
      event.target instanceof Element && event.target.closest('button')
    )) {
      showTitle();
    }
  };

  container.addEventListener('pointerdown', onInput);
  container.addEventListener('keydown', onInput);

  return (delta) => {
    if (isLoading) return;

    // The code for the phone is not taken away while it is scanned
    time = phonePanel.hidden ? time + delta : 0;

    if (scoresPage.hidden) {
      if (time >= TITLE_TIME) void showScores();
    } else if (time >= SCORES_TIME) {
      showTitle();
    }
  };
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
 * @returns What the game loop calls on every frame while the intro screen is shown
 */
export function setupIntroScreen({
  introPlaceholder,
  introMusic,
  introScreenHtml,
  game,
  remote,
}: ISetupIntroScreen): IIntroScreen {
  introPlaceholder.innerHTML = introScreenHtml;
  const startGame = () => {
    introPlaceholder.innerHTML = '';
    game.initGame(true); // Starts a new game from the first level
  };

  // Both pages have a button that starts the game
  for (const playButton of document.querySelectorAll('.btn-play')) {
    playButton.textContent = isMobile() ? 'Tap to Play' : 'Click to Play';
    playButton.addEventListener('click', startGame);
  }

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

  setupPhoneController(remote);
  const update = setupPages();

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

  return { update };
}

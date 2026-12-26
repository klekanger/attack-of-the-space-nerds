import { Link, type LinkStatus } from '../remote/link';
import {
  type ControllerKey,
  type ControllerMessage,
  parseStatusMessage,
  type StatusMessage,
} from '../remote/protocol';
import { isRoomCode } from '../remote/room-code';
import { stickKeys } from './stick';

// The page that turns a phone into the controller for the game. It is opened with the QR code on the
// game's start screen, which has the code of the game's room after the # in the link.

type Action = { label: string; text?: string; message: ControllerMessage };

function element<T extends HTMLElement>(selector: string): T {
  return document.querySelector<T>(selector)!;
}

const pad = element('#pad');
const stick = element('#stick');
const knob = element('#knob');
const fireButton = element<HTMLButtonElement>('#btn-fire');
const bombButton = element<HTMLButtonElement>('#btn-bomb');
const pauseButton = element<HTMLButtonElement>('#btn-pause');
const livesText = element('#lives');
const scoreText = element('#score');
const bombsText = element('#bombs');
const messageTitle = element('#message-title');
const messageText = element('#message-text');
const messageActions = element('#message-actions');

const code = window.location.hash.slice(1).toUpperCase();
let link: Link | undefined;
let linkStatus: LinkStatus = 'connecting';
let game: StatusMessage | undefined;

// What is held down right now
let steering: ControllerKey[] = [];
let firing = false;
let sentKeys = '';
let seq = 0;

function send(message: ControllerMessage) {
  link?.send(message);
}

function sendKeys() {
  const keys: ControllerKey[] = firing ? [...steering, ' '] : steering;
  const text = keys.join(',');
  if (text === sentKeys) return;

  sentKeys = text;
  send({ type: 'keys', keys, seq: seq++ });
}

function vibrate(milliseconds: number) {
  // Not available in Safari on iPhone
  if ('vibrate' in navigator) navigator.vibrate(milliseconds);
}

function showMessage(title: string, text = '', actions: Action[] = []) {
  pad.dataset.view = 'message';
  messageTitle.textContent = title;
  messageText.textContent = text;
  messageActions.textContent = '';

  for (const action of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;

    if (action.text) {
      const small = document.createElement('small');
      small.textContent = action.text;
      button.append(small);
    }

    // Not `click`: the page stops the browser's own handling of touches, and with it the clicks
    button.addEventListener('pointerup', () => {
      send(action.message);
    });
    messageActions.append(button);
  }
}

// Shows the controls, or the message and buttons that fit what is going on
function render() {
  if (!isRoomCode(code)) {
    showMessage(
      'No game to control',
      'Open the game on a computer, choose "Phone controller" on the start screen and scan the QR code.'
    );
    return;
  }

  if (linkStatus === 'replaced') {
    showMessage(
      'Another phone took over',
      'Scan the QR code again to take the controls back.'
    );
    return;
  }

  if (linkStatus === 'connecting') {
    showMessage('Connecting');
    return;
  }

  if (linkStatus === 'waiting' || !game) {
    showMessage('Looking for the game', 'Keep the game open on the computer.');
    return;
  }

  livesText.textContent = `Lives ${game.lives}`;
  scoreText.textContent = String(game.score);
  bombsText.textContent = `Bombs ${game.bombs}`;
  bombButton.disabled = game.bombs < 1;

  switch (game.mode) {
    case 'menu': {
      showMessage('Connected', 'Hold the phone sideways.', [
        { label: 'Start game', message: { type: 'start' } },
      ]);
      break;
    }

    case 'paused': {
      showMessage('Paused', '', [
        { label: 'Continue', message: { type: 'pause' } },
      ]);
      break;
    }

    case 'gameover': {
      showMessage('Game over', `Score ${game.score}`, [
        { label: 'Play again', message: { type: 'start' } },
        { label: 'Quit', message: { type: 'quit' } },
      ]);
      break;
    }

    case 'upgrade': {
      // The cards arrive a moment after the boss has blown up
      if (game.choices.length === 0) {
        pad.dataset.view = 'controls';
        break;
      }

      showMessage(
        'Choose an upgrade',
        '',
        game.choices.map((choice, index) => ({
          label: choice.title,
          text: choice.text,
          message: { type: 'upgrade', index },
        }))
      );
      break;
    }

    case 'playing': {
      pad.dataset.view = 'controls';
      break;
    }
  }
}

function receive(message: unknown) {
  const status = parseStatusMessage(message);
  if (!status) return;

  // A buzz when a life is lost
  if (game && status.lives < game.lives) vibrate(250);

  // Only build the buttons again when there is something new to show
  const changed =
    game?.mode !== status.mode || game.choices.length !== status.choices.length;

  game = status;

  if (changed) {
    render();
  } else {
    livesText.textContent = `Lives ${status.lives}`;
    scoreText.textContent = String(status.score);
    bombsText.textContent = `Bombs ${status.bombs}`;
    bombButton.disabled = status.bombs < 1;
  }
}

// ***** The stick *****

let stickPointer: number | undefined;

function moveStick(event: PointerEvent) {
  const rect = stick.getBoundingClientRect();
  const radius = rect.width / 2;
  let x = (event.clientX - rect.left - radius) / radius;
  let y = (event.clientY - rect.top - radius) / radius;

  // The knob stays inside the stick, also when the thumb slides outside it
  const distance = Math.hypot(x, y);
  if (distance > 1) {
    x /= distance;
    y /= distance;
  }

  knob.style.transform = `translate(calc(-50% + ${x * radius * 0.6}px), calc(-50% + ${y * radius * 0.6}px))`;
  steering = stickKeys(x, y);
  sendKeys();
}

function releaseStick(event: PointerEvent) {
  if (event.pointerId !== stickPointer) return;

  stickPointer = undefined;
  stick.classList.remove('held');
  knob.style.transform = '';
  steering = [];
  sendKeys();
}

stick.addEventListener('pointerdown', (event) => {
  if (stickPointer !== undefined) return;

  stickPointer = event.pointerId;
  stick.setPointerCapture(event.pointerId);
  stick.classList.add('held');
  moveStick(event);
});
stick.addEventListener('pointermove', (event) => {
  if (event.pointerId === stickPointer) moveStick(event);
});
stick.addEventListener('pointerup', releaseStick);
stick.addEventListener('pointercancel', releaseStick);

// ***** The buttons *****

function setFiring(held: boolean) {
  firing = held;
  fireButton.classList.toggle('held', held);
  sendKeys();
}

fireButton.addEventListener('pointerdown', (event) => {
  fireButton.setPointerCapture(event.pointerId);
  setFiring(true);
});
fireButton.addEventListener('pointerup', () => {
  setFiring(false);
});
fireButton.addEventListener('pointercancel', () => {
  setFiring(false);
});

bombButton.addEventListener('pointerdown', () => {
  if (bombButton.disabled) return;

  send({ type: 'bomb' });
  vibrate(40);
});

pauseButton.addEventListener('pointerup', () => {
  send({ type: 'pause' });
});

// Safari on iPhone zooms in on a quick double tap, which is what rapid fire is, whatever the styles say.
// Stopping the browser's own handling of touches is what works there. The page's buttons use
// pointer events, which still arrive.
document.addEventListener(
  'touchstart',
  (event) => {
    event.preventDefault();
  },
  { passive: false }
);
// Pinching with two fingers (Safari only)
document.addEventListener('gesturestart', (event) => {
  event.preventDefault();
});

// A long press must not open a menu
document.addEventListener('contextmenu', (event) => {
  event.preventDefault();
});

function releaseAll() {
  stickPointer = undefined;
  stick.classList.remove('held');
  knob.style.transform = '';
  steering = [];
  setFiring(false);
}

// ***** Keep the screen on *****

async function keepAwake() {
  try {
    // Only available on https, and the phone may say no (low battery)
    await navigator.wakeLock?.request('screen');
  } catch {}
}

document.addEventListener('visibilitychange', () => {
  // The lock is lost when the page is hidden. Nothing is held down when the player comes back.
  if (document.visibilityState === 'visible') void keepAwake();
  else releaseAll();
});

// ***** Start *****

if (isRoomCode(code)) {
  link = new Link({
    role: 'controller',
    code,
    onMessage: receive,
    onStatus(status) {
      linkStatus = status;

      // What was held when the connection was lost is sent again, and the game says how it is going
      if (status !== 'connected') game = undefined;
      sentKeys = '';
      seq = 0;
      if (status === 'connected') sendKeys();

      render();
    },
  });

  void keepAwake();
}

render();

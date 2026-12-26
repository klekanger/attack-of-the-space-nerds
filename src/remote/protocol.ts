// The messages that the phone and the game send each other.
// Everything that arrives comes from the network, so it is checked before it is used.

export const CONTROLLER_KEYS = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  ' ',
] as const;

export type ControllerKey = (typeof CONTROLLER_KEYS)[number];

// From the phone to the game
export type ControllerMessage =
  // All the keys that are held down. `seq` counts up, so that an old message that arrives late is ignored.
  | { type: 'keys'; keys: ControllerKey[]; seq: number }
  | { type: 'start' }
  // Back to the title screen when a game is over
  | { type: 'quit' }
  | { type: 'pause' }
  | { type: 'bomb' }
  | { type: 'upgrade'; index: number };

export type StatusMode = 'menu' | 'playing' | 'paused' | 'upgrade' | 'gameover';

// From the game to the phone: what the phone needs to show the right buttons
export type StatusMessage = {
  type: 'status';
  mode: StatusMode;
  lives: number;
  bombs: number;
  score: number;
  level: number;
  // The upgrades to choose between, in `upgrade` mode
  choices: Array<{ title: string; text: string }>;
};

const STATUS_MODES = new Set<unknown>([
  'menu',
  'playing',
  'paused',
  'upgrade',
  'gameover',
]);
const MAX_CHOICES = 9;
const MAX_TEXT_LENGTH = 100;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isShortText(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_TEXT_LENGTH;
}

/**
 * Reads a message that the game got from the phone.
 *
 * @param value { unknown } - The message, parsed from JSON
 * @returns The message, or undefined when it is not one the game understands
 */
export function parseControllerMessage(
  value: unknown
): ControllerMessage | undefined {
  if (!isRecord(value)) return undefined;

  switch (value.type) {
    case 'keys': {
      const { keys, seq } = value;
      if (!Array.isArray(keys) || !isCount(seq)) return undefined;

      // Unknown keys are left out, and each key is kept once
      const known = CONTROLLER_KEYS.filter((key) => keys.includes(key));
      return { type: 'keys', keys: known, seq };
    }

    case 'start':
    case 'quit':
    case 'pause':
    case 'bomb': {
      return { type: value.type };
    }

    case 'upgrade': {
      const { index } = value;
      if (!isCount(index) || index >= MAX_CHOICES) return undefined;
      return { type: 'upgrade', index };
    }

    default: {
      return undefined;
    }
  }
}

/**
 * Reads a message that the phone got from the game.
 *
 * @param value { unknown } - The message, parsed from JSON
 * @returns The message, or undefined when it is not one the phone understands
 */
export function parseStatusMessage(value: unknown): StatusMessage | undefined {
  if (!isRecord(value) || value.type !== 'status') return undefined;

  const { mode, lives, bombs, score, level, choices } = value;

  if (
    !STATUS_MODES.has(mode) ||
    !isCount(lives) ||
    !isCount(bombs) ||
    !isCount(score) ||
    !isCount(level) ||
    !Array.isArray(choices) ||
    choices.length > MAX_CHOICES
  ) {
    return undefined;
  }

  const checkedChoices = [];

  for (const choice of choices as unknown[]) {
    if (
      !isRecord(choice) ||
      !isShortText(choice.title) ||
      !isShortText(choice.text)
    ) {
      return undefined;
    }

    checkedChoices.push({ title: choice.title, text: choice.text });
  }

  return {
    type: 'status',
    mode: mode as StatusMode,
    lives,
    bombs,
    score,
    level,
    choices: checkedChoices,
  };
}

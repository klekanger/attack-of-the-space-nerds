// The global high score list: what an entry looks like, and the checks of what is sent to and from
// the Worker that keeps it. Used by both the browser and the Worker, so nothing from the DOM in this file.

export const SCORES_PATH = '/api/scores';
// Where a game gets its ticket when it starts
export const GAMES_PATH = '/api/games';
export const MAX_NAME_LENGTH = 10;
// How many entries the list that is shown has
export const LIST_LENGTH = 10;
// How many scores are kept. The ones that are not shown give a new score its place.
// A place after these means that the score did not get on the list.
export const KEPT_SCORES = 100;

// Limits for what the Worker accepts. They only stop values that make no sense: the score is
// counted in the browser, so the list can not be protected against someone who wants to cheat.
const MAX_SCORE = 9_999_999;
const MAX_LEVEL = 99;

const SKILLS = ['easy', 'normal', 'hard'] as const;
// A ticket is a random UUID
const TICKET_PATTERN = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/;

export type ScoreSkill = (typeof SKILLS)[number];

export function isScoreSkill(value: unknown): value is ScoreSkill {
  return SKILLS.includes(value as ScoreSkill);
}

// The Worker hands out a ticket when a game starts, and takes a score only together with it
export function isTicket(value: unknown): value is string {
  return typeof value === 'string' && TICKET_PATTERN.test(value);
}

// What the game sends when a game is over
export type ScoreSubmission = {
  name: string;
  score: number;
  skill: ScoreSkill;
  // The level the game ended on
  level: number;
  hasWon: boolean;
};

export type ScoreEntry = ScoreSubmission & {
  // When the score was set, in milliseconds since 1970
  time: number;
};

// The answer to a new score: its place among all scores, and the list as it is now
export type ScoreResult = {
  rank: number;
  top: ScoreEntry[];
};

/**
 * True when a score is good enough for the list that is shown.
 */
export function reachesList(score: number, top: ScoreEntry[]): boolean {
  return score > 0 && (top.length < LIST_LENGTH || score > top.at(-1)!.score);
}

/**
 * Makes a name fit the list: upper case, only letters, digits and a few signs, and not too long.
 * Returns an empty text when nothing is left.
 */
export function cleanName(value: string): string {
  return value
    .toUpperCase()
    .replaceAll(/[^\d !\-.A-Z_]/g, '')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LENGTH)
    .trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isWholeNumber(value: unknown, min: number, max: number) {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= min &&
    value <= max
  );
}

export function parseSubmission(value: unknown): ScoreSubmission | undefined {
  if (!isRecord(value)) return undefined;

  const { name, score, skill, level, hasWon } = value;

  if (
    typeof name !== 'string' ||
    typeof hasWon !== 'boolean' ||
    name === '' ||
    name !== cleanName(name) ||
    !isWholeNumber(score, 1, MAX_SCORE) ||
    !isWholeNumber(level, 1, MAX_LEVEL) ||
    !isScoreSkill(skill)
  ) {
    return undefined;
  }

  return {
    name,
    score: score as number,
    skill,
    level: level as number,
    hasWon,
  };
}

function parseEntry(value: unknown): ScoreEntry | undefined {
  const submission = parseSubmission(value);

  if (!submission || !isRecord(value) || typeof value.time !== 'number') {
    return undefined;
  }

  return { ...submission, time: value.time };
}

export function parseEntries(value: unknown): ScoreEntry[] | undefined {
  if (!Array.isArray(value)) return undefined;

  const entries = value.map((entry) => parseEntry(entry));

  return entries.every((entry) => entry !== undefined) ? entries : undefined;
}

export function parseResult(value: unknown): ScoreResult | undefined {
  if (!isRecord(value) || !isWholeNumber(value.rank, 1, MAX_SCORE)) {
    return undefined;
  }

  const top = parseEntries(value.top);

  return top ? { rank: value.rank as number, top } : undefined;
}

/**
 * Reads the ticket out of the Worker's answer to a new game, or out of a score that is sent in.
 */
export function parseTicket(value: unknown): string | undefined {
  return isRecord(value) && isTicket(value.ticket) ? value.ticket : undefined;
}

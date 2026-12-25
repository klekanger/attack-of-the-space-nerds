// The browser's side of the global high score list: the name the player uses on it,
// and the requests to the Worker that keeps it (worker/index.ts).

import {
  cleanName,
  GAMES_PATH,
  parseEntries,
  parseResult,
  parseTicket,
  SCORES_PATH,
  type ScoreEntry,
  type ScoreResult,
  type ScoreSkill,
  type ScoreSubmission,
} from './leaderboard';

const STORAGE_KEY = 'attack-of-the-space-nerds:name';

/**
 * Reads the name the player chose the last time. Returns an empty text if there is none,
 * or if the browser does not allow storage.
 */
export function loadPlayerName(): string {
  try {
    return cleanName(localStorage.getItem(STORAGE_KEY) ?? '');
  } catch {
    return '';
  }
}

export function savePlayerName(name: string) {
  try {
    localStorage.setItem(STORAGE_KEY, name);
  } catch {
    // The game works without a saved name
  }
}

/**
 * Fetches the global high score list. Returns nothing when it can not be reached.
 */
export async function fetchScores(): Promise<ScoreEntry[] | undefined> {
  try {
    const response = await fetch(SCORES_PATH);

    return response.ok ? parseEntries(await response.json()) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Tells the Worker that a game has started. Returns the ticket that the score of the game
 * must be sent with, or nothing when the Worker can not be reached.
 */
export async function requestTicket(
  skill: ScoreSkill
): Promise<string | undefined> {
  try {
    const response = await fetch(GAMES_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skill }),
    });

    return response.ok ? parseTicket(await response.json()) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Sends a score to the global high score list, with the ticket of the game it is from.
 * Returns its place and the new list, or nothing when the list can not be reached or
 * does not accept the score.
 */
export async function submitScore(
  submission: ScoreSubmission,
  ticket: string
): Promise<ScoreResult | undefined> {
  try {
    const response = await fetch(SCORES_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...submission, ticket }),
    });

    return response.ok ? parseResult(await response.json()) : undefined;
  } catch {
    return undefined;
  }
}

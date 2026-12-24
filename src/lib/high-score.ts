const STORAGE_KEY = 'attack-of-the-space-nerds:high-score';

/**
 * Reads the saved high score. Returns 0 if there is none, or if the browser does not allow storage.
 */
export function loadHighScore(): number {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY));

    return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
  } catch {
    return 0;
  }
}

/**
 * Saves the high score in the browser, so that it is still there the next time the game is opened.
 */
export function saveHighScore(score: number) {
  try {
    localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // The game works without a saved high score
  }
}

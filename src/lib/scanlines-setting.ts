// Whether the player wants scanlines over the game on a wide screen. The choice is remembered until the next visit.

const STORAGE_KEY = 'attack-of-the-space-nerds:scanlines';

export function loadScanlinesEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveScanlinesEnabled(enabled: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // The game works without a saved choice
  }
}

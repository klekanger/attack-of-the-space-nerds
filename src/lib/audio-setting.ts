// Whether the player wants sound. The choice is remembered until the next visit.

const STORAGE_KEY = 'attack-of-the-space-nerds:audio';

export function loadAudioEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveAudioEnabled(enabled: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // The game works without a saved choice
  }
}

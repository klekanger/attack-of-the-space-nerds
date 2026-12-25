// Which difficulty the player chose. The choice is remembered until the next visit.

import { SKILL_NAMES, type SkillName } from './skills';

// What is selected the first time the game is opened
const DEFAULT_SKILL: SkillName = 'normal';
const STORAGE_KEY = 'attack-of-the-space-nerds:skill';

/**
 * Reads the difficulty the player chose the last time. Returns the default if there is none,
 * or if the browser does not allow storage.
 */
export function loadSkill(): SkillName {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    return SKILL_NAMES.find((name) => name === saved) ?? DEFAULT_SKILL;
  } catch {
    return DEFAULT_SKILL;
  }
}

export function saveSkill(skill: SkillName) {
  try {
    localStorage.setItem(STORAGE_KEY, skill);
  } catch {
    // The game works without a saved choice
  }
}

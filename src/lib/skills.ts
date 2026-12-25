// The difficulty the player chooses before a game starts. It is called skill in the code,
// because `difficulty` is already the number that each level has.
// Used by both the browser and the Worker, so nothing from the DOM in this file.

export type SkillName = 'easy' | 'normal' | 'hard';

export type SkillRules = {
  label: string;
  // How fast the enemies and their shots move, and how often they shoot. 1 is normal speed.
  enemySpeed: number;
  // The number of enemies in each group of a wave is multiplied by this
  enemyCount: number;
  // The lives of a boss are multiplied by this
  bossLives: number;
  // The chance that an enemy leaves a power-up behind, from 0 to 1
  powerUpChance: number;
  // All points are multiplied by this
  scoreBonus: number;
};

export const SKILLS: Record<SkillName, SkillRules> = {
  easy: {
    label: 'Easy',
    enemySpeed: 1,
    enemyCount: 1,
    bossLives: 1,
    powerUpChance: 0.12,
    scoreBonus: 1,
  },
  normal: {
    label: 'Normal',
    enemySpeed: 1.2,
    enemyCount: 1.3,
    bossLives: 1.3,
    powerUpChance: 0.1,
    scoreBonus: 2,
  },
  hard: {
    label: 'Hard',
    enemySpeed: 1.4,
    enemyCount: 1.6,
    bossLives: 1.6,
    powerUpChance: 0.08,
    scoreBonus: 3,
  },
};

export const SKILL_NAMES = Object.keys(SKILLS) as SkillName[];

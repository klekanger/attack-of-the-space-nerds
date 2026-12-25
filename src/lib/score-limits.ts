// What a score can be, and how fast a game can be played. The Worker uses this to turn away
// scores that can not come from a real game. Nothing from the DOM in this file.
//
// The limits are meant to be far above what a good player reaches: they stop made-up numbers,
// not a player who is a little too lucky.

import { CLEAR_BONUS, MAX_LIVES, MAX_MULTIPLIER } from '../constants';
import type { BossName, EnemyName, WorldDefinition } from '../levels/types';
import { type SkillRules } from './skills';

/**
 * The points for shooting down one enemy with single shots and no combo, together with what
 * it splits into. A test compares these with the enemy classes, so change them together.
 */
export const ENEMY_POINTS: Record<EnemyName, number> = {
  scaryGeek: 6,
  bigEars: 3,
  meteor: 12,
  diver: 3,
  coolNerd: 6,
  sniper: 6,
  bug: 1,
  turret: 21,
  glitch: 6,
  mine: 3,
};

// The same for a boss on the easiest difficulty, without the helpers it calls in
export const BOSS_POINTS: Record<BossName, number> = {
  megaGeek: 800,
  lordBigEars: 950,
  captainCool: 1100,
  sysadmin: 1250,
  professorParadox: 1400,
};

// Room for what the tables do not count: waves that are played again after a lost life,
// the helpers of a boss, and the shots of the enemies that are shot down
const SLACK = 3;

// A level has several waves that must fly in, and a break before the next one
const SHORTEST_LEVEL_TIME = 10_000;

export type GameResult = {
  // The level the game ended on, counted from 1
  level: number;
  hasWon: boolean;
};

export function levelCount(worlds: WorldDefinition[]): number {
  return worlds.reduce((count, world) => count + world.levels.length, 0);
}

// The levels that were completed before the game ended
function completedLevels({ level, hasWon }: GameResult): number {
  return hasWon ? level : level - 1;
}

/**
 * True when a game can end like this: on a level that exists, and won only on the last one.
 */
export function isPossibleResult(
  worlds: WorldDefinition[],
  result: GameResult
): boolean {
  const last = levelCount(worlds);

  return result.level <= last && (!result.hasWon || result.level === last);
}

/**
 * The highest score a game that ended like this can have.
 */
export function maxScore(
  worlds: WorldDefinition[],
  rules: SkillRules,
  result: GameResult
): number {
  const levels = worlds.flatMap((world) => world.levels);
  let kills = 0;
  let bonus = 0;

  for (const [index, level] of levels.slice(0, result.level).entries()) {
    for (const group of level.waves.flat()) {
      kills +=
        ENEMY_POINTS[group.enemy] * Math.round(group.count * rules.enemyCount);
    }

    if (level.boss) kills += BOSS_POINTS[level.boss] * rules.bossLives;

    if (index < completedLevels(result)) {
      bonus += CLEAR_BONUS * (index + 1) * MAX_LIVES;
    }
  }

  return Math.ceil(kills * MAX_MULTIPLIER * rules.scoreBonus * SLACK + bonus);
}

/**
 * The shortest time a game that ended like this can have taken, in milliseconds.
 */
export function shortestPlayTime(result: GameResult): number {
  return completedLevels(result) * SHORTEST_LEVEL_TIME;
}

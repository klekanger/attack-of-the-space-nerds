import { describe, expect, it } from 'vitest';
import { BOSSES, ENEMIES } from '../classes/level-runner';
import type { BossName, EnemyName, WorldDefinition } from '../levels/types';
import { WORLDS } from '../levels/worlds';
import { createTestGame, holdWaves } from '../test/create-game';
import {
  BOSS_POINTS,
  ENEMY_POINTS,
  isPossibleResult,
  levelCount,
  maxScore,
  shortestPlayTime,
} from './score-limits';
import { SKILLS } from './skills';

// Shoots down everything on the screen with single shots and no combo, and returns the points
function pointsFor(game: ReturnType<typeof createTestGame>): number {
  game.score = 0;

  while (game.enemyWave.some((enemy) => !enemy.isBomb)) {
    // Copy the list: an enemy that splits adds to it
    const enemies = game.enemyWave.filter((enemy) => !enemy.isBomb);

    for (const enemy of enemies) {
      game.combo = 0;
      game.damageEnemy(enemy, 1);
    }

    game.enemyWave = game.enemyWave.filter(
      (enemy) => !enemy.isBomb && !enemy.markedForDeletion
    );
  }

  return game.score;
}

const worlds: WorldDefinition[] = [
  {
    name: 'Test',
    background: 'geekBelt',
    scrollSpeed: 1,
    levels: [
      {
        name: 'One',
        difficulty: 1,
        waves: [[{ enemy: 'bug', count: 10, formation: 'line' }]],
      },
      {
        name: 'Two',
        difficulty: 1,
        waves: [[{ enemy: 'scaryGeek', count: 5, formation: 'line' }]],
        boss: 'megaGeek',
      },
    ],
  },
];

describe('The tables of points', () => {
  it('has the points that each enemy gives', () => {
    for (const name of Object.keys(ENEMIES) as EnemyName[]) {
      const game = createTestGame();
      holdWaves(game);
      game.enemyWave = [ENEMIES[name](game)];

      expect(pointsFor(game), name).toBe(ENEMY_POINTS[name]);
    }
  });

  it('has the points that each boss gives', () => {
    for (const name of Object.keys(BOSSES) as BossName[]) {
      const game = createTestGame();
      holdWaves(game);
      const boss = BOSSES[name](game);
      boss.isEntering = false;
      game.enemyWave = [boss];

      expect(pointsFor(game), name).toBe(BOSS_POINTS[name]);
    }
  });
});

describe('The limits for a score', () => {
  it('allows more points the further the game got', () => {
    const { easy, hard } = SKILLS;
    // 10 bugs of 1 point, with the highest multiplier and three times the room
    const first = 10 * 8 * 3;

    expect(maxScore(worlds, easy, { level: 1, hasWon: false })).toBe(first);
    // 5 scary geeks of 6 points and the boss, and the bonus for the first level with all lives
    expect(maxScore(worlds, easy, { level: 2, hasWon: false })).toBe(
      first + (30 + 800) * 8 * 3 + 50 * 5
    );
    expect(maxScore(worlds, hard, { level: 1, hasWon: false })).toBe(
      16 * 8 * 3 * 3
    );
  });

  it('is far above the points of the levels themselves', () => {
    const last = { level: levelCount(WORLDS), hasWon: true };

    expect(maxScore(WORLDS, SKILLS.easy, last)).toBeGreaterThan(50_000);
    expect(maxScore(WORLDS, SKILLS.hard, last)).toBeLessThan(9_999_999);
  });

  it('knows how a game can end', () => {
    expect(isPossibleResult(worlds, { level: 2, hasWon: true })).toBe(true);
    expect(isPossibleResult(worlds, { level: 1, hasWon: true })).toBe(false);
    expect(isPossibleResult(worlds, { level: 3, hasWon: false })).toBe(false);
  });

  it('wants time for every completed level', () => {
    expect(shortestPlayTime({ level: 1, hasWon: false })).toBe(0);
    expect(shortestPlayTime({ level: 3, hasWon: false })).toBe(20_000);
    expect(shortestPlayTime({ level: 3, hasWon: true })).toBe(30_000);
  });
});

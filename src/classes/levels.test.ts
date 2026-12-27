import { describe, expect, it, vi } from 'vitest';
import { zzfx } from 'zzfx';
import type { WorldDefinition } from '../levels/types';
import { WORLDS } from '../levels/worlds';
import { formationSlots } from '../lib/formations';
import { advance, createTestGame } from '../test/create-game';
import { GameMode } from '../types';
import { CaptainCool, MegaGeek } from './boss';
import { BigEars, EnemyBomb, Meteor, ScaryGeek } from './enemy';
import { type Game } from './game';
import { BOSSES, BOSS_WARNING_DURATION } from './level-runner';
import { LaserProjectile, PlayerProjectile } from './projectile';

// Two short levels. The first has two waves and the second has a boss.
const TEST_WORLDS: WorldDefinition[] = [
  {
    name: 'Test world',
    background: 'geekBelt',
    scrollSpeed: 1,
    levels: [
      {
        name: 'First',
        difficulty: 1,
        waves: [
          [
            { enemy: 'meteor', count: 2, formation: 'line' },
            { enemy: 'bigEars', count: 3, formation: 'column', at: 3000 },
          ],
          [{ enemy: 'meteor', count: 1, formation: 'line' }],
        ],
      },
      {
        name: 'Second',
        difficulty: 2,
        waves: [[{ enemy: 'meteor', count: 1, formation: 'line' }]],
        boss: 'megaGeek',
      },
    ],
  },
];

// Removes everything the enemies have on the screen, as if the player shot it all
function clearScreen(game: Game) {
  game.enemyWave = [];
}

// Plays through the waves of the level until the boss is in place and can be damaged
function bringInBoss(game: Game) {
  game.levelRunner.skipWaves();
  clearScreen(game);
  advance(game, BOSS_WARNING_DURATION + 100);

  const boss = game.boss!;
  boss.attack = () => undefined;
  advance(game, 3000);
  return boss;
}

describe('formations', () => {
  it('places a line side by side around the middle', () => {
    const slots = formationSlots({
      formation: 'line',
      count: 3,
      gameWidth: 1000,
      x: 0.5,
      spread: 0.4,
    });

    expect(slots.map((slot) => slot.centerX)).toEqual([300, 500, 700]);
    expect(slots.every((slot) => slot.distanceAbove === 0)).toBe(true);
  });

  it('places the middle enemy of a vee first', () => {
    const slots = formationSlots({
      formation: 'vee',
      count: 5,
      gameWidth: 1000,
    });
    const distances = slots.map((slot) => slot.distanceAbove);

    expect(distances[2]).toBe(0);
    expect(distances[0]).toBe(distances[4]);
    expect(distances[0]).toBeGreaterThan(distances[1]);
  });

  it('places a column behind each other', () => {
    const slots = formationSlots({
      formation: 'column',
      count: 3,
      gameWidth: 1000,
      x: 0.2,
    });

    expect(slots.map((slot) => slot.centerX)).toEqual([200, 200, 200]);
    expect(slots[2].distanceAbove).toBeGreaterThan(slots[1].distanceAbove);
  });

  it('places a single enemy in the middle of the group', () => {
    const [slot] = formationSlots({
      formation: 'line',
      count: 1,
      gameWidth: 1000,
      x: 0.3,
    });

    expect(slot.centerX).toBe(300);
  });
});

describe('waves', () => {
  it('sends in the first group of the first wave, in formation above the screen', () => {
    const game = createTestGame(TEST_WORLDS);

    game.update(1);
    game.update(1);

    expect(game.enemyWave).toHaveLength(2);
    expect(game.enemyWave.every((enemy) => enemy instanceof Meteor)).toBe(true);
    expect(game.enemyWave[0].x).toBeLessThan(game.enemyWave[1].x);
    expect(game.enemyWave.every((enemy) => enemy.y < 0)).toBe(true);
  });

  it('lets BigEars come into view where the level places them, behind each other', () => {
    const game = createTestGame(TEST_WORLDS);
    const entryX: number[] = [];

    for (const distanceAbove of [0, 140]) {
      const enemy = new BigEars(game);
      enemy.verticalSpeed = 0.1;
      enemy.placeAt(200, -enemy.height - distanceAbove);
      while (enemy.y < -enemy.height) enemy.move(1);
      entryX.push(enemy.x);
    }

    expect(entryX[0]).toBeCloseTo(200, 0);
    expect(entryX[1]).toBeCloseTo(200, 0);
  });

  it('sends in a later group at its own time', () => {
    const game = createTestGame(TEST_WORLDS);

    advance(game, 2900);
    expect(game.enemyWave.some((enemy) => enemy instanceof BigEars)).toBe(
      false
    );

    advance(game, 200);
    expect(
      game.enemyWave.filter((enemy) => enemy instanceof BigEars)
    ).toHaveLength(3);
  });

  it('sends in the next group early when the screen is empty', () => {
    const game = createTestGame(TEST_WORLDS);
    game.update(1);
    game.update(1);
    clearScreen(game);

    advance(game, 500);

    expect(game.enemyWave.some((enemy) => enemy instanceof BigEars)).toBe(true);
  });

  it('starts the next wave when all groups have arrived and the screen is empty', () => {
    const game = createTestGame(TEST_WORLDS);
    advance(game, 3100);
    expect(game.levelRunner.waveIndex).toBe(0);

    clearScreen(game);
    advance(game, 50);

    expect(game.levelRunner.waveIndex).toBe(1);
    expect(game.enemyWave).toHaveLength(1);
  });

  it('starts the wave again when the player loses a life', () => {
    const game = createTestGame(TEST_WORLDS);
    advance(game, 3100);
    clearScreen(game);
    advance(game, 50);
    expect(game.levelRunner.waveIndex).toBe(1);

    game.enemyWave.push(new EnemyBomb(game, game.player.x, game.player.y));
    game.update(1);
    expect(game.lives).toBe(2);

    advance(game, 2500);
    expect(game.gameMode).toBe(GameMode.PLAYING);
    expect(game.levelRunner.waveIndex).toBe(1);
    expect(game.enemyWave).toHaveLength(1);
  });
});

describe('levels', () => {
  it('moves to the next level after the last wave, with a bonus, and gets faster', () => {
    const game = createTestGame(TEST_WORLDS);
    const { gameSpeed } = game;
    game.levelRunner.skipWaves();

    game.update(1);

    expect(game.level).toBe(2);
    expect(game.difficulty).toBe(2);
    expect(game.score).toBe(50 * 1 * 3);
    expect(game.gameSpeed).toBeGreaterThan(gameSpeed);
    expect(game.gameMode).toBe(GameMode.LEVELTRANSITION);
    expect(game.banner?.title).toBe('World 1-2');
    expect(game.enemyWave).toHaveLength(0);
  });

  it('returns to playing 2 seconds after the level transition starts', () => {
    const game = createTestGame(TEST_WORLDS);
    game.levelRunner.skipWaves();
    game.update(1);

    advance(game, 1900);
    expect(game.gameMode).toBe(GameMode.LEVELTRANSITION);
    expect(game.enemyWave).toHaveLength(0);

    advance(game, 200);
    expect(game.gameMode).toBe(GameMode.PLAYING);
  });

  it('shows the name of the level when it starts', () => {
    const game = createTestGame(TEST_WORLDS);

    expect(game.banner?.title).toBe('World 1-1');
    expect(game.banner?.subtitle).toBe('Test world: First');

    advance(game, 2600);
    expect(game.banner).toBeUndefined();
  });

  it('makes the enemies faster at a higher difficulty', () => {
    const game = createTestGame(TEST_WORLDS);
    const slow = new ScaryGeek(game);
    game.startLevel(2);
    const fast = new ScaryGeek(game);

    // The speed has a random part of at most 0.08, and the difficulty adds 0.05 for each step
    expect(slow.verticalSpeed).toBeLessThan(0.151);
    expect(fast.verticalSpeed).toBeGreaterThanOrEqual(0.12);
    expect(game.difficulty).toBe(2);
  });

  it('has five worlds of four levels, each ending with a boss', () => {
    expect(WORLDS).toHaveLength(5);

    for (const world of WORLDS) {
      expect(world.levels).toHaveLength(4);
      expect(world.levels.at(-1)!.boss).toBeDefined();

      for (const level of world.levels) {
        expect(level.waves.length).toBeGreaterThan(0);
        for (const wave of level.waves) {
          expect(wave.length).toBeGreaterThan(0);
          for (const group of wave) expect(group.count).toBeGreaterThan(0);
        }
      }
    }
  });

  it('can send in every wave and boss of the real levels', () => {
    const game = createTestGame();

    for (let level = 1; level <= game.levelRunner.levelCount; level++) {
      game.startLevel(level);
      const { waves, boss } = game.levelRunner.current.level;

      for (const wave of waves) {
        const count = wave.reduce((sum, group) => sum + group.count, 0);
        const arrivals = game.levelRunner.planWave(wave);
        expect(arrivals).toHaveLength(count);

        for (const arrival of arrivals) game.levelRunner.spawn(arrival);
        expect(game.enemyWave).toHaveLength(count);
        clearScreen(game);
      }

      if (boss) {
        game.levelRunner.skipWaves();
        advance(game, BOSS_WARNING_DURATION + 100);
        expect(game.boss).toBeDefined();
      }
    }
  });
});

describe('bosses', () => {
  it('warns before the boss arrives after the last wave', () => {
    const game = createTestGame(TEST_WORLDS);
    game.startLevel(2);
    game.levelRunner.skipWaves();

    game.update(1);
    expect(game.banner?.isWarning).toBe(true);
    expect(game.banner?.subtitle).toBe('Mega Geek is coming');
    expect(game.boss).toBeUndefined();

    advance(game, BOSS_WARNING_DURATION + 100);
    expect(game.boss).toBeInstanceOf(MegaGeek);
  });

  it('is met when its warning is shown, until a new game starts', () => {
    const game = createTestGame(TEST_WORLDS);
    game.startLevel(2);
    game.levelRunner.skipWaves();
    expect(game.metBosses.size).toBe(0);

    game.update(1);
    expect(game.metBosses.has(1)).toBe(true);
    expect(game.banner?.boss?.name).toBe('Mega Geek');

    game.initGame(true);
    expect(game.metBosses.size).toBe(0);
  });

  it('has a taunt for its warning that fits on one line of the box', () => {
    const game = createTestGame(TEST_WORLDS);

    for (const create of Object.values(BOSSES)) {
      const { taunt } = create(game);

      expect(taunt).toBeTruthy();
      // The box has room for 21 characters, and two of them are the quotation marks
      expect(taunt!.length).toBeLessThanOrEqual(19);
    }
  });

  it('sounds an alarm when the warning starts, if the sound is on', () => {
    const game = createTestGame(TEST_WORLDS);
    game.startLevel(2);
    game.levelRunner.skipWaves();
    game.audioEnabled = false;
    const played = vi.mocked(zzfx as (...parameters: unknown[]) => unknown);
    played.mockClear();

    game.update(1);
    expect(played).not.toHaveBeenCalled();

    game.startLevel(2);
    game.levelRunner.skipWaves();
    game.audioEnabled = true;
    game.update(1);
    expect(played).toHaveBeenCalledTimes(1);
  });

  it('can not be damaged while it flies in', () => {
    const game = createTestGame(TEST_WORLDS);
    game.startLevel(2);
    game.levelRunner.skipWaves();
    advance(game, BOSS_WARNING_DURATION + 100);
    const boss = game.boss!;

    game.damageEnemy(boss, 5);
    expect(boss.lives).toBe(boss.maxLives);

    advance(game, 3000);
    game.damageEnemy(boss, 5);
    expect(boss.lives).toBe(boss.maxLives - 5);
  });

  it('reaches a new phase and leaves a power-up when it has lost a third of its lives', () => {
    const game = createTestGame(TEST_WORLDS);
    game.startLevel(2);
    const boss = bringInBoss(game);
    expect(boss.phase).toBe(1);

    game.damageEnemy(boss, boss.maxLives / 3);
    advance(game, 200);
    expect(boss.phase).toBe(2);
    expect(game.powerUps).toHaveLength(1);

    game.damageEnemy(boss, boss.maxLives / 3);
    advance(game, 200);
    expect(boss.phase).toBe(3);
  });

  it('shoots at the player', () => {
    const game = createTestGame(TEST_WORLDS);
    game.startLevel(2);
    game.levelRunner.skipWaves();
    advance(game, BOSS_WARNING_DURATION + 100 + 3000 + 2000);

    const shots = game.enemyWave.filter((enemy) => enemy.isBomb);
    expect(shots.length).toBeGreaterThanOrEqual(3);
  });

  it('stays when the player loses a life, but its shots are removed', () => {
    const game = createTestGame(TEST_WORLDS);
    game.startLevel(2);
    const boss = bringInBoss(game);
    game.damageEnemy(boss, 10);

    game.enemyWave.push(
      new EnemyBomb(game, 0, 0, { x: 0, y: 0 }),
      new EnemyBomb(game, game.player.x, game.player.y, { x: 0, y: 0 })
    );
    advance(game, 300);

    expect(game.lives).toBe(2);
    expect(game.enemyWave).toEqual([boss]);
    expect(boss.lives).toBe(boss.maxLives - 10);

    advance(game, 2500);
    expect(game.gameMode).toBe(GameMode.PLAYING);
    expect(game.boss).toBe(boss);
  });

  it('is removed with the rest when the game is over', () => {
    const game = createTestGame(TEST_WORLDS);
    game.startLevel(2);
    bringInBoss(game);
    game.lives = 1;

    game.enemyWave.push(
      new EnemyBomb(game, game.player.x, game.player.y, { x: 0, y: 0 })
    );
    advance(game, 300);

    expect(game.gameMode).toBe(GameMode.GAMEOVER);
    expect(game.hasWon).toBe(false);
    expect(game.enemyWave).toHaveLength(0);
  });

  it('gives few points for a hit and many for the kill, and takes its shots with it', () => {
    const game = createTestGame(TEST_WORLDS);
    game.startLevel(2);
    const boss = bringInBoss(game);
    game.enemyWave.push(new EnemyBomb(game, 0, 0, { x: 0, y: 0 }));

    game.damageEnemy(boss, 1);
    expect(game.score).toBe(5);

    game.damageEnemy(boss, boss.maxLives);
    expect(game.score).toBe(5 + 5 + 500);

    advance(game, 400);
    expect(game.enemyWave).toHaveLength(0);
  });

  it('wins the game when the boss of the last level is killed', () => {
    const game = createTestGame(TEST_WORLDS);
    game.startLevel(2);
    const boss = bringInBoss(game);

    game.damageEnemy(boss, boss.maxLives);
    advance(game, 400);

    expect(game.hasWon).toBe(true);
    expect(game.gameMode).toBe(GameMode.GAMEOVER);
    expect(game.isNewHighScore).toBe(true);
    expect(game.score).toBe(5 + 500 + 50 * 2 * 3);
  });

  it('lets only the laser through the shield of Captain Cool', () => {
    const game = createTestGame(TEST_WORLDS);
    const boss = new CaptainCool(game);
    boss.isEntering = false;

    boss.shieldTimer = 0;
    expect(boss.blocks(new PlayerProjectile(game, 0, 0))).toBe(true);
    expect(boss.blocks(new LaserProjectile(game, 0, 0))).toBe(false);

    boss.shieldTimer = 3100;
    expect(boss.blocks(new PlayerProjectile(game, 0, 0))).toBe(false);
  });
});

describe('enemy shots', () => {
  it('removes a shot that flies out of the top of the screen', () => {
    const game = createTestGame(TEST_WORLDS);
    const shot = new EnemyBomb(game, 400, 20, { x: 0, y: -0.5 });
    game.enemyWave = [shot];

    advance(game, 300);

    expect(game.enemyWave).not.toContain(shot);
  });
});

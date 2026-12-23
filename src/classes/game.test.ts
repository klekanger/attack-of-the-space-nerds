import { describe, expect, it } from 'vitest';
import { advance, createTestGame } from '../test/create-game';
import { GameMode } from '../types';
import { BigEars, EnemyBomb, ScaryGeek, type Enemy } from './enemy';
import { type Game } from './game';
import { PlayerProjectile } from './projectile';

// Places an enemy in the middle of the screen, far away from the player
function addEnemy(game: Game, enemy: Enemy) {
  enemy.x = 400;
  enemy.y = 400;
  enemy.canShoot = false;
  game.enemyWave = [enemy];
  return enemy;
}

// Places a player projectile on top of the enemy
function shootAt(game: Game, enemy: Enemy) {
  const projectile = new PlayerProjectile(game, enemy.x + 10);
  projectile.y = enemy.y + 10;
  game.player.projectiles.push(projectile);
  return projectile;
}

// Drops an enemy bomb on top of the player
function crashPlayerInto(game: Game) {
  game.enemyWave = [new EnemyBomb(game, game.player.x, game.player.y)];
}

describe('collision detection', () => {
  it('detects overlapping rectangles', () => {
    const game = createTestGame();
    const enemy = addEnemy(game, new BigEars(game));
    const projectile = shootAt(game, enemy);

    expect(game.detectCollision(projectile, enemy)).toBe(true);
  });

  it('does not detect rectangles that only touch at the edge', () => {
    const game = createTestGame();
    const enemy = addEnemy(game, new BigEars(game));
    const projectile = shootAt(game, enemy);

    projectile.y = enemy.y + enemy.height;
    expect(game.detectCollision(projectile, enemy)).toBe(false);

    projectile.y = enemy.y - projectile.height;
    expect(game.detectCollision(projectile, enemy)).toBe(false);
  });

  it('does not detect rectangles that are apart', () => {
    const game = createTestGame();
    const enemy = addEnemy(game, new BigEars(game));

    expect(game.detectCollision(game.player, enemy)).toBe(false);
  });
});

describe('scoring', () => {
  it('gives points for a hit and removes the projectile', () => {
    const game = createTestGame();
    const enemy = addEnemy(game, new ScaryGeek(game));
    shootAt(game, enemy);

    game.update(1);

    expect(game.score).toBe(3);
    expect(enemy.lives).toBe(2);
    expect(game.enemyWave).toContain(enemy);

    game.player.update(1);
    expect(game.player.projectiles).toHaveLength(0);
  });

  it('removes an enemy that has lost all its lives', () => {
    const game = createTestGame();
    const enemy = addEnemy(game, new ScaryGeek(game));

    for (let hits = 0; hits < 3; hits++) {
      shootAt(game, enemy);
      game.update(1);
    }

    // A ScaryGeek has 3 lives, and each hit gives as many points as it has lives left
    expect(game.score).toBe(3 + 2 + 1);
    expect(game.enemyWave).not.toContain(enemy);
  });
});

describe('levels', () => {
  it('adds a new wave of enemies when the last one is gone', () => {
    const game = createTestGame();
    const wavesLeft = game.enemyWaveCounter;

    game.update(1);

    expect(game.enemyWave.length).toBeGreaterThan(0);
    expect(game.enemyWaveCounter).toBe(wavesLeft - 1);
  });

  it('moves to the next level after the last wave, and gets faster', () => {
    const game = createTestGame();
    const gameSpeed = game.gameSpeed;
    game.enemyWaveCounter = 0;

    game.update(1);

    expect(game.level).toBe(2);
    expect(game.gameSpeed).toBeGreaterThan(gameSpeed);
    expect(game.gameMode).toBe(GameMode.LEVELTRANSITION);
    expect(game.enemyWave).toHaveLength(0);
  });

  it('returns to playing 2 seconds after the level transition starts', () => {
    const game = createTestGame();
    game.enemyWaveCounter = 0;
    game.update(1);

    advance(game, 1900);
    expect(game.gameMode).toBe(GameMode.LEVELTRANSITION);

    advance(game, 200);
    expect(game.gameMode).toBe(GameMode.PLAYING);
  });
});

describe('losing lives', () => {
  it('takes a life and pauses play when the player is hit', () => {
    const game = createTestGame();
    crashPlayerInto(game);

    game.update(1);

    expect(game.lives).toBe(2);
    expect(game.gameMode).toBe(GameMode.DIETRANSITION);
    expect(game.player.canShoot).toBe(false);
    expect(game.enemyWave).toHaveLength(0);
  });

  it('puts the player back and resumes play after 2 seconds', () => {
    const game = createTestGame();
    const startX = game.player.x;
    const startY = game.player.y;
    crashPlayerInto(game);
    game.update(1);

    advance(game, 1900);
    expect(game.gameMode).toBe(GameMode.DIETRANSITION);

    // No new enemies in this test, so that the player stays where it respawns
    game.enemyWaveCounter = 0;
    advance(game, 200);
    expect(game.player.canShoot).toBe(true);
    expect(game.player.x).toBe(startX);
    expect(game.player.y).toBe(startY);
    expect(game.gameMode).not.toBe(GameMode.DIETRANSITION);
  });

  it('ends the game when the last life is lost, and returns to the intro screen after 20 seconds', () => {
    const game = createTestGame();
    game.lives = 1;
    crashPlayerInto(game);

    game.update(1);
    expect(game.lives).toBe(0);
    expect(game.gameMode).toBe(GameMode.GAMEOVER);

    advance(game, 19_900);
    expect(game.gameMode).toBe(GameMode.GAMEOVER);

    advance(game, 200);
    expect(game.gameMode).toBe(GameMode.IDLE);
  });
});

describe('restarting', () => {
  it('resets score, lives, level and speed', () => {
    const game = createTestGame();
    const initialSpeed = game.gameSpeed;
    game.score = 100;
    game.lives = 0;
    game.level = 4;
    game.gameSpeed = 1;
    game.enemyWaveCounter = 0;

    game.initGame(true);

    expect(game.score).toBe(0);
    expect(game.lives).toBe(3);
    expect(game.level).toBe(1);
    expect(game.gameSpeed).toBe(initialSpeed);
    expect(game.enemyWaveCounter).toBe(5);
    expect(game.gameMode).toBe(GameMode.PLAYING);
  });

  it('is not interrupted by the game over timer of the previous game', () => {
    const game = createTestGame();
    game.lives = 1;
    crashPlayerInto(game);
    game.update(1);
    expect(game.gameMode).toBe(GameMode.GAMEOVER);

    game.initGame(true);
    // Keep the screen free of enemies, so that only the timer could change the game mode
    for (let elapsed = 0; elapsed < 21_000; elapsed += 10) {
      game.enemyWave = [];
      game.enemyWaveCounter = 5;
      game.updateTimers(10);
    }

    expect(game.gameMode).toBe(GameMode.PLAYING);
  });

  it('lets the player shoot right away, even when restarting just after an explosion', () => {
    const game = createTestGame();
    crashPlayerInto(game);
    game.update(1);
    expect(game.player.canShoot).toBe(false);

    game.initGame(true);

    expect(game.player.canShoot).toBe(true);
    expect(game.player.y).toBeGreaterThan(0);
  });
});

import { describe, expect, it } from 'vitest';
import { createTestGame } from '../test/create-game';
import { BigEars, EnemyBomb, ScaryGeek } from './enemy';

describe('enemy movement', () => {
  it('moves a ScaryGeek towards the player', () => {
    const game = createTestGame();
    const enemy = new ScaryGeek(game);
    enemy.x = game.player.x;
    enemy.y = 0;
    const distance = game.player.y - enemy.y;

    for (let frame = 0; frame < 10; frame++) enemy.update(16);

    expect(game.player.y - enemy.y).toBeLessThan(distance);
  });

  it('moves a BigEars down the screen, inside the screen edges', () => {
    const game = createTestGame();
    const enemy = new BigEars(game);
    const startY = enemy.y;

    for (let frame = 0; frame < 500; frame++) {
      enemy.update(16);
      expect(enemy.x).toBeGreaterThanOrEqual(0);
      expect(enemy.x + enemy.width).toBeLessThanOrEqual(game.width);
    }

    expect(enemy.y).toBeGreaterThan(startY);
  });

  it('drops a bomb straight down from where it was fired', () => {
    const game = createTestGame();
    const bomb = new EnemyBomb(game, 300, 200);

    bomb.update(100);

    expect(bomb.x).toBe(300);
    expect(bomb.y).toBeCloseTo(200 + bomb.verticalSpeed * 100);
  });

  it('marks an enemy for deletion when it has passed the bottom of the screen', () => {
    const game = createTestGame();
    const bomb = new EnemyBomb(game, 300, game.height - 1);

    bomb.update(100);

    expect(bomb.markedForDeletion).toBe(true);
  });

  it('animates at the same speed regardless of frame rate', () => {
    const game = createTestGame();
    const at60Hz = new BigEars(game);
    const at120Hz = new BigEars(game);
    at60Hz.frame = 0;
    at120Hz.frame = 0;

    // Half a second, which is shorter than one round of the animation
    for (let frame = 0; frame < 30; frame++) at60Hz.update(1000 / 60);
    for (let frame = 0; frame < 60; frame++) at120Hz.update(1000 / 120);

    expect(Math.abs(at120Hz.frame - at60Hz.frame)).toBeLessThanOrEqual(1);
    expect(at60Hz.frame).toBeGreaterThan(2);
  });
});

import { describe, expect, it } from 'vitest';
import { calculateSineWave, chaseMovement } from './movements';

describe('calculateSineWave', () => {
  it('stays inside the viewport width', () => {
    for (let yPosition = -200; yPosition < 1600; yPosition += 7) {
      const x = calculateSineWave({
        yPosition,
        xStart: 123,
        viewportWidth: 860,
      });

      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(860);
    }
  });
});

describe('chaseMovement', () => {
  it('moves the enemy closer to the player', () => {
    const { x, y } = chaseMovement({
      playerX: 500,
      playerY: 1500,
      enemyX: 100,
      enemyY: 0,
      speed: 2,
      delta: 1.6,
    });

    expect(x).toBeGreaterThan(100);
    expect(y).toBeGreaterThan(0);
  });

  it('does not move when delta is 0', () => {
    const position = chaseMovement({
      playerX: 500,
      playerY: 1500,
      enemyX: 100,
      enemyY: 50,
      speed: 2,
      delta: 0,
    });

    expect(position).toEqual({ x: 100, y: 50 });
  });
});

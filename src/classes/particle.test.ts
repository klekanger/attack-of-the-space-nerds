import { describe, expect, it } from 'vitest';
import { createTestGame } from '../test/create-game';
import { Particle } from './particle';

describe('particle', () => {
  it('moves and fades the same amount in the same time, regardless of frame rate', () => {
    const game = createTestGame();
    const at60Hz = new Particle(game, 480, 800);
    const at120Hz = new Particle(game, 480, 800);
    at120Hz.velocityX = at60Hz.velocityX;
    at120Hz.velocityY = at60Hz.velocityY;

    for (let frame = 0; frame < 6; frame++) at60Hz.update(1000 / 60);
    for (let frame = 0; frame < 12; frame++) at120Hz.update(1000 / 120);

    expect(at120Hz.x).toBeCloseTo(at60Hz.x);
    expect(at120Hz.y).toBeCloseTo(at60Hz.y);
    expect(at120Hz.currentAlpha).toBeCloseTo(at60Hz.currentAlpha);
    expect(at60Hz.currentAlpha).toBeCloseTo(1 - 6 * 0.01);
  });

  it('is marked for deletion when it leaves the screen', () => {
    const game = createTestGame();
    const particle = new Particle(game, 480, 800);
    particle.velocityX = 100;
    particle.velocityY = 0;

    particle.update(1000 / 60);
    expect(particle.markedForDeletion).toBe(false);

    particle.update(1000);
    expect(particle.markedForDeletion).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { createTestGame } from '../test/create-game';

describe('player movement', () => {
  it('accelerates up to full speed instead of starting at it', () => {
    const game = createTestGame();
    const { player } = game;
    game.keys = ['ArrowRight'];

    player.update(10);
    expect(player.speedX).toBeGreaterThan(0);
    expect(player.speedX).toBeLessThan(player.maxSpeed);

    for (let frame = 0; frame < 30; frame++) player.update(10);
    expect(player.speedX).toBe(player.maxSpeed);
  });

  it('slows down to a stop when the key is released', () => {
    const game = createTestGame();
    const { player } = game;
    game.keys = ['ArrowLeft'];
    for (let frame = 0; frame < 30; frame++) player.update(10);

    game.keys = [];
    player.update(10);
    expect(player.speedX).toBeLessThan(0);
    expect(player.speedX).toBeGreaterThan(-player.maxSpeed);

    for (let frame = 0; frame < 30; frame++) player.update(10);
    expect(player.speedX).toBe(0);
  });

  it('moves with the A, D, W and S keys too', () => {
    const game = createTestGame();
    const { player } = game;
    const { x, y } = player;

    game.keys = ['a', 'w'];
    for (let frame = 0; frame < 30; frame++) player.update(10);
    expect(player.x).toBeLessThan(x);
    expect(player.y).toBeLessThan(y);

    game.keys = ['d', 's'];
    for (let frame = 0; frame < 100; frame++) player.update(10);
    expect(player.x).toBeGreaterThan(x);
    expect(player.y).toBe(y); // Already at the bottom
  });

  it('stays in the lower half of the screen', () => {
    const game = createTestGame();
    const { player } = game;

    game.keys = ['ArrowUp', 'ArrowLeft'];
    for (let frame = 0; frame < 1000; frame++) player.update(10);

    expect(player.y).toBe(game.height / 2);
    expect(player.x).toBe(5);
    expect(player.speedX).toBe(0);
    expect(player.speedY).toBe(0);
  });

  it('shoots from where the ship is', () => {
    const game = createTestGame();
    const { player } = game;
    player.y = 1000;
    player.shootTimer = 1000;
    game.keys = [' '];

    player.update(1);

    expect(player.projectiles).toHaveLength(1);
    expect(player.projectiles[0].y).toBeCloseTo(1000, 0);
  });

  it('does not move or shoot while destroyed', () => {
    const game = createTestGame();
    const { player } = game;
    const { x } = player;
    player.isDestroyed = true;
    player.shootTimer = 1000;
    game.keys = ['ArrowRight', ' '];

    for (let frame = 0; frame < 30; frame++) player.update(10);

    expect(player.x).toBe(x);
    expect(player.projectiles).toHaveLength(0);
  });
});

describe('keyboard', () => {
  it('registers game keys, also with caps lock on', () => {
    const game = createTestGame();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'A' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    expect(game.keys).toEqual(['a', 'ArrowUp']);

    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'A' }));
    expect(game.keys).toEqual(['ArrowUp']);
  });

  it('pauses with Escape, and when the window loses focus', () => {
    const game = createTestGame();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(game.gameMode).toBe('PAUSED');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p' }));
    expect(game.gameMode).toBe('PLAYING');

    game.keys = ['ArrowLeft'];
    window.dispatchEvent(new Event('blur'));
    expect(game.gameMode).toBe('PAUSED');
    expect(game.keys).toEqual([]);
  });
});

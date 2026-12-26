import { describe, expect, it } from 'vitest';
import { HUD_BAR_HEIGHT } from '../constants';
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

  it('starts above the bar at the bottom of the screen, and can not fly into it', () => {
    const game = createTestGame();
    const { player } = game;
    const barTop = game.height - HUD_BAR_HEIGHT;

    expect(player.y + player.height).toBeLessThan(barTop);

    game.keys = ['ArrowDown'];
    for (let frame = 0; frame < 100; frame++) player.update(10);
    expect(player.y + player.height).toBeLessThan(barTop);

    player.steerBy(0, 500);
    for (let frame = 0; frame < 100; frame++) player.update(10);
    expect(player.y + player.height).toBeLessThan(barTop);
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

// A touch event with the fingers that jsdom can not create itself
function touchEvent(
  type: string,
  changed: Array<{ identifier: number; clientX: number; clientY: number }>,
  touches = changed
) {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
    changedTouches: changed,
    touches,
  });
}

describe('touch', () => {
  it('moves the ship as far as the finger moves, and shoots while it is down', () => {
    const game = createTestGame();
    const { player } = game;
    const { x, y } = player;

    document.dispatchEvent(
      touchEvent('touchstart', [{ identifier: 1, clientX: 500, clientY: 900 }])
    );
    expect(game.usesTouch).toBe(true);
    expect(game.keys).toEqual([' ']);

    document.dispatchEvent(
      touchEvent('touchmove', [{ identifier: 1, clientX: 440, clientY: 860 }])
    );
    for (let i = 0; i < 30; i++) player.update(10);

    expect(player.x).toBe(x - 60);
    expect(player.y).toBe(y - 40);
    expect(player.projectiles.length).toBeGreaterThan(0);

    document.dispatchEvent(
      touchEvent(
        'touchend',
        [{ identifier: 1, clientX: 440, clientY: 860 }],
        []
      )
    );
    player.update(10);
    expect(game.keys).toEqual([]);
    expect(player.dragTarget).toBeUndefined();
    expect(player.x).toBe(x - 60);
  });

  it('does not drag the ship past the edge, and turns back at once', () => {
    const game = createTestGame();
    const { player } = game;

    player.steerBy(5000, 5000);
    for (let i = 0; i < 100; i++) player.update(10);
    const { maxX, maxY } = player.limits;
    expect(player.x).toBe(maxX);
    expect(player.y).toBe(maxY);

    player.steerBy(-10, 0);
    player.update(10);
    expect(player.x).toBe(maxX - 10);
  });

  it('sets off a bomb with a second finger, and continues a paused game', () => {
    const game = createTestGame();
    const first = { identifier: 1, clientX: 100, clientY: 100 };
    const second = { identifier: 2, clientX: 300, clientY: 100 };

    game.pause();
    document.dispatchEvent(touchEvent('touchstart', [first]));
    expect(game.gameMode).toBe('PLAYING');

    const { bombs } = game;
    document.dispatchEvent(touchEvent('touchstart', [second], [first, second]));
    expect(game.bombs).toBe(bombs - 1);

    // Lifting the second finger does not stop the ship
    document.dispatchEvent(touchEvent('touchend', [second], [first]));
    expect(game.keys).toEqual([' ']);
    document.dispatchEvent(touchEvent('touchend', [first], []));
  });
});

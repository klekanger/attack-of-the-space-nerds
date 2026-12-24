import { afterEach, describe, expect, it, vi } from 'vitest';
import { COMBO_WINDOW, WEAPON_DURATION } from '../constants';
import { advance, createTestGame } from '../test/create-game';
import { GameMode } from '../types';
import {
  CoolNerd,
  Diver,
  EnemyBomb,
  Meteor,
  ScaryGeek,
  SmallMeteor,
  Sniper,
  type Enemy,
} from './enemy';
import { Game } from './game';
import { PowerUp } from './power-up';
import { LaserProjectile, PlayerProjectile } from './projectile';

afterEach(() => {
  vi.restoreAllMocks();
});

// Adds an enemy that stands still in the middle of the screen
function addStillEnemy<T extends Enemy>(game: Game, enemy: T): T {
  enemy.x = 400;
  enemy.y = 400;
  enemy.canShoot = false;
  enemy.move = () => undefined;
  game.enemyWave.push(enemy);
  return enemy;
}

function kill(game: Game, count: number) {
  for (let i = 0; i < count; i++) {
    game.killEnemy(addStillEnemy(game, new ScaryGeek(game)));
  }
}

function dropBombOnPlayer(game: Game) {
  game.enemyWave.push(
    new EnemyBomb(game, game.player.x, game.player.y, { x: 0, y: 0 })
  );
}

describe('combo', () => {
  it('raises the score multiplier for every third kill', () => {
    const game = createTestGame();
    expect(game.multiplier).toBe(1);

    kill(game, 2);
    expect(game.multiplier).toBe(1);

    kill(game, 1);
    expect(game.multiplier).toBe(2);

    game.addScore(5);
    expect(game.score).toBe(10);
  });

  it('never gets higher than 8', () => {
    const game = createTestGame();

    kill(game, 100);

    expect(game.multiplier).toBe(8);
  });

  it('ends when it takes too long between kills', () => {
    const game = createTestGame();
    game.enemyWaveCounter = 0;
    kill(game, 3);
    game.enemyWave = [];

    advance(game, COMBO_WINDOW - 300);
    expect(game.multiplier).toBe(2);

    advance(game, 600);
    expect(game.combo).toBe(0);
    expect(game.multiplier).toBe(1);
  });

  it('ends when the player loses a life', () => {
    const game = createTestGame();
    kill(game, 6);
    game.enemyWave = [];

    dropBombOnPlayer(game);
    advance(game, 100); // The game stands still for a moment after the kills

    expect(game.lives).toBe(2);
    expect(game.multiplier).toBe(1);
  });

  it('is not built by shooting bombs', () => {
    const game = createTestGame();

    for (let i = 0; i < 6; i++) game.killEnemy(new EnemyBomb(game, 100, 100));

    expect(game.combo).toBe(0);
  });
});

describe('high score', () => {
  it('is saved at game over, and is there in the next game', () => {
    const game = createTestGame();
    game.score = 1234;
    game.lives = 1;
    dropBombOnPlayer(game);

    game.update(1);

    expect(game.gameMode).toBe(GameMode.GAMEOVER);
    expect(game.highScore).toBe(1234);
    expect(game.isNewHighScore).toBe(true);

    const nextGame = new Game(document.createElement('canvas'), undefined);
    expect(nextGame.highScore).toBe(1234);
    expect(nextGame.isNewHighScore).toBe(false);
  });

  it('is not replaced by a lower score', () => {
    const game = createTestGame();
    game.highScore = 500;
    game.score = 100;
    game.lives = 1;
    dropBombOnPlayer(game);

    game.update(1);

    expect(game.highScore).toBe(500);
    expect(game.isNewHighScore).toBe(false);
  });
});

describe('power-ups', () => {
  function collect(game: Game, type: PowerUp['type']) {
    const { player } = game;
    game.powerUps.push(new PowerUp(game, type, player.x + 50, player.y + 30));
    game.enemyWaveCounter = 0;
    game.enemyWave = [new EnemyBomb(game, 0, 0, { x: 0, y: 0 })]; // Keeps the wave going
    game.update(1);
  }

  it('gives a spread shot that shoots three projectiles, for a limited time', () => {
    const game = createTestGame();
    const { player } = game;

    collect(game, 'spread');
    expect(game.powerUps).toHaveLength(0);
    expect(player.weapon).toBe('spread');

    player.shoot();
    expect(player.projectiles).toHaveLength(3);
    const startX = player.projectiles.map((projectile) => projectile.x);
    player.update(100);
    expect(player.projectiles[0].x).toBeLessThan(startX[0]);
    expect(player.projectiles[1].x).toBe(startX[1]);
    expect(player.projectiles[2].x).toBeGreaterThan(startX[2]);

    for (let time = 0; time < WEAPON_DURATION; time += 50) player.update(50);
    expect(player.weapon).toBe('single');
  });

  it('gives a laser that goes through several enemies', () => {
    const game = createTestGame();
    const first = addStillEnemy(game, new ScaryGeek(game));
    const second = addStillEnemy(game, new ScaryGeek(game));
    second.y = 250;

    collect(game, 'laser');
    game.enemyWave = [first, second];
    game.player.projectiles = [new LaserProjectile(game, 420, 450)];
    for (let frame = 0; frame < 20; frame++) game.update(10);

    expect(first.lives).toBe(2);
    expect(second.lives).toBe(2);
  });

  it('gives a shield that takes one hit', () => {
    const game = createTestGame();

    collect(game, 'shield');
    expect(game.player.hasShield).toBe(true);

    game.enemyWave = [];
    dropBombOnPlayer(game);
    game.update(1);
    expect(game.lives).toBe(3);
    expect(game.player.hasShield).toBe(false);
    expect(game.player.isInvincible).toBe(true);

    game.player.invincibleTimer = 0;
    dropBombOnPlayer(game);
    advance(game, 100);
    expect(game.lives).toBe(2);
  });

  it('gives bombs, but never more than three', () => {
    const game = createTestGame();
    expect(game.bombs).toBe(1);

    for (let i = 0; i < 5; i++) collect(game, 'bomb');

    expect(game.bombs).toBe(3);
  });

  it('is lost when the player loses a life', () => {
    const game = createTestGame();
    collect(game, 'laser');
    game.enemyWave = [];

    dropBombOnPlayer(game);
    game.update(1);
    advance(game, 2400);

    expect(game.player.weapon).toBe('single');
  });

  it('is sometimes left behind by an enemy, but never by a bomb', () => {
    const game = createTestGame();
    vi.spyOn(Math, 'random').mockReturnValue(0);

    game.killEnemy(new EnemyBomb(game, 100, 100));
    expect(game.powerUps).toHaveLength(0);

    game.killEnemy(addStillEnemy(game, new ScaryGeek(game)));
    expect(game.powerUps).toHaveLength(1);
    expect(game.powerUps[0].type).toBe('spread');

    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    game.killEnemy(addStillEnemy(game, new ScaryGeek(game)));
    expect(game.powerUps).toHaveLength(1);
  });

  it('disappears below the screen', () => {
    const game = createTestGame();
    const powerUp = new PowerUp(game, 'laser', 100, game.height - 10);

    powerUp.update(1000);

    expect(powerUp.markedForDeletion).toBe(true);
  });
});

describe('bomb', () => {
  it('removes what the enemies have shot, and damages the enemies on the screen', () => {
    const game = createTestGame();
    const weak = addStillEnemy(game, new ScaryGeek(game));
    const strong = addStillEnemy(game, new Meteor(game));
    const shot = new EnemyBomb(game, 100, 100);
    game.enemyWave.push(shot);

    game.useBomb();

    expect(game.bombs).toBe(0);
    expect(shot.markedForDeletion).toBe(true);
    expect(weak.markedForDeletion).toBe(true);
    expect(strong.markedForDeletion).toBe(false);
    expect(strong.lives).toBe(1);
    expect(game.score).toBeGreaterThan(0);
  });

  it('does nothing when the player has no bombs, or the game is paused', () => {
    const game = createTestGame();
    const enemy = addStillEnemy(game, new ScaryGeek(game));

    game.togglePause();
    game.useBomb();
    expect(game.bombs).toBe(1);

    game.togglePause();
    game.bombs = 0;
    game.useBomb();
    expect(enemy.lives).toBe(3);
  });

  it('is set off with the B key', () => {
    const game = createTestGame();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'b' }));

    expect(game.bombs).toBe(0);
  });
});

describe('new enemies', () => {
  it('lets a CoolNerd block shots with its shield, but not the laser', () => {
    const game = createTestGame();
    const enemy = addStillEnemy(game, new CoolNerd(game));
    enemy.shieldTimer = 0;
    expect(enemy.isShieldUp).toBe(true);

    game.player.projectiles = [new PlayerProjectile(game, 420, 450)];
    game.update(1);
    expect(enemy.lives).toBe(3);
    expect(game.player.projectiles[0].markedForDeletion).toBe(true);

    game.player.projectiles = [new LaserProjectile(game, 420, 450)];
    game.update(1);
    expect(enemy.lives).toBe(2);
  });

  it('turns the shield of a CoolNerd on and off', () => {
    const game = createTestGame();
    const enemy = new CoolNerd(game);
    enemy.shieldTimer = 0;

    enemy.update(2600);
    expect(enemy.isShieldUp).toBe(false);

    enemy.update(1500);
    expect(enemy.isShieldUp).toBe(true);
  });

  it('splits a Meteor into two small ones that do not split again', () => {
    const game = createTestGame();
    const meteor = addStillEnemy(game, new Meteor(game));

    game.killEnemy(meteor);

    const pieces = game.enemyWave.filter(
      (enemy) => enemy instanceof SmallMeteor
    );
    expect(pieces).toHaveLength(2);
    expect(pieces[0].velocityX).toBeLessThan(0);
    expect(pieces[1].velocityX).toBeGreaterThan(0);

    game.killEnemy(pieces[0]);
    expect(
      game.enemyWave.filter((enemy) => enemy instanceof SmallMeteor)
    ).toHaveLength(2);
  });

  it('makes a Diver fly in, aim and then dive towards the player', () => {
    const game = createTestGame();
    const diver = new Diver(game);
    diver.x = 100;
    diver.y = 0;
    diver.targetY = 200;

    for (let time = 0; time < 2000 && diver.phase === 'approach'; time += 10) {
      diver.update(10);
    }

    expect(diver.phase).toBe('aim');
    const aimY = diver.y;

    diver.update(300);
    expect(diver.y).toBe(aimY);

    diver.update(500);
    expect(diver.phase).toBe('dive');

    const distance = Math.abs(game.player.x - diver.x);
    diver.update(100);
    expect(diver.y).toBeGreaterThan(aimY + 50);
    expect(Math.abs(game.player.x - diver.x)).toBeLessThan(distance);
  });

  it('keeps a Sniper at the top of the screen, shooting towards the player', () => {
    const game = createTestGame();
    const sniper = new Sniper(game);
    sniper.x = 100;

    for (let time = 0; time < 10_000; time += 10) sniper.update(10);

    expect(sniper.y).toBeLessThan(400);
    expect(sniper.markedForDeletion).toBe(false);
    expect(sniper.x).toBeGreaterThanOrEqual(0);
    expect(sniper.x).toBeLessThanOrEqual(game.width - sniper.width);

    sniper.x = 100;
    game.player.x = 700;
    sniper.shoot();

    const shot = game.enemyWave.at(-1) as EnemyBomb;
    expect(shot.isBomb).toBe(true);
    expect(shot.velocityX).toBeGreaterThan(0);
    expect(shot.verticalSpeed).toBeGreaterThan(0);
  });
});

describe('enemy waves', () => {
  it('only has the first enemy types at level 1', () => {
    const game = createTestGame();

    for (let wave = 0; wave < 50; wave++) game.addEnemyWave();

    expect(
      game.enemyWave.some(
        (enemy) =>
          enemy instanceof Diver ||
          enemy instanceof CoolNerd ||
          enemy instanceof Sniper
      )
    ).toBe(false);
    expect(game.enemyWave.some((enemy) => enemy instanceof Meteor)).toBe(true);
  });

  it('has all enemy types at level 4, but never more than two Snipers in a wave', () => {
    const game = createTestGame();
    game.level = 4;
    const seen = new Set<string>();

    for (let wave = 0; wave < 100; wave++) {
      game.enemyWave = [];
      game.addEnemyWave();

      for (const enemy of game.enemyWave) seen.add(enemy.constructor.name);

      expect(
        game.enemyWave.filter((enemy) => enemy instanceof Sniper).length
      ).toBeLessThanOrEqual(2);
    }

    expect([...seen].toSorted()).toEqual([
      'BigEars',
      'CoolNerd',
      'Diver',
      'Meteor',
      'ScaryGeek',
      'Sniper',
    ]);
  });
});

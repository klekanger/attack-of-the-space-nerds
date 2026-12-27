import { describe, expect, it } from 'vitest';
import type { WorldDefinition } from '../levels/types';
import { loadSkill, saveSkill } from '../lib/skill-setting';
import { advance, createTestGame, holdWaves } from '../test/create-game';
import { GameMode } from '../types';
import { MegaGeek, ProfessorParadox, Sysadmin } from './boss';
import { Bug, EnemyBomb, Glitch, Mine, ScaryGeek, Turret } from './enemy';
import { type Game } from './game';
import { BOSS_WARNING_DURATION } from './level-runner';

// Two worlds with one short level each. The first ends with a boss.
const TWO_WORLDS: WorldDefinition[] = [
  {
    name: 'First world',
    background: 'geekBelt',
    scrollSpeed: 1,
    levels: [
      {
        name: 'One',
        difficulty: 1,
        waves: [[{ enemy: 'meteor', count: 3, formation: 'line' }]],
        boss: 'megaGeek',
      },
    ],
  },
  {
    name: 'Second world',
    background: 'nerdNebula',
    scrollSpeed: 1,
    levels: [
      {
        name: 'Two',
        difficulty: 2,
        waves: [[{ enemy: 'meteor', count: 1, formation: 'line' }]],
      },
    ],
  },
];

// Completes the first world, and waits until the upgrades are offered
function finishFirstWorld(game: Game) {
  game.levelRunner.skipWaves();
  game.enemyWave = [];
  advance(game, BOSS_WARNING_DURATION + 100);

  const boss = game.boss!;
  boss.attack = () => undefined;
  advance(game, 3000);
  game.damageEnemy(boss, boss.maxLives);
  advance(game, 400);
  expect(game.gameMode).toBe(GameMode.LEVELTRANSITION);
  advance(game, BOSS_WARNING_DURATION + 100);
}

function bombs(game: Game) {
  return game.enemyWave.filter((enemy) => enemy.isBomb);
}

describe('difficulty', () => {
  it('sends in more enemies at a higher difficulty', () => {
    const game = createTestGame(TWO_WORLDS);
    const [wave] = game.levelRunner.current.level.waves;

    expect(game.levelRunner.planWave(wave)).toHaveLength(3);

    game.skill = 'normal';
    expect(game.levelRunner.planWave(wave)).toHaveLength(4);

    game.skill = 'hard';
    expect(game.levelRunner.planWave(wave)).toHaveLength(5);
  });

  it('makes the enemies faster at a higher difficulty', () => {
    const distances = (['easy', 'hard'] as const).map((skill) => {
      const game = createTestGame();
      holdWaves(game);
      game.skill = skill;
      const bomb = new EnemyBomb(game, 100, 100, { x: 0, y: 0.1 });
      game.enemyWave.push(bomb);

      advance(game, 1000);
      return bomb.y - 100;
    });

    expect(distances[0]).toBeCloseTo(100);
    expect(distances[1]).toBeCloseTo(140);
  });

  it('gives a boss more lives and the player more points at a higher difficulty', () => {
    const game = createTestGame();
    game.skill = 'hard';

    expect(new MegaGeek(game).maxLives).toBe(96);

    game.addScore(10);
    expect(game.score).toBe(30);
  });

  it('remembers the difficulty that was chosen', () => {
    expect(loadSkill()).toBe('normal');

    saveSkill('hard');
    expect(loadSkill()).toBe('hard');
  });
});

describe('upgrades', () => {
  it('offers three different upgrades when a world is completed', () => {
    const game = createTestGame(TWO_WORLDS);

    finishFirstWorld(game);

    expect(game.gameMode).toBe(GameMode.UPGRADE);
    expect(game.level).toBe(1);
    expect(new Set(game.upgradeChoices).size).toBe(3);
  });

  it('starts the next world when an upgrade is chosen', () => {
    const game = createTestGame(TWO_WORLDS);
    finishFirstWorld(game);
    const [first] = game.upgradeChoices;

    game.chooseUpgrade(0);

    expect(game.upgrades[first]).toBe(1);
    expect(game.upgradeChoices).toHaveLength(0);
    expect(game.level).toBe(2);
    expect(game.gameMode).toBe(GameMode.LEVELTRANSITION);

    advance(game, 2100);
    expect(game.gameMode).toBe(GameMode.PLAYING);
  });

  it('chooses the card that is clicked, and ignores clicks outside the cards', () => {
    const game = createTestGame(TWO_WORLDS);
    finishFirstWorld(game);
    const [, second] = game.upgradeChoices;

    game.chooseUpgradeAt(480, 100);
    expect(game.gameMode).toBe(GameMode.UPGRADE);

    game.chooseUpgradeAt(480, 600);
    expect(game.upgrades[second]).toBe(1);
  });

  it('does not offer upgrades between the levels of a world, or during play', () => {
    const game = createTestGame();
    game.levelRunner.skipWaves();
    game.update(1);

    expect(game.level).toBe(2);
    expect(game.upgradeChoices).toHaveLength(0);

    game.chooseUpgrade(0);
    expect(game.level).toBe(2);
  });

  it('gives a life or a bomb right away', () => {
    const game = createTestGame(TWO_WORLDS);
    finishFirstWorld(game);
    game.upgradeChoices = ['extraLife', 'bombBay'];

    game.chooseUpgrade(0);
    expect(game.lives).toBe(4);

    game.gameMode = GameMode.UPGRADE;
    game.upgradeChoices = ['extraLife', 'bombBay'];
    game.chooseUpgrade(1);
    expect(game.bombs).toBe(2);
    expect(game.maxBombs).toBe(4);
  });

  it('changes how the ship shoots and flies', () => {
    const game = createTestGame();
    holdWaves(game);
    const { player } = game;
    const { fireRate } = player;

    game.upgrades.rapidFire = 2;
    expect(player.fireRate).toBeCloseTo(fireRate * 1.4);

    game.upgrades.twinShot = 1;
    player.shoot();
    expect(player.projectiles).toHaveLength(2);

    game.upgrades.overclock = 1;
    player.setWeapon('laser');
    expect(player.weaponTimer).toBe(15_000);

    game.upgrades.thrusters = 2;
    game.keys = ['ArrowLeft'];
    advance(game, 400);
    expect(player.speedX).toBeCloseTo(-0.65);
  });

  it('gives a new shield on every level with the shield upgrade', () => {
    const game = createTestGame();
    game.upgrades.shieldGenerator = 1;

    game.startLevel(2);

    expect(game.player.hasShield).toBe(true);
  });

  it('takes the upgrades away when a new game starts', () => {
    const game = createTestGame();
    game.upgrades.rapidFire = 3;

    game.initGame(true);

    expect(game.upgrades.rapidFire).toBe(0);
  });
});

describe('the enemies of the last two worlds', () => {
  it('lets a turret stop near the top and shoot a ring of bombs', () => {
    const game = createTestGame();
    holdWaves(game);
    const turret = new Turret(game);
    turret.placeAt(400, -turret.height);
    turret.shootTimer = 60_000;
    game.enemyWave.push(turret);

    advance(game, 5000);
    expect(turret.y).toBeGreaterThan(150);
    expect(turret.y).toBeLessThan(450);

    turret.shoot();
    expect(bombs(game)).toHaveLength(6);
  });

  it('lets a mine blow up in a ring of bombs when it is shot', () => {
    const game = createTestGame();
    holdWaves(game);
    const mine = new Mine(game);
    mine.placeAt(400, 300);
    game.enemyWave.push(mine);

    game.damageEnemy(mine, mine.lives);

    expect(bombs(game)).toHaveLength(8);
  });

  it('lets a glitch shoot and jump to another place', () => {
    const game = createTestGame();
    holdWaves(game);
    const glitch = new Glitch(game);
    glitch.placeAt(400, glitch.targetY);
    game.enemyWave.push(glitch);
    game.player.invincibleTimer = 60_000;

    advance(game, 2500);

    expect(glitch.x).not.toBe(400);
    expect(glitch.y).toBeLessThan(game.height / 2);
    expect(bombs(game).length).toBeGreaterThanOrEqual(1);
  });

  it('keeps a bug on the screen while it zigzags', () => {
    const game = createTestGame();
    holdWaves(game);
    const bug = new Bug(game);
    bug.placeAt(10, 0);
    game.enemyWave.push(bug);

    for (let i = 0; i < 200; i++) {
      game.update(10);
      expect(bug.x).toBeGreaterThanOrEqual(0);
      expect(bug.x).toBeLessThanOrEqual(game.width - bug.width);
    }
  });

  it('lets the Sysadmin send out a swarm of bugs', () => {
    const game = createTestGame();
    holdWaves(game);
    const boss = new Sysadmin(game);
    game.enemyWave.push(boss);
    game.player.invincibleTimer = 60_000;

    advance(game, 8000);

    expect(game.enemyWave.some((enemy) => enemy instanceof Bug)).toBe(true);
    expect(game.enemyWave.some((enemy) => enemy instanceof ScaryGeek)).toBe(
      false
    );
  });

  it('lets Professor Paradox jump, but never down to where the player flies', () => {
    const game = createTestGame();
    holdWaves(game);
    const boss = new ProfessorParadox(game);
    game.enemyWave.push(boss);
    game.player.invincibleTimer = 60_000;
    advance(game, 3000);
    const { x } = boss;

    for (let i = 0; i < 1000; i++) {
      game.update(10);
      expect(boss.y + boss.height).toBeLessThan(game.height / 2);
    }

    expect(boss.x).not.toBe(x);
  });
});

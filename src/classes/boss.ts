import { sprites, type Sprite } from '../lib/assets';
import { approach, clamp, randomBetween } from '../lib/util';
import type { IBoss, IGame, IProjectile } from '../types';
import {
  BOMB_WIDTH,
  Bug,
  Diver,
  drawShieldBubble,
  Enemy,
  EnemyBomb,
  Glitch,
  Mine,
  ScaryGeek,
  Sniper,
  Turret,
} from './enemy';

const ENTER_SPEED = 0.2;
const BOMB_SPEED = 0.38;
const HIT_SCORE = 5;
const WALL_SPACING = 80;

type BossOptions = {
  name: string;
  taunt?: string;
  lives: number;
  sprite: Sprite;
  homeY: number;
};

// **************************************
// Main boss class that all bosses are based on.
// A boss flies in from the top, and gets new attacks when it has lost
// a third and two thirds of its lives (phase 2 and 3).
// **************************************
export abstract class Boss extends Enemy implements IBoss {
  name: string;
  taunt: string | undefined;
  lives: number;
  maxLives: number;
  phase: number;
  isEntering: boolean;
  homeY: number;
  // Milliseconds since the boss was in place and started to fight
  time: number;
  #timers: Record<string, number>;

  constructor(game: IGame, options: BossOptions) {
    super(game);
    this.name = options.name;
    this.taunt = options.taunt;
    // A boss has more lives at a higher difficulty
    this.lives = Math.round(options.lives * this.game.rules.bossLives);
    this.maxLives = this.lives;
    this.setSprite(options.sprite);
    this.homeY = options.homeY;
    this.x = (this.game.width - this.width) / 2;
    this.y = -this.height;
    this.phase = 1;
    this.isEntering = true;
    this.time = 0;
    this.isBoss = true;
    this.dropsPowerUp = false;
    this.canShoot = false; // A boss has its own attacks, in the attack method
    this.killFreeze = 200;
    this.killScore = 500;
    this.#timers = {};
  }

  get hitScore(): number {
    return HIT_SCORE;
  }

  get centerX(): number {
    return this.x + this.width / 2;
  }

  move(delta: number) {
    if (this.isEntering) {
      this.y += ENTER_SPEED * delta;

      if (this.y >= this.homeY) {
        this.y = this.homeY;
        this.isEntering = false;
      }

      return;
    }

    const phase = 4 - Math.ceil((3 * Math.max(this.lives, 1)) / this.maxLives);
    if (phase > this.phase) {
      this.phase = phase;
      this.onPhaseChange();
    }

    this.time += delta;
    this.movePattern(delta);

    // The boss holds its fire while the player is gone
    if (!this.game.player.isDestroyed) this.attack(delta);
  }

  // How the boss moves when it is in place
  abstract movePattern(delta: number): void;

  // The attacks of the boss. Runs on every frame while the player is alive.
  abstract attack(delta: number): void;

  // The boss is rocked by an explosion and leaves a power-up when it reaches a new phase
  onPhaseChange() {
    this.game.createExplosion(this, 2);
    this.game.shakeScreen(14, 400);
    this.game.freeze(80);
    this.game.dropPowerUp(this.centerX, this.y + this.height);
  }

  // A boss goes down with many explosions, and takes its helpers and shots with it
  onDestroyed() {
    for (const enemy of this.game.enemyWave) {
      if (enemy === this) continue;

      enemy.markedForDeletion = true;
      this.game.createSparks(
        enemy.x + enemy.width / 2,
        enemy.y + enemy.height / 2,
        8,
        0.4
      );
    }

    for (let i = 0; i < 6; i++) {
      this.game.createExplosion(
        {
          x: randomBetween(this.x, this.x + this.width),
          y: randomBetween(this.y, this.y + this.height),
          width: 0,
          height: 0,
        },
        randomBetween(1.5, 3)
      );
    }

    this.game.shakeScreen(26, 900);
  }

  // A boss can not be damaged while it flies in
  get invulnerable(): boolean {
    return this.isEntering;
  }

  /**
   * Returns true once every `interval` milliseconds. Use it to time attacks.
   *
   * @param name { string } - A name for the timer
   * @param interval { number } - Milliseconds between each time it returns true
   * @param delta { number } - Time since last frame
   */
  protected every(name: string, interval: number, delta: number): boolean {
    const remaining = (this.#timers[name] ?? interval) - delta;

    if (remaining <= 0) {
      this.#timers[name] = interval;
      return true;
    }

    this.#timers[name] = remaining;
    return false;
  }

  // Shoots a bomb from the lower middle of the boss, in the direction of an angle (0 is to the right, half of pi is down)
  protected fire(angle: number, speed = BOMB_SPEED) {
    this.game.enemyWave.push(
      new EnemyBomb(
        this.game,
        this.centerX - BOMB_WIDTH / 2,
        this.y + this.height * 0.7,
        { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed }
      )
    );
  }

  /**
   * Shoots a fan of bombs, with the middle one aimed at the player.
   *
   * @param count { number } - The number of bombs
   * @param spread { number } - The angle between two bombs, in radians
   */
  protected fireAtPlayer(count: number, spread: number) {
    const { player } = this.game;
    const angle = Math.atan2(
      Math.max(player.y - (this.y + this.height * 0.7), 1),
      player.x + player.width / 2 - this.centerX
    );

    for (let i = 0; i < count; i++) {
      this.fire(angle + (i - (count - 1) / 2) * spread);
    }
  }

  // Shoots bombs in all directions
  protected fireRing(count: number, startAngle: number) {
    for (let i = 0; i < count; i++) {
      this.fire(startAngle + (i / count) * 2 * Math.PI, BOMB_SPEED * 0.8);
    }
  }

  /**
   * Drops a row of bombs across the whole screen, with one gap to fly through.
   *
   * @param gapWidth { number } - The width of the gap, in pixels
   */
  protected fireWall(gapWidth: number) {
    const gapStart = randomBetween(40, this.game.width - gapWidth - 40);

    for (let x = 0; x < this.game.width; x += WALL_SPACING) {
      if (x + BOMB_WIDTH > gapStart && x < gapStart + gapWidth) continue;

      this.game.enemyWave.push(
        new EnemyBomb(this.game, x, -BOMB_WIDTH, { x: 0, y: BOMB_SPEED * 0.7 })
      );
    }
  }

  // The number of helpers (enemies that are not bombs) the boss has on the screen
  protected get helperCount(): number {
    return this.game.enemyWave.filter((enemy) => !enemy.isBomb && !enemy.isBoss)
      .length;
  }
}

// **************************************
// Mega Geek - the boss of the first world.
// Sways from side to side and shoots fans of bombs. Calls for help in phase 2,
// and charges down the screen in phase 3.
// **************************************
const CHARGE_WINDUP = 700;

export class MegaGeek extends Boss {
  chargeState: 'none' | 'windup' | 'down' | 'up';
  chargeTimer: number;
  // Where the boss is in its sway from side to side, in radians
  sway: number;

  constructor(game: IGame) {
    super(game, {
      name: 'Mega Geek',
      taunt: 'Well, actually...',
      lives: 60,
      sprite: sprites.megaGeek,
      homeY: 190,
    });
    this.chargeState = 'none';
    this.chargeTimer = 0;
    this.sway = 0;
  }

  movePattern(delta: number) {
    const maxX = this.game.width - this.width;

    if (this.chargeState === 'none') {
      this.sway += delta / (1500 - this.phase * 200);
      this.x = maxX / 2 + Math.sin(this.sway) * (maxX / 2);
      return;
    }

    if (this.chargeState === 'windup') {
      // Glows as a warning before it charges
      this.hitFlashTimer = 50;
      this.chargeTimer -= delta;
      if (this.chargeTimer <= 0) this.chargeState = 'down';
    } else if (this.chargeState === 'down') {
      this.y += 1.1 * delta;
      if (this.y >= this.game.height * 0.62) this.chargeState = 'up';
    } else {
      this.y = approach(this.y, this.homeY, 0.35 * delta);
      if (this.y === this.homeY) {
        this.chargeState = 'none';
        // Continue the sway from where the boss is now
        this.sway = Math.asin(clamp(this.x / (maxX / 2) - 1, -1, 1));
      }
    }
  }

  attack(delta: number) {
    if (this.chargeState !== 'none') return;

    if (this.every('fan', this.phase === 1 ? 1800 : 1500, delta)) {
      if (this.phase === 3) this.fireAtPlayer(5, 0.2);
      else this.fireAtPlayer(3, 0.22);
    }

    if (
      this.phase === 2 &&
      this.every('help', 7000, delta) &&
      this.helperCount < 3
    ) {
      this.game.enemyWave.push(
        new ScaryGeek(this.game),
        new ScaryGeek(this.game)
      );
    }

    if (this.phase === 3 && this.every('charge', 5000, delta)) {
      this.chargeState = 'windup';
      this.chargeTimer = CHARGE_WINDUP;
    }
  }
}

// **************************************
// Lord Big Ears - the boss of the second world.
// Flies in a figure of eight and shoots rings of bombs. Adds a rotating stream
// of bombs in phase 2, and calls for divers in phase 3.
// **************************************
export class LordBigEars extends Boss {
  spiralAngle: number;
  ringOffset: number;

  constructor(game: IGame) {
    super(game, {
      name: 'Lord Big Ears',
      taunt: 'I heard that.',
      lives: 90,
      sprite: sprites.lordBigEars,
      homeY: 170,
    });
    this.spiralAngle = 0;
    this.ringOffset = 0;
  }

  movePattern() {
    const maxX = this.game.width - this.width;

    this.x = maxX / 2 + Math.sin(this.time / 1600) * (maxX / 2);
    this.y = this.homeY + Math.sin(this.time / 800) * 70;
  }

  attack(delta: number) {
    if (this.every('ring', 3000 - this.phase * 250, delta)) {
      this.fireRing(8 + this.phase * 2, this.ringOffset);
      this.ringOffset += 0.3;
    }

    // A stream of bombs that sweeps from side to side below the boss
    if (this.phase >= 2 && this.every('spiral', 260, delta)) {
      this.spiralAngle += 0.35;
      this.fire(Math.PI / 2 + Math.sin(this.spiralAngle) * 1.1);
    }

    if (
      this.phase === 3 &&
      this.every('help', 6000, delta) &&
      this.helperCount < 3
    ) {
      this.game.enemyWave.push(new Diver(this.game), new Diver(this.game));
    }
  }
}

// **************************************
// Captain Cool - the boss of the third world.
// Has a shield that goes on and off, and only the laser gets through it.
// Dashes from side to side, drops walls of bombs from phase 2, and calls for snipers in phase 3.
// **************************************
const BOSS_SHIELD_ON_TIME = 3000;

export class CaptainCool extends Boss {
  shieldTimer: number;
  targetX: number;

  constructor(game: IGame) {
    super(game, {
      name: 'Captain Cool',
      taunt: 'Stay cool, rookie.',
      lives: 120,
      sprite: sprites.captainCool,
      homeY: 190,
    });
    this.shieldTimer = 0;
    this.targetX = this.x;
  }

  // The shield is off for a shorter time in the last phase
  get shieldOffTime(): number {
    return this.phase === 3 ? 2000 : 2800;
  }

  get isShieldUp(): boolean {
    return !this.isEntering && this.shieldTimer < BOSS_SHIELD_ON_TIME;
  }

  movePattern(delta: number) {
    this.shieldTimer =
      (this.shieldTimer + delta) % (BOSS_SHIELD_ON_TIME + this.shieldOffTime);

    if (this.x === this.targetX) {
      if (this.every('dash', 1800 - this.phase * 200, delta)) {
        this.targetX = randomBetween(0, this.game.width - this.width);
      }
    } else {
      this.x = approach(this.x, this.targetX, 0.6 * delta);
    }
  }

  attack(delta: number) {
    if (this.every('fan', 1700 - this.phase * 100, delta)) {
      this.fireAtPlayer(this.phase === 3 ? 5 : 3, 0.2);
    }

    if (this.phase >= 2 && this.every('wall', 4600 - this.phase * 500, delta)) {
      this.fireWall(280);
    }

    if (
      this.phase === 3 &&
      this.every('help', 8000, delta) &&
      this.helperCount < 2
    ) {
      this.game.enemyWave.push(new Sniper(this.game));
    }
  }

  blocks(projectile: IProjectile): boolean {
    return (
      super.blocks(projectile) || (this.isShieldUp && !projectile.piercing)
    );
  }

  draw(context: CanvasRenderingContext2D) {
    super.draw(context);

    if (this.isShieldUp) {
      drawShieldBubble(
        context,
        this,
        BOSS_SHIELD_ON_TIME - this.shieldTimer,
        sprites.bossShield
      );
    }
  }
}

// **************************************
// The Sysadmin - the boss of the fourth world.
// Sways slowly and shoots rings of bombs, while swarms of bugs crawl out of it.
// Aims at the player from phase 2, and drops walls of bombs and sets up a turret in phase 3.
// **************************************
const BUG_SWARM = 4;

export class Sysadmin extends Boss {
  ringOffset: number;

  constructor(game: IGame) {
    super(game, {
      name: 'The Sysadmin',
      taunt: 'Permission denied.',
      lives: 150,
      sprite: sprites.sysadmin,
      homeY: 180,
    });
    this.ringOffset = 0;
  }

  movePattern() {
    const maxX = this.game.width - this.width;

    this.x = maxX / 2 + Math.sin(this.time / 2200) * (maxX / 2) * 0.7;
  }

  attack(delta: number) {
    if (this.every('ring', 2800 - this.phase * 200, delta)) {
      this.fireRing(10 + this.phase * 2, this.ringOffset);
      this.ringOffset += 0.26;
    }

    if (
      this.every('bugs', 5500 - this.phase * 500, delta) &&
      this.helperCount < 8
    ) {
      for (let i = 0; i < BUG_SWARM; i++) {
        const bug = new Bug(this.game);
        bug.placeAt(
          this.centerX + (i - (BUG_SWARM - 1) / 2) * 90 - bug.width / 2,
          this.y + this.height * 0.6
        );
        this.game.enemyWave.push(bug);
      }
    }

    if (this.phase >= 2 && this.every('fan', 1900, delta)) {
      this.fireAtPlayer(3, 0.2);
    }

    if (this.phase === 3 && this.every('wall', 4600, delta)) {
      this.fireWall(280);
    }

    if (
      this.phase === 3 &&
      this.every('turret', 9000, delta) &&
      this.game.enemyWave.every((enemy) => !(enemy instanceof Turret))
    ) {
      this.game.enemyWave.push(new Turret(this.game));
    }
  }
}

// **************************************
// Professor Paradox - the last boss.
// Jumps from place to place, and leaves a ring of bombs where it lands. Shoots fans at the player.
// Lays mines from phase 2, and calls for glitches and drops walls of bombs in phase 3.
// **************************************
const JUMP_WARNING = 350;

export class ProfessorParadox extends Boss {
  jumpTimer: number;

  constructor(game: IGame) {
    super(game, {
      name: 'Professor Paradox',
      taunt: 'I already won.',
      lives: 180,
      sprite: sprites.professorParadox,
      homeY: 190,
    });
    this.jumpTimer = this.jumpInterval;
  }

  get jumpInterval(): number {
    return 3600 - this.phase * 500;
  }

  movePattern(delta: number) {
    this.jumpTimer -= delta;

    // Glows just before it jumps, as a warning
    if (this.jumpTimer <= JUMP_WARNING) this.hitFlashTimer = 50;
    if (this.jumpTimer <= 0) this.jump();
  }

  // Disappears, and appears somewhere else in the upper part of the screen
  jump() {
    this.game.createSparks(this.centerX, this.y + this.height / 2, 30, 0.7);
    this.x = randomBetween(0, this.game.width - this.width);
    this.y = randomBetween(130, 420);
    this.game.createSparks(this.centerX, this.y + this.height / 2, 30, 0.7);
    this.jumpTimer = this.jumpInterval;

    if (!this.game.player.isDestroyed) {
      this.fireRing(8 + this.phase * 2, randomBetween(0, 2 * Math.PI));
    }
  }

  attack(delta: number) {
    if (this.every('fan', 1700 - this.phase * 100, delta)) {
      this.fireAtPlayer(this.phase === 3 ? 5 : 3, 0.2);
    }

    if (
      this.phase >= 2 &&
      this.every('mines', 6500, delta) &&
      this.helperCount < 4
    ) {
      this.game.enemyWave.push(new Mine(this.game), new Mine(this.game));
    }

    if (this.phase === 3 && this.every('wall', 5200, delta)) {
      this.fireWall(300);
    }

    if (
      this.phase === 3 &&
      this.every('help', 8000, delta) &&
      this.helperCount < 4
    ) {
      this.game.enemyWave.push(new Glitch(this.game));
    }
  }
}

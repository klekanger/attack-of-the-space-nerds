import { images } from '../lib/assets';
import {
  calculateSineWave,
  chaseMovement,
  sineWavePhaseAt,
  velocityTowards,
} from '../lib/movements';
import {
  approach,
  makeRandomPositiveOrNegative,
  randomBetween,
} from '../lib/util';
import type { IEnemy, IGame, IProjectile, IRect } from '../types';
import { Explosion1, Hit } from './sfx';

// Milliseconds between each sprite animation frame
const ANIMATION_INTERVAL = 1000 / 12;
// The hitbox for crashing into the player is smaller than the enemy image
const HITBOX_INSET = 0.15;
// Enemies this far outside the left or right edge are removed
const OFFSCREEN_MARGIN = 200;
// The size of the bombs that the enemies shoot
export const BOMB_WIDTH = 56;
export const BOMB_HEIGHT = 54;

/**
 * Draws a glowing shield around an enemy. It blinks just before it goes off.
 *
 * @param context { CanvasRenderingContext2D } - canvas context
 * @param enemy { IRect } - The enemy that has the shield
 * @param timeLeft { number } - Milliseconds until the shield goes off
 */
export function drawShieldBubble(
  context: CanvasRenderingContext2D,
  enemy: IRect,
  timeLeft: number
) {
  if (timeLeft < 500 && Math.floor(timeLeft / 80) % 2 === 0) return;

  context.save();
  context.globalCompositeOperation = 'lighter';
  context.strokeStyle = 'rgb(90 200 255 / 80%)';
  context.fillStyle = 'rgb(90 200 255 / 15%)';
  context.lineWidth = Math.max(enemy.width / 17, 4);
  context.beginPath();
  context.ellipse(
    enemy.x + enemy.width / 2,
    enemy.y + enemy.height / 2,
    enemy.width * 0.8,
    enemy.height * 0.65,
    0,
    0,
    2 * Math.PI
  );
  context.fill();
  context.stroke();
  context.restore();
}

// **************************************
// Main enemy class that all enemies
// are based on
// **************************************
export class Enemy implements IEnemy {
  markedForDeletion: boolean;
  image!: HTMLImageElement;
  x: number;
  xStart: number;
  y: number;
  width: number;
  height: number;
  frame!: number;
  maxFrame!: number;
  speed!: number;
  verticalSpeed!: number;
  multisprite!: boolean;
  lives!: number;
  sfxHit: Hit;
  sfxExplosion: Explosion1;
  canShoot: boolean;
  shootTimer: number;
  shootInterval: number;
  animationTimer: number;
  animationInterval: number;
  hitFlashTimer: number;
  killFreeze: number;
  isBomb: boolean;
  isBoss: boolean;
  killScore: number;
  dropsPowerUp: boolean;

  constructor(protected readonly game: IGame) {
    this.width = 98;
    this.height = 50;
    this.x = randomBetween(0, this.game.width * 0.8);
    this.xStart = this.x;
    this.y = randomBetween(-200, -this.height);
    this.multisprite = false;
    this.markedForDeletion = false;
    this.sfxHit = new Hit();
    this.sfxExplosion = new Explosion1();
    this.canShoot = true;
    this.shootTimer = randomBetween(1000, 5000);
    this.shootInterval = this.shootTimer;
    this.animationTimer = 0;
    this.animationInterval = ANIMATION_INTERVAL;
    this.hitFlashTimer = 0; // The enemy is drawn brighter while this is above 0
    this.killFreeze = 0; // Milliseconds the game freezes when this enemy is killed
    this.isBomb = false; // Bombs are what the enemies shoot
    this.isBoss = false;
    this.killScore = 0; // Extra points for killing the enemy
    this.dropsPowerUp = true; // If the enemy can leave a power-up behind when it is killed
  }

  /**
   * Enemy update method.
   * Logic that runs on every frame.
   *
   * @param delta { number } - Time since last frame
   */
  update(delta: number) {
    this.move(delta);

    if (this.hitFlashTimer > 0) this.hitFlashTimer -= delta;

    // Reached bottom of screen, or far out to the side: mark for deletion
    if (
      this.y > this.game.height ||
      this.x < -OFFSCREEN_MARGIN ||
      this.x > this.game.width + OFFSCREEN_MARGIN
    ) {
      this.markedForDeletion = true;
    }

    // Increase frame to animate the enemies
    this.animationTimer += delta;
    if (this.animationTimer >= this.animationInterval) {
      this.frame = (this.frame + 1) % this.maxFrame;
      this.animationTimer -= this.animationInterval; // Keep the remainder, so that the speed is the same on all screen refresh rates
    }
  }

  /**
   * Moves the enemy. The base enemy falls straight down.
   * Override this in a subclass to give an enemy type its own movement.
   *
   * @param delta { number } - Time since last frame
   */
  move(delta: number) {
    this.y += this.verticalSpeed * delta;
  }

  /**
   * Places the enemy above the screen, where a level wants it to fly in.
   *
   * @param x { number } - The left edge of the enemy
   * @param y { number } - The top edge of the enemy
   */
  placeAt(x: number, y: number) {
    this.x = x;
    this.xStart = x;
    this.y = y;
  }

  /**
   * Enemy draw method.
   * Draws the enemy on the canvas.
   *
   * @param context { CanvasRenderingContext2D } - canvas context
   */
  draw(context: CanvasRenderingContext2D) {
    this.drawImage(context);

    // Flash when hit: drawing the image again on top of itself makes it brighter
    if (this.hitFlashTimer > 0) {
      context.save();
      context.globalCompositeOperation = 'lighter';
      this.drawImage(context);
      this.drawImage(context);
      context.restore();
    }
  }

  drawImage(context: CanvasRenderingContext2D) {
    if (this.multisprite)
      context.drawImage(
        this.image,
        this.frame * this.width,
        0,
        this.width,
        this.height,
        this.x,
        this.y,
        this.width,
        this.height
      );
    else context.drawImage(this.image, this.x, this.y);
  }

  /**
   * The part of the enemy that destroys the player when touched
   */
  get hitbox(): IRect {
    return {
      x: this.x + this.width * HITBOX_INSET,
      y: this.y + this.height * HITBOX_INSET,
      width: this.width * (1 - 2 * HITBOX_INSET),
      height: this.height * (1 - 2 * HITBOX_INSET),
    };
  }

  /**
   * Nothing damages the enemy while this is true.
   */
  get invulnerable(): boolean {
    return false;
  }

  /**
   * The points for each hit on the enemy: as many as it has lives left.
   */
  get hitScore(): number {
    return this.lives;
  }

  /**
   * Makes the enemy shoot. The base enemy drops a bomb straight down.
   */
  shoot() {
    this.game.enemyShoot(this);
  }

  /**
   * Whether the enemy stops a projectile without being damaged by it.
   */
  blocks(_projectile: IProjectile): boolean {
    return this.invulnerable;
  }

  /**
   * Runs when the enemy is killed by the player. Does nothing for the base enemy.
   */
  onDestroyed() {
    // Override in a subclass
  }

  playHitSound() {
    if (this.game.audioEnabled) this.sfxHit.play();
  }

  playExplosionSound() {
    if (this.game.audioEnabled) this.sfxExplosion.play();
  }
}

// **************************************
// Enemy - ScaryGeek
// **************************************
export class ScaryGeek extends Enemy {
  lives: number;
  image: HTMLImageElement;
  direction: number;

  constructor(game: IGame) {
    super(game);
    this.speed = randomBetween(0.05, 0.1);
    this.verticalSpeed = randomBetween(0.02, 0.1) + this.game.difficulty / 20;
    this.width = 68;
    this.height = 100;
    this.maxFrame = 23;
    this.frame = Math.floor(Math.random() * this.maxFrame);
    this.multisprite = true;
    this.image = images.scaryGeek;
    this.lives = 3;
    this.killFreeze = 40;
    this.direction = makeRandomPositiveOrNegative(1);
  }

  // Chases the player while swaying from side to side
  move(delta: number) {
    const { x, y } = chaseMovement({
      playerX: this.game.player.x,
      playerY: this.game.player.y,
      enemyX: this.x,
      enemyY: this.y,
      speed: 2,
      delta: delta / 10,
      xMultiply: 1 + this.game.difficulty + this.game.gameSpeed,
      yMultiply: 0.5 + this.game.difficulty / 10 + this.game.gameSpeed,
      direction: this.direction,
    });
    this.x = x;
    this.y = y;
  }
}

// **************************************
// Enemy2 - BigEars
// **************************************
// The sine wave of BigEars is this much narrower than the screen
const WAVE_MARGIN = 100;

export class BigEars extends Enemy {
  lives: number;
  image: HTMLImageElement;
  // Where in its sine wave the enemy starts, in radians
  phase: number;

  constructor(game: IGame) {
    super(game);
    this.phase = randomBetween(0, 2 * Math.PI);
    this.speed = randomBetween(0.05, 0.1);
    this.verticalSpeed = randomBetween(0.02, 0.1) + this.game.difficulty / 100;
    this.width = 68;
    this.height = 120;
    this.maxFrame = 23;
    this.frame = Math.floor(Math.random() * this.maxFrame);
    this.multisprite = true;
    this.image = images.bigEars;
    this.lives = 2;
    this.killFreeze = 30;
    this.canShoot = false;
  }

  // Falls down the screen in a wide sine wave
  move(delta: number) {
    this.y += (this.verticalSpeed + this.game.gameSpeed) * delta;
    this.followWave();
  }

  // Sets x to where the sine wave is at the current y
  followWave() {
    this.x = calculateSineWave({
      yPosition: this.y,
      phase: this.phase,
      viewportWidth: this.game.width - WAVE_MARGIN,
    });
  }

  // The wave is shifted so that it passes x when the enemy comes into view.
  // Enemies that are placed behind each other then follow the same path.
  placeAt(x: number, y: number) {
    this.y = y;
    this.phase = sineWavePhaseAt({
      x,
      yPosition: -this.height,
      viewportWidth: this.game.width - WAVE_MARGIN,
    });
    this.followWave();
  }
}

// **************************************
// Enemy Bombs
// **************************************
export class EnemyBomb extends Enemy {
  lives: number;
  image: HTMLImageElement;
  velocityX: number;

  /**
   * Creates a bomb that falls straight down, or flies in a given direction.
   *
   * @param game { IGame } - The game
   * @param enemyX { number } - Where the bomb starts
   * @param enemyY { number } - Where the bomb starts
   * @param velocity { object } - Where the bomb flies. A bomb without it falls straight down at a random speed.
   * @param velocity.x { number } - Sideways speed
   * @param velocity.y { number } - Speed down the screen
   */
  constructor(
    game: IGame,
    enemyX: number,
    enemyY: number,
    velocity?: { x: number; y: number }
  ) {
    super(game);
    this.x = enemyX;
    this.y = enemyY;
    this.velocityX = velocity?.x ?? 0;
    this.verticalSpeed = velocity?.y ?? randomBetween(0.1, 0.4);
    this.width = BOMB_WIDTH;
    this.height = BOMB_HEIGHT;
    this.maxFrame = 23;
    this.frame = Math.floor(Math.random() * this.maxFrame);
    this.multisprite = false;
    this.image = images.enemyBomb;
    this.lives = 1;
    this.canShoot = false;
    this.isBomb = true;
    this.dropsPowerUp = false;
  }

  move(delta: number) {
    this.x += this.velocityX * delta;
    this.y += this.verticalSpeed * delta;

    // A bomb that flies upwards is gone when it leaves the top of the screen
    if (this.verticalSpeed < 0 && this.y < -this.height) {
      this.markedForDeletion = true;
    }
  }
}

// **************************************
// Diver - flies in, stops to aim, and then dives at the player
// **************************************
export class Diver extends Enemy {
  lives: number;
  image: HTMLImageElement;
  phase: 'approach' | 'aim' | 'dive';
  aimTimer: number;
  targetY: number;
  diveVelocityX: number;
  diveVelocityY: number;

  constructor(game: IGame) {
    super(game);
    this.width = 98;
    this.height = 50;
    this.maxFrame = 1;
    this.frame = 0;
    this.image = images.diver;
    this.lives = 2;
    this.canShoot = false;
    this.killFreeze = 30;
    this.verticalSpeed = 0.15 + this.game.difficulty / 100;
    this.phase = 'approach';
    this.aimTimer = 700;
    this.targetY = randomBetween(150, 500);
    this.diveVelocityX = 0;
    this.diveVelocityY = 0;
  }

  move(delta: number) {
    if (this.phase === 'approach') {
      this.y += this.verticalSpeed * delta;
      this.x = approach(this.x, this.game.player.x, 0.08 * delta);
      if (this.y >= this.targetY) this.phase = 'aim';
    } else if (this.phase === 'aim') {
      // The diver glows while it aims, as a warning
      this.hitFlashTimer = 50;
      this.aimTimer -= delta;
      if (this.aimTimer <= 0) this.startDive();
    } else {
      this.x += this.diveVelocityX * delta;
      this.y += this.diveVelocityY * delta;
    }
  }

  // Dives in a straight line towards where the player is right now
  startDive() {
    const { player } = this.game;
    const velocity = velocityTowards(
      this,
      { x: player.x, y: Math.max(player.y, this.y + 1) },
      0.9 + this.game.difficulty / 50
    );

    this.diveVelocityX = velocity.x;
    this.diveVelocityY = velocity.y;
    this.phase = 'dive';
  }
}

// **************************************
// Sniper - stays at the top of the screen and shoots straight at the player
// **************************************
export class Sniper extends Enemy {
  lives: number;
  image: HTMLImageElement;
  targetY: number;
  direction: number;

  constructor(game: IGame) {
    super(game);
    this.width = 91;
    this.height = 91;
    this.maxFrame = 1;
    this.frame = 0;
    this.image = images.sniper;
    this.lives = 3;
    this.killFreeze = 40;
    this.speed = 0.12;
    this.verticalSpeed = 0.15;
    this.shootTimer = randomBetween(1500, 3000);
    this.shootInterval = Math.max(2800 - this.game.difficulty * 100, 1200);
    this.targetY = randomBetween(120, 380);
    this.direction = makeRandomPositiveOrNegative(1);
  }

  move(delta: number) {
    if (this.y < this.targetY) {
      this.y += this.verticalSpeed * delta;
      return;
    }

    this.x += this.direction * this.speed * delta;

    if (this.x <= 0) this.direction = 1;
    if (this.x >= this.game.width - this.width) this.direction = -1;
  }

  shoot() {
    if (this.y < 0) return; // Not on the screen yet

    const { player } = this.game;
    const start = {
      x: this.x + (this.width - BOMB_WIDTH) / 2,
      y: this.y + this.height / 2,
    };
    const target = {
      x: player.x + (player.width - BOMB_WIDTH) / 2,
      y: Math.max(player.y, start.y + 1),
    };

    this.game.enemyWave.push(
      new EnemyBomb(
        this.game,
        start.x,
        start.y,
        velocityTowards(start, target, 0.45)
      )
    );
  }
}

// **************************************
// CoolNerd - has a shield that goes on and off. Only the laser gets through the shield.
// **************************************
const SHIELD_ON_TIME = 2500;
const SHIELD_OFF_TIME = 1500;

export class CoolNerd extends Enemy {
  lives: number;
  image: HTMLImageElement;
  shieldTimer: number;

  constructor(game: IGame) {
    super(game);
    this.width = 68;
    this.height = 100;
    this.maxFrame = 6;
    this.frame = Math.floor(Math.random() * this.maxFrame);
    this.multisprite = true;
    this.image = images.coolNerd;
    this.lives = 3;
    this.killFreeze = 40;
    this.verticalSpeed = randomBetween(0.04, 0.07);
    this.x = randomBetween(100, this.game.width - 100 - this.width);
    this.xStart = this.x;
    this.shieldTimer = randomBetween(0, SHIELD_ON_TIME + SHIELD_OFF_TIME);
  }

  get isShieldUp(): boolean {
    return this.shieldTimer < SHIELD_ON_TIME;
  }

  move(delta: number) {
    this.shieldTimer =
      (this.shieldTimer + delta) % (SHIELD_ON_TIME + SHIELD_OFF_TIME);
    this.y += (this.verticalSpeed + this.game.gameSpeed) * delta;
    this.x = this.xStart + Math.sin(this.y / 60) * 80;
  }

  blocks(projectile: IProjectile): boolean {
    return this.isShieldUp && !projectile.piercing;
  }

  draw(context: CanvasRenderingContext2D) {
    super.draw(context);

    if (this.isShieldUp) {
      drawShieldBubble(context, this, SHIELD_ON_TIME - this.shieldTimer);
    }
  }
}

// **************************************
// Meteor - a big rock that splits into smaller rocks when it is destroyed
// **************************************
export class Meteor extends Enemy {
  lives: number;
  image: HTMLImageElement;
  velocityX: number;
  rotation: number;
  spin: number;

  constructor(game: IGame) {
    super(game);
    this.width = 136;
    this.height = 111;
    this.maxFrame = 1;
    this.frame = 0;
    this.image = images.meteorBig;
    this.lives = 4;
    this.canShoot = false;
    this.killFreeze = 40;
    this.y = -this.height - randomBetween(0, 150);
    this.verticalSpeed = randomBetween(0.1, 0.18);
    this.velocityX = randomBetween(-0.03, 0.03);
    this.rotation = randomBetween(0, 2 * Math.PI);
    this.spin = randomBetween(-0.001, 0.001); // Radians per millisecond
  }

  move(delta: number) {
    this.x += this.velocityX * delta;
    this.y += (this.verticalSpeed + this.game.gameSpeed) * delta;
    this.rotation += this.spin * delta;
  }

  drawImage(context: CanvasRenderingContext2D) {
    context.save();
    context.translate(this.x + this.width / 2, this.y + this.height / 2);
    context.rotate(this.rotation);
    context.drawImage(this.image, -this.width / 2, -this.height / 2);
    context.restore();
  }

  // Splits into two smaller rocks that fly out to each side
  onDestroyed() {
    for (const direction of [-1, 1]) {
      this.game.enemyWave.push(
        new SmallMeteor(
          this.game,
          this.x + this.width / 2,
          this.y + this.height / 2,
          direction * randomBetween(0.08, 0.18)
        )
      );
    }
  }
}

export class SmallMeteor extends Meteor {
  constructor(
    game: IGame,
    centerX: number,
    centerY: number,
    velocityX: number
  ) {
    super(game);
    this.width = 44;
    this.height = 42;
    this.image = images.meteorSmall;
    this.lives = 1;
    this.killFreeze = 0;
    this.dropsPowerUp = false;
    this.x = centerX - this.width / 2;
    this.y = centerY - this.height / 2;
    this.velocityX = velocityX;
    this.verticalSpeed = randomBetween(0.2, 0.3);
    this.spin = randomBetween(-0.004, 0.004);
  }

  onDestroyed() {
    // The small rocks do not split
  }
}

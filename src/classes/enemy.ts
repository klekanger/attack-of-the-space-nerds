import { drawSprite, sprites, type Sprite } from '../lib/assets';
import {
  calculateSineWave,
  chaseMovement,
  sineWavePhaseAt,
  velocityTowards,
} from '../lib/movements';
import {
  approach,
  clamp,
  makeRandomPositiveOrNegative,
  randomBetween,
} from '../lib/util';
import type { IEnemy, IGame, IProjectile, IRect } from '../types';
import { Explosion1, Hit } from './sfx';

// The hitbox for crashing into the player is smaller than the enemy image
const HITBOX_INSET = 0.15;
// Enemies this far outside the left or right edge are removed
const OFFSCREEN_MARGIN = 200;
// The size of the bombs that the enemies shoot
export const BOMB_WIDTH = sprites.enemyBomb.width;
export const BOMB_HEIGHT = sprites.enemyBomb.height;

/**
 * Draws a shield bubble around an enemy. It blinks just before it goes off.
 *
 * @param context { CanvasRenderingContext2D } - canvas context
 * @param enemy { IRect } - The enemy that has the shield
 * @param timeLeft { number } - Milliseconds until the shield goes off
 * @param sprite { Sprite } - The bubble, which must be bigger than the enemy
 */
export function drawShieldBubble(
  context: CanvasRenderingContext2D,
  enemy: IRect,
  timeLeft: number,
  sprite: Sprite = sprites.enemyShield
) {
  if (timeLeft < 500 && Math.floor(timeLeft / 80) % 2 === 0) return;

  drawSprite(
    context,
    sprite,
    enemy.x + (enemy.width - sprite.width) / 2,
    enemy.y + (enemy.height - sprite.height) / 2
  );
}

/**
 * Shoots a bomb from the middle of an enemy, straight at where the player is right now.
 *
 * @param game { IGame } - The game
 * @param enemy { IRect } - The enemy that shoots
 * @param speed { number } - The speed of the bomb, in pixels per millisecond
 */
export function shootAtPlayer(game: IGame, enemy: IRect, speed: number) {
  const { player } = game;
  const start = {
    x: enemy.x + (enemy.width - BOMB_WIDTH) / 2,
    y: enemy.y + enemy.height / 2,
  };
  const target = {
    x: player.x + (player.width - BOMB_WIDTH) / 2,
    y: Math.max(player.y, start.y + 1),
  };

  game.enemyWave.push(
    new EnemyBomb(game, start.x, start.y, velocityTowards(start, target, speed))
  );
}

/**
 * Shoots bombs in all directions from the middle of an enemy.
 *
 * @param game { IGame } - The game
 * @param enemy { IRect } - The enemy that shoots
 * @param ring { object } - How the ring looks
 * @param ring.count { number } - The number of bombs
 * @param ring.startAngle { number } - The direction of the first bomb, in radians
 * @param ring.speed { number } - The speed of the bombs, in pixels per millisecond
 */
export function shootRing(
  game: IGame,
  enemy: IRect,
  ring: { count: number; startAngle: number; speed: number }
) {
  for (let i = 0; i < ring.count; i++) {
    const angle = ring.startAngle + (i / ring.count) * 2 * Math.PI;

    game.enemyWave.push(
      new EnemyBomb(
        game,
        enemy.x + (enemy.width - BOMB_WIDTH) / 2,
        enemy.y + (enemy.height - BOMB_HEIGHT) / 2,
        { x: Math.cos(angle) * ring.speed, y: Math.sin(angle) * ring.speed }
      )
    );
  }
}

// **************************************
// Main enemy class that all enemies
// are based on
// **************************************
export class Enemy implements IEnemy {
  markedForDeletion: boolean;
  sprite!: Sprite;
  x: number;
  xStart: number;
  y: number;
  width!: number;
  height!: number;
  frame!: number;
  speed!: number;
  verticalSpeed!: number;
  lives!: number;
  sfxHit: Hit;
  sfxExplosion: Explosion1;
  canShoot: boolean;
  shootTimer: number;
  shootInterval: number;
  animationTimer: number;
  hitFlashTimer: number;
  killFreeze: number;
  isBomb: boolean;
  isBoss: boolean;
  killScore: number;
  dropsPowerUp: boolean;

  constructor(protected readonly game: IGame) {
    this.setSprite(sprites.diver);
    this.x = randomBetween(0, this.game.width * 0.8);
    this.xStart = this.x;
    this.y = randomBetween(-200, -this.height);
    this.markedForDeletion = false;
    this.sfxHit = new Hit();
    this.sfxExplosion = new Explosion1();
    this.canShoot = true;
    this.shootTimer = randomBetween(1000, 5000);
    this.shootInterval = this.shootTimer;
    this.animationTimer = 0;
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
    if (this.animationTimer >= this.sprite.frameDuration) {
      this.frame = (this.frame + 1) % this.sprite.frames;
      this.animationTimer -= this.sprite.frameDuration; // Keep the remainder, so that the speed is the same on all screen refresh rates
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
    drawSprite(context, this.sprite, this.x, this.y, this.frame);
  }

  /**
   * Gives the enemy its picture, and the size of that picture.
   *
   * @param sprite { Sprite } - The picture
   * @param randomFrame { boolean } - Start the animation at a random frame, so that enemies of the same type are not in step
   */
  setSprite(sprite: Sprite, randomFrame = false) {
    this.sprite = sprite;
    this.width = sprite.width;
    this.height = sprite.height;
    this.frame = randomFrame ? Math.floor(Math.random() * sprite.frames) : 0;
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
  direction: number;

  constructor(game: IGame) {
    super(game);
    this.speed = randomBetween(0.05, 0.1);
    this.verticalSpeed = randomBetween(0.02, 0.1) + this.game.difficulty / 20;
    this.setSprite(sprites.scaryGeek, true);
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
export class BigEars extends Enemy {
  lives: number;
  // Where in its sine wave the enemy starts, in radians
  phase: number;

  constructor(game: IGame) {
    super(game);
    this.phase = randomBetween(0, 2 * Math.PI);
    this.speed = randomBetween(0.05, 0.1);
    this.verticalSpeed = randomBetween(0.02, 0.1) + this.game.difficulty / 100;
    this.setSprite(sprites.bigEars, true);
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
      viewportWidth: this.game.width - this.width, // The wave goes from edge to edge
    });
  }

  // The wave is shifted so that it passes x when the enemy comes into view.
  // Enemies that are placed behind each other then follow the same path.
  placeAt(x: number, y: number) {
    this.y = y;
    this.phase = sineWavePhaseAt({
      x,
      yPosition: -this.height,
      viewportWidth: this.game.width - this.width, // The wave goes from edge to edge
    });
    this.followWave();
  }
}

// **************************************
// Enemy Bombs
// **************************************
export class EnemyBomb extends Enemy {
  lives: number;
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
    this.setSprite(sprites.enemyBomb, true);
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
  phase: 'approach' | 'aim' | 'dive';
  aimTimer: number;
  targetY: number;
  diveVelocityX: number;
  diveVelocityY: number;

  constructor(game: IGame) {
    super(game);
    this.setSprite(sprites.diver);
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
  targetY: number;
  direction: number;

  constructor(game: IGame) {
    super(game);
    this.setSprite(sprites.sniper);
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

    shootAtPlayer(this.game, this, 0.45);
  }
}

// **************************************
// CoolNerd - has a shield that goes on and off. Only the laser gets through the shield.
// **************************************
const SHIELD_ON_TIME = 2500;
const SHIELD_OFF_TIME = 1500;

export class CoolNerd extends Enemy {
  lives: number;
  shieldTimer: number;

  constructor(game: IGame) {
    super(game);
    this.setSprite(sprites.coolNerd, true);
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
  velocityX: number;
  rotation: number;
  spin: number;

  constructor(game: IGame) {
    super(game);
    this.setSprite(sprites.meteorBig);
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
    drawSprite(context, this.sprite, -this.width / 2, -this.height / 2);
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
    this.setSprite(sprites.meteorSmall);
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

// **************************************
// Bug - small and fast. Comes in swarms that zigzag down the screen.
// **************************************
const BUG_ZIGZAG_WIDTH = 110;

export class Bug extends Enemy {
  lives: number;
  // Where in its zigzag the bug starts, in radians
  phase: number;

  constructor(game: IGame) {
    super(game);
    this.setSprite(sprites.bug, true);
    this.lives = 1;
    this.canShoot = false;
    this.dropsPowerUp = false; // There are too many of them
    this.phase = randomBetween(0, 2 * Math.PI);
    this.verticalSpeed = randomBetween(0.22, 0.3) + this.game.difficulty / 100;
  }

  move(delta: number) {
    this.y += (this.verticalSpeed + this.game.gameSpeed) * delta;
    this.x = clamp(
      this.xStart + Math.sin(this.y / 70 + this.phase) * BUG_ZIGZAG_WIDTH,
      0,
      this.game.width - this.width
    );
  }
}

// **************************************
// Turret - flies to its place near the top and stays there, shooting bombs in all directions
// **************************************
const TURRET_BOMBS = 6;

export class Turret extends Enemy {
  lives: number;
  targetY: number;
  // The rings are turned a little each time, so that the gaps move
  ringAngle: number;

  constructor(game: IGame) {
    super(game);
    this.setSprite(sprites.turret);
    this.lives = 6;
    this.killFreeze = 50;
    this.verticalSpeed = 0.15;
    this.shootTimer = randomBetween(1200, 2500);
    this.shootInterval = Math.max(3400 - this.game.difficulty * 200, 2000);
    this.targetY = randomBetween(160, 420);
    this.ringAngle = randomBetween(0, 2 * Math.PI);
  }

  move(delta: number) {
    if (this.y < this.targetY) this.y += this.verticalSpeed * delta;
  }

  shoot() {
    if (this.y < 0) return; // Not on the screen yet

    shootRing(this.game, this, {
      count: TURRET_BOMBS,
      startAngle: this.ringAngle,
      speed: 0.28,
    });
    this.ringAngle += Math.PI / TURRET_BOMBS;
  }
}

// **************************************
// Glitch - flies in, and then jumps from place to place. Shoots at the player between the jumps.
// **************************************
const GLITCH_SHOOT_BEFORE_JUMP = 700;
const GLITCH_WARNING = 250;

export class Glitch extends Enemy {
  lives: number;
  targetY: number;
  hasArrived: boolean;
  hasShot: boolean;
  jumpTimer: number;

  constructor(game: IGame) {
    super(game);
    this.setSprite(sprites.glitch, true);
    this.lives = 3;
    this.killFreeze = 40;
    this.canShoot = false; // It shoots between its jumps instead of on a timer
    this.verticalSpeed = 0.25;
    this.targetY = randomBetween(150, 500);
    this.hasArrived = false;
    this.hasShot = false;
    this.jumpTimer = this.jumpInterval;
  }

  get jumpInterval(): number {
    return Math.max(2400 - this.game.difficulty * 150, 1500);
  }

  move(delta: number) {
    if (!this.hasArrived) {
      this.y += this.verticalSpeed * delta;
      this.hasArrived = this.y >= this.targetY;
      return;
    }

    this.jumpTimer -= delta;

    if (!this.hasShot && this.jumpTimer <= GLITCH_SHOOT_BEFORE_JUMP) {
      this.hasShot = true;
      if (!this.game.player.isDestroyed) shootAtPlayer(this.game, this, 0.45);
    }

    // Glows just before it jumps, as a warning
    if (this.jumpTimer <= GLITCH_WARNING) this.hitFlashTimer = 50;
    if (this.jumpTimer <= 0) this.jump();
  }

  // Disappears in a cloud of sparks, and appears somewhere else in the upper half of the screen
  jump() {
    this.sparkle();
    this.x = randomBetween(0, this.game.width - this.width);
    this.y = randomBetween(120, this.game.height * 0.45 - this.height);
    this.sparkle();
    this.jumpTimer = this.jumpInterval;
    this.hasShot = false;
  }

  sparkle() {
    this.game.createSparks(
      this.x + this.width / 2,
      this.y + this.height / 2,
      10,
      0.4
    );
  }
}

// **************************************
// Mine - drifts down the screen, and blows up in a ring of bombs when it is destroyed
// **************************************
export class Mine extends Enemy {
  lives: number;

  constructor(game: IGame) {
    super(game);
    this.setSprite(sprites.mine, true);
    this.lives = 2;
    this.canShoot = false;
    this.killFreeze = 40;
    this.verticalSpeed = randomBetween(0.09, 0.14);
  }

  move(delta: number) {
    this.y += (this.verticalSpeed + this.game.gameSpeed) * delta;
  }

  onDestroyed() {
    shootRing(this.game, this, {
      count: 8,
      startAngle: randomBetween(0, 2 * Math.PI),
      speed: 0.3,
    });
  }
}

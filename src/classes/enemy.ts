import { images } from '../lib/assets';
import { calculateSineWave, chaseMovement } from '../lib/movements';
import { randomBetween } from '../lib/util';
import type { IEnemy, IGame, IRect } from '../types';
import { Explosion1, Hit } from './sfx';

// Milliseconds between each sprite animation frame
const ANIMATION_INTERVAL = 1000 / 12;
// The hitbox for crashing into the player is smaller than the enemy image
const HITBOX_INSET = 0.15;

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

    // Reached bottom of screen, mark for deletion
    if (this.y > this.game.height) this.markedForDeletion = true;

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
  score: number;
  image: HTMLImageElement;
  direction: number;

  constructor(game: IGame) {
    super(game);
    this.speed = randomBetween(0.05, 0.1);
    this.verticalSpeed = randomBetween(0.02, 0.1) + this.game.level / 20;
    this.width = 68;
    this.height = 100;
    this.maxFrame = 23;
    this.frame = Math.floor(Math.random() * this.maxFrame);
    this.multisprite = true;
    this.image = images.scaryGeek;
    this.lives = 3;
    this.score = this.lives;
    this.killFreeze = 40;
    this.direction = Math.random() < 0.5 ? -1 : 1;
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
      xMultiply: 1 + this.game.level + this.game.gameSpeed,
      yMultiply: 0.5 + this.game.level / 10 + this.game.gameSpeed,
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
  score: number;
  image: HTMLImageElement;

  constructor(game: IGame) {
    super(game);
    this.speed = randomBetween(0.05, 0.1);
    this.verticalSpeed = randomBetween(0.02, 0.1) + this.game.level / 100;
    this.width = 68;
    this.height = 120;
    this.maxFrame = 23;
    this.frame = Math.floor(Math.random() * this.maxFrame);
    this.multisprite = true;
    this.image = images.bigEars;
    this.lives = 2;
    this.score = this.lives;
    this.killFreeze = 30;
    this.canShoot = false;
  }

  // Falls down the screen in a wide sine wave
  move(delta: number) {
    this.y += (this.verticalSpeed + this.game.gameSpeed) * delta;
    this.x = calculateSineWave({
      yPosition: this.y,
      xStart: this.xStart,
      viewportWidth: this.game.width - 100,
    });
  }
}

// **************************************
// Enemy Bombs
// **************************************
export class EnemyBomb extends Enemy {
  lives: number;
  score: number;
  image: HTMLImageElement;

  constructor(game: IGame, enemyX: number, enemyY: number) {
    super(game);
    this.x = enemyX;
    this.y = enemyY;
    this.verticalSpeed = randomBetween(0.1, 0.4);
    this.width = 56;
    this.height = 54;
    this.maxFrame = 23;
    this.frame = Math.floor(Math.random() * this.maxFrame);
    this.multisprite = false;
    this.image = images.enemyBomb;
    this.lives = 1;
    this.score = this.lives;
    this.canShoot = false;
  }
}

import { WEAPON_DURATION } from '../constants';
import { images } from '../lib/assets';
import { approach, randomBetween } from '../lib/util';
import type { IGame, IPlayer, IRect, WeaponType } from '../types';
import { Spark } from './effects';
import { LaserProjectile, PlayerProjectile } from './projectile';
import { PlayerExplosion, Shoot } from './sfx';

// Speeds are in pixels per millisecond, acceleration in pixels per millisecond squared
const MAX_SPEED_X = 0.5;
const MAX_SPEED_Y = 0.4;
const ACCELERATION = 0.004;
const DECELERATION = 0.003;
// The player can move in the lower part of the screen
const TOP_LIMIT = 0.5;
const EDGE_MARGIN = 5;
const BOTTOM_MARGIN = 10;
// The hitbox is smaller than the ship image, so that a near miss is a miss
const HITBOX_INSET_X = 0.22;
const HITBOX_INSET_Y = 0.2;
const ENGINE_SPARK_INTERVAL = 20;
const BLINK_INTERVAL = 100;
// The size of the shield image
const SHIELD_WIDTH = 151;
const SHIELD_HEIGHT = 118;
// The sideways speeds of the projectiles of the spread shot
const SPREAD_VELOCITIES = [-0.2, 0, 0.2];

export class Player implements IPlayer {
  width: number;
  height: number;
  xOffset: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  maxSpeed: number;
  maxSpeedY: number;
  playerImages: HTMLImageElement[];
  imageToDraw: HTMLImageElement;
  projectiles: PlayerProjectile[];
  engineTrail: Spark[];
  engineTimer: number;
  shootTimer: number;
  canShoot: boolean;
  isDestroyed: boolean;
  invincibleTimer: number;
  weapon: WeaponType;
  weaponTimer: number;
  hasShield: boolean;
  shotsPerSecond: number;
  sfxShoot: Shoot;
  sfxPlayerExplosion: PlayerExplosion;

  constructor(protected readonly game: IGame) {
    this.width = 99;
    this.height = 75;
    this.xOffset = 0;
    this.x = 0;
    this.y = 0;
    this.speedX = 0;
    this.speedY = 0;
    this.maxSpeed = MAX_SPEED_X;
    this.maxSpeedY = MAX_SPEED_Y;
    this.playerImages = [images.playerLeft, images.player, images.playerRight];
    this.imageToDraw = this.playerImages[1];
    this.projectiles = [];
    this.engineTrail = [];
    this.engineTimer = 0;
    this.shootTimer = 0;
    this.canShoot = true;
    this.isDestroyed = false;
    this.invincibleTimer = 0;
    this.weapon = 'single';
    this.weaponTimer = 0;
    this.hasShield = false;
    this.shotsPerSecond = 5;
    this.sfxShoot = new Shoot();
    this.sfxPlayerExplosion = new PlayerExplosion();

    this.reset();
  }

  /**
   * Puts the player back in the start position, standing still and ready to shoot.
   */
  reset() {
    this.x = this.game.width / 2 - this.width / 2;
    this.y = this.game.height - this.height - BOTTOM_MARGIN;
    this.speedX = 0;
    this.speedY = 0;
    this.xOffset = 0;
    this.imageToDraw = this.playerImages[1];
    this.canShoot = true;
    this.isDestroyed = false;
    this.invincibleTimer = 0;
    this.weapon = 'single';
    this.weaponTimer = 0;
    this.hasShield = false;
    this.engineTrail = [];
  }

  /**
   * Gives the player a better weapon for a limited time.
   */
  setWeapon(weapon: WeaponType) {
    this.weapon = weapon;
    this.weaponTimer = WEAPON_DURATION;
  }

  /**
   * Player update method.
   * Updates the player's position and handles shooting.
   * Runs on every frame.
   *
   * @param delta { number } - Time since last frame
   */
  update(delta: number) {
    for (const projectile of this.projectiles) {
      projectile.update(delta);
    }

    this.projectiles = this.projectiles.filter(
      (projectile) => !projectile.markedForDeletion
    );

    for (const spark of this.engineTrail) {
      spark.update(delta);
    }

    this.engineTrail = this.engineTrail.filter(
      (spark) => !spark.markedForDeletion
    );

    if (this.isDestroyed) return;

    if (this.invincibleTimer > 0) {
      this.invincibleTimer = Math.max(this.invincibleTimer - delta, 0);
    }

    if (this.weaponTimer > 0) {
      this.weaponTimer -= delta;
      if (this.weaponTimer <= 0) this.weapon = 'single';
    }

    this.move(delta);
    this.updateEngineTrail(delta);

    // Handle player shooting
    this.shootTimer += delta;

    if (
      this.game.keys.includes(' ') &&
      this.shootTimer > 1000 / this.shotsPerSecond
    ) {
      this.shoot();
      this.shootTimer = 0;
    }
  }

  /**
   * Moves the spaceship. It accelerates towards full speed in the direction of the keys
   * that are pressed, and slows down to a stop when they are released.
   *
   * @param delta { number } - Time since last frame
   */
  move(delta: number) {
    const { keys } = this.game;
    const left = keys.includes('ArrowLeft') || keys.includes('a');
    const right = keys.includes('ArrowRight') || keys.includes('d');
    const up = keys.includes('ArrowUp') || keys.includes('w');
    const down = keys.includes('ArrowDown') || keys.includes('s');
    const directionX = Number(right) - Number(left);
    const directionY = Number(down) - Number(up);

    this.speedX = approach(
      this.speedX,
      directionX * this.maxSpeed,
      (directionX === 0 ? DECELERATION : ACCELERATION) * delta
    );
    this.speedY = approach(
      this.speedY,
      directionY * this.maxSpeedY,
      (directionY === 0 ? DECELERATION : ACCELERATION) * delta
    );

    this.x += this.speedX * delta;
    this.y += this.speedY * delta;

    // The images of the ship turning are narrower, so they are moved a bit to stay centered
    this.imageToDraw = this.playerImages[directionX + 1];
    this.xOffset = directionX === 0 ? 0 : 4.5;

    // Stop at the boundaries
    const minX = EDGE_MARGIN;
    const maxX = this.game.width - this.width - EDGE_MARGIN;
    const minY = this.game.height * TOP_LIMIT;
    const maxY = this.game.height - this.height - BOTTOM_MARGIN;

    if (this.x < minX || this.x > maxX) {
      this.x = Math.min(Math.max(this.x, minX), maxX);
      this.speedX = 0;
    }

    if (this.y < minY || this.y > maxY) {
      this.y = Math.min(Math.max(this.y, minY), maxY);
      this.speedY = 0;
    }
  }

  /**
   * Adds sparks to the engine flame behind the ship.
   *
   * @param delta { number } - Time since last frame
   */
  updateEngineTrail(delta: number) {
    this.engineTimer += delta;

    while (this.engineTimer >= ENGINE_SPARK_INTERVAL) {
      this.engineTimer -= ENGINE_SPARK_INTERVAL;
      this.engineTrail.push(
        new Spark({
          x: this.x + this.width / 2 + randomBetween(-4, 4),
          y: this.y + this.height - 6,
          velocityX: -this.speedX * 0.3 + randomBetween(-0.02, 0.02),
          // A longer flame when flying up, a shorter one when flying down
          velocityY: randomBetween(0.2, 0.35) - this.speedY * 0.4,
          life: randomBetween(220, 380),
          radius: randomBetween(6, 11),
          color: Math.random() < 0.5 ? 'rgb(255 150 50)' : 'rgb(120 200 255)',
        })
      );
    }
  }

  /**
   * Player draw method.
   * Draws the player to the canvas. Runs on every frame.
   *
   * @param context { CanvasRenderingContext2D } - Canvas context
   */
  draw(context: CanvasRenderingContext2D) {
    for (const projectile of this.projectiles) {
      projectile.draw(context);
    }

    if (this.isDestroyed) return;

    context.save();

    // Blink while the player can not be hit
    if (Math.floor(this.invincibleTimer / BLINK_INTERVAL) % 2 === 1) {
      context.globalAlpha = 0.3;
    }

    // The engine flame glows, and is drawn underneath the ship
    context.globalCompositeOperation = 'lighter';
    for (const spark of this.engineTrail) {
      spark.draw(context);
    }

    context.globalCompositeOperation = 'source-over';

    // Draws the player ship to the canvas
    context.drawImage(this.imageToDraw, this.x + this.xOffset, this.y);

    if (this.hasShield) {
      context.globalAlpha *= 0.8;
      context.drawImage(
        images.shield,
        this.x + (this.width - SHIELD_WIDTH) / 2,
        this.y + (this.height - SHIELD_HEIGHT) / 2
      );
    }

    context.restore();
  }

  shoot() {
    if (!this.canShoot || this.isDestroyed) return;

    const x = this.x - 5 + this.width / 2;

    if (this.weapon === 'laser') {
      this.projectiles.push(new LaserProjectile(this.game, x, this.y - 60));
    } else if (this.weapon === 'spread') {
      for (const velocityX of SPREAD_VELOCITIES) {
        this.projectiles.push(
          new PlayerProjectile(this.game, x, this.y, velocityX)
        );
      }
    } else {
      this.projectiles.push(new PlayerProjectile(this.game, x, this.y));
    }

    if (this.game.audioEnabled) this.sfxShoot.play();
  }

  get isInvincible(): boolean {
    return this.invincibleTimer > 0;
  }

  /**
   * The part of the ship that can be hit by enemies
   */
  get hitbox(): IRect {
    return {
      x: this.x + this.width * HITBOX_INSET_X,
      y: this.y + this.height * HITBOX_INSET_Y,
      width: this.width * (1 - 2 * HITBOX_INSET_X),
      height: this.height * (1 - 2 * HITBOX_INSET_Y),
    };
  }
}

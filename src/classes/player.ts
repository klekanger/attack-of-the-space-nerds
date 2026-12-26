import { HUD_BAR_HEIGHT, PIXEL_SCALE, WEAPON_DURATION } from '../constants';
import { drawSprite, sprites } from '../lib/assets';
import {
  OVERCLOCK_BONUS,
  RAPID_FIRE_BONUS,
  THRUSTERS_BONUS,
} from '../lib/upgrades';
import { approach, clamp } from '../lib/util';
import type { IGame, IPlayer, IRect, WeaponType } from '../types';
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
// Room for the engine flame between the ship and the bar at the bottom of the screen
const BOTTOM_MARGIN = 12 * PIXEL_SCALE;
// How much faster than with the keys the ship moves to where a finger has dragged it
const DRAG_SPEED = 3;
// The ship leans into the turn when it is further than this from where it is dragged to
const DRAG_TURN_DISTANCE = 8;
// The hitbox is smaller than the ship image, so that a near miss is a miss
const HITBOX_INSET_X = 0.22;
const HITBOX_INSET_Y = 0.2;
// The engine flame is longer above this speed upwards, and shorter above it downwards
const FLAME_CHANGE_SPEED = 0.1;
const BLINK_INTERVAL = 100;
// The sideways speeds of the projectiles of the spread shot
const SPREAD_VELOCITIES = [-0.2, 0, 0.2];
// How far to each side of the middle the two shots of the twin shot start
const TWIN_SHOT_OFFSET = 5 * PIXEL_SCALE;

export class Player implements IPlayer {
  width: number;
  height: number;
  // Which picture of the ship to draw: 0 turns left, 1 flies straight, 2 turns right
  frame: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  maxSpeed: number;
  maxSpeedY: number;
  projectiles: PlayerProjectile[];
  engineTimer: number;
  shootTimer: number;
  canShoot: boolean;
  isDestroyed: boolean;
  invincibleTimer: number;
  weapon: WeaponType;
  weaponTimer: number;
  weaponDuration: number;
  hasShield: boolean;
  shotsPerSecond: number;
  // Where a finger has dragged the ship to. The keys steer when there is none.
  dragTarget: { x: number; y: number } | undefined;
  sfxShoot: Shoot;
  sfxPlayerExplosion: PlayerExplosion;

  constructor(protected readonly game: IGame) {
    this.width = sprites.player.width;
    this.height = sprites.player.height;
    this.frame = 1;
    this.x = 0;
    this.y = 0;
    this.speedX = 0;
    this.speedY = 0;
    this.maxSpeed = MAX_SPEED_X;
    this.maxSpeedY = MAX_SPEED_Y;
    this.projectiles = [];
    this.engineTimer = 0;
    this.shootTimer = 0;
    this.canShoot = true;
    this.isDestroyed = false;
    this.invincibleTimer = 0;
    this.weapon = 'single';
    this.weaponTimer = 0;
    this.weaponDuration = WEAPON_DURATION;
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
    this.y = this.limits.maxY;
    this.speedX = 0;
    this.speedY = 0;
    this.dragTarget = undefined;
    this.frame = 1;
    this.canShoot = true;
    this.isDestroyed = false;
    this.invincibleTimer = 0;
    this.weapon = 'single';
    this.weaponTimer = 0;
    this.hasShield = false;
  }

  /**
   * Gives the player a better weapon for a limited time.
   */
  setWeapon(weapon: WeaponType) {
    this.weapon = weapon;
    this.weaponDuration =
      WEAPON_DURATION * (1 + this.game.upgrades.overclock * OVERCLOCK_BONUS);
    this.weaponTimer = this.weaponDuration;
  }

  /**
   * Steers the ship with a finger: it flies to where it was, plus how far the finger has moved.
   * The finger can be anywhere on the screen, so that it does not cover the ship.
   *
   * @param distanceX { number } - How far the finger has moved, in canvas pixels
   * @param distanceY { number } - How far the finger has moved, in canvas pixels
   */
  steerBy(distanceX: number, distanceY: number) {
    const { minX, maxX, minY, maxY } = this.limits;
    const from = this.dragTarget ?? { x: this.x, y: this.y };

    // Keeping the target inside the limits makes the ship turn back at once when the finger does
    this.dragTarget = {
      x: clamp(from.x + distanceX, minX, maxX),
      y: clamp(from.y + distanceY, minY, maxY),
    };
  }

  // The finger is lifted: stop where the ship is
  stopSteering() {
    if (!this.dragTarget) return;

    this.dragTarget = undefined;
    this.speedX = 0;
    this.speedY = 0;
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

    if (this.isDestroyed) return;

    if (this.invincibleTimer > 0) {
      this.invincibleTimer = Math.max(this.invincibleTimer - delta, 0);
    }

    if (this.weaponTimer > 0) {
      this.weaponTimer -= delta;
      if (this.weaponTimer <= 0) this.weapon = 'single';
    }

    this.move(delta);
    this.engineTimer += delta;

    // Handle player shooting
    this.shootTimer += delta;

    if (
      this.game.keys.includes(' ') &&
      this.shootTimer > 1000 / this.fireRate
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
    const boost = 1 + this.game.upgrades.thrusters * THRUSTERS_BONUS;

    if (this.dragTarget) {
      this.moveToDragTarget(delta, boost);
      return;
    }

    const { keys } = this.game;
    const left = keys.includes('ArrowLeft') || keys.includes('a');
    const right = keys.includes('ArrowRight') || keys.includes('d');
    const up = keys.includes('ArrowUp') || keys.includes('w');
    const down = keys.includes('ArrowDown') || keys.includes('s');
    const directionX = Number(right) - Number(left);
    const directionY = Number(down) - Number(up);

    this.speedX = approach(
      this.speedX,
      directionX * this.maxSpeed * boost,
      (directionX === 0 ? DECELERATION : ACCELERATION) * delta
    );
    this.speedY = approach(
      this.speedY,
      directionY * this.maxSpeedY * boost,
      (directionY === 0 ? DECELERATION : ACCELERATION) * delta
    );

    this.x += this.speedX * delta;
    this.y += this.speedY * delta;

    this.frame = directionX + 1;

    // Stop at the boundaries
    const { minX, maxX, minY, maxY } = this.limits;

    if (this.x < minX || this.x > maxX) {
      this.x = clamp(this.x, minX, maxX);
      this.speedX = 0;
    }

    if (this.y < minY || this.y > maxY) {
      this.y = clamp(this.y, minY, maxY);
      this.speedY = 0;
    }
  }

  // Flies straight to where the finger has dragged the ship, without the slow start and stop of the keys
  moveToDragTarget(delta: number, boost: number) {
    const target = this.dragTarget!;
    const distanceX = target.x - this.x;
    const x = approach(
      this.x,
      target.x,
      this.maxSpeed * DRAG_SPEED * boost * delta
    );
    const y = approach(
      this.y,
      target.y,
      this.maxSpeedY * DRAG_SPEED * boost * delta
    );

    // The speed is what the engine flame is drawn from
    this.speedX = (x - this.x) / delta;
    this.speedY = (y - this.y) / delta;
    this.x = x;
    this.y = y;
    this.frame =
      Math.abs(distanceX) > DRAG_TURN_DISTANCE ? Math.sign(distanceX) + 1 : 1;
  }

  // How far the ship can fly in each direction
  get limits() {
    return {
      minX: EDGE_MARGIN,
      maxX: this.game.width - this.width - EDGE_MARGIN,
      minY: this.game.height * TOP_LIMIT,
      // The bar at the bottom of the screen must not cover the ship
      maxY: this.game.height - HUD_BAR_HEIGHT - this.height - BOTTOM_MARGIN,
    };
  }

  /**
   * Draws the flickering engine flame, underneath the back of the ship.
   * It is longer when flying up and shorter when flying down.
   */
  drawEngineFlame(context: CanvasRenderingContext2D) {
    const flame = sprites.engineFlame;
    const length =
      1 +
      Number(this.speedY < -FLAME_CHANGE_SPEED) -
      Number(this.speedY > FLAME_CHANGE_SPEED);
    const flicker = Math.floor(this.engineTimer / flame.frameDuration) % 2;

    // The sprite has two flickering frames for each of the three lengths
    drawSprite(
      context,
      flame,
      this.x + (this.width - flame.width) / 2,
      this.y + this.height - 2 * PIXEL_SCALE,
      length * 2 + flicker
    );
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

    this.drawEngineFlame(context);

    // Draws the player ship to the canvas
    drawSprite(context, sprites.player, this.x, this.y, this.frame);

    if (this.hasShield) {
      context.globalAlpha *= 0.8;
      drawSprite(
        context,
        sprites.shield,
        this.x + (this.width - sprites.shield.width) / 2,
        this.y + (this.height - sprites.shield.height) / 2
      );
    }

    context.restore();
  }

  shoot() {
    if (!this.canShoot || this.isDestroyed) return;

    const x = this.x + (this.width - sprites.playerShot.width) / 2;

    if (this.weapon === 'laser') {
      this.projectiles.push(
        new LaserProjectile(
          this.game,
          this.x + (this.width - sprites.laser.width) / 2,
          this.y - 60
        )
      );
    } else if (this.weapon === 'spread') {
      for (const velocityX of SPREAD_VELOCITIES) {
        this.projectiles.push(
          new PlayerProjectile(this.game, x, this.y, velocityX)
        );
      }
    } else if (this.game.upgrades.twinShot > 0) {
      this.projectiles.push(
        new PlayerProjectile(this.game, x - TWIN_SHOT_OFFSET, this.y),
        new PlayerProjectile(this.game, x + TWIN_SHOT_OFFSET, this.y)
      );
    } else {
      this.projectiles.push(new PlayerProjectile(this.game, x, this.y));
    }

    if (this.game.audioEnabled) this.sfxShoot.play();
  }

  // Shots per second, with the rapid fire upgrade
  get fireRate(): number {
    return (
      this.shotsPerSecond *
      (1 + this.game.upgrades.rapidFire * RAPID_FIRE_BONUS)
    );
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

import { drawSprite, sprites } from '../lib/assets';
import type { IGame, IProjectile } from '../types';

// How far the laser beam flies between each change of frame
const LASER_FLICKER_DISTANCE = 60;

export class Projectile implements IProjectile {
  width: number;
  height: number;
  speed: number;
  velocityX: number;
  damage: number;
  piercing: boolean;
  direction!: 'up' | 'down';
  selectDirection: Record<string, number>;
  markedForDeletion: boolean;
  // What a piercing projectile has hit already, so that it only hits each target once
  readonly #hitTargets: Set<unknown>;

  constructor(
    protected readonly game: IGame,
    public x: number,
    public y: number
  ) {
    this.width = 10;
    this.height = 3;
    this.speed = 1;
    this.velocityX = 0; // Sideways speed, in pixels per millisecond
    this.damage = 1;
    this.piercing = false; // A piercing projectile continues through what it hits
    this.markedForDeletion = false;
    this.selectDirection = {
      up: 1,
      down: -1,
    };
    this.#hitTargets = new Set();
  }

  update(delta: number) {
    const changeDirection = this.selectDirection[this.direction];

    this.y -= this.speed * delta * changeDirection;
    this.x += this.velocityX * delta;

    if (
      (changeDirection === 1 && this.y < -this.height) ||
      (changeDirection === -1 && this.y > this.game.height) ||
      this.x < -this.width ||
      this.x > this.game.width
    ) {
      this.markedForDeletion = true;
    }
  }

  draw(context: CanvasRenderingContext2D) {
    drawSprite(context, sprites.playerShot, this.x, this.y);
  }

  hasHit(target: unknown): boolean {
    return this.#hitTargets.has(target);
  }

  registerHit(target: unknown) {
    this.#hitTargets.add(target);
    if (!this.piercing) this.markedForDeletion = true;
  }
}

export class PlayerProjectile extends Projectile {
  constructor(game: IGame, x: number, y: number, velocityX = 0) {
    super(game, x, y);
    this.direction = 'up';
    this.velocityX = velocityX;
    this.width = sprites.playerShot.width;
  }
}

/**
 * A fast beam that goes straight through enemies and their shields.
 */
export class LaserProjectile extends Projectile {
  constructor(game: IGame, x: number, y: number) {
    super(game, x, y);
    this.direction = 'up';
    this.width = sprites.laser.width;
    this.height = sprites.laser.height;
    this.speed = 1.8;
    this.piercing = true;
  }

  draw(context: CanvasRenderingContext2D) {
    // The beam flickers as it flies
    const frame = Math.abs(Math.floor(this.y / LASER_FLICKER_DISTANCE)) % 2;

    drawSprite(context, sprites.laser, this.x, this.y, frame);
  }
}

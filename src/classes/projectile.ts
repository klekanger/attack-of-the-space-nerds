import { images } from '../lib/assets';
import type { IGame, IProjectile } from '../types';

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
  image!: HTMLImageElement;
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
    context.drawImage(this.image, this.x, this.y);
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
    this.image = images.playerProjectile;
  }
}

/**
 * A fast beam that goes straight through enemies and their shields.
 */
export class LaserProjectile extends Projectile {
  constructor(game: IGame, x: number, y: number) {
    super(game, x, y);
    this.direction = 'up';
    this.width = 10;
    this.height = 90;
    this.speed = 1.8;
    this.piercing = true;
  }

  draw(context: CanvasRenderingContext2D) {
    context.save();
    context.globalCompositeOperation = 'lighter';
    context.fillStyle = 'rgb(40 170 255 / 60%)';
    context.fillRect(this.x - 4, this.y, this.width + 8, this.height);
    context.fillStyle = 'rgb(210 245 255)';
    context.fillRect(this.x + 2, this.y, this.width - 4, this.height);
    context.restore();
  }
}

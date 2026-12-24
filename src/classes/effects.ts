import type { IEffect } from '../types';

type SparkOptions = {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  life: number;
  radius: number;
  color: string;
  drag?: number;
};

/**
 * A glowing dot that moves, slows down, shrinks and fades away.
 * Used for explosions, projectile hits and the engine flame.
 */
export class Spark implements IEffect {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  age: number;
  markedForDeletion: boolean;
  readonly life: number;
  readonly radius: number;
  readonly color: string;
  readonly drag: number;

  constructor(options: SparkOptions) {
    this.x = options.x;
    this.y = options.y;
    this.velocityX = options.velocityX; // Pixels per millisecond
    this.velocityY = options.velocityY;
    this.life = options.life; // Milliseconds
    this.radius = options.radius;
    this.color = options.color;
    this.drag = options.drag ?? 0; // How fast the spark slows down. 0 is no slowdown.
    this.age = 0;
    this.markedForDeletion = false;
  }

  update(delta: number) {
    this.age += delta;
    this.x += this.velocityX * delta;
    this.y += this.velocityY * delta;

    const slowdown = Math.exp(-this.drag * delta);
    this.velocityX *= slowdown;
    this.velocityY *= slowdown;

    if (this.age >= this.life) this.markedForDeletion = true;
  }

  draw(context: CanvasRenderingContext2D) {
    const remaining = Math.max(1 - this.age / this.life, 0);
    // Keep the transparency that is already set, for example when the player blinks
    const alpha = context.globalAlpha;

    context.globalAlpha = alpha * remaining;
    context.fillStyle = this.color;
    context.beginPath();
    context.arc(this.x, this.y, this.radius * remaining, 0, 2 * Math.PI);
    context.fill();
    context.globalAlpha = alpha;
  }
}

/**
 * A ring that expands quickly and fades away. The first thing you see of an explosion.
 */
export class Shockwave implements IEffect {
  age: number;
  markedForDeletion: boolean;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly maxRadius: number,
    readonly life: number
  ) {
    this.age = 0;
    this.markedForDeletion = false;
  }

  update(delta: number) {
    this.age += delta;
    if (this.age >= this.life) this.markedForDeletion = true;
  }

  draw(context: CanvasRenderingContext2D) {
    const progress = Math.min(this.age / this.life, 1);
    const easedProgress = 1 - (1 - progress) ** 3; // Fast at first, then slower

    context.globalAlpha = 1 - progress;
    context.strokeStyle = 'rgb(255 235 190)';
    context.lineWidth = 1 + 10 * (1 - progress);
    context.beginPath();
    context.arc(this.x, this.y, this.maxRadius * easedProgress, 0, 2 * Math.PI);
    context.stroke();
    context.globalAlpha = 1;
  }
}

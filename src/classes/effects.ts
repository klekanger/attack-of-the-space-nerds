import { PIXEL_SCALE } from '../constants';
import { drawSprite, type Sprite } from '../lib/assets';
import { snapToPixel } from '../lib/util';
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
 * A glowing square that moves, slows down and shrinks away.
 * Used for explosions and projectile hits. It is drawn on the pixel grid of the artwork.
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
    const size = Math.max(
      snapToPixel(this.radius * 2 * remaining),
      PIXEL_SCALE
    );

    context.fillStyle = this.color;
    context.fillRect(
      snapToPixel(this.x - size / 2),
      snapToPixel(this.y - size / 2),
      size,
      size
    );
  }
}

/**
 * A ball of fire that plays the frames of an explosion sprite once.
 */
export class Explosion implements IEffect {
  age: number;
  markedForDeletion: boolean;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly sprite: Sprite
  ) {
    this.age = 0;
    this.markedForDeletion = false;
  }

  update(delta: number) {
    this.age += delta;

    if (this.age >= this.sprite.frames * this.sprite.frameDuration) {
      this.markedForDeletion = true;
    }
  }

  draw(context: CanvasRenderingContext2D) {
    const frame = Math.min(
      Math.floor(this.age / this.sprite.frameDuration),
      this.sprite.frames - 1
    );

    // The smoke is dark, so the explosion covers what is underneath instead of glowing
    context.save();
    context.globalCompositeOperation = 'source-over';
    drawSprite(
      context,
      this.sprite,
      this.x - this.sprite.width / 2,
      this.y - this.sprite.height / 2,
      frame
    );
    context.restore();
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
    // The ring is drawn row by row, in pixels of the artwork
    const radius = Math.round((this.maxRadius * easedProgress) / PIXEL_SCALE);
    const inner = Math.max(radius - Math.ceil(3 * (1 - progress)), 0);
    const centerX = snapToPixel(this.x);
    const centerY = snapToPixel(this.y);

    context.globalAlpha = Math.ceil((1 - progress) * 4) / 4; // Fades in four steps
    context.fillStyle = 'rgb(255 240 138)';

    for (let row = -radius; row < radius; row++) {
      const distance = Math.abs(row + 0.5);
      const outerHalf = Math.round(Math.sqrt(radius ** 2 - distance ** 2));
      const innerHalf =
        distance < inner
          ? Math.round(Math.sqrt(inner ** 2 - distance ** 2))
          : 0;
      const y = centerY + row * PIXEL_SCALE;

      if (innerHalf === 0) {
        context.fillRect(
          centerX - outerHalf * PIXEL_SCALE,
          y,
          outerHalf * 2 * PIXEL_SCALE,
          PIXEL_SCALE
        );
        continue;
      }

      const width = (outerHalf - innerHalf) * PIXEL_SCALE;
      context.fillRect(
        centerX - outerHalf * PIXEL_SCALE,
        y,
        width,
        PIXEL_SCALE
      );
      context.fillRect(
        centerX + innerHalf * PIXEL_SCALE,
        y,
        width,
        PIXEL_SCALE
      );
    }

    context.globalAlpha = 1;
  }
}

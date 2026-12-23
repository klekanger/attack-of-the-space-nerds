import { randomBetween } from '../lib/util';
import type { IGame, IParticle } from '../types';

// Particle speeds and fading were tuned per frame on a 60 Hz screen
const MS_PER_TUNED_FRAME = 1000 / 60;
const ALPHA_FADE_PER_TUNED_FRAME = 0.01;

export class Particle implements IParticle {
  x: number;
  y: number;
  radius: number;
  speed: number;
  direction: number;
  velocityX: number;
  velocityY: number;
  markedForDeletion: boolean;
  color: string;
  colorPalette: Array<{ r: number; g: number; b: number }>;
  currentAlpha: number;

  constructor(
    private readonly game: IGame,
    x: number,
    y: number
  ) {
    this.x = x || Math.round(Math.random() * game.width);
    this.y = y || Math.round(Math.random() * game.height);
    this.radius = Math.ceil(Math.random() * 10);
    this.speed = (Math.ceil(Math.random() * 40) + 10) ** 0.7 * 0.5;
    this.direction = Math.round(Math.random() * 360);
    const { x: velocityX, y: velocityY } = this.calculateVelocity();
    this.velocityX = velocityX;
    this.velocityY = velocityY;
    this.markedForDeletion = false;
    this.colorPalette = [
      { r: 36, g: 18, b: 42 },
      { r: 78, g: 36, b: 42 },
      { r: 252, g: 178, b: 96 },
      { r: 253, g: 238, b: 152 },
    ];
    this.color = this.colorVariation(this.randomColor());
    this.currentAlpha = 1;
  }

  /**
   * Moves and fades the particle. Scaled by delta, so that explosions look the same on all screen refresh rates.
   *
   * @param delta { number } - Time since last frame
   */
  update(delta: number) {
    const frames = delta / MS_PER_TUNED_FRAME;

    this.x += this.velocityX * frames;
    this.y += this.velocityY * frames;
    this.currentAlpha = Math.max(
      this.currentAlpha - ALPHA_FADE_PER_TUNED_FRAME * frames,
      0
    );

    // Check if particle is still within the canvas
    // If not, mark it for deletion
    if (
      this.x < 0 ||
      this.x > this.game.width ||
      this.y < 0 ||
      this.y > this.game.height
    ) {
      this.markedForDeletion = true;
    }
  }

  /**
   * Calculate the particles velocity (pixels per 60 Hz frame) based on its direction and speed.
   * The velocity never changes, so this only runs once.
   */
  calculateVelocity() {
    const angle = 180 - (this.direction + 90);
    const horizontal =
      (this.speed * Math.sin(this.direction)) / Math.sin(this.speed);
    const vertical = (this.speed * Math.sin(angle)) / Math.sin(this.speed);

    return {
      x: this.direction > 0 && this.direction < 180 ? horizontal : -horizontal,
      y: this.direction > 90 && this.direction < 270 ? vertical : -vertical,
    };
  }

  colorVariation(color: { r: number; g: number; b: number }, variation = 50) {
    const r = Math.round(Math.random() * variation - variation / 2 + color.r);
    const g = Math.round(Math.random() * variation - variation / 2 + color.g);
    const b = Math.round(Math.random() * variation - variation / 2 + color.b);
    const a = randomBetween(0.3, 1);

    return `rgb(${r}, ${g}, ${b}, ${a})`;
  }

  randomColor() {
    return this.colorPalette[
      Math.floor(Math.random() * this.colorPalette.length)
    ];
  }

  draw(context: CanvasRenderingContext2D) {
    context.beginPath();
    context.fillStyle = this.color;
    context.globalAlpha = this.currentAlpha;
    context.arc(this.x, this.y, this.radius, 0, 2 * Math.PI, false);
    context.fill();
    context.closePath();
    context.globalAlpha = 1;
  }
}

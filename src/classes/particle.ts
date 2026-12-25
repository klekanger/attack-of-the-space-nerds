import { PIXEL_SCALE } from '../constants';
import { snapToPixel } from '../lib/util';
import type { IGame, IParticle } from '../types';

// Particle speeds and fading were tuned per frame on a 60 Hz screen
const MS_PER_TUNED_FRAME = 1000 / 60;
const ALPHA_FADE_PER_TUNED_FRAME = 0.01;

// Embers and smoke, in colors from the palette of the artwork
const COLORS = [
  'rgb(58 64 88)',
  'rgb(90 16 48)',
  'rgb(168 31 60)',
  'rgb(240 138 44)',
  'rgb(255 201 60)',
];
const FADE_STEPS = 4;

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
    this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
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

    // Mark the particle for deletion when it has faded away or left the canvas
    if (
      this.currentAlpha <= 0 ||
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

  // A square on the pixel grid of the artwork, that fades away in steps
  draw(context: CanvasRenderingContext2D) {
    const size = Math.max(snapToPixel(this.radius), PIXEL_SCALE);

    context.fillStyle = this.color;
    context.globalAlpha =
      Math.ceil(this.currentAlpha * FADE_STEPS) / FADE_STEPS;
    context.fillRect(snapToPixel(this.x), snapToPixel(this.y), size, size);
    context.globalAlpha = 1;
  }
}

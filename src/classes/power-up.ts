import { clamp } from '../lib/util';
import type { IGame, IPowerUp, PowerUpType } from '../types';

const FALL_SPEED = 0.12;
const SIZE = 52;

// How each type of power-up looks: the color of the ring, and the letter inside it
const STYLES: Record<PowerUpType, { color: string; letter: string }> = {
  spread: { color: 'rgb(120 255 120)', letter: 'S' },
  laser: { color: 'rgb(90 200 255)', letter: 'L' },
  shield: { color: 'rgb(170 150 255)', letter: 'O' },
  bomb: { color: 'rgb(255 160 60)', letter: 'B' },
};

/**
 * Something good that falls down the screen after an enemy is killed.
 * The player collects it by flying into it.
 */
export class PowerUp implements IPowerUp {
  x: number;
  y: number;
  width: number;
  height: number;
  age: number;
  markedForDeletion: boolean;

  /**
   * Creates a power-up that falls down from a given position.
   *
   * @param game { IGame } - The game
   * @param type { PowerUpType } - What the player gets
   * @param centerX { number } - Where the middle of the power-up starts
   * @param centerY { number } - Where the middle of the power-up starts
   */
  constructor(
    private readonly game: IGame,
    readonly type: PowerUpType,
    centerX: number,
    centerY: number
  ) {
    this.width = SIZE;
    this.height = SIZE;
    this.x = clamp(centerX - SIZE / 2, 0, this.game.width - this.width);
    this.y = centerY - SIZE / 2;
    this.age = 0;
    this.markedForDeletion = false;
  }

  update(delta: number) {
    this.age += delta;
    this.y += FALL_SPEED * delta;

    if (this.y > this.game.height) this.markedForDeletion = true;
  }

  draw(context: CanvasRenderingContext2D) {
    const { color, letter } = STYLES[this.type];
    const centerX = this.x + this.width / 2;
    const centerY = this.y + this.height / 2;
    const pulse = 1 + Math.sin(this.age / 150) * 0.08;
    const radius = (this.width / 2) * pulse;

    context.save();

    context.shadowColor = color;
    context.shadowBlur = 25;
    context.fillStyle = 'rgb(10 10 20 / 85%)';
    context.strokeStyle = color;
    context.lineWidth = 5;
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    context.fill();
    context.stroke();

    context.shadowBlur = 0;
    context.fillStyle = color;
    context.font = "24px 'Press Start 2P'";
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(letter, centerX + 2, centerY + 2);

    context.restore();
  }
}

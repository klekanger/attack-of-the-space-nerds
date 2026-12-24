import { PIXEL_SCALE } from '../constants';
import { drawSprite, sprites, type Sprite } from '../lib/assets';
import { clamp } from '../lib/util';
import type { IGame, IPowerUp, PowerUpType } from '../types';

const FALL_SPEED = 0.12;

// How each type of power-up looks
const SPRITES: Record<PowerUpType, Sprite> = {
  spread: sprites.powerUpSpread,
  laser: sprites.powerUpLaser,
  shield: sprites.powerUpShield,
  bomb: sprites.powerUpBomb,
};
const SIZE = sprites.powerUpSpread.width;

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
    const sprite = SPRITES[this.type];
    // The capsule lights up now and then, and bobs from side to side
    const frame = Math.floor(this.age / sprite.frameDuration) % sprite.frames;
    const sway = Math.sin(this.age / 300) * PIXEL_SCALE;

    drawSprite(context, sprite, this.x + sway, this.y, frame);
  }
}

import { drawSprite, type Sprite } from '../lib/assets';
import type { IGame, ILayer } from '../types';

/**
 * A picture that scrolls down the screen and repeats.
 * It must be at least as tall as the screen.
 */
export class Layer implements ILayer {
  y: number;

  constructor(
    protected readonly game: IGame,
    public sprite: Sprite,
    public speed: number
  ) {
    this.y = 0;
  }

  update(delta: number) {
    this.y = (this.y + this.speed * delta) % this.sprite.height;
  }

  draw(context: CanvasRenderingContext2D) {
    // The copy above fills the gap that opens at the top when the picture moves down
    drawSprite(context, this.sprite, 0, this.y);
    drawSprite(context, this.sprite, 0, this.y - this.sprite.height);
  }
}

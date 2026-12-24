import type { IGame, ILayer } from '../types';

export class Layer implements ILayer {
  width: number;
  height: number;
  x: number;
  y: number;
  // Every other copy of the image is drawn upside down. Use it for an image whose top and bottom edges do not match.
  mirrored: boolean;

  constructor(
    protected readonly game: IGame,
    public image: HTMLImageElement,
    public speed: number
  ) {
    this.width = game.width;
    this.height = game.height * 2;
    this.x = 0;
    this.y = 0;
    this.mirrored = false;
  }

  update(delta: number) {
    // The layer repeats after two images, so that a mirrored layer ends where it started
    if (this.y >= this.height * 2) this.y -= this.height * 2;
    this.y += this.speed * delta;
  }

  draw(context: CanvasRenderingContext2D) {
    // The image is stretched to the size of the layer, so that images of any size can be used
    this.drawCopy(context, this.y, false);
    this.drawCopy(context, this.y - this.height, this.mirrored);
    this.drawCopy(context, this.y - this.height * 2, false);
  }

  drawCopy(context: CanvasRenderingContext2D, top: number, flipped: boolean) {
    // Skip a copy that is outside the screen
    if (top >= this.game.height || top + this.height <= 0) return;

    if (!flipped) {
      context.drawImage(this.image, this.x, top, this.width, this.height);
      return;
    }

    context.save();
    context.translate(this.x, top + this.height);
    context.scale(1, -1);
    context.drawImage(this.image, 0, 0, this.width, this.height);
    context.restore();
  }
}

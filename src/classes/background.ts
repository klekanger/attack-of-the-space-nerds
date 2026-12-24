import type { WorldDefinition } from '../levels/types';
import { images } from '../lib/assets';
import type { IBackground, IGame } from '../types';
import { Layer } from './layer';

const BACKGROUND_SPEED = 0.1;
const STARS_SPEED = 0.15;

export class Background implements IBackground {
  layer1: Layer;
  layer2: Layer;
  layers: Layer[];
  tint: string | undefined;

  constructor(private readonly game: IGame) {
    this.layer1 = new Layer(
      this.game,
      images.backgroundGalaxy,
      BACKGROUND_SPEED
    );
    this.layer2 = new Layer(this.game, images.backgroundStars, STARS_SPEED);
    this.layers = [this.layer1, this.layer2];
    this.tint = undefined;
  }

  /**
   * Changes the look of the background to that of a world.
   */
  setTheme(world: WorldDefinition) {
    this.layer1.image =
      world.background === 'deepSpace'
        ? images.backgroundDeepSpace
        : images.backgroundGalaxy;
    this.layer1.mirrored = world.background === 'deepSpace';
    this.layer1.speed = BACKGROUND_SPEED * world.scrollSpeed;
    this.layer2.speed = STARS_SPEED * world.scrollSpeed;
    this.tint = world.tint;
  }

  update(delta: number) {
    for (const layer of this.layers) {
      layer.update(delta);
    }
  }

  draw(context: CanvasRenderingContext2D) {
    this.layer1.draw(context); // Background stars and galaxies

    if (this.tint) {
      context.fillStyle = this.tint;
      context.fillRect(0, 0, this.game.width, this.game.height);
    }

    context.save();
    context.globalAlpha = 0.4;
    this.layer2.draw(context); // Foreground star field
    context.restore();
  }
}

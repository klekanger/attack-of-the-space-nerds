import type { BackgroundName, WorldDefinition } from '../levels/types';
import { sprites, type Sprite } from '../lib/assets';
import type { IBackground, IGame } from '../types';
import { Layer } from './layer';

const BACKGROUND_SPEED = 0.1;
const STARS_SPEED = 0.15;

const BACKGROUNDS: Record<BackgroundName, Sprite> = {
  geekBelt: sprites.backgroundGeekBelt,
  nerdNebula: sprites.backgroundNerdNebula,
  mothership: sprites.backgroundMothership,
  serverFarm: sprites.backgroundServerFarm,
  blackHole: sprites.backgroundBlackHole,
};

export class Background implements IBackground {
  layer1: Layer;
  layer2: Layer;
  layers: Layer[];

  constructor(private readonly game: IGame) {
    this.layer1 = new Layer(this.game, BACKGROUNDS.geekBelt, BACKGROUND_SPEED);
    this.layer2 = new Layer(this.game, sprites.backgroundStars, STARS_SPEED);
    this.layers = [this.layer1, this.layer2];
  }

  /**
   * Changes the look of the background to that of a world.
   */
  setTheme(world: WorldDefinition) {
    this.layer1.sprite = BACKGROUNDS[world.background];
    this.layer1.speed = BACKGROUND_SPEED * world.scrollSpeed;
    this.layer2.speed = STARS_SPEED * world.scrollSpeed;
  }

  update(delta: number) {
    for (const layer of this.layers) {
      layer.update(delta);
    }
  }

  draw(context: CanvasRenderingContext2D) {
    this.layer1.draw(context); // Space, with clouds and planets
    this.layer2.draw(context); // Stars in front, that move faster
  }
}

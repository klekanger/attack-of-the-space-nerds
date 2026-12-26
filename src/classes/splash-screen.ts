import { drawSprite, sprites } from '../lib/assets';
import { type ISplashScreen } from '../types';

/**
 * What the canvas shows behind the intro screen: the picture of space that the title page
 * and the high score list lie on top of. The rest of the intro screen is HTML.
 */
export class SplashScreen implements ISplashScreen {
  draw(context: CanvasRenderingContext2D) {
    drawSprite(context, sprites.titleBackground, 0, 0);
  }
}

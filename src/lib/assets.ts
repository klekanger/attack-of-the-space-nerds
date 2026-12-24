import manifest from '../artwork/pixel/sprites.json';
import { PIXEL_SCALE } from '../constants';

// The pixel art is drawn by the scripts in the art folder (`pnpm run art`),
// which also write the sizes and frame counts to sprites.json
const spriteUrls = import.meta.glob<string>('../artwork/pixel/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

export type SpriteName = keyof typeof manifest;

export type Sprite = {
  image: HTMLImageElement;
  // The size of one frame in the image
  frameWidth: number;
  frameHeight: number;
  // The frames are next to each other in the image
  frames: number;
  // Milliseconds each frame of the animation is shown
  frameDuration: number;
  // The size on the canvas
  width: number;
  height: number;
};

function createImage(source: string): HTMLImageElement {
  const image = new Image();
  image.src = source;
  return image;
}

function createSprite(name: SpriteName): Sprite {
  const { file, width, height, frames, frameDuration } = manifest[name];

  return {
    image: createImage(spriteUrls[`../artwork/pixel/${file}`]),
    frameWidth: width,
    frameHeight: height,
    frames,
    frameDuration,
    width: width * PIXEL_SCALE,
    height: height * PIXEL_SCALE,
  };
}

/**
 * Every sprite in the game, created once and shared by all entities.
 * Add new artwork in the art folder instead of calling `new Image()` in a class.
 */
export const sprites = Object.fromEntries(
  Object.keys(manifest).map((name) => [name, createSprite(name as SpriteName)])
) as Record<SpriteName, Sprite>;

/**
 * Draws one frame of a sprite, enlarged to its size on the canvas.
 * The position is rounded, so that the pixels of the sprite stay square.
 *
 * @param context { CanvasRenderingContext2D } - Canvas context
 * @param sprite { Sprite } - The sprite to draw
 * @param x { number } - Left edge on the canvas
 * @param y { number } - Top edge on the canvas
 * @param frame { number } - Which frame of the animation to draw
 */
// eslint-disable-next-line max-params
export function drawSprite(
  context: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  frame = 0
) {
  context.drawImage(
    sprite.image,
    frame * sprite.frameWidth,
    0,
    sprite.frameWidth,
    sprite.frameHeight,
    Math.round(x),
    Math.round(y),
    sprite.width,
    sprite.height
  );
}

/**
 * Resolves when all images are ready to draw.
 * An image that fails to load does not stop the game from starting.
 */
export async function loadImages(): Promise<void> {
  await Promise.all(
    Object.values(sprites).map(async ({ image }) => {
      try {
        await image.decode();
      } catch {
        // Start the game anyway; the image is just not drawn
      }
    })
  );
}

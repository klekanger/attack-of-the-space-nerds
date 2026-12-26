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
  // A canvas when the picture is made from another one (see `recolorSprite`)
  image: HTMLImageElement | HTMLCanvasElement;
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

// The address of the picture of a sprite, for an `<img>` on the page
export function spriteUrl(name: SpriteName): string {
  return spriteUrls[`../artwork/pixel/${manifest[name].file}`];
}

/**
 * Makes a copy of a sprite where some colors are replaced by others, to use one picture
 * in several color schemes. Call it after the images have loaded.
 *
 * @param sprite { Sprite } - The sprite to copy
 * @param colors { Record<string, string> } - The colors to replace and what to replace them with, as `#rrggbb`
 * @returns { Sprite } - The copy, or the sprite itself where a canvas can not be read
 */
export function recolorSprite(
  sprite: Sprite,
  colors: Record<string, string>
): Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = sprite.frameWidth * sprite.frames;
  canvas.height = sprite.frameHeight;
  const context = canvas.getContext('2d');

  if (!context) return sprite;

  context.drawImage(sprite.image, 0, 0);
  const picture = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = picture;
  const toNumber = (color: string) => Number.parseInt(color.slice(1), 16);
  const replacements = new Map(
    Object.entries(colors).map(([from, to]) => [toNumber(from), toNumber(to)])
  );

  for (let i = 0; i < data.length; i += 4) {
    const to = replacements.get(
      data[i] * 0x1_00_00 + data[i + 1] * 0x1_00 + data[i + 2]
    );

    if (to !== undefined) {
      data[i] = Math.floor(to / 0x1_00_00);
      data[i + 1] = Math.floor(to / 0x1_00) % 0x1_00;
      data[i + 2] = to % 0x1_00;
    }
  }

  context.putImageData(picture, 0, 0);

  return { ...sprite, image: canvas };
}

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
        if (image instanceof HTMLImageElement) await image.decode();
      } catch {
        // Start the game anyway; the image is just not drawn
      }
    })
  );
}

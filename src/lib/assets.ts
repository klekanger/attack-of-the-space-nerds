import splashUrl from '../artwork/attack-of-the-space-nerds-splash-screen.webp';
import bigEarsUrl from '../artwork/bigEars.png';
import backgroundStarsUrl from '../artwork/foreground-stars.webp';
import backgroundGalaxyUrl from '../artwork/GalaxyUno.webp';
import playerProjectileUrl from '../artwork/laserGreen.png';
import enemyBombUrl from '../artwork/laserGreenShot.png';
import playerUrl from '../artwork/player.png';
import playerLeftUrl from '../artwork/playerLeft.png';
import playerRightUrl from '../artwork/playerRight.png';
import scaryGeekUrl from '../artwork/scaryGeek.png';

function createImage(source: string): HTMLImageElement {
  const image = new Image();
  image.src = source;
  return image;
}

/**
 * Every image in the game, created once and shared by all entities.
 * Add new artwork here instead of calling `new Image()` in a class.
 */
export const images = {
  player: createImage(playerUrl),
  playerLeft: createImage(playerLeftUrl),
  playerRight: createImage(playerRightUrl),
  playerProjectile: createImage(playerProjectileUrl),
  enemyBomb: createImage(enemyBombUrl),
  scaryGeek: createImage(scaryGeekUrl),
  bigEars: createImage(bigEarsUrl),
  backgroundGalaxy: createImage(backgroundGalaxyUrl),
  backgroundStars: createImage(backgroundStarsUrl),
  splash: createImage(splashUrl),
};

/**
 * Resolves when all images are ready to draw.
 * An image that fails to load does not stop the game from starting.
 */
export async function loadImages(): Promise<void> {
  await Promise.all(
    Object.values(images).map(async (image) => {
      try {
        await image.decode();
      } catch {
        // Start the game anyway; the image is just not drawn
      }
    })
  );
}

import { PIXEL_SCALE } from '../constants';

/**
 * Returns a random number between two values.
 * The returned value is no lower than (and may possibly equal) min, and is less than (and not equal) max.
 *
 * @param {number} min Minimum value
 * @param {number} max Maximum value
 * @returns {number} return value
 *
 */
export function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

/**
 * Keeps a number inside a range.
 *
 * @param {number} value The number to limit
 * @param {number} min The lowest value to return
 * @param {number} max The highest value to return
 * @returns {number} The value, or the limit it was outside of
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Moves a number towards a target, without passing it.
 *
 * @param {number} current The number to move
 * @param {number} target The number to move towards
 * @param {number} maxChange The most `current` can change
 * @returns {number} The new value
 */
export function approach(
  current: number,
  target: number,
  maxChange: number
): number {
  if (current < target) return Math.min(current + maxChange, target);
  return Math.max(current - maxChange, target);
}

/**
 * Makes a number random positive or negative
 *
 * @param {number} number_ Number to make positive or negative
 * @returns {number} A negative or positive version of `num`
 */
export function makeRandomPositiveOrNegative(number_: number): number {
  return number_ * (Math.round(Math.random()) * 2 - 1);
}

/**
 * Check if user is on a mobile device
 *
 * @returns {boolean} true if user is on a mobile device
 *
 */
export function isMobile(): boolean {
  return /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
    navigator.userAgent
  );
}

/**
 * Rounds a position or size on the canvas to whole pixels of the artwork,
 * so that what is drawn in code lines up with the pixel art.
 *
 * @param {number} value Canvas pixels
 * @returns {number} The nearest multiple of PIXEL_SCALE
 */
export function snapToPixel(value: number): number {
  return Math.round(value / PIXEL_SCALE) * PIXEL_SCALE;
}

// A score as it is shown on the screen, with at least six digits
export function padScore(score: number): string {
  return String(score).padStart(6, '0');
}

/**
 * Divides a text into lines of at most `maxLength` characters. A text with a colon is divided
 * after it first, and lines that are still too long are divided between words.
 */
export function wrapText(text: string, maxLength: number): string[] {
  if (text.length <= maxLength) return [text];

  const colon = text.indexOf(': ');
  if (colon !== -1) {
    return [text.slice(0, colon + 1), text.slice(colon + 2)].flatMap((part) =>
      wrapText(part, maxLength)
    );
  }

  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines.at(-1);

    if (last !== undefined && last.length + 1 + word.length <= maxLength) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }

  return lines;
}

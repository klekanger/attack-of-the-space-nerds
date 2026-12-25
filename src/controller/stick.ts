import type { ControllerKey } from '../remote/protocol';

// How far from the middle of the stick (as a part of its radius) the thumb must be before the ship moves
const DEAD_ZONE = 0.25;

/**
 * Turns the position of the thumb on the stick into the arrow keys it stands for.
 * The stick has eight directions, like a keyboard.
 *
 * @param x { number } - From -1 (far left) to 1 (far right)
 * @param y { number } - From -1 (top) to 1 (bottom)
 * @returns The arrow keys that are held down
 */
export function stickKeys(x: number, y: number): ControllerKey[] {
  const keys: ControllerKey[] = [];
  const distance = Math.hypot(x, y);
  if (distance < DEAD_ZONE) return keys;

  // In a diagonal direction both keys are held. That is the case when neither part is much smaller
  // than the other: the limit is 22.5 degrees from the axis.
  const limit = distance * Math.sin(Math.PI / 8);

  if (x < -limit) keys.push('ArrowLeft');
  if (x > limit) keys.push('ArrowRight');
  if (y < -limit) keys.push('ArrowUp');
  if (y > limit) keys.push('ArrowDown');

  return keys;
}

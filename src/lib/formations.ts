import type { Formation } from '../levels/types';
import { randomBetween } from './util';

const COLUMN_SPACING = 140;
const VEE_SPACING = 70;

export type FormationSlot = {
  // The horizontal middle of the enemy, in pixels. Undefined: the enemy picks its own place.
  centerX: number | undefined;
  // How far above the top of the screen the enemy starts, in pixels
  distanceAbove: number;
};

/**
 * Calculates where each enemy of a group starts.
 *
 * @param options { object } - The group to place
 * @param options.formation { Formation } - The shape of the group
 * @param options.count { number } - The number of enemies
 * @param options.gameWidth { number } - The width of the game, in pixels
 * @param options.x { number } - The middle of the group, from 0 (left edge) to 1 (right edge)
 * @param options.spread { number } - How much of the width a line or vee covers, from 0 to 1
 * @returns { FormationSlot[] } - One slot for each enemy
 */
export function formationSlots({
  formation,
  count,
  gameWidth,
  x = 0.5,
  spread = 0.6,
}: {
  formation: Formation;
  count: number;
  gameWidth: number;
  x?: number;
  spread?: number;
}): FormationSlot[] {
  const middle = (count - 1) / 2;

  return Array.from({ length: count }, (_, i) => {
    // From -0.5 (leftmost enemy) to 0.5 (rightmost enemy)
    const position = count > 1 ? i / (count - 1) - 0.5 : 0;
    const lineX = (x + position * spread) * gameWidth;

    if (formation === 'line') return { centerX: lineX, distanceAbove: 0 };

    if (formation === 'vee') {
      return {
        centerX: lineX,
        distanceAbove: Math.abs(i - middle) * VEE_SPACING,
      };
    }

    if (formation === 'column') {
      return { centerX: x * gameWidth, distanceAbove: i * COLUMN_SPACING };
    }

    return { centerX: undefined, distanceAbove: randomBetween(0, 150) };
  });
}

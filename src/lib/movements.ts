import type { IcalculateSineWave, IChaseMovement } from '../types';
import { clamp } from './util';

// How fast the sine wave swings, in radians per pixel the enemy falls
const SINE_WAVE_FREQUENCY = 0.01;

/**
 * Makes the enemy spaceship move in a sine wave across the whole viewport width
 */
export function calculateSineWave({
  yPosition,
  phase,
  viewportWidth,
}: IcalculateSineWave) {
  const amplitude = viewportWidth / 2;

  return (
    Math.sin(yPosition * SINE_WAVE_FREQUENCY + phase) * amplitude + amplitude
  );
}

/**
 * The phase that makes the sine wave of calculateSineWave pass a given x at a given y.
 */
export function sineWavePhaseAt({
  x,
  yPosition,
  viewportWidth,
}: {
  x: number;
  yPosition: number;
  viewportWidth: number;
}) {
  const amplitude = viewportWidth / 2;

  return (
    Math.asin(clamp((x - amplitude) / amplitude, -1, 1)) -
    yPosition * SINE_WAVE_FREQUENCY
  );
}

type Point = { x: number; y: number };

/**
 * The velocity that moves something in a straight line from one point towards another.
 *
 * @param from { Point } - Where it is now
 * @param to { Point } - Where it is going
 * @param speed { number } - How fast it moves
 */
export function velocityTowards(from: Point, to: Point, speed: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy) || 1;

  return { x: (dx / distance) * speed, y: (dy / distance) * speed };
}

/**
 * Chase movement - let the enemy spaceship chase the player spaceship
 */
export function chaseMovement({
  playerX,
  playerY,
  enemyX,
  enemyY,
  speed,
  delta,
  xMultiply = 4,
  yMultiply = 1,
  direction = 1,
}: IChaseMovement) {
  // Calculate the distance between the player and enemy spaceships
  const dx = playerX - enemyX;
  const dy = playerY - enemyY;
  const distance = Math.hypot(dx, dy);

  // Calculate the velocity needed to move towards the player
  const vx = (dx / distance) * speed * xMultiply;
  const vy = (dy / distance) * speed * yMultiply;

  // Add sinus wave to the x position, each enemy has a random direction
  const sinToAdd = Math.sin(enemyY / 40) * 4 * direction;

  // Update the enemy's position based on the velocity
  enemyX += (vx + sinToAdd) * delta;
  enemyY += vy * delta;

  // Return the updated position of the enemy spaceship
  return {
    x: enemyX,
    y: enemyY,
  };
}

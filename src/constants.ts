// Values that are used by more than one part of the game

// Kills within this time (in milliseconds) of each other build a combo
export const COMBO_WINDOW = 3 * 1000;

// How long (in milliseconds) a weapon from a power-up lasts
export const WEAPON_DURATION = 10 * 1000;

// The artwork is pixel art, and one pixel in it is this many pixels on the canvas
export const PIXEL_SCALE = 4;

// The most lives the player can have
export const MAX_LIVES = 5;

// The highest the score multiplier of a combo gets
export const MAX_MULTIPLIER = 8;

// Points for completing a level, multiplied by the level number and the lives left
export const CLEAR_BONUS = 50;

// The height of the bars at the top and bottom of the screen that show the score and the lives.
// The game is played between them.
export const HUD_BAR_HEIGHT = 22 * PIXEL_SCALE;

import type { IRect } from '../types';
import type { SpriteName } from './assets';

// The permanent upgrades the player can choose between when a world is completed.
// What each of them does is in the code that reads `game.upgrades`.

export type UpgradeName =
  | 'rapidFire'
  | 'twinShot'
  | 'extraLife'
  | 'bombBay'
  | 'shieldGenerator'
  | 'thrusters'
  | 'overclock'
  | 'luckyDrops';

export type UpgradeDefinition = {
  title: string;
  // The description, as the lines it is shown on
  lines: string[];
  // How many times the upgrade can be chosen
  maxLevel: number;
  sprite: SpriteName;
};

export const UPGRADES: Record<UpgradeName, UpgradeDefinition> = {
  rapidFire: {
    title: 'Rapid fire',
    lines: ['Shoot 20 %', 'faster'],
    maxLevel: 3,
    sprite: 'upgradeRapidFire',
  },
  twinShot: {
    title: 'Twin shot',
    lines: ['Two shots', 'side by side'],
    maxLevel: 1,
    sprite: 'upgradeTwinShot',
  },
  extraLife: {
    title: 'Extra life',
    lines: ['One more life'],
    maxLevel: Infinity,
    sprite: 'upgradeExtraLife',
  },
  bombBay: {
    title: 'Bomb bay',
    lines: ['One more bomb,', 'and room for', 'one more'],
    maxLevel: 2,
    sprite: 'upgradeBombBay',
  },
  shieldGenerator: {
    title: 'Shield',
    lines: ['A new shield', 'on every level'],
    maxLevel: 1,
    sprite: 'upgradeShieldGenerator',
  },
  thrusters: {
    title: 'Thrusters',
    lines: ['The ship flies', '15 % faster'],
    maxLevel: 2,
    sprite: 'upgradeThrusters',
  },
  overclock: {
    title: 'Overclock',
    lines: ['Weapons from', 'power-ups last', '50 % longer'],
    maxLevel: 2,
    sprite: 'upgradeOverclock',
  },
  luckyDrops: {
    title: 'Lucky',
    lines: ['Enemies leave', 'more power-ups'],
    maxLevel: 2,
    sprite: 'upgradeLuckyDrops',
  },
};

export const UPGRADE_NAMES = Object.keys(UPGRADES) as UpgradeName[];

// How much each level of an upgrade adds
export const RAPID_FIRE_BONUS = 0.2;
export const THRUSTERS_BONUS = 0.15;
export const OVERCLOCK_BONUS = 0.5;
export const LUCKY_DROPS_BONUS = 0.5;

// How many upgrades the player can choose between
export const UPGRADE_CHOICES = 3;

const CARD_WIDTH = 270;
const CARD_HEIGHT = 400;
const CARD_GAP = 30;
const CARD_TOP = 600;

export function noUpgrades(): Record<UpgradeName, number> {
  return Object.fromEntries(UPGRADE_NAMES.map((name) => [name, 0])) as Record<
    UpgradeName,
    number
  >;
}

/**
 * Where the cards with the upgrades to choose between are on the canvas.
 * Used both to draw them and to find the card that is clicked.
 *
 * @param count { number } - The number of cards
 * @param gameWidth { number } - The width of the canvas
 */
export function upgradeCardRects(count: number, gameWidth: number): IRect[] {
  const totalWidth = count * CARD_WIDTH + (count - 1) * CARD_GAP;
  const left = (gameWidth - totalWidth) / 2;

  return Array.from({ length: count }, (_, index) => ({
    x: left + index * (CARD_WIDTH + CARD_GAP),
    y: CARD_TOP,
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  }));
}

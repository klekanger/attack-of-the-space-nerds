// The types that levels are described with. The levels themselves are in worlds.ts.

export type EnemyName =
  | 'scaryGeek'
  | 'bigEars'
  | 'meteor'
  | 'diver'
  | 'coolNerd'
  | 'sniper'
  | 'bug'
  | 'turret'
  | 'glitch'
  | 'mine';

export type BossName =
  'megaGeek' | 'lordBigEars' | 'captainCool' | 'sysadmin' | 'professorParadox';

/**
 * How the enemies of a group are placed when they fly in from the top:
 * - line: side by side
 * - vee: a V with the middle enemy first
 * - column: behind each other
 * - random: anywhere along the top
 */
export type Formation = 'line' | 'vee' | 'column' | 'random';

// A group of enemies of the same type that arrive together
export type SpawnGroup = {
  enemy: EnemyName;
  count: number;
  formation: Formation;
  // Milliseconds after the start of the wave. 0 if left out.
  at?: number;
  // Where the middle of the group is, from 0 (left edge) to 1 (right edge). 0.5 if left out.
  x?: number;
  // How much of the screen width a line or vee covers, from 0 to 1. 0.6 if left out.
  spread?: number;
  // Milliseconds between each enemy. All arrive at the same time if left out.
  interval?: number;
};

// A wave is over when all its groups have arrived and the screen is empty
export type Wave = SpawnGroup[];

export type LevelDefinition = {
  name: string;
  // Makes the enemies faster and more aggressive. 1 is the easiest.
  difficulty: number;
  waves: Wave[];
  // The boss that comes after the last wave
  boss?: BossName;
};

export type BackgroundName =
  'geekBelt' | 'nerdNebula' | 'mothership' | 'serverFarm' | 'blackHole';

export type WorldDefinition = {
  name: string;
  background: BackgroundName;
  // How fast the background scrolls. 1 is normal.
  scrollSpeed: number;
  levels: LevelDefinition[];
};

// A level together with where it is in the game
export type LevelEntry = {
  world: WorldDefinition;
  level: LevelDefinition;
  // Both are counted from 1
  worldNumber: number;
  levelInWorld: number;
};

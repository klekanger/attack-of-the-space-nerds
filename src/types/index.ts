import type { LevelEntry, WorldDefinition } from '../levels/types';
import type { Sprite } from '../lib/assets';
import type { SkillName, SkillRules } from '../lib/skills';
import type { UpgradeName } from '../lib/upgrades';

export enum GameMode {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  DIETRANSITION = 'DIETRANSITION',
  LEVELTRANSITION = 'LEVELTRANSITION',
  // The player chooses an upgrade after a boss
  UPGRADE = 'UPGRADE',
  GAMEOVER = 'GAMEOVER',
}

export type WeaponType = 'single' | 'spread' | 'laser';
export type PowerUpType = 'spread' | 'laser' | 'shield' | 'bomb';

export type IPowerUp = IRect & {
  type: PowerUpType;
  age: number;
  markedForDeletion: boolean;

  update(delta: number): void;
  draw(context: CanvasRenderingContext2D): void;
};

// A rectangle, used for collision detection
export type IRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

// Visual effects that are drawn on top of the game, like sparks and shockwaves
export type IEffect = {
  markedForDeletion: boolean;

  update(delta: number): void;
  draw(context: CanvasRenderingContext2D): void;
};

export type ISetupIntroScreen = {
  introPlaceholder: HTMLElement;
  introMusic: IIntroMusic;
  introScreenHtml: string;
  game: IGame;
  // The connection to a phone that is used as controller
  remote: IRemoteController;
};

// The intro screen that is on the page now
export type IIntroScreen = {
  // Moves its time forward, so that its pages take turns
  update(delta: number): void;
};

export type IIntroMusic = {
  // Starts the music, or lets it start as soon as the browser allows sound
  play(): void;
  pause(): void;
};

export type IRemoteController = {
  // The link that the phone opens
  url: string;
  status: 'connecting' | 'waiting' | 'connected' | 'replaced';
  isOpen: boolean;
  onStatus: (() => void) | undefined;
  open(): void;
};

export type IBackground = {
  layer1: ILayer;
  layer2: ILayer;
  layers: ILayer[];

  setTheme(world: WorldDefinition): void;
  update(delta: number): void;
  draw(context: CanvasRenderingContext2D): void;
};

// A text that is shown in the middle of the screen for a while
export type IBanner = {
  title: string;
  subtitle: string;
  extraText?: string;
  // Milliseconds the banner is shown, and how many of them that are left
  duration: number;
  remaining: number;
  // A warning is red and blinks
  isWarning?: boolean;
};

// The part of the level runner that the rest of the game uses
export type ILevelRunner = {
  levelNumber: number;
  readonly levelCount: number;
  // The level as it is shown to the player, for example 2-3
  readonly label: string;
  readonly current: LevelEntry;
  // True for the level that ends a world
  readonly isLastLevelOfWorld: boolean;
};

export type ILayer = {
  y: number;
  sprite: Sprite;
  speed: number;

  update(delta: number): void;
  draw(context: CanvasRenderingContext2D): void;
};

export type ISplashScreen = {
  context: CanvasRenderingContext2D | undefined;
  width: number;
  height: number;
  backgroundColor: string;
  textColor1: string;
  textColor2: string;
  textColor3: string;
  textPressToPlay: string;
  pressToPlayTextLength: number;
  pressToPlayTextHeight: number;
  textBoundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  font: string;
  highlightText: boolean;
  mouseX: number;
  mouseY: number;
  isMouseDown: boolean;
  isHoveringPressToPlay: boolean;

  update(delta: number): void;
  draw(context: CanvasRenderingContext2D): void;
  hasPressInsideTextBoundingBox(): boolean;
};

export type IPlayer = {
  width: number;
  height: number;
  frame: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  maxSpeed: number;
  maxSpeedY: number;
  projectiles: Array<Required<IProjectile>>;
  shootTimer: number;
  canShoot: boolean;
  isDestroyed: boolean;
  invincibleTimer: number;
  readonly isInvincible: boolean;
  readonly hitbox: IRect;
  weapon: WeaponType;
  weaponTimer: number;
  // How long the weapon lasted when the player got it, in milliseconds
  weaponDuration: number;
  hasShield: boolean;
  shotsPerSecond: number;
  dragTarget: { x: number; y: number } | undefined;
  steerBy(distanceX: number, distanceY: number): void;
  stopSteering(): void;
  sfxShoot: IShoot;
  sfxPlayerExplosion: IPlayerExplosion;

  reset(): void;
  setWeapon(weapon: WeaponType): void;
  update(delta: number): void;
  draw(context: CanvasRenderingContext2D): void;
  shoot(): void;
};

export type IProjectile = {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  velocityX: number;
  damage: number;
  piercing: boolean;
  direction: 'up' | 'down';
  selectDirection: Record<string, number>;
  markedForDeletion: boolean;

  update(delta: number): void;
  draw(context: CanvasRenderingContext2D): void;
  hasHit(target: unknown): boolean;
  registerHit(target: unknown): void;
};

export type IParticle = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  direction: number;
  velocityX: number;
  velocityY: number;
  markedForDeletion: boolean;
  color: string;
  currentAlpha: number;

  update(delta: number): void;
  calculateVelocity(): { x: number; y: number };
  draw(context: CanvasRenderingContext2D): void;
};

export type IInputHandler = {
  canvas: HTMLCanvasElement;
  mouseX: number;
  mouseY: number;
  isMouseDown: boolean;

  setKeyboardEventListeners(): void;
  setMouseEventListeners(): void;
  getMousePosition(
    event: MouseEvent | TouchInit,
    canvas: HTMLCanvasElement
  ): { x: number; y: number };
};

export type IUi = {
  fontSize: number;
  fontFamily: string;
  textColor: string;

  draw(context: CanvasRenderingContext2D): void;
};

export type IGame = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D | undefined;
  width: number;
  height: number;

  background: IBackground;
  splashScreen: ISplashScreen;
  ui: IUi;

  player: IPlayer;
  inputHandler: IInputHandler;

  keys: string[];
  enemyWave: IEnemy[];
  levelRunner: ILevelRunner;
  banner: IBanner | undefined;
  hasWon: boolean;
  readonly boss: IBoss | undefined;
  particles: IParticle[];
  effects: IEffect[];
  powerUps: IPowerUp[];
  bombs: number;
  readonly maxBombs: number;
  // The difficulty the player has chosen, and what it does to the game
  skill: SkillName;
  readonly rules: SkillRules;
  // How many times each upgrade is chosen in this game
  upgrades: Record<UpgradeName, number>;
  // What the player can choose between right now
  upgradeChoices: UpgradeName[];
  combo: number;
  comboTimer: number;
  readonly multiplier: number;
  highScore: number;
  isNewHighScore: boolean;
  // The place the last game got on the global high score list, and whether the player is typing a name for it
  globalRank: number | undefined;
  isEnteringName: boolean;
  readonly gameCount: number;
  readonly gameSpeed: number;
  score: number;
  lives: number;
  readonly level: number;
  readonly difficulty: number;
  gameMode: GameMode;
  audioEnabled: boolean;
  // The player has touched the screen, so show the buttons and texts for touch
  usesTouch: boolean;
  update(delta: number): void;
  draw(context: CanvasRenderingContext2D): void;
  enemyShoot(enemy: IEnemy): void;
  createParticles(particleCount: number, enemyToBlowUp: IRect): void;
  createSparks(x: number, y: number, count: number, maxSpeed: number): void;
  createExplosion(target: IRect, size: number): void;
  detectCollision(rect1: IRect, rect2: IRect): boolean;
  shakeScreen(magnitude: number, duration: number): void;
  freeze(duration: number): void;
  addScore(points: number): void;
  damageEnemy(enemy: IEnemy, damage: number): void;
  killEnemy(enemy: IEnemy): void;
  dropPowerUp(centerX: number, centerY: number): void;
  startLevel(levelNumber: number, extraText?: string): void;
  completeLevel(): void;
  showBanner(banner: Omit<IBanner, 'remaining'>): void;
  collectPowerUp(powerUp: IPowerUp): void;
  useBomb(): void;
  chooseUpgrade(index: number): void;
  chooseUpgradeAt(x: number, y: number): void;
  pause(): void;
  togglePause(): void;
  initGame(fullReset: boolean): void;
  updateTimers(delta: number): void;
  setTimedGameMode(mode: GameMode, duration: number, nextMode: GameMode): void;
  respawnPlayer(invincible?: boolean): void;
  explodeAllEnemies(): void;
  explodePlayer(): void;
};

export type IEnemy = {
  markedForDeletion: boolean;
  sprite: Sprite;
  x: number;
  xStart: number;
  y: number;
  width: number;
  height: number;
  frame: number;
  speed: number;
  verticalSpeed: number;
  lives: number;
  sfxHit: IHit;
  sfxExplosion: IExplosion1;
  canShoot: boolean;
  shootTimer: number;
  shootInterval: number;
  animationTimer: number;
  hitFlashTimer: number;
  killFreeze: number;
  readonly hitbox: IRect;
  isBomb: boolean;
  isBoss: boolean;
  readonly invulnerable: boolean;
  readonly hitScore: number;
  killScore: number;
  dropsPowerUp: boolean;
  direction?: number;

  update(delta: number): void;
  move(delta: number): void;
  placeAt(x: number, y: number): void;
  shoot(): void;
  blocks(projectile: IProjectile): boolean;
  onDestroyed(): void;
  draw(context: CanvasRenderingContext2D): void;
  playHitSound(): void;
  playExplosionSound(): void;
};

export type IBoss = IEnemy & {
  name: string;
  maxLives: number;
  // 1, 2 or 3. A boss gets new attacks in each phase.
  phase: number;
  isEntering: boolean;
};

// Interfaces for all sfxtypes
export type IShoot = {
  play(): void;
};

export type IHit = {
  play(): void;
};

export type IExplosion1 = {
  play(): void;
};

export type IPlayerExplosion = {
  play(): void;
};

export type IChaseMovement = {
  playerX: number;
  playerY: number;
  enemyX: number;
  enemyY: number;
  speed: number;
  delta: number;
  xMultiply?: number;
  yMultiply?: number;
  direction?: number;
};

export type IcalculateSineWave = {
  yPosition: number;
  // Where in the wave the enemy starts, in radians
  phase: number;
  viewportWidth: number;
};

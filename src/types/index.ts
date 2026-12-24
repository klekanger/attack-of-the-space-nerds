import type { LevelEntry, WorldDefinition } from '../levels/types';

export enum GameMode {
  INTRO = 'INTRO',
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  DIETRANSITION = 'DIETRANSITION',
  LEVELTRANSITION = 'LEVELTRANSITION',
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
  introMusic: HTMLAudioElement;
  introScreenHtml: string;
  game: IGame;
};

export type IBackground = {
  layer1: ILayer;
  layer2: ILayer;
  layers: ILayer[];
  tint: string | undefined;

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
};

export type ILayer = {
  width: number;
  height: number;
  x: number;
  y: number;
  mirrored: boolean;
  image: HTMLImageElement;
  speed: number;

  update(delta: number): void;
  draw(context: CanvasRenderingContext2D): void;
};

export type ISplashScreen = {
  context: CanvasRenderingContext2D | undefined;
  width: number;
  height: number;
  zoom: number;
  zoomDirection: number;
  splashImage: HTMLImageElement;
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
  xOffset: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  maxSpeed: number;
  maxSpeedY: number;
  playerImages: HTMLImageElement[];
  imageToDraw: HTMLImageElement;
  projectiles: Array<Required<IProjectile>>;
  shootTimer: number;
  canShoot: boolean;
  isDestroyed: boolean;
  invincibleTimer: number;
  readonly isInvincible: boolean;
  readonly hitbox: IRect;
  weapon: WeaponType;
  weaponTimer: number;
  hasShield: boolean;
  shotsPerSecond: number;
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
  image: HTMLImageElement;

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
  colorVariation(
    color: { r: number; g: number; b: number },
    variation: number
  ): string;
  randomColor(): { r: number; g: number; b: number };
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
    event: MouseEvent,
    canvas: HTMLCanvasElement
  ): { x: number; y: number };
};

export type IUi = {
  fontSize: number;
  fontFamily: string;
  textColor: string;
  playerImage: HTMLImageElement;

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
  combo: number;
  comboTimer: number;
  readonly multiplier: number;
  highScore: number;
  isNewHighScore: boolean;
  readonly gameSpeed: number;
  score: number;
  lives: number;
  readonly level: number;
  readonly difficulty: number;
  gameMode: GameMode;
  audioEnabled: boolean;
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
  image: HTMLImageElement;
  x: number;
  xStart: number;
  y: number;
  width: number;
  height: number;
  frame: number;
  maxFrame: number;
  speed: number;
  verticalSpeed: number;
  multisprite: boolean;
  lives: number;
  sfxHit: IHit;
  sfxExplosion: IExplosion1;
  canShoot: boolean;
  shootTimer: number;
  shootInterval: number;
  animationTimer: number;
  animationInterval: number;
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

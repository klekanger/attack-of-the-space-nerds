import { COMBO_WINDOW } from '../constants';
import type { WorldDefinition } from '../levels/types';
import { WORLDS } from '../levels/worlds';
import { sprites } from '../lib/assets';
import { loadPlayerName, submitScore } from '../lib/global-scores';
import { loadHighScore, saveHighScore } from '../lib/high-score';
import { type ScoreResult } from '../lib/leaderboard';
import { SKILLS, type SkillName, type SkillRules } from '../lib/skills';
import {
  LUCKY_DROPS_BONUS,
  noUpgrades,
  UPGRADE_CHOICES,
  UPGRADE_NAMES,
  upgradeCardRects,
  UPGRADES,
  type UpgradeName,
} from '../lib/upgrades';
import { randomBetween } from '../lib/util';
import {
  GameMode,
  type IBanner,
  type IEffect,
  type IGame,
  type IRect,
  type PowerUpType,
} from '../types';
import { Background } from './background';
import { type Boss } from './boss';
import { Explosion, Shockwave, Spark } from './effects';
import { EnemyBomb, type Enemy } from './enemy';
import { InputHandler } from './input-handler';
import { LevelRunner } from './level-runner';
import { Particle } from './particle';
import { Player } from './player';
import { PowerUp } from './power-up';
import { Explosion1, PowerUpPickup } from './sfx';
import { SplashScreen } from './splash-screen';
import { Ui } from './ui';

const SECONDS_BEFORE_IDLE = 20 * 1000;
const SECONDS_DIE_TRANSITION = 2 * 1000;
const SECONDS_LEVEL_TRANSITION = 2 * 1000;
// The time from a boss is killed until the player can choose an upgrade
const SECONDS_BEFORE_UPGRADE = 2.5 * 1000;
const INITIAL_LIVES = 3;
const MAX_LIVES = 5;
const SECONDS_BEFORE_RESPAWN = 2 * 1000;
const SECONDS_INVINCIBLE = 2 * 1000;
const SECONDS_INVINCIBLE_AFTER_SHIELD = 800;
const HIT_FLASH_DURATION = 80;
const PLAYER_HIT_FREEZE = 120;
const SPARK_COLORS = [
  'rgb(255 255 255)',
  'rgb(255 240 138)',
  'rgb(255 201 60)',
  'rgb(240 138 44)',
];
// Explosions from this size use the big explosion sprite
const BIG_EXPLOSION_SIZE = 2;
const INITIAL_GAMESPEED = 0.01;
const GAMESPEED_INCREASE = 0.002;
const INITIAL_BOMBS = 1;
const MAX_BOMBS = 3;
const BOMB_DAMAGE = 3;
const BOMB_FLASH_DURATION = 300;
const KILLS_PER_MULTIPLIER = 3;
const MAX_MULTIPLIER = 8;
const LEVEL_BANNER_DURATION = 2500;
// Points for completing a level, multiplied by the level number and the lives left
const CLEAR_BONUS = 50;
// The most debris a single hit throws out
const MAX_HIT_PARTICLES = 50;
// The debris when all enemies blow up at the same time
const MAX_DEBRIS_PER_ENEMY = 250;
const MAX_DEBRIS_IN_TOTAL = 800;

// The power-ups an enemy can leave behind. A higher weight makes a type more common.
const POWER_UP_WEIGHTS: Array<{ type: PowerUpType; weight: number }> = [
  { type: 'spread', weight: 30 },
  { type: 'laser', weight: 25 },
  { type: 'shield', weight: 25 },
  { type: 'bomb', weight: 20 },
];

// Picks a random item, where items with a higher weight are picked more often
function pickWeighted<T extends { weight: number }>(items: T[]): T {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let pick = Math.random() * totalWeight;

  for (const item of items) {
    pick -= item.weight;
    if (pick < 0) return item;
  }

  return items.at(-1)!;
}

export class Game implements IGame {
  width: number;
  height: number;
  background: Background;
  splashScreen: SplashScreen;
  player: Player;
  inputHandler: InputHandler;
  ui: Ui;
  keys: string[];
  enemyWave: Enemy[];
  levelRunner: LevelRunner;
  banner: IBanner | undefined;
  hasWon: boolean;
  particles: Particle[];
  effects: IEffect[];
  powerUps: PowerUp[];
  bombs: number;
  usesTouch: boolean;
  skill: SkillName;
  upgrades: Record<UpgradeName, number>;
  upgradeChoices: UpgradeName[];
  combo: number;
  comboTimer: number;
  highScore: number;
  isNewHighScore: boolean;
  // The name on the global high score list. Without one, the scores are not sent to it.
  playerName: string;
  // The place of the last game on the global high score list, when the list has answered
  globalRank: number | undefined;
  // The score that is on its way to the global list
  private scoreRequest: Promise<ScoreResult | undefined> | undefined;
  sfxBomb: Explosion1;
  sfxPowerUp: PowerUpPickup;
  score: number;
  lives: number;

  #gameMode: GameMode;
  #audioEnabled: boolean;
  // Timed change of game mode, counted down in the update method
  #modeTimer: { remaining: number; nextMode: GameMode } | undefined;
  // Time until an exploded player is back in the start position. 0 when not waiting.
  #respawnTimer: number;
  // The game stands still while this is above 0, to give big hits more impact
  #freezeTimer: number;
  #shake: { remaining: number; duration: number; magnitude: number };
  #shakeOffset: { x: number; y: number };
  // The screen flashes white while this is above 0
  #flashTimer: number;

  constructor(
    public readonly canvas: HTMLCanvasElement,
    public readonly context: CanvasRenderingContext2D | undefined,
    worlds: WorldDefinition[] = WORLDS
  ) {
    this.width = canvas.width;
    this.height = canvas.height;
    this.background = new Background(this);
    this.splashScreen = new SplashScreen(this);
    this.ui = new Ui(this);
    this.player = new Player(this);
    this.inputHandler = new InputHandler(this);
    this.keys = [];
    this.enemyWave = [];
    this.levelRunner = new LevelRunner(this, worlds);
    this.banner = undefined;
    this.hasWon = false;
    this.particles = [];
    this.effects = [];
    this.powerUps = [];
    this.bombs = INITIAL_BOMBS;
    this.usesTouch = false;
    this.skill = 'easy'; // The intro screen sets what the player has chosen
    this.upgrades = noUpgrades();
    this.upgradeChoices = [];
    this.combo = 0; // Kills in a row without a long break
    this.comboTimer = 0;
    this.highScore = loadHighScore();
    this.isNewHighScore = false;
    this.playerName = loadPlayerName();
    this.globalRank = undefined;
    this.sfxBomb = new Explosion1();
    this.sfxPowerUp = new PowerUpPickup();
    this.score = 0;
    this.lives = INITIAL_LIVES;

    this.#gameMode = GameMode.IDLE;
    this.#audioEnabled = true;
    this.#modeTimer = undefined;
    this.#respawnTimer = 0;
    this.#freezeTimer = 0;
    this.#shake = { remaining: 0, duration: 1, magnitude: 0 };
    this.#shakeOffset = { x: 0, y: 0 };
    this.#flashTimer = 0;
  }

  /**
   * Game update method.
   * All game logic goes here. Updates on every frame.
   * @param delta { number } - Time since last frame
   */
  update(delta: number) {
    this.updateScreenShake(delta);
    if (this.#flashTimer > 0) this.#flashTimer -= delta;

    // Freeze the game for a moment after a big hit
    if (this.#freezeTimer > 0) {
      this.#freezeTimer -= delta;
      return;
    }

    this.updateTimers(delta);

    this.background.update(delta);
    this.player.update(delta);

    // Run update method on all particles, and remove those we don't need anymore
    for (const particle of this.particles) {
      particle.update(delta);
    }

    this.particles = this.particles.filter(
      (particle) => !particle.markedForDeletion
    );

    for (const effect of this.effects) {
      effect.update(delta);
    }

    this.effects = this.effects.filter((effect) => !effect.markedForDeletion);

    // The combo ends when it takes too long between kills
    if (this.comboTimer > 0) {
      this.comboTimer -= delta;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    this.updatePowerUps(delta);

    if (this.banner) {
      this.banner.remaining -= delta;
      if (this.banner.remaining <= 0) this.banner = undefined;
    }

    // Everything the enemies have on the screen blows up when the player does
    if (
      this.#gameMode === GameMode.DIETRANSITION ||
      this.#gameMode === GameMode.GAMEOVER
    ) {
      this.explodeAllEnemies();
    }

    // Send in the enemies of the level
    if (this.#gameMode === GameMode.PLAYING) this.levelRunner.update(delta);

    this.updateEnemies(delta);
  }

  // Moves the power-ups, and gives them to the player when they are collected
  updatePowerUps(delta: number) {
    for (const powerUp of this.powerUps) {
      powerUp.update(delta);

      if (
        !this.player.isDestroyed &&
        this.detectCollision(this.player, powerUp)
      ) {
        this.collectPowerUp(powerUp);
      }
    }

    this.powerUps = this.powerUps.filter(
      (powerUp) => !powerUp.markedForDeletion
    );
  }

  // Moves the enemies, lets them shoot, and handles what they collide with
  updateEnemies(delta: number) {
    const playerHitbox = this.player.hitbox;
    // The enemies live in faster time at a higher difficulty
    const enemyDelta = delta * this.rules.enemySpeed;

    for (const enemy of this.enemyWave) {
      enemy.update(enemyDelta);

      if (
        !this.player.isDestroyed &&
        !this.player.isInvincible &&
        !enemy.markedForDeletion &&
        this.detectCollision(playerHitbox, enemy.hitbox)
      ) {
        if (this.player.hasShield) this.breakShield(enemy);
        else this.loseLife(enemy);
        if (this.#gameMode === GameMode.GAMEOVER) break; // The enemies are gone
      }

      // Detect projectile hits vs enemies
      for (const projectile of this.player.projectiles) {
        if (
          !enemy.markedForDeletion &&
          !projectile.markedForDeletion &&
          !projectile.hasHit(enemy) &&
          this.detectCollision(projectile, enemy)
        ) {
          projectile.registerHit(enemy);
          this.createSparks(projectile.x, enemy.y + enemy.height * 0.8, 6, 0.4);

          if (enemy.blocks(projectile)) enemy.playHitSound();
          else this.damageEnemy(enemy, projectile.damage);
        }
      }

      if (enemy.canShoot) {
        if (enemy.shootTimer > 0) {
          enemy.shootTimer -= enemyDelta;
        } else {
          enemy.shootTimer = enemy.shootInterval;
          enemy.shoot();
        }
      }
    }

    // Remove enemies that have been killed
    this.enemyWave = this.enemyWave.filter((enemy) => !enemy.markedForDeletion);
  }

  /**
   * Game render method.
   * Draws background, player, enemies, particles, etc.
   * @param context { CanvasRenderingContext2D } - The canvas context
   */
  draw(context: CanvasRenderingContext2D) {
    // Everything except the score and lives moves when the screen shakes
    context.save();
    context.translate(this.#shakeOffset.x, this.#shakeOffset.y);

    this.background.draw(context);

    this.player.draw(context);

    for (const particle of this.particles) {
      particle.draw(context);
    }

    // Draw the bombs before the other enemies, so that the bombs appear underneath the enemies
    for (const enemy of this.enemyWave) {
      if (enemy.isBomb) enemy.draw(context);
    }

    for (const enemy of this.enemyWave) {
      if (!enemy.isBomb) enemy.draw(context);
    }

    for (const powerUp of this.powerUps) {
      powerUp.draw(context);
    }

    // Sparks and shockwaves glow: their colors are added to what is underneath
    context.globalCompositeOperation = 'lighter';
    for (const effect of this.effects) {
      effect.draw(context);
    }

    context.restore();

    // White flash when a bomb goes off
    if (this.#flashTimer > 0) {
      context.save();
      context.globalAlpha = 0.6 * (this.#flashTimer / BOMB_FLASH_DURATION);
      context.fillStyle = 'white';
      context.fillRect(0, 0, this.width, this.height);
      context.restore();
    }

    // Draw score, lives, etc.
    this.ui.draw(context);
  }

  /**
   * Takes a life from the player, who has crashed into an enemy or been hit by a bomb.
   *
   * @param enemy { Enemy } - What the player was hit by
   */
  loseLife(enemy: Enemy) {
    this.createParticles(250, enemy); // Player collided with enemy
    this.explodePlayer();
    this.lives--;
    this.levelRunner.restartWave();
    this.combo = 0;
    this.comboTimer = 0;

    if (this.lives < 1) {
      this.lives = 0;
      this.endGame(false);
    } else {
      // Not completely dead yet...
      // Set the game mode to die transition for ? seconds
      // and then back to playing
      this.setTimedGameMode(
        GameMode.DIETRANSITION,
        SECONDS_DIE_TRANSITION,
        GameMode.PLAYING
      );

      // Move the player back to the start position after 2 seconds
      this.#respawnTimer = SECONDS_BEFORE_RESPAWN;
    }

    if (!enemy.isBoss) enemy.markedForDeletion = true;
  }

  /**
   * The shield takes the hit instead of the player, and is gone afterwards.
   *
   * @param enemy { Enemy } - What hit the shield
   */
  breakShield(enemy: Enemy) {
    this.player.hasShield = false;
    this.player.invincibleTimer = SECONDS_INVINCIBLE_AFTER_SHIELD;
    enemy.playExplosionSound();

    // A boss is not hurt by crashing into the shield
    if (!enemy.isBoss) {
      enemy.markedForDeletion = true;
      this.createExplosion(enemy, 1);
    }

    this.effects.push(
      new Shockwave(
        this.player.x + this.player.width / 2,
        this.player.y + this.player.height / 2,
        180,
        400
      )
    );
    this.shakeScreen(8, 250);
    this.freeze(50);
  }

  /**
   * Adds points to the score, multiplied by the combo multiplier.
   */
  addScore(points: number) {
    this.score += points * this.multiplier * this.rules.scoreBonus;
  }

  // The score multiplier goes up for every third kill in a combo
  get multiplier(): number {
    return Math.min(
      1 + Math.floor(this.combo / KILLS_PER_MULTIPLIER),
      MAX_MULTIPLIER
    );
  }

  // Sends the score to the global high score list, and keeps the place it got
  async sendScore() {
    if (!this.playerName || this.score <= 0) return;

    const request = submitScore({
      name: this.playerName,
      score: this.score,
      skill: this.skill,
      level: this.level,
      hasWon: this.hasWon,
    });
    this.scoreRequest = request;

    const result = await request;
    // A new game may have started while the list answered
    if (this.scoreRequest === request) this.globalRank = result?.rank;
  }

  // Saves the score as the new high score, if it is one
  updateHighScore() {
    if (this.score <= this.highScore) return;

    this.highScore = this.score;
    this.isNewHighScore = true;
    saveHighScore(this.highScore);
  }

  /**
   * Damages an enemy, and kills it if it has no lives left.
   * Gives points for the hit (for most enemies as many as the enemy had lives).
   *
   * @param enemy { Enemy } - The enemy that is hit
   * @param damage { number } - The number of lives the enemy loses
   */
  damageEnemy(enemy: Enemy, damage: number) {
    if (enemy.invulnerable) return;

    enemy.playHitSound();
    this.createParticles(Math.min(enemy.lives * 10, MAX_HIT_PARTICLES), enemy);
    enemy.hitFlashTimer = HIT_FLASH_DURATION;

    this.addScore(enemy.hitScore);
    enemy.lives -= damage;

    if (enemy.lives < 1) this.killEnemy(enemy);
  }

  /**
   * Removes an enemy that the player has killed, with an explosion.
   * Builds the combo, and sometimes leaves a power-up behind.
   *
   * @param enemy { Enemy } - The enemy to kill
   */
  killEnemy(enemy: Enemy) {
    enemy.markedForDeletion = true;
    enemy.playExplosionSound();
    this.createExplosion(enemy, 1);
    this.shakeScreen(enemy.killFreeze / 6, 150);
    this.freeze(enemy.killFreeze);

    if (!enemy.isBomb) {
      this.combo++;
      this.comboTimer = COMBO_WINDOW;
    }

    this.addScore(enemy.killScore);
    enemy.onDestroyed();

    const powerUpChance =
      this.rules.powerUpChance *
      (1 + this.upgrades.luckyDrops * LUCKY_DROPS_BONUS);

    if (enemy.dropsPowerUp && Math.random() < powerUpChance) {
      this.dropPowerUp(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
    }
  }

  /**
   * Adds a random power-up to the game.
   *
   * @param centerX { number } - Where the middle of the power-up is
   * @param centerY { number } - Where the middle of the power-up is
   */
  dropPowerUp(centerX: number, centerY: number) {
    this.powerUps.push(
      new PowerUp(this, pickWeighted(POWER_UP_WEIGHTS).type, centerX, centerY)
    );
  }

  /**
   * Gives the player what is in a power-up.
   *
   * @param powerUp { PowerUp } - The power-up the player has flown into
   */
  collectPowerUp(powerUp: PowerUp) {
    powerUp.markedForDeletion = true;

    if (powerUp.type === 'shield') this.player.hasShield = true;
    else if (powerUp.type === 'bomb')
      this.bombs = Math.min(this.bombs + 1, this.maxBombs);
    else this.player.setWeapon(powerUp.type);

    this.createSparks(
      powerUp.x + powerUp.width / 2,
      powerUp.y + powerUp.height / 2,
      12,
      0.4
    );
    if (this.audioEnabled) this.sfxPowerUp.play();
  }

  /**
   * Sets off a bomb, if the player has one. It removes everything the enemies have shot,
   * and damages all enemies on the screen.
   */
  useBomb() {
    if (
      this.#gameMode !== GameMode.PLAYING ||
      this.bombs < 1 ||
      this.player.isDestroyed
    ) {
      return;
    }

    this.bombs--;

    // The enemy wave can get new enemies while we loop (a meteor splits), so loop over a copy
    const enemies = [...this.enemyWave];

    for (const enemy of enemies) {
      if (enemy.isBomb) {
        enemy.markedForDeletion = true;
        this.createSparks(
          enemy.x + enemy.width / 2,
          enemy.y + enemy.height / 2,
          6,
          0.4
        );
      } else if (enemy.y + enemy.height > 0) {
        this.damageEnemy(enemy, BOMB_DAMAGE);
      }
    }

    this.effects.push(
      new Shockwave(
        this.player.x + this.player.width / 2,
        this.player.y + this.player.height / 2,
        1100,
        700
      )
    );
    this.#flashTimer = BOMB_FLASH_DURATION;
    this.shakeScreen(16, 500);
    this.freeze(60);
    if (this.audioEnabled) this.sfxBomb.play();
  }

  /**
   * Pushes a new EnemyBomb to the enemyWave array, at the position of the enemy that is shooting.
   *
   * @param enemy { Enemy } - The enemy that is shooting
   */
  enemyShoot(enemy: Enemy) {
    this.enemyWave.push(
      new EnemyBomb(this, enemy.x, enemy.y + enemy.height / 2)
    );
  }

  /**
   * Creates a nice explosion of particles when an enemy is hit.
   *
   * @param particleCount { number } - The number of particles to create
   * @param enemyToBlowUp { Enemy | Player } - The enemy or player to blow up
   */
  createParticles(particleCount: number, enemyToBlowUp: IRect) {
    for (let i = 0; i < particleCount; i++) {
      this.particles.push(
        new Particle(
          this,
          enemyToBlowUp.x + enemyToBlowUp.width * 0.5,
          enemyToBlowUp.y + enemyToBlowUp.height * 0.5
        )
      );
    }
  }

  /**
   * Detects collision between two rectangles, for example a projectile and an enemy,
   * or the hitboxes of the player and an enemy.
   *
   * @param rect1 { IRect } - The first rectangle
   * @param rect2 { IRect } - The second rectangle
   * @returns { boolean } - True if collision detected, false otherwise
   */
  detectCollision(rect1: IRect, rect2: IRect): boolean {
    return (
      rect1.x < rect2.x + rect2.width &&
      rect1.x + rect1.width > rect2.x &&
      rect1.y < rect2.y + rect2.height &&
      rect1.height + rect1.y > rect2.y
    );
  }

  /**
   * Game class. Method initializes the game.
   *
   * @param fullReset - If true, resets the game completely, including score, lives and level.If false, only resets the player and enemies.
   */
  initGame(fullReset = false) {
    if (fullReset) {
      this.score = 0;
      this.lives = INITIAL_LIVES;
      this.upgrades = noUpgrades();
      this.upgradeChoices = [];
      this.bombs = INITIAL_BOMBS;
      this.isNewHighScore = false;
      this.globalRank = undefined;
      this.scoreRequest = undefined;
      this.hasWon = false;
      this.gameMode = GameMode.PLAYING; // Also cancels any timed change of game mode
      this.startLevel(1);
    }

    this.enemyWave = [];
    this.particles = [];
    this.effects = [];
    this.powerUps = [];
    this.combo = 0;
    this.comboTimer = 0;
    this.player.projectiles = [];
    this.#freezeTimer = 0;
    this.#flashTimer = 0;
    this.#shake.remaining = 0;
    this.#shakeOffset = { x: 0, y: 0 };
    this.respawnPlayer();
  }

  /**
   * Counts down the timers for timed game mode changes and player respawn.
   * They run on game time, so they stop when the game loop stops.
   *
   * @param delta { number } - Time since last frame
   */
  updateTimers(delta: number) {
    if (this.#respawnTimer > 0) {
      this.#respawnTimer -= delta;
      if (this.#respawnTimer <= 0) this.respawnPlayer(true);
    }

    if (this.#modeTimer) {
      this.#modeTimer.remaining -= delta;
      if (this.#modeTimer.remaining <= 0) {
        this.gameMode = this.#modeTimer.nextMode;
      }
    }
  }

  /**
   * Changes game mode now, and then to another game mode after a given time.
   * Setting the game mode in any other way cancels the timed change.
   *
   * @param mode { GameMode } - The game mode to change to now
   * @param duration { number } - Milliseconds before changing to nextMode
   * @param nextMode { GameMode } - The game mode to change to afterwards
   */
  setTimedGameMode(mode: GameMode, duration: number, nextMode: GameMode) {
    this.#gameMode = mode;
    this.#modeTimer = { remaining: duration, nextMode };
  }

  /**
   * Moves the player back to the start position.
   *
   * @param invincible { boolean } - If true, the player can not be hit for the first 2 seconds
   */
  respawnPlayer(invincible = false) {
    this.#respawnTimer = 0;
    this.player.reset();
    if (invincible) this.player.invincibleTimer = SECONDS_INVINCIBLE;
  }

  /**
   * Shakes the screen. A shake that is weaker than the current one is ignored.
   *
   * @param magnitude { number } - The most the screen moves, in pixels
   * @param duration { number } - Milliseconds until the screen is still again
   */
  shakeScreen(magnitude: number, duration: number) {
    const current =
      this.#shake.magnitude * (this.#shake.remaining / this.#shake.duration);
    if (magnitude <= 0 || duration <= 0 || magnitude < current) return;

    this.#shake = { remaining: duration, duration, magnitude };
  }

  // The shake gets weaker until it stops
  updateScreenShake(delta: number) {
    if (this.#shake.remaining <= 0) return;

    this.#shake.remaining = Math.max(this.#shake.remaining - delta, 0);
    const strength =
      this.#shake.magnitude * (this.#shake.remaining / this.#shake.duration);
    this.#shakeOffset = {
      x: randomBetween(-strength, strength),
      y: randomBetween(-strength, strength),
    };
  }

  /**
   * Makes the game stand still for a moment.
   *
   * @param duration { number } - Milliseconds to freeze
   */
  freeze(duration: number) {
    this.#freezeTimer = Math.max(this.#freezeTimer, duration);
  }

  // Pauses the game. Only possible during normal play.
  pause() {
    if (this.#gameMode === GameMode.PLAYING) this.gameMode = GameMode.PAUSED;
  }

  togglePause() {
    if (this.#gameMode === GameMode.PAUSED) this.gameMode = GameMode.PLAYING;
    else this.pause();
  }

  /**
   * Creates sparks that fly out in all directions from a point.
   *
   * @param x { number } - Where the sparks start
   * @param y { number } - Where the sparks start
   * @param count { number } - The number of sparks
   * @param maxSpeed { number } - The speed of the fastest sparks, in pixels per millisecond
   */
  createSparks(x: number, y: number, count: number, maxSpeed: number) {
    for (let i = 0; i < count; i++) {
      const angle = randomBetween(0, 2 * Math.PI);
      const speed = randomBetween(maxSpeed * 0.2, maxSpeed);

      this.effects.push(
        new Spark({
          x,
          y,
          velocityX: Math.cos(angle) * speed,
          velocityY: Math.sin(angle) * speed,
          life: randomBetween(250, 600),
          radius: randomBetween(2, 6),
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
          drag: 0.004,
        })
      );
    }
  }

  /**
   * Creates an explosion with a ball of fire, a shockwave, sparks and debris.
   *
   * @param target { IRect } - What to blow up
   * @param size { number } - 1 is the explosion of a normal enemy
   */
  createExplosion(target: IRect, size: number) {
    const x = target.x + target.width / 2;
    const y = target.y + target.height / 2;

    this.effects.push(
      new Explosion(
        x,
        y,
        size >= BIG_EXPLOSION_SIZE ? sprites.explosionBig : sprites.explosion
      ),
      new Shockwave(x, y, 110 * size, 350)
    );
    this.createSparks(x, y, Math.round(24 * size), 0.5 + 0.2 * size);
    this.createParticles(Math.round(30 * size), target);
  }

  // Removes the enemies and their shots with explosions. A boss stays until the game is over.
  explodeAllEnemies() {
    const enemies = this.enemyWave.filter(
      (enemy) => !enemy.isBoss || this.#gameMode === GameMode.GAMEOVER
    );
    const shipCount = enemies.filter((enemy) => !enemy.isBomb).length;
    // The debris is shared between the enemies, so that a full screen does not slow the game down
    const debris = Math.min(
      MAX_DEBRIS_PER_ENEMY,
      Math.floor(MAX_DEBRIS_IN_TOTAL / Math.max(shipCount, 1))
    );

    for (const enemy of enemies) {
      enemy.markedForDeletion = true;

      if (enemy.isBomb) {
        this.createSparks(
          enemy.x + enemy.width / 2,
          enemy.y + enemy.height / 2,
          6,
          0.4
        );
      } else {
        this.createParticles(debris, enemy);
      }
    }
  }

  explodePlayer() {
    this.createParticles(250, this.player);
    this.createExplosion(this.player, 2.5);
    this.shakeScreen(22, 600);
    this.freeze(PLAYER_HIT_FREEZE);
    if (this.audioEnabled) this.player.sfxPlayerExplosion.play();

    // The player is not drawn and can not be hit until it respawns
    this.player.isDestroyed = true;
    this.player.canShoot = false;
  }

  /**
   * Starts a level: sets its background and speed, and shows its name.
   * Can also be used from the browser console to jump to a level.
   *
   * @param levelNumber { number } - The level to start, counted from 1 across all worlds
   * @param extraText { string } - A text to show under the name of the level
   */
  startLevel(levelNumber: number, extraText = '') {
    this.levelRunner.start(levelNumber);
    this.enemyWave = [];

    if (this.upgrades.shieldGenerator > 0) this.player.hasShield = true;

    const { world, level, levelInWorld } = this.levelRunner.current;
    this.background.setTheme(world);
    this.showBanner({
      title: `World ${this.levelRunner.label}`,
      subtitle:
        levelInWorld === 1 ? `${world.name}: ${level.name}` : level.name,
      extraText,
      duration: LEVEL_BANNER_DURATION,
    });
  }

  /**
   * Ends the game, and returns to the intro screen after a while.
   *
   * @param hasWon { boolean } - True when the last level is completed, false when the last life is lost
   */
  endGame(hasWon: boolean) {
    this.hasWon = hasWon;
    this.updateHighScore();
    void this.sendScore();
    this.setTimedGameMode(
      GameMode.GAMEOVER,
      SECONDS_BEFORE_IDLE,
      GameMode.IDLE
    );
  }

  /**
   * Ends the level with a bonus, and moves on to the next level after a short break.
   * The game is won when there are no more levels.
   */
  completeLevel() {
    const bonus = CLEAR_BONUS * this.level * this.lives;
    this.score += bonus;

    if (this.level >= this.levelRunner.levelCount) {
      this.endGame(true);
      return;
    }

    // The player gets to choose an upgrade when a world is completed
    if (this.levelRunner.isLastLevelOfWorld) {
      this.upgradeChoices = this.pickUpgradeChoices();
    }

    if (this.upgradeChoices.length > 0) {
      const { world, worldNumber } = this.levelRunner.current;

      this.showBanner({
        title: `World ${worldNumber} clear`,
        subtitle: world.name,
        extraText: `Clear bonus +${bonus}`,
        duration: SECONDS_BEFORE_UPGRADE,
      });
      this.setTimedGameMode(
        GameMode.LEVELTRANSITION,
        SECONDS_BEFORE_UPGRADE,
        GameMode.UPGRADE
      );
      return;
    }

    this.startNextLevel(`Clear bonus +${bonus}`);
  }

  // Moves on to the next level after a short break
  startNextLevel(extraText: string) {
    this.startLevel(this.level + 1, extraText);
    this.setTimedGameMode(
      GameMode.LEVELTRANSITION,
      SECONDS_LEVEL_TRANSITION,
      GameMode.PLAYING
    );
  }

  // Picks random upgrades that the player does not have the highest level of already
  pickUpgradeChoices(): UpgradeName[] {
    const available = UPGRADE_NAMES.filter(
      (name) =>
        this.upgrades[name] < UPGRADES[name].maxLevel &&
        (name !== 'extraLife' || this.lives < MAX_LIVES)
    );
    const choices: UpgradeName[] = [];

    while (choices.length < UPGRADE_CHOICES && available.length > 0) {
      const index = Math.floor(Math.random() * available.length);
      choices.push(...available.splice(index, 1));
    }

    return choices;
  }

  /**
   * Gives the player one of the upgrades that are offered, and starts the next level.
   *
   * @param index { number } - Which of the choices, counted from 0
   */
  chooseUpgrade(index: number) {
    const name = this.upgradeChoices.at(index);

    if (!name || this.#gameMode !== GameMode.UPGRADE) return;

    this.upgrades[name]++;
    this.upgradeChoices = [];

    if (name === 'extraLife') this.lives++;
    if (name === 'bombBay') this.bombs++;

    if (this.audioEnabled) this.sfxPowerUp.play();
    this.startNextLevel(`${UPGRADES[name].title} installed`);
  }

  /**
   * Chooses the upgrade whose card is at a position on the canvas, if any.
   */
  chooseUpgradeAt(x: number, y: number) {
    const point = { x, y, width: 0, height: 0 };
    const index = upgradeCardRects(
      this.upgradeChoices.length,
      this.width
    ).findIndex((card) => this.detectCollision(point, card));

    if (index !== -1) this.chooseUpgrade(index);
  }

  /**
   * Shows a text in the middle of the screen for a while.
   *
   * @param banner { object } - The texts, and how long to show them (in milliseconds)
   */
  showBanner(banner: Omit<IBanner, 'remaining'>) {
    this.banner = { ...banner, remaining: banner.duration };
  }

  // A little extra speed for some enemies, that goes up with every level
  get gameSpeed(): number {
    return INITIAL_GAMESPEED + (this.level - 1) * GAMESPEED_INCREASE;
  }

  // What the chosen difficulty does to the game
  get rules(): SkillRules {
    return SKILLS[this.skill];
  }

  // The most bombs the player can carry
  get maxBombs(): number {
    return MAX_BOMBS + this.upgrades.bombBay;
  }

  // The level that is played, counted from 1 across all worlds
  get level(): number {
    return this.levelRunner.levelNumber;
  }

  // How fast and aggressive the enemies of the current level are
  get difficulty(): number {
    return this.levelRunner.current.level.difficulty;
  }

  // The boss that is on the screen, if any
  get boss(): Boss | undefined {
    return this.enemyWave.find((enemy): enemy is Boss => enemy.isBoss);
  }

  get gameMode(): GameMode {
    return this.#gameMode;
  }

  set gameMode(newMode: GameMode) {
    this.#gameMode = newMode;
    this.#modeTimer = undefined;
  }

  get audioEnabled(): boolean {
    return this.#audioEnabled;
  }

  set audioEnabled(newAudioEnabled: boolean) {
    this.#audioEnabled = newAudioEnabled;
  }
}

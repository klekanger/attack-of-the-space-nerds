import type {
  BossName,
  EnemyName,
  LevelEntry,
  Wave,
  WorldDefinition,
} from '../levels/types';
import { formationSlots, type FormationSlot } from '../lib/formations';
import { clamp } from '../lib/util';
import type { IGame, ILevelRunner } from '../types';
import {
  CaptainCool,
  LordBigEars,
  MegaGeek,
  ProfessorParadox,
  Sysadmin,
  type Boss,
} from './boss';
import {
  BigEars,
  Bug,
  CoolNerd,
  Diver,
  Glitch,
  Meteor,
  Mine,
  ScaryGeek,
  Sniper,
  Turret,
  type Enemy,
} from './enemy';
import { BossAlarm } from './sfx';

// Milliseconds from the alarm until the boss flies in
export const BOSS_WARNING_DURATION = 3500;
// When the screen is empty, the next group of a wave arrives this soon, in milliseconds
const EARLY_ARRIVAL = 400;

// A new enemy type or boss must be added here, and to the names in levels/types.ts
export const ENEMIES: Record<EnemyName, (game: IGame) => Enemy> = {
  scaryGeek: (game) => new ScaryGeek(game),
  bigEars: (game) => new BigEars(game),
  meteor: (game) => new Meteor(game),
  diver: (game) => new Diver(game),
  coolNerd: (game) => new CoolNerd(game),
  sniper: (game) => new Sniper(game),
  bug: (game) => new Bug(game),
  turret: (game) => new Turret(game),
  glitch: (game) => new Glitch(game),
  mine: (game) => new Mine(game),
};

export const BOSSES: Record<BossName, (game: IGame) => Boss> = {
  megaGeek: (game) => new MegaGeek(game),
  lordBigEars: (game) => new LordBigEars(game),
  captainCool: (game) => new CaptainCool(game),
  sysadmin: (game) => new Sysadmin(game),
  professorParadox: (game) => new ProfessorParadox(game),
};

// One enemy that is on its way, and when it arrives
type Arrival = FormationSlot & { at: number; enemy: EnemyName };

/**
 * Plays the levels: sends in the waves of a level one after another, then the boss,
 * and tells the game when the level is completed.
 *
 * A wave starts when the screen is empty. Its groups arrive at their own times,
 * and the wave is over when all of them have arrived and the screen is empty again.
 */
export class LevelRunner implements ILevelRunner {
  levelNumber: number;
  waveIndex: number;
  state: 'waiting' | 'spawning' | 'clearing' | 'bossWarning' | 'boss';

  readonly #levels: LevelEntry[];
  #arrivals: Arrival[];
  #waveTime: number;
  #warningTimer: number;
  // The boss of the level, from the warning until it is killed
  #boss: Boss | undefined;
  readonly #sfxAlarm = new BossAlarm();

  constructor(
    private readonly game: IGame,
    worlds: WorldDefinition[]
  ) {
    this.#levels = worlds.flatMap((world, worldIndex) =>
      world.levels.map((level, levelIndex) => ({
        world,
        level,
        worldNumber: worldIndex + 1,
        levelInWorld: levelIndex + 1,
      }))
    );
    this.levelNumber = 1;
    this.waveIndex = 0;
    this.state = 'waiting';
    this.#arrivals = [];
    this.#waveTime = 0;
    this.#warningTimer = 0;
    this.#boss = undefined;
  }

  get levelCount(): number {
    return this.#levels.length;
  }

  get current(): LevelEntry {
    return this.#levels[this.levelNumber - 1];
  }

  // The level as it is shown to the player, for example 2-3 for the third level of the second world
  get label(): string {
    return `${this.current.worldNumber}-${this.current.levelInWorld}`;
  }

  get isLastLevelOfWorld(): boolean {
    const next = this.#levels.at(this.levelNumber);

    return next?.worldNumber !== this.current.worldNumber;
  }

  /**
   * Starts a level from its first wave.
   *
   * @param levelNumber { number } - The level to start, counted from 1 across all worlds
   */
  start(levelNumber: number) {
    this.levelNumber = clamp(levelNumber, 1, this.levelCount);
    this.waveIndex = 0;
    this.state = 'waiting';
    this.#arrivals = [];
    this.#boss = undefined;
  }

  /**
   * Moves the level forward. Only runs during normal play.
   *
   * @param delta { number } - Time since last frame
   */
  update(delta: number) {
    const isScreenEmpty = this.game.enemyWave.length === 0;

    switch (this.state) {
      case 'waiting': {
        if (isScreenEmpty) this.startNext();
        break;
      }

      case 'spawning': {
        this.#waveTime += delta;

        // Do not make the player wait for the next group when the screen is empty
        if (isScreenEmpty && this.#arrivals.length > 0) {
          this.#waveTime = Math.max(
            this.#waveTime,
            this.#arrivals[0].at - EARLY_ARRIVAL
          );
        }

        while (
          this.#arrivals.length > 0 &&
          this.#arrivals[0].at <= this.#waveTime
        ) {
          this.spawn(this.#arrivals.shift()!);
        }

        if (this.#arrivals.length === 0) this.state = 'clearing';
        break;
      }

      case 'clearing': {
        if (isScreenEmpty) {
          this.waveIndex++;
          this.state = 'waiting';
        }

        break;
      }

      case 'bossWarning': {
        this.#warningTimer -= delta;

        if (this.#warningTimer <= 0 && this.#boss) {
          this.game.enemyWave.push(this.#boss);
          this.state = 'boss';
        }

        break;
      }

      case 'boss': {
        if (!this.#boss || this.#boss.markedForDeletion) {
          this.game.completeLevel();
        }

        break;
      }
    }
  }

  // Starts the next wave, or the boss after the last wave, or ends the level
  startNext() {
    const { level } = this.current;

    if (this.waveIndex < level.waves.length) {
      this.#arrivals = this.planWave(level.waves[this.waveIndex]);
      this.#waveTime = 0;
      this.state = 'spawning';
    } else if (level.boss) {
      this.#boss = BOSSES[level.boss](this.game);
      this.game.metBosses.add(this.current.worldNumber);
      this.game.showBanner({
        title: 'Warning',
        subtitle: `${this.#boss.name} is coming`,
        duration: BOSS_WARNING_DURATION,
        isWarning: true,
        boss: this.#boss,
      });
      this.#warningTimer = BOSS_WARNING_DURATION;
      if (this.game.audioEnabled) this.#sfxAlarm.play();
      this.state = 'bossWarning';
    } else {
      this.game.completeLevel();
    }
  }

  // Works out when and where each enemy of a wave arrives, sorted by time
  planWave(wave: Wave): Arrival[] {
    const arrivals: Arrival[] = [];

    for (const group of wave) {
      const slots = formationSlots({
        formation: group.formation,
        // More enemies at a higher difficulty
        count: Math.round(group.count * this.game.rules.enemyCount),
        gameWidth: this.game.width,
        x: group.x,
        spread: group.spread,
      });

      for (const [index, slot] of slots.entries()) {
        arrivals.push({
          at: (group.at ?? 0) + index * (group.interval ?? 0),
          enemy: group.enemy,
          ...slot,
        });
      }
    }

    return arrivals.toSorted((a, b) => a.at - b.at);
  }

  spawn(arrival: Arrival) {
    const enemy = ENEMIES[arrival.enemy](this.game);

    const y = -enemy.height - arrival.distanceAbove;

    if (arrival.centerX === undefined) {
      enemy.y = y; // The enemy keeps the random place it gave itself
    } else {
      enemy.placeAt(
        clamp(
          arrival.centerX - enemy.width / 2,
          0,
          this.game.width - enemy.width
        ),
        y
      );
    }

    this.game.enemyWave.push(enemy);
  }

  // The player has lost a life: the wave that was interrupted starts again. A boss fight just continues.
  restartWave() {
    if (this.state === 'spawning' || this.state === 'clearing') {
      this.#arrivals = [];
      this.state = 'waiting';
    }
  }

  // Skips the rest of the waves of the level, so that the boss or the next level comes next
  skipWaves() {
    if (this.state === 'bossWarning' || this.state === 'boss') return;

    this.#arrivals = [];
    this.waveIndex = this.current.level.waves.length;
    this.state = 'waiting';
  }
}

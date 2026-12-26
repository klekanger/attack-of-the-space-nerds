import type { BackgroundName } from '../levels/types';
import { WORLDS } from '../levels/worlds';
import {
  sprites,
  spriteUrl,
  type Sprite,
  type SpriteName,
} from '../lib/assets';
import {
  loadScanlinesEnabled,
  saveScanlinesEnabled,
} from '../lib/scanlines-setting';
import { GameMode, type IGame } from '../types';
import { BOSSES } from './level-runner';

// The color of the name of each world, and of the outline of its boss while it is not met
const WORLD_COLORS: Record<BackgroundName, string> = {
  geekBelt: '#ffc93c',
  nerdNebula: '#9fe4ff',
  mothership: '#ff6fae',
  serverFarm: '#8fe36a',
  blackHole: '#f08a2c',
};

const SHAPE_COLOR = '#1b1b3a';

const POWER_UPS: Array<[SpriteName, string]> = [
  ['powerUpSpread', 'Spread'],
  ['powerUpLaser', 'Laser'],
  ['powerUpShield', 'Shield'],
  ['powerUpBomb', 'Extra bomb'],
];

type WorldCard = {
  worldNumber: number;
  card: HTMLElement;
  picture: HTMLCanvasElement;
  bossName: HTMLElement;
  sprite: Sprite;
  name: string;
  color: string;
  // Whether the boss was shown the last time the card was drawn
  isMet: boolean | undefined;
};

/**
 * The panels beside the game on a wide screen (`#side-left` and `#side-right` in index.html; CSS
 * shows them when there is room). The left one has the five worlds with their bosses, which are
 * dark shapes until the player has met them in this game. The right one has the controls, the
 * power-ups, the button for the phone controller and the one that turns the scanlines off.
 */
export class SidePanels {
  private readonly cards: WorldCard[];
  private readonly phoneButton: HTMLButtonElement;

  constructor(
    private readonly game: IGame,
    left: HTMLElement,
    right: HTMLElement
  ) {
    this.cards = WORLDS.map((world, index) => {
      const bossKey = world.levels.find((level) => level.boss)?.boss;
      const boss = bossKey ? BOSSES[bossKey](game) : undefined;
      const card = document.createElement('li');
      card.className = 'world-card';

      const frame = document.createElement('div');
      frame.className = 'world-boss';
      const picture = document.createElement('canvas');
      frame.append(picture);

      const text = document.createElement('div');
      text.className = 'world-text';
      const number = document.createElement('span');
      number.className = 'world-number';
      number.textContent = `World ${index + 1}`;
      const name = document.createElement('span');
      name.textContent = world.name;
      name.style.color = WORLD_COLORS[world.background];
      const bossName = document.createElement('span');
      text.append(number, name, bossName);

      card.append(frame, text);

      return {
        worldNumber: index + 1,
        card,
        picture,
        bossName,
        sprite: boss?.sprite ?? sprites.player,
        name: boss?.name ?? '',
        color: WORLD_COLORS[world.background],
        isMet: undefined,
      };
    });

    left
      .querySelector('#world-cards')!
      .append(...this.cards.map(({ card }) => card));

    for (const [sprite, label] of POWER_UPS) {
      const row = document.createElement('li');
      const icon = document.createElement('span');
      icon.className = 'power-up-icon';
      icon.style.backgroundImage = `url("${spriteUrl(sprite)}")`;
      row.append(icon, label);
      right.querySelector('#power-up-list')!.append(row);
    }

    for (const [id, sprite] of [
      ['#side-left-background', 'desktopSideLeft'],
      ['#side-right-background', 'desktopSideRight'],
    ] as const) {
      document.querySelector<HTMLImageElement>(id)!.src = spriteUrl(sprite);
    }

    // The code is shown by the title screen, so the button presses the one in its menu
    this.phoneButton = right.querySelector('#btn-side-phone')!;
    this.phoneButton.addEventListener('click', () => {
      document.querySelector<HTMLButtonElement>('#btn-phone')?.click();
    });

    const scanlinesButton: HTMLButtonElement =
      right.querySelector('#btn-scanlines')!;
    const showScanlines = (enabled: boolean) => {
      document.documentElement.classList.toggle('scanlines', enabled);
      scanlinesButton.textContent = enabled ? 'Scanlines on' : 'Scanlines off';
      scanlinesButton.setAttribute('aria-pressed', String(enabled));
    };

    showScanlines(loadScanlinesEnabled());
    scanlinesButton.addEventListener('click', () => {
      const enabled = !document.documentElement.classList.contains('scanlines');
      saveScanlinesEnabled(enabled);
      showScanlines(enabled);
    });
  }

  // Shows which world is played and which bosses are met. Run on every frame.
  update() {
    const { game } = this;
    const isIdle = game.gameMode === GameMode.IDLE;
    const current = isIdle ? 0 : game.levelRunner.current.worldNumber;

    for (const card of this.cards) {
      const isMet = game.metBosses.has(card.worldNumber);

      card.card.classList.toggle('current', card.worldNumber === current);

      if (isMet !== card.isMet) {
        card.isMet = isMet;
        card.bossName.textContent = isMet ? card.name : '???';
        drawBoss(card, isMet);
      }
    }

    const hasMenu = isIdle && Boolean(document.querySelector('#btn-phone'));
    if (this.phoneButton.disabled === hasMenu) {
      this.phoneButton.disabled = !hasMenu;
    }
  }
}

/**
 * Draws the first frame of a boss on the canvas of its card: as it is when the player has met it,
 * and otherwise as a dark shape with an outline in the color of its world.
 */
function drawBoss(card: WorldCard, isMet: boolean) {
  const { picture, sprite, color } = card;
  const { frameWidth: width, frameHeight: height } = sprite;
  picture.width = width;
  picture.height = height;
  picture.style.width = `calc(${width} * var(--px))`;
  picture.setAttribute(
    'aria-label',
    isMet ? card.name : 'A boss you have not met yet'
  );
  picture.setAttribute('role', 'img');

  const context = picture.getContext('2d');
  if (!context) return;

  context.drawImage(sprite.image, 0, 0, width, height, 0, 0, width, height);
  if (isMet) return;

  const image = context.getImageData(0, 0, width, height);
  const { data } = image;
  const isSolid = (x: number, y: number) =>
    x >= 0 &&
    x < width &&
    y >= 0 &&
    y < height &&
    data[(y * width + x) * 4 + 3] > 0;
  const shape = Number.parseInt(SHAPE_COLOR.slice(1), 16);
  const outline = Number.parseInt(color.slice(1), 16);
  // Worked out before any pixel is changed, because the colors do not change what is solid
  const colors: Array<number | undefined> = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isEdge =
        !isSolid(x - 1, y) ||
        !isSolid(x + 1, y) ||
        !isSolid(x, y - 1) ||
        !isSolid(x, y + 1);
      colors.push(isSolid(x, y) ? (isEdge ? outline : shape) : undefined);
    }
  }

  for (const [index, value] of colors.entries()) {
    if (value !== undefined) {
      data[index * 4] = Math.floor(value / 0x1_00_00);
      data[index * 4 + 1] = Math.floor(value / 0x1_00) % 0x1_00;
      data[index * 4 + 2] = value % 0x1_00;
    }
  }

  context.putImageData(image, 0, 0);
}

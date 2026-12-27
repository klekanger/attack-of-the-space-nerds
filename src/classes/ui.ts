import { COMBO_WINDOW, HUD_BAR_HEIGHT, PIXEL_SCALE } from '../constants';
import type { BackgroundName } from '../levels/types';
import { drawSprite, recolorSprite, sprites, type Sprite } from '../lib/assets';
import { upgradeCardRects, UPGRADES } from '../lib/upgrades';
import { clamp, padScore, snapToPixel, wrapText } from '../lib/util';
import {
  GameMode,
  type IBanner,
  type IBoss,
  type IGame,
  type IUi,
} from '../types';

// The text of the bars is 8 pixels of artwork high, which gives 30 characters across the screen
const TEXT_SIZE = 8 * PIXEL_SCALE;
// From the edge of the screen to what is in the bars
const BAR_PADDING = 8 * PIXEL_SCALE;
// Between an icon and the text that belongs to it
const GAP = 4 * PIXEL_SCALE;
// How many blocks a full weapon timer, combo timer and boss have
const WEAPON_BLOCKS = 8;
const COMBO_BLOCKS = 4;
const BOSS_BLOCKS = 24;

const COLORS = {
  bar: '#0b0b1a',
  panel: '#1b1b3a',
  border: '#7b5fc7',
  inactive: '#6b7590',
  textDim: '#d8deea',
  selectedLight: '#fff08a',
  shadow: '#a81f3c',
  label: '#ff6fae',
  text: '#ffffff',
  key: '#f08a2c',
  selected: '#ffc93c',
  spread: '#8fe36a',
  laser: '#9fe4ff',
  empty: '#3a4058',
  danger: '#e8413c',
  dangerEmpty: '#5a1030',
};

// The two colors of the boss warning pictures that are replaced by those of the world
const WARNING_ART_COLORS = { dark: '#123a6b', bright: '#1f6fc4' };

// The colors of the boss warning in each world: two for the clouds and the rays, and one for the line around the frame
const WORLD_TINTS: Record<
  BackgroundName,
  { dark: string; bright: string; accent: string }
> = {
  geekBelt: { dark: '#2d2a5c', bright: '#7b5fc7', accent: '#7b5fc7' },
  nerdNebula: { dark: '#123a6b', bright: '#1f6fc4', accent: '#3fb0f0' },
  mothership: { dark: '#5a1030', bright: '#a81f3c', accent: '#e8413c' },
  serverFarm: { dark: '#0f4a3a', bright: '#3fb55a', accent: '#8fe36a' },
  blackHole: { dark: '#5a3524', bright: '#f08a2c', accent: '#ffc93c' },
};

// Milliseconds between each step of the hazard tape
const TAPE_STEP_TIME = 75;

// The player has asked the system for less motion: the tape stands still and the word does not blink
// The most characters on a line of a text box, which leaves a little room beside the box
const BOX_TEXT_LENGTH = 26;
// The alarm sounds for this many milliseconds before the boss warning is shown
const WARNING_LEAD_TIME = 400;
// The boss warning opens and closes like a shutter, in this many steps over this many milliseconds
const WARNING_WIPE_TIME = 320;
const WARNING_WIPE_STEPS = 8;

const reducedMotion =
  typeof matchMedia === 'function'
    ? matchMedia('(prefers-reduced-motion: reduce)')
    : undefined;

export class Ui implements IUi {
  fontSize: number;
  fontFamily: string;
  textColor: string;
  // The boss warning pictures in the colors of each world, made the first time they are shown
  readonly #warningArt: Partial<
    Record<BackgroundName, { background: Sprite; rays: Sprite }>
  > = {};

  constructor(private readonly game: IGame) {
    this.fontSize = TEXT_SIZE;
    this.fontFamily = 'Press Start 2P';
    this.textColor = 'rgba(215 225 230 / 1)';
  }

  /**
   * Draw the UI on the canvas: the bars with the score and the lives, and the texts on top of the game.
   *
   * @param context { CanvasRenderingContext2D } - The canvas rendering context
   */

  draw(context: CanvasRenderingContext2D) {
    const { gameMode, banner } = this.game;

    context.save();

    context.fillStyle = this.textColor;
    context.font = `${this.fontSize}px '${this.fontFamily}'`;
    context.textAlign = 'left';

    // How much of the boss warning is shown. Nothing of it at first, while the alarm sounds.
    const opening =
      banner?.boss && gameMode !== GameMode.GAMEOVER
        ? warningOpening(banner)
        : undefined;

    if (gameMode === GameMode.UPGRADE) {
      // Fills the screen, bars included
      this.drawUpgrades(context);
    } else if (opening && banner?.boss) {
      // Fills the screen below the top bar. The ship can still be flown.

      if (opening < 1) {
        // The warning opens from the middle of the screen, and the game shows around it
        const half = snapToPixel((this.game.height / 2) * opening);

        this.drawBottomBar(context);
        context.save();
        context.beginPath();
        context.rect(0, this.game.height / 2 - half, this.game.width, 2 * half);
        context.clip();
      }

      this.drawBossWarning(context, banner, banner.boss);
      if (opening < 1) context.restore();
      this.game.player.draw(context);
      this.drawTopBar(context);
    } else {
      // What belongs to the play area is drawn first, so that the bars cover it
      this.drawCombo(context);
      this.drawBossHealth(context);
      this.drawTopBar(context);
      this.drawBottomBar(context);

      if (
        opening === undefined &&
        (gameMode === GameMode.PLAYING || gameMode === GameMode.LEVELTRANSITION)
      ) {
        this.drawBanner(context);
      }
    }

    if (gameMode === GameMode.GAMEOVER) {
      this.drawCenterText(
        context,
        this.game.hasWon ? 'You win!' : 'Game Over',
        this.game.hasWon ? 'The galaxy is safe.' : '',
        this.game.isNewHighScore ? 'New high score!' : ''
      );
    }

    // Transition text when life is lost
    if (gameMode === GameMode.DIETRANSITION) {
      this.drawCenterText(context, 'Life lost', 'Try again');
    }

    if (gameMode === GameMode.PAUSED) {
      this.drawCenterText(
        context,
        'Paused',
        this.game.usesTouch ? 'Tap to continue' : 'Press P to continue'
      );
    }

    context.restore();
  }

  /**
   * Draws one line of text in uppercase, with its top at `y`. A shadow is a second, darker copy
   * one pixel of the artwork down and to the right.
   */
  // eslint-disable-next-line max-params
  drawText(
    context: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    color: string,
    shadow?: string
  ) {
    const line = text.toUpperCase();

    if (shadow) {
      context.fillStyle = shadow;
      context.fillText(line, x + PIXEL_SCALE, y + TEXT_SIZE + PIXEL_SCALE);
    }

    context.fillStyle = color;
    context.fillText(line, x, y + TEXT_SIZE);
  }

  /**
   * Draws a title with up to two lines underneath, in a box in the middle of the screen.
   */
  drawCenterText(
    context: CanvasRenderingContext2D,
    title: string,
    subtitle: string,
    extraText = ''
  ) {
    const lines = [
      [title, COLORS.selected],
      [subtitle, COLORS.textDim],
      [extraText, COLORS.selectedLight],
    ].filter(([text]) => text) as Array<[string, string]>;

    this.drawTextBox(context, lines, this.game.height * 0.4);
  }

  // Lines of text in the middle of the screen, on a dark box that keeps them readable
  drawTextBox(
    context: CanvasRenderingContext2D,
    lines: Array<[string, string]>,
    top: number
  ) {
    const { width } = this.game;

    // A text that is too long for the screen continues on the next line
    lines = lines.flatMap(([text, color]) =>
      wrapText(text, BOX_TEXT_LENGTH).map((line): [string, string] => [
        line,
        color,
      ])
    );

    const longest = Math.max(...lines.map(([text]) => text.length));
    const lineHeight = TEXT_SIZE + 6 * PIXEL_SCALE;
    const boxWidth = (longest + 2) * TEXT_SIZE;
    const boxHeight = lines.length * lineHeight + 2 * PIXEL_SCALE;
    const left = snapToPixel((width - boxWidth) / 2);
    const y = snapToPixel(top);

    context.save();
    context.fillStyle = COLORS.border;
    context.fillRect(left, y, boxWidth, boxHeight);
    context.fillStyle = COLORS.bar;
    context.fillRect(
      left + PIXEL_SCALE,
      y + PIXEL_SCALE,
      boxWidth - 2 * PIXEL_SCALE,
      boxHeight - 2 * PIXEL_SCALE
    );
    context.textAlign = 'center';

    for (const [index, [text, color]] of lines.entries()) {
      this.drawText(
        context,
        text,
        width / 2,
        y + 4 * PIXEL_SCALE + index * lineHeight,
        color
      );
    }

    context.restore();
  }

  // The upgrades the player can choose between, as rows across a screen of their own
  drawUpgrades(context: CanvasRenderingContext2D) {
    const { upgradeChoices, upgrades, width, usesTouch, levelRunner } =
      this.game;
    const { mouseX, mouseY } = this.game.inputHandler;
    const cards = upgradeCardRects(upgradeChoices.length, width);
    const px = PIXEL_SCALE;

    context.save();
    drawSprite(context, sprites.upgradeBackground, 0, 0);
    // The ship waits on the launch pad of the picture
    drawSprite(context, sprites.player, 108 * px, 317 * px, 1);

    context.textAlign = 'center';
    this.drawText(
      context,
      `World ${levelRunner.current.worldNumber} clear`,
      width / 2,
      20 * px,
      COLORS.spread
    );
    this.drawText(
      context,
      'Choose an upgrade',
      width / 2,
      38 * px,
      COLORS.selected,
      COLORS.shadow
    );

    for (const [index, card] of cards.entries()) {
      const name = upgradeChoices[index];
      const { title, lines, maxLevel, sprite } = UPGRADES[name];
      // The card the mouse is over
      const isSelected =
        !usesTouch &&
        mouseX >= card.x &&
        mouseX < card.x + card.width &&
        mouseY >= card.y &&
        mouseY < card.y + card.height;
      const textX = card.x + 48 * px;
      // The title, and the lines of the description under it, in the middle of the card
      const textHeight = 13 + 11 * lines.length - 3;
      let y = card.y + snapToPixel((card.height - textHeight * px) / 2);

      // A hard shadow, a dark edge, the border and the card itself
      context.fillStyle = COLORS.bar;
      context.fillRect(
        card.x + 3 * px,
        card.y + 3 * px,
        card.width,
        card.height
      );
      context.fillRect(
        card.x - px,
        card.y - px,
        card.width + 2 * px,
        card.height + 2 * px
      );
      context.fillStyle = isSelected ? COLORS.selected : COLORS.inactive;
      context.fillRect(card.x, card.y, card.width, card.height);
      context.fillStyle = COLORS.panel;
      context.fillRect(
        card.x + 2 * px,
        card.y + 2 * px,
        card.width - 4 * px,
        card.height - 4 * px
      );

      context.textAlign = 'left';
      this.drawText(
        context,
        String(index + 1),
        card.x + 10 * px,
        card.y + card.height / 2 - 4 * px,
        isSelected ? COLORS.selected : COLORS.textDim
      );
      drawSprite(
        context,
        sprites[sprite],
        card.x + 26 * px,
        card.y + (card.height - sprites[sprite].height) / 2
      );

      this.drawText(context, title, textX, y, COLORS.selectedLight);

      // One square for each level the upgrade has. The filled ones are the level after this choice.
      if (Number.isFinite(maxLevel)) {
        const right = card.x + card.width - 10 * px;

        for (let level = 0; level < maxLevel; level++) {
          const x = right - (maxLevel - level) * 8 * px + 2 * px;

          context.fillStyle = COLORS.selected;
          context.fillRect(x, y + px, 6 * px, 6 * px);

          if (level > upgrades[name]) {
            context.fillStyle = COLORS.bar;
            context.fillRect(x + px, y + 2 * px, 4 * px, 4 * px);
          }
        }
      }

      y += 13 * px;

      for (const line of lines) {
        this.drawText(context, line, textX, y, COLORS.textDim);
        y += 11 * px;
      }
    }

    context.textAlign = 'center';
    const hints = usesTouch
      ? ['Tap a card']
      : ['Press 1 2 3', 'or click a card'];

    for (const [index, hint] of hints.entries()) {
      this.drawText(
        context,
        hint,
        width / 2,
        (266 + index * 12) * px,
        COLORS.text
      );
    }

    context.restore();
  }

  /**
   * The warning before a boss: hazard tape above and below the word, the boss in a frame,
   * and its name. The colors follow the world.
   */
  drawBossWarning(
    context: CanvasRenderingContext2D,
    banner: IBanner,
    boss: IBoss
  ) {
    const { width } = this.game;
    const { world } = this.game.levelRunner.current;
    const tint = WORLD_TINTS[world.background];
    const px = PIXEL_SCALE;
    const elapsed = reducedMotion?.matches
      ? 0
      : banner.duration - banner.remaining;

    this.#warningArt[world.background] ??= {
      background: recolorSprite(sprites.bossWarningBackground, {
        [WARNING_ART_COLORS.dark]: tint.dark,
        [WARNING_ART_COLORS.bright]: tint.bright,
      }),
      rays: recolorSprite(sprites.bossWarningRays, {
        [WARNING_ART_COLORS.dark]: tint.dark,
        [WARNING_ART_COLORS.bright]: tint.bright,
      }),
    };
    const art = this.#warningArt[world.background]!;

    context.save();
    drawSprite(context, art.background, 0, 0);

    // The tape moves two pixels of the artwork to the left at a time
    const tape = sprites.bossWarningTape;
    const offset = (Math.floor(elapsed / TAPE_STEP_TIME) * 2 * px) % tape.width;

    for (const y of [34 * px, 102 * px]) {
      for (let x = -offset; x < width; x += tape.width) {
        drawSprite(context, tape, x, y);
      }
    }

    // The word blinks once a second
    if (Math.floor(elapsed / 500) % 2 === 1) context.globalAlpha = 0.6;
    drawSprite(context, sprites.letteringWarning, 13 * px, 53 * px);
    context.globalAlpha = 1;

    // The frame: a line in the color of the world, a dark edge and a white border around the rays
    const frame = {
      x: 16 * px,
      y: 126 * px,
      width: 208 * px,
      height: 140 * px,
    };
    context.fillStyle = tint.accent;
    context.fillRect(
      frame.x - 3 * px,
      frame.y - 3 * px,
      frame.width + 6 * px,
      frame.height + 6 * px
    );
    context.fillStyle = COLORS.bar;
    context.fillRect(
      frame.x - 2 * px,
      frame.y - 2 * px,
      frame.width + 4 * px,
      frame.height + 4 * px
    );
    context.fillStyle = COLORS.text;
    context.fillRect(frame.x, frame.y, frame.width, frame.height);

    // The boss stands on the bottom edge of the frame, in front of the rays
    context.save();
    context.beginPath();
    context.rect(
      frame.x + 2 * px,
      frame.y + 2 * px,
      frame.width - 4 * px,
      frame.height - 4 * px
    );
    context.clip();
    drawSprite(context, art.rays, frame.x, frame.y);
    drawSprite(
      context,
      boss.sprite,
      snapToPixel((width - boss.sprite.width) / 2),
      frame.y + frame.height - 2 * px - boss.sprite.height
    );
    context.restore();

    context.textAlign = 'center';
    this.drawText(
      context,
      boss.name,
      width / 2,
      280 * px,
      COLORS.selected,
      COLORS.shadow
    );
    this.drawText(
      context,
      `Boss of the ${world.name.replace(/^the /i, '')}`,
      width / 2,
      294 * px,
      COLORS.laser
    );

    if (boss.taunt) {
      const box = { x: 32 * px, y: 312 * px, width: 176 * px, height: 26 * px };

      context.fillStyle = COLORS.text;
      context.fillRect(box.x, box.y, box.width, box.height);
      context.fillStyle = COLORS.bar;
      context.fillRect(
        box.x + px,
        box.y + px,
        box.width - 2 * px,
        box.height - 2 * px
      );
      this.drawText(
        context,
        `"${boss.taunt}"`,
        width / 2,
        box.y + 9 * px,
        COLORS.text
      );
    }

    context.restore();
  }

  // The name of a new level, in the middle of the screen for a while
  drawBanner(context: CanvasRenderingContext2D) {
    const { banner } = this.game;

    if (!banner) return;

    const lines = [
      [banner.title, banner.isWarning ? COLORS.danger : COLORS.selected],
      [banner.subtitle, COLORS.textDim],
      [banner.extraText ?? '', COLORS.selectedLight],
    ].filter(([text]) => text) as Array<[string, string]>;

    this.drawTextBox(context, lines, this.game.height * 0.4);
  }

  // The bar at the top of the screen: the score, the high score and the level
  drawTopBar(context: CanvasRenderingContext2D) {
    const { width, score, levelRunner } = this.game;
    const highScore = Math.max(this.game.highScore, score);
    const columns: Array<[CanvasTextAlign, number, string, string]> = [
      ['left', BAR_PADDING, 'SCORE', padScore(score)],
      ['center', width / 2, 'HI-SCORE', padScore(highScore)],
      ['right', width - BAR_PADDING, 'WORLD', levelRunner.label.toUpperCase()],
    ];

    context.save();
    context.fillStyle = COLORS.bar;
    context.fillRect(0, 0, width, HUD_BAR_HEIGHT);
    context.fillStyle = COLORS.border;
    context.fillRect(0, HUD_BAR_HEIGHT - PIXEL_SCALE, width, PIXEL_SCALE);

    for (const [align, x, label, value] of columns) {
      context.textAlign = align;
      context.fillStyle = COLORS.label;
      context.fillText(label, x, 2 * PIXEL_SCALE + TEXT_SIZE);
      context.fillStyle = COLORS.text;
      context.fillText(value, x, 12 * PIXEL_SCALE + TEXT_SIZE);
    }

    context.restore();
  }

  // The bar at the bottom of the screen: the lives, the weapon from a power-up and the bombs
  drawBottomBar(context: CanvasRenderingContext2D) {
    const { width, height, lives } = this.game;
    const top = height - HUD_BAR_HEIGHT;

    context.save();
    context.fillStyle = COLORS.bar;
    context.fillRect(0, top, width, HUD_BAR_HEIGHT);
    context.fillStyle = COLORS.border;
    context.fillRect(0, top, width, PIXEL_SCALE);

    // One small ship for each life
    const { life } = sprites;
    const lifeStep = life.width + 3 * PIXEL_SCALE;
    const lifeY = top + 7 * PIXEL_SCALE;

    for (let i = 0; i < lives; i++) {
      drawSprite(context, life, BAR_PADDING + i * lifeStep, lifeY);
    }

    const livesEnd = BAR_PADDING + Math.max(lives, 0) * lifeStep;
    const bombsStart = this.drawBombs(context, top + 8 * PIXEL_SCALE);

    this.drawWeapon(context, livesEnd, bombsStart, top + 8 * PIXEL_SCALE);
    context.restore();
  }

  /**
   * The bomb icon with the number of bombs, and the key that sets them off, at the right end of the bottom bar.
   *
   * @returns { number } - The left edge of what is drawn
   */
  drawBombs(context: CanvasRenderingContext2D, y: number): number {
    const { bombs, width, usesTouch } = this.game;
    const icon = sprites.bombIcon;
    const count = String(bombs);
    const iconX =
      width - BAR_PADDING - count.length * TEXT_SIZE - GAP - icon.width;

    context.textAlign = 'right';
    context.fillStyle = COLORS.text;
    context.fillText(count, width - BAR_PADDING, y + TEXT_SIZE);
    drawSprite(context, icon, iconX, y);

    // With touch there is a button for the bomb, so there is no key to show
    if (usesTouch) return iconX;

    context.fillStyle = COLORS.key;
    context.fillText('B', iconX - GAP, y + TEXT_SIZE);

    return iconX - GAP - TEXT_SIZE;
  }

  // The name of the weapon from a power-up, with blocks that show the time left.
  // It is placed in the middle of the room between the lives and the bombs.
  drawWeapon(
    context: CanvasRenderingContext2D,
    from: number,
    to: number,
    y: number
  ) {
    const { weapon, weaponTimer, weaponDuration } = this.game.player;

    if (weapon === 'single') return;

    const name = weapon.toUpperCase();
    const block = { width: 4 * PIXEL_SCALE, height: TEXT_SIZE };
    const blocksWidth =
      WEAPON_BLOCKS * block.width + (WEAPON_BLOCKS - 1) * PIXEL_SCALE;
    const totalWidth = name.length * TEXT_SIZE + GAP + blocksWidth;
    const x = snapToPixel(from + (to - from - totalWidth) / 2);
    const blocksX = x + name.length * TEXT_SIZE + GAP;
    const filled = Math.ceil(
      clamp(weaponTimer / weaponDuration, 0, 1) * WEAPON_BLOCKS
    );
    const color = weapon === 'laser' ? COLORS.laser : COLORS.spread;

    context.textAlign = 'left';
    context.fillStyle = color;
    context.fillText(name, x, y + TEXT_SIZE);

    for (let i = 0; i < WEAPON_BLOCKS; i++) {
      context.fillStyle = i < filled ? color : COLORS.empty;
      context.fillRect(
        blocksX + i * (block.width + PIXEL_SCALE),
        y,
        block.width,
        block.height
      );
    }
  }

  // The score multiplier, just below the top bar, with blocks that show the time left to keep the combo going
  drawCombo(context: CanvasRenderingContext2D) {
    const { multiplier, comboTimer, width } = this.game;

    if (multiplier < 2) return;

    const right = width - BAR_PADDING;
    const top = HUD_BAR_HEIGHT + 8 * PIXEL_SCALE;
    const block = 3 * PIXEL_SCALE;
    const filled = Math.ceil(
      clamp(comboTimer / COMBO_WINDOW, 0, 1) * COMBO_BLOCKS
    );

    context.save();
    context.textAlign = 'right';
    context.fillStyle = COLORS.selected;
    context.fillText(`X${multiplier}`, right, top + TEXT_SIZE);

    // The blocks disappear from the left, towards the edge of the screen
    for (let i = 0; i < COMBO_BLOCKS; i++) {
      context.fillStyle = i < filled ? COLORS.selected : COLORS.empty;
      context.fillRect(
        right - (i + 1) * block - i * PIXEL_SCALE,
        top + TEXT_SIZE + 2 * PIXEL_SCALE,
        block,
        2 * PIXEL_SCALE
      );
    }

    context.restore();
  }

  // The name of the boss, just below the top bar, and blocks for the lives it has left.
  // The blocks are in three groups: its next phase starts when a group is empty.
  drawBossHealth(context: CanvasRenderingContext2D) {
    const { boss, width } = this.game;

    if (!boss) return;

    const block = 4 * PIXEL_SCALE;
    const groupGap = 2 * PIXEL_SCALE;
    const perGroup = BOSS_BLOCKS / 3;
    const totalWidth =
      BOSS_BLOCKS * block + (BOSS_BLOCKS - 3) * PIXEL_SCALE + 2 * groupGap;
    const left = snapToPixel((width - totalWidth) / 2);
    const top = HUD_BAR_HEIGHT + 2 * PIXEL_SCALE;
    const filled = Math.ceil(
      clamp(boss.lives / boss.maxLives, 0, 1) * BOSS_BLOCKS
    );

    context.save();
    context.textAlign = 'center';
    context.fillStyle = COLORS.danger;
    context.fillText(boss.name.toUpperCase(), width / 2, top + TEXT_SIZE);

    for (let i = 0; i < BOSS_BLOCKS; i++) {
      const group = Math.floor(i / perGroup);
      const x = left + i * block + (i - group) * PIXEL_SCALE + group * groupGap;

      context.fillStyle = i < filled ? COLORS.danger : COLORS.dangerEmpty;
      context.fillRect(x, top + TEXT_SIZE + 2 * PIXEL_SCALE, block, block);
    }

    context.restore();
  }
}

/**
 * How much of the boss warning is shown, from nothing (0) to all of it (1): nothing while the
 * alarm starts, then it opens in steps, and it closes the same way before the boss comes.
 */
function warningOpening(banner: IBanner): number {
  const shown = banner.duration - banner.remaining - WARNING_LEAD_TIME;

  if (shown < 0) return 0;
  if (reducedMotion?.matches) return 1;

  const time = Math.min(shown, banner.remaining);
  const step = Math.floor(time / (WARNING_WIPE_TIME / WARNING_WIPE_STEPS));

  return Math.min(1, (step + 1) / WARNING_WIPE_STEPS);
}

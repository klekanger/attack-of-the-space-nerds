import { COMBO_WINDOW, HUD_BAR_HEIGHT, PIXEL_SCALE } from '../constants';
import { drawSprite, sprites } from '../lib/assets';
import { upgradeCardRects, UPGRADES } from '../lib/upgrades';
import { clamp, snapToPixel } from '../lib/util';
import { GameMode, type IGame, type IUi } from '../types';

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
  border: '#7b5fc7',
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

// Scores are shown with at least six digits
function padScore(score: number): string {
  return String(score).padStart(6, '0');
}

export class Ui implements IUi {
  fontSize: number;
  fontFamily: string;
  textColor: string;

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
    context.save();

    context.fillStyle = this.textColor;
    context.font = `${this.fontSize}px '${this.fontFamily}'`;
    context.textAlign = 'left';

    // What belongs to the play area is drawn first, so that the bars cover it
    this.drawCombo(context);
    this.drawBossHealth(context);
    this.drawTopBar(context);
    this.drawBottomBar(context);

    if (
      this.game.gameMode === GameMode.PLAYING ||
      this.game.gameMode === GameMode.LEVELTRANSITION
    ) {
      this.drawBanner(context);
    }

    if (this.game.gameMode === GameMode.GAMEOVER) {
      this.drawCenterText(
        context,
        this.game.hasWon ? 'You win!' : 'Game Over',
        this.game.hasWon ? 'The galaxy is safe.' : '',
        this.game.isNewHighScore ? 'New high score!' : ''
      );
      this.drawGlobalRank(context);
    }

    // Transition text when life is lost
    if (this.game.gameMode === GameMode.DIETRANSITION) {
      this.drawCenterText(context, 'Life lost', 'Try again');
    }

    if (this.game.gameMode === GameMode.UPGRADE) this.drawUpgrades(context);

    if (this.game.gameMode === GameMode.PAUSED) {
      this.drawCenterText(
        context,
        'Paused',
        this.game.usesTouch ? 'Tap to continue' : 'Press P to continue'
      );
    }

    context.restore();
  }

  /**
   * Draws a large title with a smaller text underneath, in the middle of the screen.
   */
  drawCenterText(
    context: CanvasRenderingContext2D,
    title: string,
    subtitle: string,
    extraText = ''
  ) {
    context.textAlign = 'center';
    context.font = `50px '${this.fontFamily}'`;
    context.fillStyle = 'rgba(255 255 255 / 0.6)';
    context.fillText(title, this.game.width / 2, this.game.height / 2 - 60);
    context.font = `20px '${this.fontFamily}'`;
    context.fillStyle = 'rgba(156 125 1 / 0.6)';
    context.fillText(subtitle, this.game.width / 2, this.game.height / 2);

    if (extraText) {
      context.font = `25px '${this.fontFamily}'`;
      context.fillStyle = 'rgb(251 235 78 / 90%)';
      context.fillText(
        extraText,
        this.game.width / 2,
        this.game.height / 2 + 70
      );
    }
  }

  // The place the game got on the global high score list, under the game over text
  drawGlobalRank(context: CanvasRenderingContext2D) {
    const { globalRank, width, height } = this.game;
    if (globalRank === undefined) return;

    const text =
      globalRank > 0
        ? `Global rank: ${globalRank}`
        : 'The score could not be saved';

    context.font = `18px '${this.fontFamily}'`;
    context.fillStyle = 'rgba(255 255 255 / 0.6)';
    context.fillText(text, width / 2, height / 2 + 130);
  }

  // The upgrades the player can choose between, as cards on a darkened screen
  drawUpgrades(context: CanvasRenderingContext2D) {
    const { upgradeChoices, upgrades, width, height } = this.game;
    const cards = upgradeCardRects(upgradeChoices.length, width);

    context.save();
    context.fillStyle = 'rgb(11 11 26 / 70%)';
    context.fillRect(0, 0, width, height);

    context.textAlign = 'center';
    context.font = `40px '${this.fontFamily}'`;
    context.fillStyle = 'rgb(255 201 60)';
    context.fillText('Choose an upgrade', width / 2, 520);

    for (const [index, card] of cards.entries()) {
      const name = upgradeChoices[index];
      const { title, lines, maxLevel, sprite } = UPGRADES[name];
      const centerX = card.x + card.width / 2;
      const icon = sprites[sprite];

      context.fillStyle = 'rgb(255 201 60)';
      context.fillRect(card.x, card.y, card.width, card.height);
      context.fillStyle = 'rgb(27 27 58)';
      context.fillRect(card.x + 4, card.y + 4, card.width - 8, card.height - 8);

      // The icon, at twice its normal size
      context.save();
      context.translate(centerX - icon.width, card.y + 40);
      context.scale(2, 2);
      drawSprite(context, icon, 0, 0);
      context.restore();

      context.font = `20px '${this.fontFamily}'`;
      context.fillStyle = 'rgb(255 240 138)';
      context.fillText(title, centerX, card.y + 205);

      context.font = `14px '${this.fontFamily}'`;
      context.fillStyle = 'rgb(216 222 234)';
      for (const [lineNumber, line] of lines.entries()) {
        context.fillText(line, centerX, card.y + 250 + lineNumber * 26);
      }

      if (Number.isFinite(maxLevel) && maxLevel > 1) {
        context.fillStyle = 'rgb(107 117 144)';
        context.fillText(
          `Level ${upgrades[name] + 1} of ${maxLevel}`,
          centerX,
          card.y + 335
        );
      }

      context.font = `20px '${this.fontFamily}'`;
      context.fillStyle = 'rgb(255 201 60)';
      context.fillText(String(index + 1), centerX, card.y + card.height - 22);
    }

    context.font = `16px '${this.fontFamily}'`;
    context.fillStyle = 'rgb(216 222 234)';
    context.fillText(
      this.game.usesTouch ? 'Tap a card' : 'Press the number, or click a card',
      width / 2,
      cards[0].y + cards[0].height + 60
    );
    context.restore();
  }

  // The name of a new level, or a warning that a boss is coming. Fades in and out.
  drawBanner(context: CanvasRenderingContext2D) {
    const { banner } = this.game;

    if (!banner) return;

    const elapsed = banner.duration - banner.remaining;
    let alpha = Math.min(elapsed / 300, banner.remaining / 500, 1);
    if (banner.isWarning && Math.floor(elapsed / 250) % 2 === 1) alpha *= 0.3;

    const x = this.game.width / 2;
    const y = this.game.height * 0.4;

    context.save();
    context.globalAlpha = Math.max(alpha, 0);
    context.textAlign = 'center';
    context.font = `60px '${this.fontFamily}'`;
    context.fillStyle = banner.isWarning ? 'rgb(255 70 70)' : 'rgb(215 171 65)';
    context.fillText(banner.title, x, y);
    context.font = `24px '${this.fontFamily}'`;
    context.fillStyle = 'rgb(215 225 230)';
    context.fillText(banner.subtitle, x, y + 60);

    if (banner.extraText) {
      context.font = `20px '${this.fontFamily}'`;
      context.fillStyle = 'rgb(251 235 78)';
      context.fillText(banner.extraText, x, y + 115);
    }

    context.restore();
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

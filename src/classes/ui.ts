import { COMBO_WINDOW, WEAPON_DURATION } from '../constants';
import { images } from '../lib/assets';
import { GameMode, type IGame, type IUi } from '../types';

export class Ui implements IUi {
  fontSize: number;
  fontFamily: string;
  textColor: string;
  playerImage: HTMLImageElement;

  constructor(private readonly game: IGame) {
    this.fontSize = 25;
    this.fontFamily = 'Press Start 2P';
    this.textColor = 'rgba(215 225 230 / 1)';
    this.playerImage = images.player;
  }

  /**
   * Draw the UI on the canvas. Score, level and lives.
   *
   * @param context { CanvasRenderingContext2D } - The canvas rendering context
   */

  draw(context: CanvasRenderingContext2D) {
    context.save();

    context.fillStyle = this.textColor;
    context.font = `${this.fontSize}px '${this.fontFamily}'`;
    context.textAlign = 'left';

    context.fillText(`Score: ${this.game.score}`, 20, 40);
    context.fillText(`World ${this.game.levelRunner.label}`, 20, 80);

    // Draw miniatures of player ship on canvas, representing lives left
    for (let i = 0; i < this.game.lives; i++) {
      context.drawImage(
        this.playerImage,
        this.game.width - i * 50 - 70,
        30,
        30,
        30
      );
    }

    this.drawHighScore(context);
    this.drawCombo(context);
    this.drawBombs(context);
    this.drawWeapon(context);
    this.drawBossHealth(context);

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
        this.game.hasWon
          ? 'The galaxy is safe. Press P to play again'
          : 'Press P to play again',
        this.game.isNewHighScore ? 'New high score!' : ''
      );
    }

    // Transition text when life is lost
    if (this.game.gameMode === GameMode.DIETRANSITION) {
      this.drawCenterText(context, 'Life lost', 'Try again');
    }

    if (this.game.gameMode === GameMode.PAUSED) {
      this.drawCenterText(context, 'Paused', 'Press P to continue');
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

  // The name of the boss, and a bar with the lives it has left. The marks show where its next phase starts.
  drawBossHealth(context: CanvasRenderingContext2D) {
    const { boss } = this.game;

    if (!boss) return;

    const width = 560;
    const height = 18;
    const x = (this.game.width - width) / 2;
    const y = 150;

    context.save();
    context.textAlign = 'center';
    context.font = `18px '${this.fontFamily}'`;
    context.fillStyle = 'rgb(255 110 110)';
    context.fillText(boss.name, this.game.width / 2, y - 12);
    context.fillStyle = 'rgb(255 255 255 / 15%)';
    context.fillRect(x, y, width, height);
    context.fillStyle = 'rgb(255 70 70)';
    context.fillRect(
      x,
      y,
      width * Math.max(boss.lives / boss.maxLives, 0),
      height
    );
    context.fillStyle = 'rgb(0 0 0 / 60%)';
    context.fillRect(x + width / 3 - 2, y, 4, height);
    context.fillRect(x + (2 * width) / 3 - 2, y, 4, height);
    context.restore();
  }

  // The high score, or the score if it is higher, at the top of the screen
  drawHighScore(context: CanvasRenderingContext2D) {
    const highScore = Math.max(this.game.highScore, this.game.score);

    context.save();
    context.font = `18px '${this.fontFamily}'`;
    context.textAlign = 'center';
    context.fillStyle = 'rgb(215 171 65)';
    context.fillText(`Hi: ${highScore}`, this.game.width / 2, 36);
    context.restore();
  }

  // The score multiplier, with a bar that shows the time left to keep the combo going
  drawCombo(context: CanvasRenderingContext2D) {
    if (this.game.multiplier < 2) return;

    context.save();
    context.fillStyle = 'rgb(251 235 78)';
    context.fillText(`x${this.game.multiplier}`, 20, 125);
    context.fillRect(
      110,
      105,
      150 * Math.max(this.game.comboTimer / COMBO_WINDOW, 0),
      14
    );
    context.restore();
  }

  // One circle for each bomb the player has, with the key that sets it off
  drawBombs(context: CanvasRenderingContext2D) {
    context.save();
    context.font = `16px '${this.fontFamily}'`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    for (let i = 0; i < this.game.bombs; i++) {
      const x = this.game.width - i * 50 - 55;
      const y = 95;

      context.fillStyle = 'rgb(255 160 60)';
      context.beginPath();
      context.arc(x, y, 16, 0, 2 * Math.PI);
      context.fill();
      context.fillStyle = 'rgb(30 20 10)';
      context.fillText('B', x + 1, y + 2);
    }

    context.restore();
  }

  // The name of the weapon from a power-up, with a bar that shows the time left
  drawWeapon(context: CanvasRenderingContext2D) {
    const { weapon, weaponTimer } = this.game.player;

    if (weapon === 'single') return;

    context.save();
    context.font = `18px '${this.fontFamily}'`;
    context.fillStyle =
      weapon === 'laser' ? 'rgb(90 200 255)' : 'rgb(120 255 120)';
    context.fillText(weapon.toUpperCase(), 20, this.game.height - 45);
    context.fillRect(
      20,
      this.game.height - 35,
      150 * Math.max(weaponTimer / WEAPON_DURATION, 0),
      10
    );
    context.restore();
  }
}

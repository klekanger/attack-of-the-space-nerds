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
    context.fillText(`Level: ${this.game.level}`, 20, 80);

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

    if (this.game.gameMode === GameMode.GAMEOVER) {
      this.drawCenterText(
        context,
        'Game Over',
        'Press P to play again',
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

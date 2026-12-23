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

    if (this.game.gameMode === GameMode.GAMEOVER) {
      this.drawCenterText(context, 'Game Over', 'Press P to play again');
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
    subtitle: string
  ) {
    context.textAlign = 'center';
    context.font = `50px '${this.fontFamily}'`;
    context.fillStyle = 'rgba(255 255 255 / 0.6)';
    context.fillText(title, this.game.width / 2, this.game.height / 2 - 60);
    context.font = `20px '${this.fontFamily}'`;
    context.fillStyle = 'rgba(156 125 1 / 0.6)';
    context.fillText(subtitle, this.game.width / 2, this.game.height / 2);
  }
}

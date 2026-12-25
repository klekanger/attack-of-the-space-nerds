import type { IIntroMusic } from '../types';

// What the browser counts as the player doing something on the page
// How long the music takes to reach full volume when it starts, in milliseconds
const FADE_IN = 2000;
const INTERACTIONS = ['pointerup', 'keydown'] as const;

/**
 * The music on the intro screen.
 *
 * A browser does not let a page play sound before the player has clicked, tapped or pressed a key on it.
 * Until then `play` is refused, so the music waits and starts at the first thing the player does.
 * It fades in, so that it does not start with a bang.
 */
export class IntroMusic implements IIntroMusic {
  private readonly audio = new Audio();
  // The music should be playing, whether the browser allows it yet or not
  private wanted = false;
  // The browser refused, and will do so until the player does something
  private blocked = false;

  constructor(source: string) {
    this.audio.src = source;
    this.audio.loop = true;

    for (const type of INTERACTIONS) {
      window.addEventListener(type, this.unblock, { capture: true });
    }
  }

  play() {
    this.wanted = true;
    if (this.blocked || !this.audio.paused) return;

    this.audio.volume = 0;
    void this.start();
  }

  /**
   * Turns the volume up while the music fades in. Called on every frame.
   *
   * @param delta { number } - Milliseconds since the last frame
   */
  update(delta: number) {
    const { audio } = this;

    if (!audio.paused && audio.volume < 1) {
      audio.volume = Math.min(1, audio.volume + delta / FADE_IN);
    }
  }

  pause() {
    this.wanted = false;
    this.audio.pause();
  }

  private async start() {
    try {
      await this.audio.play();
    } catch (error) {
      // Refused by the browser. (Being paused before it got going also ends up here, and is fine.)
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        this.blocked = true;
      }

      return;
    }

    // Sound is allowed from now on
    for (const type of INTERACTIONS) {
      window.removeEventListener(type, this.unblock, { capture: true });
    }
  }

  private readonly unblock = () => {
    this.blocked = false;
    if (this.wanted) this.play();
  };
}

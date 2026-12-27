import { describe, expect, it } from 'vitest';
import { WORLDS } from '../levels/worlds';
import { wrapText } from './util';

describe('wrapText', () => {
  it('leaves a text that fits as it is', () => {
    expect(wrapText('The Geek Belt: Rock garden', 26)).toEqual([
      'The Geek Belt: Rock garden',
    ]);
  });

  it('divides a text that is too long after its colon', () => {
    expect(wrapText('The Event Horizon: A glitch in space', 26)).toEqual([
      'The Event Horizon:',
      'A glitch in space',
    ]);
  });

  it('divides a text without a colon between words', () => {
    expect(wrapText('Press the button to continue the game', 20)).toEqual([
      'Press the button to',
      'continue the game',
    ]);
  });

  it('makes the name of every first level fit on the screen', () => {
    for (const world of WORLDS) {
      const lines = wrapText(`${world.name}: ${world.levels[0].name}`, 26);

      expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(
        26
      );
    }
  });
});

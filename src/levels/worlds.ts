import type { WorldDefinition } from './types';

/**
 * All the levels of the game, in the order they are played.
 *
 * Each level is a list of waves, and each wave is a list of enemy groups. See types.ts
 * for what a group can contain. A wave starts when the screen is empty, so a group with
 * a late `at` puts pressure on the player while the earlier groups are still there.
 */
export const WORLDS: WorldDefinition[] = [
  {
    name: 'The Geek Belt',
    background: 'geekBelt',
    scrollSpeed: 1,
    levels: [
      {
        name: 'First contact',
        difficulty: 1,
        waves: [
          [{ enemy: 'bigEars', count: 4, formation: 'column', x: 0.3 }],
          [{ enemy: 'scaryGeek', count: 3, formation: 'line' }],
          [
            { enemy: 'meteor', count: 2, formation: 'line', spread: 0.5 },
            {
              enemy: 'bigEars',
              count: 4,
              formation: 'column',
              x: 0.7,
              at: 2500,
            },
          ],
          [
            { enemy: 'scaryGeek', count: 3, formation: 'vee' },
            { enemy: 'bigEars', count: 3, formation: 'line', at: 3000 },
          ],
        ],
      },
      {
        name: 'Rock garden',
        difficulty: 1.3,
        waves: [
          [{ enemy: 'meteor', count: 4, formation: 'random', interval: 900 }],
          [
            { enemy: 'bigEars', count: 5, formation: 'column', x: 0.2 },
            {
              enemy: 'bigEars',
              count: 5,
              formation: 'column',
              x: 0.8,
              at: 1500,
            },
          ],
          [
            { enemy: 'meteor', count: 3, formation: 'line', spread: 0.7 },
            { enemy: 'scaryGeek', count: 4, formation: 'line', at: 2000 },
          ],
          [
            { enemy: 'scaryGeek', count: 5, formation: 'vee', spread: 0.7 },
            {
              enemy: 'meteor',
              count: 3,
              formation: 'random',
              at: 3000,
              interval: 1200,
            },
          ],
        ],
      },
      {
        name: 'Dive, dive, dive',
        difficulty: 1.6,
        waves: [
          [{ enemy: 'diver', count: 2, formation: 'line', spread: 0.5 }],
          [
            { enemy: 'bigEars', count: 6, formation: 'column', x: 0.5 },
            { enemy: 'diver', count: 2, formation: 'line', at: 2500 },
          ],
          [
            { enemy: 'scaryGeek', count: 4, formation: 'line', spread: 0.7 },
            { enemy: 'diver', count: 3, formation: 'vee', at: 3000 },
          ],
          [
            { enemy: 'meteor', count: 3, formation: 'line', spread: 0.7 },
            {
              enemy: 'diver',
              count: 4,
              formation: 'random',
              at: 1500,
              interval: 1300,
            },
          ],
          [
            { enemy: 'scaryGeek', count: 5, formation: 'vee', spread: 0.8 },
            {
              enemy: 'bigEars',
              count: 5,
              formation: 'column',
              x: 0.25,
              at: 2000,
            },
            {
              enemy: 'bigEars',
              count: 5,
              formation: 'column',
              x: 0.75,
              at: 3500,
            },
          ],
        ],
      },
      {
        name: 'The king of geeks',
        difficulty: 2,
        waves: [
          [
            { enemy: 'scaryGeek', count: 4, formation: 'line', spread: 0.7 },
            { enemy: 'diver', count: 2, formation: 'line', at: 2500 },
          ],
          [
            { enemy: 'meteor', count: 4, formation: 'random', interval: 800 },
            { enemy: 'scaryGeek', count: 3, formation: 'vee', at: 2500 },
          ],
        ],
        boss: 'megaGeek',
      },
    ],
  },
  {
    name: 'Nerd Nebula',
    background: 'nerdNebula',
    scrollSpeed: 1.4,
    levels: [
      {
        name: 'Shields up',
        difficulty: 2,
        waves: [
          [{ enemy: 'coolNerd', count: 3, formation: 'line', spread: 0.5 }],
          [
            { enemy: 'bigEars', count: 6, formation: 'column', x: 0.3 },
            {
              enemy: 'coolNerd',
              count: 2,
              formation: 'line',
              spread: 0.4,
              at: 2500,
            },
          ],
          [
            { enemy: 'coolNerd', count: 4, formation: 'vee', spread: 0.7 },
            { enemy: 'diver', count: 2, formation: 'line', at: 3500 },
          ],
          [
            { enemy: 'scaryGeek', count: 5, formation: 'line', spread: 0.8 },
            {
              enemy: 'coolNerd',
              count: 3,
              formation: 'line',
              spread: 0.5,
              at: 3000,
            },
          ],
        ],
      },
      {
        name: 'Crossfire',
        difficulty: 2.3,
        waves: [
          [
            {
              enemy: 'diver',
              count: 3,
              formation: 'line',
              x: 0.25,
              spread: 0.3,
            },
            {
              enemy: 'diver',
              count: 3,
              formation: 'line',
              x: 0.75,
              spread: 0.3,
              at: 1800,
            },
          ],
          [
            { enemy: 'scaryGeek', count: 6, formation: 'vee', spread: 0.8 },
            {
              enemy: 'meteor',
              count: 3,
              formation: 'random',
              at: 2500,
              interval: 1000,
            },
          ],
          [
            { enemy: 'coolNerd', count: 4, formation: 'line', spread: 0.7 },
            {
              enemy: 'bigEars',
              count: 6,
              formation: 'column',
              x: 0.5,
              at: 2000,
            },
            { enemy: 'diver', count: 2, formation: 'line', at: 5000 },
          ],
          [
            { enemy: 'scaryGeek', count: 4, formation: 'line', spread: 0.6 },
            {
              enemy: 'diver',
              count: 4,
              formation: 'random',
              at: 2000,
              interval: 1000,
            },
          ],
        ],
      },
      {
        name: 'Meteor storm',
        difficulty: 2.6,
        waves: [
          [{ enemy: 'meteor', count: 7, formation: 'random', interval: 650 }],
          [
            { enemy: 'meteor', count: 4, formation: 'line', spread: 0.8 },
            { enemy: 'coolNerd', count: 3, formation: 'vee', at: 2500 },
          ],
          [
            { enemy: 'meteor', count: 6, formation: 'random', interval: 800 },
            {
              enemy: 'diver',
              count: 4,
              formation: 'random',
              at: 1500,
              interval: 1500,
            },
          ],
          [
            { enemy: 'bigEars', count: 6, formation: 'column', x: 0.2 },
            {
              enemy: 'bigEars',
              count: 6,
              formation: 'column',
              x: 0.8,
              at: 1000,
            },
            {
              enemy: 'meteor',
              count: 4,
              formation: 'random',
              at: 3000,
              interval: 900,
            },
          ],
          [
            { enemy: 'scaryGeek', count: 6, formation: 'vee', spread: 0.8 },
            {
              enemy: 'coolNerd',
              count: 3,
              formation: 'line',
              spread: 0.5,
              at: 3000,
            },
          ],
        ],
      },
      {
        name: 'All ears',
        difficulty: 3,
        waves: [
          [
            { enemy: 'bigEars', count: 7, formation: 'column', x: 0.3 },
            {
              enemy: 'bigEars',
              count: 7,
              formation: 'column',
              x: 0.7,
              at: 1200,
            },
          ],
          [
            { enemy: 'coolNerd', count: 4, formation: 'line', spread: 0.7 },
            { enemy: 'diver', count: 3, formation: 'vee', at: 3000 },
          ],
        ],
        boss: 'lordBigEars',
      },
    ],
  },
  {
    name: 'The Mothership',
    background: 'mothership',
    scrollSpeed: 2,
    levels: [
      {
        name: 'In their sights',
        difficulty: 3,
        waves: [
          [{ enemy: 'sniper', count: 2, formation: 'line', spread: 0.5 }],
          [
            { enemy: 'sniper', count: 2, formation: 'line', spread: 0.7 },
            { enemy: 'scaryGeek', count: 4, formation: 'line', at: 2500 },
          ],
          [
            { enemy: 'coolNerd', count: 4, formation: 'vee', spread: 0.7 },
            { enemy: 'sniper', count: 1, formation: 'line', at: 2000 },
            { enemy: 'diver', count: 3, formation: 'line', at: 4500 },
          ],
          [
            { enemy: 'bigEars', count: 7, formation: 'column', x: 0.5 },
            {
              enemy: 'sniper',
              count: 2,
              formation: 'line',
              spread: 0.8,
              at: 1500,
            },
          ],
        ],
      },
      {
        name: 'The gauntlet',
        difficulty: 3.3,
        waves: [
          [
            { enemy: 'diver', count: 6, formation: 'random', interval: 900 },
            {
              enemy: 'meteor',
              count: 3,
              formation: 'line',
              spread: 0.7,
              at: 2000,
            },
          ],
          [
            { enemy: 'scaryGeek', count: 7, formation: 'vee', spread: 0.85 },
            {
              enemy: 'sniper',
              count: 2,
              formation: 'line',
              spread: 0.6,
              at: 3000,
            },
          ],
          [
            { enemy: 'coolNerd', count: 5, formation: 'line', spread: 0.8 },
            {
              enemy: 'diver',
              count: 4,
              formation: 'random',
              at: 2500,
              interval: 1100,
            },
          ],
          [
            { enemy: 'meteor', count: 6, formation: 'random', interval: 700 },
            {
              enemy: 'bigEars',
              count: 6,
              formation: 'column',
              x: 0.3,
              at: 1500,
            },
            {
              enemy: 'sniper',
              count: 2,
              formation: 'line',
              spread: 0.7,
              at: 4000,
            },
          ],
        ],
      },
      {
        name: 'Last line of defence',
        difficulty: 3.6,
        waves: [
          [
            { enemy: 'sniper', count: 2, formation: 'line', spread: 0.8 },
            {
              enemy: 'coolNerd',
              count: 4,
              formation: 'line',
              spread: 0.6,
              at: 1500,
            },
          ],
          [
            { enemy: 'scaryGeek', count: 5, formation: 'line', spread: 0.8 },
            {
              enemy: 'scaryGeek',
              count: 5,
              formation: 'vee',
              spread: 0.8,
              at: 3500,
            },
            { enemy: 'diver', count: 3, formation: 'line', at: 6000 },
          ],
          [
            { enemy: 'meteor', count: 5, formation: 'line', spread: 0.85 },
            {
              enemy: 'diver',
              count: 5,
              formation: 'random',
              at: 1500,
              interval: 900,
            },
          ],
          [
            { enemy: 'bigEars', count: 7, formation: 'column', x: 0.25 },
            {
              enemy: 'bigEars',
              count: 7,
              formation: 'column',
              x: 0.75,
              at: 800,
            },
            { enemy: 'coolNerd', count: 4, formation: 'vee', at: 3000 },
            {
              enemy: 'sniper',
              count: 2,
              formation: 'line',
              spread: 0.7,
              at: 5000,
            },
          ],
        ],
      },
      {
        name: 'Too cool for school',
        difficulty: 4,
        waves: [
          [
            { enemy: 'coolNerd', count: 5, formation: 'vee', spread: 0.8 },
            {
              enemy: 'sniper',
              count: 2,
              formation: 'line',
              spread: 0.7,
              at: 2500,
            },
          ],
          [
            { enemy: 'diver', count: 6, formation: 'random', interval: 800 },
            {
              enemy: 'scaryGeek',
              count: 5,
              formation: 'line',
              spread: 0.8,
              at: 2500,
            },
          ],
        ],
        boss: 'captainCool',
      },
    ],
  },
  {
    name: 'The Server Farm',
    background: 'serverFarm',
    scrollSpeed: 2.2,
    levels: [
      {
        name: 'Bug report',
        difficulty: 4,
        waves: [
          [{ enemy: 'bug', count: 8, formation: 'random', interval: 250 }],
          [
            { enemy: 'bug', count: 6, formation: 'column', x: 0.3 },
            { enemy: 'bug', count: 6, formation: 'column', x: 0.7, at: 1200 },
            { enemy: 'scaryGeek', count: 4, formation: 'line', at: 3000 },
          ],
          [
            { enemy: 'turret', count: 1, formation: 'line' },
            {
              enemy: 'bug',
              count: 8,
              formation: 'random',
              at: 2000,
              interval: 300,
            },
          ],
          [
            { enemy: 'coolNerd', count: 4, formation: 'vee', spread: 0.7 },
            {
              enemy: 'bug',
              count: 10,
              formation: 'random',
              at: 2500,
              interval: 250,
            },
          ],
        ],
      },
      {
        name: 'Firewall',
        difficulty: 4.2,
        waves: [
          [{ enemy: 'turret', count: 2, formation: 'line', spread: 0.6 }],
          [
            { enemy: 'turret', count: 1, formation: 'line' },
            {
              enemy: 'diver',
              count: 4,
              formation: 'random',
              at: 1500,
              interval: 1000,
            },
          ],
          [
            { enemy: 'scaryGeek', count: 6, formation: 'vee', spread: 0.8 },
            {
              enemy: 'turret',
              count: 2,
              formation: 'line',
              spread: 0.8,
              at: 2500,
            },
          ],
          [
            { enemy: 'bigEars', count: 7, formation: 'column', x: 0.25 },
            {
              enemy: 'bigEars',
              count: 7,
              formation: 'column',
              x: 0.75,
              at: 800,
            },
            { enemy: 'turret', count: 1, formation: 'line', at: 2500 },
            {
              enemy: 'bug',
              count: 8,
              formation: 'random',
              at: 4500,
              interval: 250,
            },
          ],
        ],
      },
      {
        name: 'Denial of service',
        difficulty: 4.4,
        waves: [
          [
            { enemy: 'bug', count: 12, formation: 'random', interval: 200 },
            {
              enemy: 'sniper',
              count: 2,
              formation: 'line',
              spread: 0.7,
              at: 2000,
            },
          ],
          [
            { enemy: 'meteor', count: 5, formation: 'line', spread: 0.85 },
            {
              enemy: 'bug',
              count: 10,
              formation: 'random',
              at: 2000,
              interval: 250,
            },
          ],
          [
            { enemy: 'turret', count: 2, formation: 'line', spread: 0.7 },
            {
              enemy: 'coolNerd',
              count: 4,
              formation: 'line',
              spread: 0.6,
              at: 2000,
            },
            { enemy: 'diver', count: 3, formation: 'line', at: 5000 },
          ],
          [
            { enemy: 'bug', count: 8, formation: 'column', x: 0.2 },
            { enemy: 'bug', count: 8, formation: 'column', x: 0.8, at: 600 },
            {
              enemy: 'scaryGeek',
              count: 6,
              formation: 'vee',
              spread: 0.8,
              at: 2500,
            },
            {
              enemy: 'sniper',
              count: 2,
              formation: 'line',
              spread: 0.7,
              at: 5000,
            },
          ],
        ],
      },
      {
        name: 'Root access',
        difficulty: 4.6,
        waves: [
          [
            { enemy: 'turret', count: 2, formation: 'line', spread: 0.7 },
            {
              enemy: 'bug',
              count: 10,
              formation: 'random',
              at: 2000,
              interval: 250,
            },
          ],
          [
            { enemy: 'diver', count: 6, formation: 'random', interval: 800 },
            {
              enemy: 'coolNerd',
              count: 4,
              formation: 'line',
              spread: 0.7,
              at: 2500,
            },
          ],
        ],
        boss: 'sysadmin',
      },
    ],
  },
  {
    name: 'The Event Horizon',
    background: 'blackHole',
    scrollSpeed: 2.6,
    levels: [
      {
        name: 'A glitch in space',
        difficulty: 4.6,
        waves: [
          [{ enemy: 'glitch', count: 2, formation: 'line', spread: 0.5 }],
          [
            { enemy: 'glitch', count: 2, formation: 'line', spread: 0.7 },
            {
              enemy: 'scaryGeek',
              count: 5,
              formation: 'line',
              spread: 0.8,
              at: 2500,
            },
          ],
          [
            { enemy: 'mine', count: 4, formation: 'line', spread: 0.8 },
            {
              enemy: 'glitch',
              count: 2,
              formation: 'line',
              spread: 0.5,
              at: 2500,
            },
          ],
          [
            { enemy: 'bug', count: 10, formation: 'random', interval: 250 },
            {
              enemy: 'glitch',
              count: 3,
              formation: 'line',
              spread: 0.7,
              at: 2000,
            },
          ],
        ],
      },
      {
        name: 'Minefield',
        difficulty: 4.8,
        waves: [
          [{ enemy: 'mine', count: 5, formation: 'line', spread: 0.85 }],
          [
            { enemy: 'mine', count: 4, formation: 'random', interval: 900 },
            {
              enemy: 'diver',
              count: 4,
              formation: 'random',
              at: 1500,
              interval: 1000,
            },
          ],
          [
            { enemy: 'mine', count: 3, formation: 'line', spread: 0.6 },
            {
              enemy: 'turret',
              count: 2,
              formation: 'line',
              spread: 0.8,
              at: 1500,
            },
            {
              enemy: 'bug',
              count: 8,
              formation: 'random',
              at: 4000,
              interval: 250,
            },
          ],
          [
            { enemy: 'coolNerd', count: 5, formation: 'vee', spread: 0.8 },
            {
              enemy: 'mine',
              count: 4,
              formation: 'random',
              at: 2000,
              interval: 800,
            },
            {
              enemy: 'sniper',
              count: 2,
              formation: 'line',
              spread: 0.7,
              at: 4500,
            },
          ],
        ],
      },
      {
        name: 'Point of no return',
        difficulty: 5,
        waves: [
          [
            { enemy: 'glitch', count: 3, formation: 'line', spread: 0.8 },
            {
              enemy: 'bug',
              count: 12,
              formation: 'random',
              at: 1500,
              interval: 200,
            },
          ],
          [
            { enemy: 'turret', count: 2, formation: 'line', spread: 0.7 },
            {
              enemy: 'mine',
              count: 4,
              formation: 'random',
              at: 1000,
              interval: 900,
            },
            {
              enemy: 'diver',
              count: 4,
              formation: 'random',
              at: 3500,
              interval: 900,
            },
          ],
          [
            { enemy: 'scaryGeek', count: 7, formation: 'vee', spread: 0.85 },
            {
              enemy: 'glitch',
              count: 2,
              formation: 'line',
              spread: 0.6,
              at: 2500,
            },
            {
              enemy: 'sniper',
              count: 2,
              formation: 'line',
              spread: 0.8,
              at: 5000,
            },
          ],
          [
            { enemy: 'meteor', count: 6, formation: 'random', interval: 700 },
            {
              enemy: 'mine',
              count: 3,
              formation: 'line',
              spread: 0.7,
              at: 1500,
            },
            {
              enemy: 'coolNerd',
              count: 4,
              formation: 'line',
              spread: 0.6,
              at: 4000,
            },
            {
              enemy: 'glitch',
              count: 2,
              formation: 'line',
              spread: 0.8,
              at: 6000,
            },
          ],
        ],
      },
      {
        name: 'The end of everything',
        difficulty: 5.2,
        waves: [
          [
            { enemy: 'glitch', count: 3, formation: 'line', spread: 0.8 },
            { enemy: 'turret', count: 1, formation: 'line', at: 2000 },
            {
              enemy: 'bug',
              count: 10,
              formation: 'random',
              at: 3000,
              interval: 250,
            },
          ],
          [
            { enemy: 'diver', count: 6, formation: 'random', interval: 800 },
            {
              enemy: 'mine',
              count: 4,
              formation: 'line',
              spread: 0.8,
              at: 2000,
            },
            {
              enemy: 'coolNerd',
              count: 4,
              formation: 'vee',
              spread: 0.7,
              at: 4500,
            },
          ],
        ],
        boss: 'professorParadox',
      },
    ],
  },
];

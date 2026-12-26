# Attack of the Space Nerds

2D space shooter made in vanilla TypeScript and HTML canvas, with no game engine.

**You can try the current version of the game by pressing [this link](https://attack-of-the-space-nerds.kurt-cdf.workers.dev/)**

The game has two lives:

- **Version 1** I wrote by hand, to practice building a game from scratch without any game engine, and to practice working with classes in TypeScript. Most of my hobby projects are made because I want to learn something new, or practice a language or a framework.
- **Version 2** is the same game, made much bigger together with [Claude Code](https://claude.com/claude-code): more levels, bosses, new pixel art, new effects, a phone controller and a global high score list. I wanted to see how far an AI coding agent could take a codebase I knew well.

The hand-written version is kept on the [`v1` branch](../../tree/v1), and you can still [play version 1 here](https://attack-of-the-space-nerds.netlify.app/) to see how the game used to look.

## The game

- 20 levels in 5 worlds, each world with its own background and a boss at the end
- Ten kinds of enemies with their own movement and attacks
- Power-ups: timed weapons, a shield and bombs
- A combo multiplier for the score, and an upgrade to choose after each boss
- Three difficulties: easy, normal and hard
- A global high score list, shown on the start screen
- Touch controls on phones, or a phone as controller for a game on a computer

**Controls.** On a computer: arrow keys or WASD to steer, space to shoot, B for a bomb, P or Escape to pause. On a phone: drag a finger anywhere on the screen to steer; the ship shoots while the finger is down. There are buttons for bomb and pause.

**The video below shows version 1:**

[![See a video of Attack of the Space Nerds](https://img.youtube.com/vi/BWdzz0aC6hQ/maxresdefault.jpg)](https://youtu.be/BWdzz0aC6hQ)

## Version 1: how I built the game by hand

This section describes the first version, as I wrote it. The structure is still the base of the game today, but the details have changed. See the `v1` branch for the code it describes.

I chose to make most of the stuff in this game as classes, as I think this is the easiest thing to do when making a game. If I want to add a new enemy, bullet, explosion or anything else – then i can just create a new object based on the class. For example, push new enemies into an array like this (makes the enemies shoot):

```TypeScript
  enemyShoot(enemy: Enemy) {
    this.enemyWave.push(
      new EnemyBomb(this, enemy.x, enemy.y + enemy.height / 2)
    );
  }
```

**Project structure**

- `./src/main.ts` Initializes the game, the intro screens, sound etc. Starts the game animation loop which is called on every frame using requestAnimationFrame().
- `./src/classes/game.ts` The main `Game` class that keeps track of everything (player, enemies, bullets, score, lives, etc.). All other classes are instantiated from the `Game` class. For instance: in the constructor of the `Game` class we have `this.player = new Player(this)`, and in the `Player` class we have everytning concerning the player ship (space ship image, update and draw methods, etc).
- Most of the classes have a `draw()` method for drawing graphics to the HTML canvas. Runs on every frame.
- Most of the classes also have an `update` method that runs on every frame. The update methods contains the "business logic", like updating the x and y positions of enemies and players, making the player shoot bullets, etc.
- We're running the update and draw methods of the Game class from `./src/main.ts`. Then the update and draw methods of the other classes (enemies, players, projectiles, ui, background etc.) are called from the `Game` class' update method. In that way, we keep most of the game logic inside the Game class.
- The update method of the `Game` class takes care of adding enemies to the game by instantiating a new `Enemy` and pushing it to an array `enemyWave: Enemy[]`. The `Game` class also have methods for collision detection, which we also run from the `Game` class' update method.
- All enemies have a given number of lives (stored as a field on the class). When an enemy is hit, we subtract 1. If we reach 0, we mark the enemy for deletion so that we can remove the enemy from the screen on the next update. After a nice explosion, of course.

### Particle effects

For the explisions, I made some quite nice particle effects.

I made a `Particle` class that takes the Game object and a x and y position as parameters. When for instance an enemy is hit, we can instantiate a new particle - or a bunch of particles - at the exact position of the enemy. Each particle has a random color, size and direction.

All the particles on the canvas is stored in a field on the `Game` class: `particles: Particle[]`. In the `Game` class (update method) we loop over the particles array and run the Particle.update method on each particle to move the particles, and then in the `Game` class draw method we run the Particle.draw method to draw the particles on the screen.

When the particles moves off the screen, we mark them for deletion and remove them from the particles array on the Game class on the next update cycle.

Version 1 used a title picture made with DALL-E, enemies I made with DALL-E and Figma, some graphics from opengameart.org, and space shooter graphics by Kenney Vleugels (www.kenney.nl). It is still hosted on Netlify: [play version 1](https://attack-of-the-space-nerds.netlify.app/).

## Version 2: improving the game with Claude Code

For version 2 I did not write the code myself. I told Claude Code what I wanted, tried each change in the browser, and said what should be different. Claude Code wrote the code, the tests and the artwork scripts.

**How we worked**

- First I let Claude Code read the code and write a `CLAUDE.md`, a description of the project that it reads at the start of every session and keeps up to date.
- I asked what it recommended. The advice was to keep my hand-written engine instead of moving to a game engine, and to improve the game in stages: first a solid base with tests, then game feel, levels and bosses, and new artwork.
- Every change was made on a small branch with a pull request against the `v2` branch, so that `main` kept the old game until version 2 was finished.
- I play tested, and Claude Code checked its own work with type checking, lint, tests and by looking at the game in a browser. Larger changes also got an automated code review.

**What changed**

- **Base.** Movement and timers are scaled by the time since the last frame, so the game runs the same on every screen. Timed changes go through the game loop instead of `setTimeout`. There are about 150 tests (Vitest) that step the game forward without a canvas.
- **Levels as data.** Worlds, levels and waves are data in `src/levels/worlds.ts`, played by a `LevelRunner`. A new level is a new entry in a list, not new code.
- **Bosses, enemies, power-ups and upgrades.** Each enemy type is a subclass with its own movement. A boss is an enemy with phases.
- **Artwork.** All graphics are pixel art that is drawn by Lua scripts, run through [Aseprite](https://www.aseprite.org/): `pnpm run art` draws every sprite sheet again. Changing a picture means changing its script. Effects that are drawn in code use the same pixel grid and palette.
- **Phone controller and touch.** See below.
- **Global high scores.** The scores are kept by a Cloudflare Worker with a Durable Object (SQLite). The score is counted in the browser, so the Worker only makes cheating harder: a game gets a ticket when it starts, and a score is refused when it is higher or faster than the level data allows.
- **Hosting.** The game moved from Netlify to Cloudflare, because the phone controller and the high scores need the Worker.

`CLAUDE.md` describes the architecture of version 2 in more detail.

**What I learned.** The classes and the game loop from version 1 were a good base to build on. Because I knew the code, I could tell Claude Code what I wanted in a sentence or two and judge the result by playing. The parts that needed me most were the ones that can only be felt: difficulty, how the start screen looks, and how the controls behave on a real phone.

## Running the game

The project uses [pnpm](https://pnpm.io/).

- `pnpm install`
- `pnpm run dev`: starts the game (Vite) and the Worker (Wrangler) locally
- `pnpm run check`: type check, lint and tests
- `pnpm run build`: builds to `dist/`
- `pnpm run deploy`: builds and publishes to Cloudflare (run `pnpm exec wrangler login` first)

## Phone as controller

On a computer, the start screen has a "Phone controller" button. It shows a QR code. Scan it with a phone, and the phone becomes the controller, with a stick, a fire button and a bomb button.

The phone and the computer find each other through a small Cloudflare Worker (`worker/index.ts`), and then talk directly to each other (WebRTC) when the network allows it. Because of the Worker, the game with the phone controller is made to be hosted on Cloudflare: `pnpm run deploy` builds the game and publishes it with [Wrangler](https://developers.cloudflare.com/workers/wrangler/) (run `pnpm exec wrangler login` first).

To try it with a real phone during development, run `pnpm run dev:phone` and open the game with the "Network" address that Vite prints. The phone must be on the same network as the computer.

## Known problems

Resizing the browser window during game play messes things up.

## Credits

All graphics in version 2 are pixel art, drawn by the Lua scripts in `art/` and run through [Aseprite](https://www.aseprite.org/).

Intro music: "Raining Bits" by [Gundatsch](https://soundcloud.com/gundatsch)

Sound effects made with [ZzFX (Zuper Zmall Zound Zynth) by Frank Force](https://killedbyapixel.github.io/ZzFX/)

Some ideas and code from this great tutorial: [Code a 2D Game Using JavaScript, HTML, and CSS](https://youtu.be/7BHs1BzA4fs)

Version 2 was made with [Claude Code](https://claude.com/claude-code).

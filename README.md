# Attack of the Space Nerds

2D space shooter made in vanilla JS/TypeScript and HTML canvas. Parallax scrolling.

**You can try current version of the game by pressing [this link](https://attack-of-the-space-nerds.kurt-cdf.workers.dev/)**

I made this to practice building a game from scratch without any game engines, and also to practice working with classes in JS.

I chose to make everything in TypeScript to learn some new concepts and to practice my coding skills. Most of my hobby projects are made because I want to learn something new, or practice a language or a framework.

On a phone, drag a finger anywhere on the screen to steer; the ship shoots while the finger is down. There are buttons for bomb and pause.

**Click the image below to see a video of the game:**

[![See a video of Attack of the Space Nerds](https://img.youtube.com/vi/BWdzz0aC6hQ/maxresdefault.jpg)](https://youtu.be/BWdzz0aC6hQ)

## How the game is built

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

## Phone as controller

On a computer, the start screen has a "Phone controller" button. It shows a QR code. Scan it with a phone, and the phone becomes the controller, with a stick, a fire button and a bomb button.

The phone and the computer find each other through a small Cloudflare Worker (`worker/index.ts`), and then talk directly to each other (WebRTC) when the network allows it. Because of the Worker, the game with the phone controller is made to be hosted on Cloudflare: `pnpm run deploy` builds the game and publishes it with [Wrangler](https://developers.cloudflare.com/workers/wrangler/) (run `pnpm exec wrangler login` first).

To try it with a real phone during development, run `pnpm run dev:phone` and open the game with the "Network" address that Vite prints. The phone must be on the same network as the computer.

## Future improvements

The game still needs a lot of work. It should probably be more difficult, by adding more enemies and a lot more action. And the enemy ship controls should work better on mobile screens. I've only added some rudimentary touch controls.

Resizing of the browser window during game play messes things up. I need to fix this.

---

**You can try current version of the game by pressing [this link](https://attack-of-the-space-nerds.kurt-cdf.workers.dev/)**

---

## Credits

All graphics are pixel art, drawn by the Lua scripts in `art/` and run through [Aseprite](https://www.aseprite.org/).

Sound effects made with [ZzFX (Zuper Zmall Zound Zynth) by Frank Force](https://killedbyapixel.github.io/ZzFX/)

Some ideas and code from this great tutorial: [Code a 2D Game Using JavaScript, HTML, and CSS](https://youtu.be/7BHs1BzA4fs)

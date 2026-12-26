// The intro screen has two pages that take turns: the title page and the high score list
export const introScreenHtml = `
<div id="intro-screen">

  <div id="title-page" class="intro-page">
    <img
      id="title-bosses"
      alt="The five bosses rising behind the planet: the Sysadmin, Mega Geek, Lord Big Ears, Professor Paradox and Captain Cool"
    />

    <div id="title-high-score">
      <span class="label">Hi</span> <span id="title-high-score-value"></span>
    </div>

    <button id="speaker-symbol" type="button"></button>

    <h1 class="title">
      <span class="title-text">Attack of the</span>
      <img id="title-logo" alt="Space Nerds" />
    </h1>

    <nav id="menu" aria-label="Main menu">
      <button id="btn-play" type="button" class="menu-item btn-play">Start game</button>
      <button id="btn-skill" type="button" class="menu-item">
        Skill <span id="skill-value"></span>
      </button>
      <button id="btn-scores" type="button" class="menu-item">High scores</button>
      <button id="btn-phone" type="button" class="menu-item" aria-haspopup="dialog"></button>
    </nav>

    <div id="phone-panel" class="panel" role="dialog" aria-labelledby="phone-title" hidden>
      <div id="phone-title" class="panel-title">Phone controller</div>
      <div id="phone-qr"></div>
      <div id="phone-status" role="status"></div>
      <button id="btn-phone-close" type="button" class="btn-panel-close">Close</button>
    </div>

    <div class="credits">
      <span>Game by <a href="https://www.lekanger.no">Kurt Lekanger</a></span>
      <span>Music by <a href="https://soundcloud.com/gundatsch">Gundatsch</a></span>
    </div>
  </div>

  <div id="scores-page" class="intro-page" hidden>
    <h2 class="scores-title">High scores</h2>
    <ol id="scores-list"></ol>
    <button id="btn-scores-play" type="button" class="btn-panel-close btn-play">Start game</button>
  </div>
</div>
`;

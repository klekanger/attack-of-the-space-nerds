export const introScreenHtml = `
<div id="container" class="flyin">

  <button aria-label="Toggle audio" id="speaker-symbol"></button>

  <div class="spacer"></div>

  <div class="title">
    <div class="title-text">Attack of the</div>
    <div class="title-text">Space Nerds</div>
    </div>

  <div id="skill-buttons" role="group" aria-label="Difficulty"></div>

  <div class="btn-audio-container">
    <button  id="btn-play"></button>
  </div>

  <button id="btn-scores" aria-haspopup="dialog">High scores</button>

  <div id="scores-panel" class="panel" role="dialog" aria-labelledby="scores-title" hidden>
    <div id="scores-title" class="panel-title">High scores</div>
    <ol id="scores-list"></ol>
    <div id="scores-status" role="status"></div>
    <label for="player-name">Your name on the list</label>
    <input id="player-name" type="text" autocomplete="off" spellcheck="false" />
    <button id="btn-scores-close" class="btn-panel-close">Close</button>
  </div>

  <button id="btn-phone" aria-haspopup="dialog"></button>

  <div id="phone-panel" class="panel" role="dialog" aria-labelledby="phone-title" hidden>
    <div id="phone-title" class="panel-title">Phone controller</div>
    <div id="phone-qr"></div>
    <div id="phone-status" role="status"></div>
    <button id="btn-phone-close" class="btn-panel-close">Close</button>
  </div>

    <div class="spacer"></div>
    <div class="credit-text-large">
      Game by <a href="https://www.lekanger.no">Kurt Lekanger</a>
    </div>
    <div class="credit-text">
      Intro Music by
      <a href="https://soundcloud.com/gundatsch">Gundatsch</a>
    </div>
  </div>
`;

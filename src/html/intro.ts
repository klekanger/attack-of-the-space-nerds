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

  <button id="btn-phone" aria-haspopup="dialog"></button>

  <div id="phone-panel" role="dialog" aria-labelledby="phone-title" hidden>
    <div id="phone-title">Phone controller</div>
    <div id="phone-qr"></div>
    <div id="phone-status" role="status"></div>
    <button id="btn-phone-close">Close</button>
  </div>

    <div class="spacer"></div>
    <div class="credit-text">The game works best on desktop</div>
    
    <div class="credit-text-large">
      Game by <a href="https://www.lekanger.no">Kurt Lekanger</a>
    </div>
    <div class="credit-text">
      Intro Music by
      <a href="https://soundcloud.com/gundatsch">Gundatsch</a>
    </div>
  </div>
`;

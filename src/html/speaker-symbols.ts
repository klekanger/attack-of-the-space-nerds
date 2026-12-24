// Pixel art speaker icons for the audio button, drawn on a 16x16 grid.
// They take their size from the font size and their colour from the text colour.
const SPEAKER =
  '<path d="M1 6h3v-1h1v-1h1v-1h1v-1h1v12h-1v-1h-1v-1h-1v-1h-1v-1h-3z"/>';

const icon = (content: string): string =>
  `<svg aria-hidden="true" viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" shape-rendering="crispEdges">${SPEAKER}${content}</svg>`;

export const SPEAKER_ON = icon(
  '<path d="M10 6h1v4h-1zM12 4h1v8h-1zM14 2h1v12h-1z"/>'
);

export const SPEAKER_OFF = icon(
  '<path d="M10 6h1v1h1v1h1v-1h1v-1h1v1h-1v1h-1v1h1v1h1v1h-1v-1h-1v-1h-1v1h-1v1h-1v-1h1v-1h1v-1h-1v-1h-1z"/>'
);

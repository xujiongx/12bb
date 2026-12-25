import { roomArtwork } from '../studio/art.js';

export function setupHome(root) {
  // An image keeps the preview's SVG IDs separate from the live studio's controls.
  root.querySelector('#studio-cover').src =
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(roomArtwork(true));
  return {};
}

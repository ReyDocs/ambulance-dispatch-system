/* Group members: <MEMBERS> */
// SVG markup for place markers and the ambulance. Plain strings, because
// Leaflet's divIcon takes HTML; the React PlaceIcon reuses the same markup.
//   hospital: blue square with a white H, as on Philippine road signs
//   station:  red circle with the Star of Life (the EMS symbol)
//   district: small paper-coloured dot

import { COLORS } from './theme.js'

const STAR_OF_LIFE = [0, 60, 120]
  .map((angle) => `<rect x="10.3" y="4.5" width="3.4" height="15" rx="0.9" transform="rotate(${angle} 12 12)"/>`)
  .join('')

const SHAPES = {
  hospital:
    `<rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="${COLORS.blue}" stroke="${COLORS.asphalt}" stroke-width="1.5"/>` +
    '<path d="M7.5 6.5h3v4h3v-4h3v11h-3v-4h-3v4h-3z" fill="#fff"/>',
  station:
    `<circle cx="12" cy="12" r="10.5" fill="${COLORS.red}" stroke="${COLORS.asphalt}" stroke-width="1.5"/>` +
    `<g fill="#fff">${STAR_OF_LIFE}</g>`,
  district: `<circle cx="12" cy="12" r="7.5" fill="${COLORS.paper}" stroke="${COLORS.asphalt}" stroke-width="3"/>`,
}

export function placeIconSvg(type, size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${SHAPES[type]}</svg>`
}

// Points up; the map rotates it to the driving direction.
export const AMBULANCE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false">' +
  `<circle cx="16" cy="16" r="14" fill="${COLORS.asphalt}" stroke="${COLORS.paper}" stroke-width="2.5"/>` +
  `<path d="M16 6.5 23 24 16 20 9 24z" fill="${COLORS.red}" stroke="${COLORS.paper}" stroke-width="1.2" stroke-linejoin="round"/>` +
  '</svg>'

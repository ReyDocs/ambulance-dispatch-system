/* Group members: <MEMBERS> */
// The map's place marker, drawn inline in the side panel.
// The markup is a fixed string from icons.js, never user data.

import { placeIconSvg } from '../icons.js'

export default function PlaceIcon({ type, size = 18, className = '' }) {
  return (
    <span
      className={`place-icon ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: placeIconSvg(type, size) }}
    />
  )
}

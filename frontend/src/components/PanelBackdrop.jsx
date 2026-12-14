/* Group members: <MEMBERS> */
// The side panel's background, from the "Main system" frames of the DAVEM
// Figma file: the landing page's road grid turned on its side, a blue glow at
// the top left and a red glow at the bottom right. Purely decorative.

import gridUrl from '../pages/landing/assets/grid.png'
import redGlowUrl from '../pages/landing/assets/glow-red.svg'
import blueGlowUrl from '../assets/panel/glow-blue-panel.svg'

export default function PanelBackdrop() {
  return (
    <div className="panel-backdrop" aria-hidden="true">
      <div className="panel-grid">
        <img src={gridUrl} alt="" />
      </div>
      <img className="panel-glow panel-glow-blue" src={blueGlowUrl} alt="" />
      <img className="panel-glow panel-glow-red" src={redGlowUrl} alt="" />
    </div>
  )
}

/* Group members: <MEMBERS> */
// The landing page's background: a faint road grid and two blurred glows
// (red bottom-left, blue top-right). Purely decorative.
//
// The red glow holds two looks stacked on one centre: the landing's bright
// red and the loader's larger dark red. The loader shows the dark one and
// cross-fades to the bright one as the glows swap corners; without the
// loader only the bright one is ever visible.

import gridUrl from './assets/grid.png'
import redGlowUrl from './assets/glow-red.svg'
import redGlowLoaderUrl from './assets/glow-red-loader.svg'
import blueGlowUrl from './assets/glow-blue.svg'

export default function Backdrop() {
  return (
    <div className="landing__backdrop" aria-hidden="true">
      <img className="landing__grid" src={gridUrl} alt="" data-anim="grid" />
      <div className="landing__glow landing__glow--red" data-anim="glow" data-glow="red">
        <img src={redGlowUrl} alt="" data-anim="glow-landing-look" />
        <img className="landing__glow-loader-look" src={redGlowLoaderUrl} alt="" data-anim="glow-loader-look" />
      </div>
      <div className="landing__glow landing__glow--blue" data-anim="glow" data-glow="blue">
        <img src={blueGlowUrl} alt="" />
      </div>
    </div>
  )
}

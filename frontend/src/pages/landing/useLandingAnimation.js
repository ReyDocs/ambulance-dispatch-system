/* Group members: <MEMBERS> */
// Runs the landing page's motion (the pieces are in landingMotion.js):
//
// With the loader:    count 000 → 100 (and wait for fonts and images)
//                     → counter slides out, glows swap corners
//                     → page content rises in → ambient glow motion
// Without the loader: backdrop fades in with the content → ambient motion
//
// Everything is scoped to the page and reverted on unmount. With reduced
// motion asked for, nothing runs and the page is shown as designed.

import { useLayoutEffect } from 'react'
import { gsap } from 'gsap'
import {
  assetsReady,
  buildIntro,
  countUp,
  driftGlows,
  exitCounter,
  followPointer,
  placeGlowsForLoader,
  switchGlows,
} from './landingMotion.js'

const MOTION_OK = '(prefers-reduced-motion: no-preference)'

export function useLandingAnimation(scopeRef, { withLoader }) {
  // Layout effect: starting states are set before the first paint, so
  // nothing flashes in its final place first.
  useLayoutEffect(() => {
    const mm = gsap.matchMedia(scopeRef)

    mm.add(MOTION_OK, (context) => {
      const q = gsap.utils.selector(scopeRef)
      let stopPointer = () => {}
      // Steps that run later (after a promise) are registered as named
      // context methods, so the animations they make are still recorded and
      // mm.revert() cleans them up. (context.add(fn) without a name would
      // run fn straight away.)
      context.add('startAmbient', () => {
        driftGlows(q)
        stopPointer = followPointer(q)
      })

      if (!withLoader) {
        buildIntro(q, { backdrop: true })
        context.startAmbient()
        return () => stopPointer()
      }

      const intro = buildIntro(q, { backdrop: false }).pause()
      placeGlowsForLoader(q)

      context.add('handOver', () => {
        gsap
          .timeline({ onComplete: () => context.startAmbient() })
          .add(exitCounter(q))
          .add(switchGlows(q), 0.2)
          .add(() => intro.play(), 1.1)
      })

      let active = true
      const counted = new Promise((resolve) => countUp(q).eventCallback('onComplete', resolve))
      Promise.all([counted, assetsReady(q)]).then(() => active && context.handOver())

      return () => {
        active = false
        stopPointer()
      }
    })

    return () => mm.revert()
  }, [scopeRef, withLoader])
}

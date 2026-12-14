/* Group members: <MEMBERS> */
// Lenis smooth scrolling for the page that calls it, driven by GSAP's ticker
// so scroll and animations share one frame loop. Lenis is torn down when the
// page unmounts, so pages with their own scroll areas (the map) never get it.
// Skipped when the viewer asked for reduced motion.

import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import 'lenis/dist/lenis.css'

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Returns a ref holding the Lenis instance (null when smooth scrolling is off).
export function useSmoothScroll() {
  const lenisRef = useRef(null)

  useEffect(() => {
    if (prefersReducedMotion()) return

    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true })
    const tick = (seconds) => lenis.raf(seconds * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    lenisRef.current = lenis

    return () => {
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  return lenisRef
}

// Scrolls to a target (a y offset or an element) through Lenis when it is
// running, or natively otherwise.
export function scrollToTarget(lenis, target) {
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.2 })
    return
  }
  const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

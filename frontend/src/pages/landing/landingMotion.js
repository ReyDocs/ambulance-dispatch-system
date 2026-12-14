/* Group members: <MEMBERS> */
// The landing page's GSAP animations, as small builders that each return a
// tween or timeline. Elements are found by data-anim attributes through `q`,
// a selector scoped to the page. Which ones run, and in what order, is
// decided in useLandingAnimation.js.

import { gsap } from 'gsap'

// --- Loader ---

// Where each glow's centre sits on the loading screen, from the Figma frame
// (1440 × 1200): red off the top-right corner, blue off the bottom-left.
// Measured from the nearest viewport edges so they hold at any size.
const LOADER_GLOW_CENTRES = {
  red: (vw) => ({ x: vw + 365.5, y: -394 }),
  blue: (vw, vh) => ({ x: -358.5, y: vh + 345 }),
}

const centreOf = (el) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

// Moves the glows from their landing places (set in CSS) to the loader's
// corners, and shows the red glow's loader look.
export function placeGlowsForLoader(q) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  q('[data-glow]').forEach((glow) => {
    const from = centreOf(glow)
    const to = LOADER_GLOW_CENTRES[glow.dataset.glow](vw, vh)
    gsap.set(glow, { x: to.x - from.x, y: to.y - from.y })
  })
  gsap.set(q('[data-anim="glow-loader-look"]'), { autoAlpha: 1 })
  gsap.set(q('[data-anim="glow-landing-look"]'), { autoAlpha: 0 })
}

// Counts the loader's digits from 000 to 100.
export function countUp(q, duration = 2.4) {
  const [counter] = q('[data-anim="counter"]')
  const progress = { value: 0 }
  return gsap.to(progress, {
    value: 100,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => {
      counter.textContent = String(Math.round(progress.value)).padStart(3, '0')
    },
  })
}

// The counter slides up out of its mask and the loader hides.
export function exitCounter(q) {
  return gsap
    .timeline()
    .to(q('[data-anim="counter"]'), { yPercent: -110, duration: 0.7, ease: 'power3.in' })
    .set(q('[data-anim="loader"]'), { autoAlpha: 0 })
}

// The glows swap corners back to their landing places; the red one
// cross-fades from the loader's dark red to the landing's bright red.
export function switchGlows(q, duration = 1.6) {
  return gsap
    .timeline({ defaults: { duration, ease: 'power3.inOut' } })
    .to(q('[data-glow]'), { x: 0, y: 0 }, 0)
    .to(q('[data-anim="glow-loader-look"]'), { autoAlpha: 0 }, 0)
    .to(q('[data-anim="glow-landing-look"]'), { autoAlpha: 1 }, 0)
}

// Resolves once the fonts and backdrop images are ready to show, so the
// loader never hands over to a half-drawn page.
export function assetsReady(q) {
  const images = q('img').map((img) => img.decode().catch(() => {}))
  return Promise.all([document.fonts?.ready, ...images])
}

// --- Landing intro ---

// The page content rises into place, one piece after another. With
// `backdrop`, the grid and glows fade in first; after the loader they are
// already showing, so they are left alone.
export function buildIntro(q, { backdrop }) {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.9 } })
  let start = 0
  if (backdrop) {
    tl.from(q('[data-anim="grid"]'), { autoAlpha: 0, duration: 1.6, ease: 'power1.out' }, 0)
    tl.from(q('[data-anim="glow"]'), { autoAlpha: 0, scale: 0.6, duration: 2, ease: 'expo.out', stagger: 0.15 }, 0)
    start = 0.3
  }
  return tl
    .from(q('[data-anim="nav"]'), { autoAlpha: 0, y: -24 }, start)
    .from(q('[data-anim="title"]'), { yPercent: 110, duration: 1.1, ease: 'expo.out' }, start + 0.15)
    .from(q('[data-anim="subtitle"]'), { autoAlpha: 0, y: 24 }, start + 0.45)
    .from(q('[data-anim="action"]'), { autoAlpha: 0, y: 24, stagger: 0.12 }, start + 0.65)
    .from(q('[data-anim="credit"]'), { autoAlpha: 0, y: 12 }, start + 0.9)
}

// --- Ambient ---

// The two glows drift slowly back and forth.
export function driftGlows(q) {
  q('[data-anim="glow"]').forEach((glow, i) => {
    gsap.to(glow, {
      xPercent: i === 0 ? 4 : -4,
      yPercent: i === 0 ? -3 : 3,
      duration: 7 + i * 2,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    })
  })
}

// Glows shift up to `reach` px toward the pointer. Returns a cleanup.
export function followPointer(q, reach = 40) {
  const movers = q('[data-anim="glow"]').map((glow) => ({
    x: gsap.quickTo(glow, 'x', { duration: 1.2, ease: 'power3.out' }),
    y: gsap.quickTo(glow, 'y', { duration: 1.2, ease: 'power3.out' }),
  }))
  const onMove = (e) => {
    const dx = (e.clientX / window.innerWidth - 0.5) * 2
    const dy = (e.clientY / window.innerHeight - 0.5) * 2
    movers.forEach((m) => {
      m.x(dx * reach)
      m.y(dy * reach)
    })
  }
  window.addEventListener('pointermove', onMove)
  return () => window.removeEventListener('pointermove', onMove)
}

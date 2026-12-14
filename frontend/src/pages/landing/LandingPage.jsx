/* Group members: <MEMBERS> */
// The landing page (default route): the DAVEM title, links into the map app
// and the 3D graph, and the course credit. On the first visit of a page load
// a counter (000 → 100) plays first, then hands over to the page. Layout
// lives in landing.css, motion in useLandingAnimation.js, smooth scrolling in
// useSmoothScroll.js.

import { useEffect, useRef, useState } from 'react'
import { scrollToTarget, useSmoothScroll } from '../../hooks/useSmoothScroll.js'
import { useLandingAnimation } from './useLandingAnimation.js'
import Backdrop from './Backdrop.jsx'
import Loader from './Loader.jsx'
import NavBar from './NavBar.jsx'
import GlassButton from './GlassButton.jsx'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/inter/wght-italic.css'
import './landing.css'

// The loader plays once per page load: coming back from the map or 3D graph
// goes straight to the page. It is skipped when reduced motion is asked for.
let loaderPlayed = false
const shouldPlayLoader = () =>
  !loaderPlayed && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function LandingPage() {
  const pageRef = useRef(null)
  const [withLoader] = useState(shouldPlayLoader)
  const lenisRef = useSmoothScroll()
  useLandingAnimation(pageRef, { withLoader })

  useEffect(() => {
    loaderPlayed = true
  }, [])

  const scrollToTop = () => scrollToTarget(lenisRef.current, 0)

  return (
    <div className="landing" ref={pageRef}>
      <Backdrop />
      {withLoader && <Loader />}
      <NavBar onHome={scrollToTop} />

      <main className="landing__hero">
        <h1 className="landing__title">
          <span className="landing__title-mask">
            <span className="landing__title-text gradient-text" data-anim="title">DAVEM</span>
          </span>
        </h1>
        <p className="landing__subtitle gradient-text" data-anim="subtitle">
          Davao City Emergency Medical Response Routing and Communications Backbone System
        </p>

        <div className="landing__actions">
          {/* The wrappers carry the entrance animation, so GSAP never fights
              the buttons' own hover transition. */}
          <div data-anim="action"><GlassButton href="#/map">View Main System</GlassButton></div>
          <div data-anim="action"><GlassButton href="#/graph">View 3D Graph</GlassButton></div>
        </div>
      </main>

      <footer className="landing__credit" data-anim="credit">
        A Final Project Submission for CMSC 122: Data Structures and Applications
      </footer>
    </div>
  )
}

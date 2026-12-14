/* Group members: <MEMBERS> */
// The 3D graph page (#/graph): the road network on its own, without the map
// or the side panel. Drag to orbit, scroll to zoom, right-drag to pan.
// Layout follows the "3D Graph" frame in the DAVEM Figma file: a dark grid
// backdrop with a red and a blue glow, a centred title, and a key along the
// bottom.

import { Component, Suspense, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/inter/wght-italic.css'
import { getGraph } from '../api.js'
import GraphScene from './GraphScene.jsx'
// Same grid and glows as the landing page (both frames share them in Figma).
import Backdrop from '../pages/landing/Backdrop.jsx'
import '../pages/landing/landing.css'
import stationMark from '../assets/graph/legend-station.svg'
import districtMark from '../assets/graph/legend-district.svg'
import roadMark from '../assets/graph/legend-road.svg'

// If WebGL fails (old browser, graphics off), say so instead of a blank page.
class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) {
      return (
        <p className="graph-failed">
          This browser couldn’t draw the 3D graph. Turn on hardware acceleration or try another browser, then reload.
        </p>
      )
    }
    return this.props.children
  }
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function GraphPage() {
  const [graph, setGraph] = useState(null)
  const [error, setError] = useState('')
  const [rotating, setRotating] = useState(() => !reduceMotion())
  const [showNames, setShowNames] = useState(true)
  const [hovered, setHovered] = useState(null)
  const controls = useRef(null)

  useEffect(() => {
    getGraph().then(setGraph).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [hovered])

  return (
    <div className="graph-page">
      <Backdrop />

      <div
        className="graph-canvas"
        role="img"
        aria-label={graph ? `3D view of the road network: ${graph.nodes.length} places joined by ${graph.edges.length} roads` : 'Loading the road network'}
      >
        {graph && (
          <SceneBoundary>
            <Canvas
              shadows="percentage"
              gl={{ alpha: true }}
              camera={{ position: [0, 150, 118], fov: 40, near: 1, far: 1000 }}
              onPointerMissed={() => setHovered(null)}
            >
              <Suspense fallback={null}>
                <GraphScene
                  graph={graph}
                  rotating={rotating}
                  showNames={showNames}
                  hovered={hovered}
                  onHover={setHovered}
                  onUserMove={() => setRotating(false)}
                  controlsRef={controls}
                />
              </Suspense>
            </Canvas>
          </SceneBoundary>
        )}
      </div>

      <a className="graph-back" href="#/">Go back</a>

      <header className="graph-title">
        <h1>3D Graph View</h1>
        {graph && (
          <>
            <p>
              {graph.nodes.length} places connected by {graph.edges.length} roads.
            </p>
            <p className="graph-help">Drag to orbit, Scroll to zoom, and hover a place or road for details</p>
          </>
        )}
        {!graph && !error && <p>Loading the road network…</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </header>

      {graph && (
        <div className="graph-controls">
          <button className="button-quiet" aria-pressed={rotating} onClick={() => setRotating((r) => !r)}>
            {rotating ? 'Stop rotating' : 'Rotate'}
          </button>
          <button className="button-quiet" aria-pressed={showNames} onClick={() => setShowNames((s) => !s)}>
            {showNames ? 'Hide names' : 'Show names'}
          </button>
          <button className="button-quiet" onClick={() => controls.current?.reset()}>Reset view</button>
        </div>
      )}

      {graph && (
        <ul className="graph-key" aria-label="Key">
          <li>
            <span className="graph-key-mark graph-key-hospital" aria-hidden="true">H</span>
            Hospital
          </li>
          <li>
            <img className="graph-key-mark" src={stationMark} alt="" width="37" height="37" />
            Stations
          </li>
          <li>
            <img className="graph-key-mark" src={districtMark} alt="" width="37" height="37" />
            Districts
          </li>
          <li>
            <span className="graph-key-mark graph-key-road">
              <img src={roadMark} alt="" width="80" height="8" />
            </span>
            Roads
          </li>
        </ul>
      )}
    </div>
  )
}

/* Group members: <MEMBERS> */
// The 3D graph page (#/graph): the road network on its own, without the map
// or the side panel. Drag to orbit, scroll to zoom, right-drag to pan.

import { Component, Suspense, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { getGraph } from '../api.js'
import { COLORS, TYPE_LABELS } from '../theme.js'
import GraphScene from './GraphScene.jsx'
import PlaceIcon from './PlaceIcon.jsx'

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

  const counts = graph && {
    hospital: graph.nodes.filter((n) => n.type === 'hospital').length,
    station: graph.nodes.filter((n) => n.type === 'station').length,
    barangay: graph.nodes.filter((n) => n.type === 'barangay').length,
  }

  return (
    <div className="graph-page">
      <div
        className="graph-canvas"
        role="img"
        aria-label={graph ? `3D view of the road network: ${graph.nodes.length} places joined by ${graph.edges.length} roads` : 'Loading the road network'}
      >
        {graph && (
          <SceneBoundary>
            <Canvas shadows="percentage" camera={{ position: [0, 150, 118], fov: 40, near: 1, far: 1000 }} onPointerMissed={() => setHovered(null)}>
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

      <header className="graph-header">
        <a className="back-link" href="#/">Back to the map</a>
        <h1>Road network in 3D</h1>
        {graph && (
          <p>
            {graph.nodes.length} places joined by {graph.edges.length} roads. Drag to orbit, scroll to zoom, right-drag to
            pan. Hover a place or road for details.
          </p>
        )}
        {!graph && !error && <p>Loading the road network…</p>}
        {error && <p className="error" role="alert">{error}</p>}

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
      </header>

      {counts && (
        <div className="legend" aria-label="Key">
          {['hospital', 'station', 'barangay'].map((type) => (
            <div key={type} className="legend-row">
              <span className="legend-mark"><PlaceIcon type={type} size={type === 'barangay' ? 12 : 16} /></span>
              {TYPE_LABELS[type]} ({counts[type]})
            </div>
          ))}
          <div className="legend-row">
            <svg className="legend-mark" width="22" height="8" aria-hidden="true">
              <line x1="2" y1="4" x2="20" y2="4" stroke={COLORS.road} strokeWidth="4" strokeLinecap="round" />
            </svg>
            Road
          </div>
        </div>
      )}
    </div>
  )
}

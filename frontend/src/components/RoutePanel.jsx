/* Group members: <MEMBERS> */
// Route mode: any two places → fastest path by minutes (Dijkstra on the
// backend), drawn on the map with an animation, plus the total.

import { useEffect, useRef, useState } from 'react'
import { getRoute } from '../api.js'
import { animate, partialPath } from '../animate.js'
import { EMPTY_HIGHLIGHT, ROUTE_COLOR } from '../theme.js'
import NodeSelect from './NodeSelect.jsx'

export default function RoutePanel({ graph, positions, setHighlight }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const animation = useRef(null)

  // Stop any running animation when the panel closes.
  useEffect(() => () => animation.current?.cancel(), [])

  // --- Find and draw the route ---

  async function findRoute() {
    animation.current?.cancel()
    setError('')
    setResult(null)
    setHighlight(EMPTY_HIGHLIGHT)
    try {
      const route = await getRoute(from, to)
      if (!route.path.length) {
        setError('No road connects these places.')
        return
      }
      setResult(route)
      const coords = route.path.map((name) => positions[name])
      const rings = [route.path[0], route.path[route.path.length - 1]]
      animation.current = animate(Math.max(800, route.path.length * 450), (t) =>
        setHighlight({ lines: [{ id: 'route', coords: partialPath(coords, t).coords, color: ROUTE_COLOR }], marker: null, rings }),
      )
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="panel">
      <h2>Fastest route</h2>
      <p className="hint">Pick any two places. Dijkstra finds the quickest path by drive minutes.</p>
      <label>From</label>
      <NodeSelect nodes={graph.nodes} value={from} onChange={setFrom} placeholder="Choose a start…" />
      <label>To</label>
      <NodeSelect nodes={graph.nodes} value={to} onChange={setTo} placeholder="Choose a destination…" />
      <button className="primary" disabled={!from || !to} onClick={findRoute}>Find Route</button>

      {error && <div className="error">{error}</div>}

      {result && (
        <div className="result">
          <div className="big-number" style={{ color: ROUTE_COLOR }}>
            {result.total_minutes} <small>min</small>
          </div>
          <ol className="legs">
            {result.legs.map((leg, i) => (
              <li key={i}>
                <span>{leg.from} → {leg.to}</span>
                <span className="mono">{leg.minutes} min</span>
              </li>
            ))}
            {result.legs.length === 0 && <li>Start and destination are the same place.</li>}
          </ol>
        </div>
      )}
    </div>
  )
}

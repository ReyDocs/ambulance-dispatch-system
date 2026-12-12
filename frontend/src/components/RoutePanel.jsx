/* Group members: <MEMBERS> */
// Route mode: any two places → fastest path by minutes (Dijkstra on the
// backend), drawn on the map with an animation, plus the total.

import { useEffect, useMemo, useRef, useState } from 'react'
import { getRoute } from '../api.js'
import { animate, partialPath } from '../animate.js'
import { EMPTY_HIGHLIGHT, ROUTE_COLOR } from '../theme.js'
import NodeSelect from './NodeSelect.jsx'
import TripStrip from './TripStrip.jsx'

export default function RoutePanel({ graph, positions, setHighlight }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState({ segment: 0, fraction: 0 })
  const animation = useRef(null)

  const typeOf = useMemo(() => Object.fromEntries(graph.nodes.map((n) => [n.name, n.type])), [graph])

  // Stop any running animation when the panel closes.
  useEffect(() => () => animation.current?.cancel(), [])

  // --- Find and draw the route ---

  async function findRoute() {
    animation.current?.cancel()
    setError('')
    setResult(null)
    setHighlight(EMPTY_HIGHLIGHT)
    setLoading(true)
    try {
      const route = await getRoute(from, to)
      if (!route.path.length) {
        setError('No road connects these two places. Pick a different pair.')
        return
      }
      setResult(route)
      const coords = route.path.map((name) => positions[name])
      const ends = [route.path[0], route.path[route.path.length - 1]]
      setProgress({ segment: 0, fraction: 0 })
      animation.current = animate(Math.min(4000, Math.max(800, route.path.length * 450)), (t) => {
        const part = partialPath(coords, t)
        setProgress({ segment: part.segment, fraction: part.fraction })
        setHighlight({
          lines: [{ id: 'route', coords: part.coords, color: ROUTE_COLOR }],
          marker: null,
          rings: ends,
          labels: ends,
        })
      })
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const fillOf = (i) => (i < progress.segment ? 1 : i === progress.segment ? progress.fraction : 0)

  return (
    <div className="panel">
      <h2>Fastest route</h2>
      <p className="hint">Pick any two places to find the quickest drive between them.</p>

      <div className="field">
        <label htmlFor="route-from">From</label>
        <NodeSelect id="route-from" nodes={graph.nodes} value={from} onChange={setFrom} placeholder="Choose a start" />
      </div>
      <div className="field">
        <label htmlFor="route-to">To</label>
        <NodeSelect id="route-to" nodes={graph.nodes} value={to} onChange={setTo} placeholder="Choose a destination" />
      </div>

      <button className="button-primary" disabled={!from || !to || loading} onClick={findRoute}>
        {loading ? 'Finding the route…' : 'Find fastest route'}
      </button>

      {error && <p className="error" role="alert">{error}</p>}

      {result && result.legs.length === 0 && (
        <p className="hint">Start and destination are the same place, so there is nothing to drive.</p>
      )}
      {result && result.legs.length > 0 && (
        <TripStrip
          stops={result.path.map((name) => ({ name, type: typeOf[name] }))}
          segments={result.legs.map((leg, i) => ({ color: ROUTE_COLOR, minutes: leg.minutes, fill: fillOf(i) }))}
          total={{ label: 'Total drive time', minutes: result.total_minutes }}
        />
      )}
    </div>
  )
}

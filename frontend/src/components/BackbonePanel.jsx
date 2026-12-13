/* Group members: <MEMBERS> */
// Backbone mode: replays the backend's Kruskal steps on the map and in a
// list of every road, shortest first (the order Kruskal checks them).
// Green = road added to the backbone. Red = skipped because it would close a
// loop: it flashes when checked, then stays faint and dashed.

import { useEffect, useRef, useState } from 'react'
import { getBackbone } from '../api.js'
import { ADDED_COLOR, SKIPPED_COLOR } from '../theme.js'

const round = (x) => Math.round(x * 10) / 10

export default function BackbonePanel({ graph, positions, setHighlight }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [shown, setShown] = useState(0) // how many steps are applied
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(3) // roads checked per second
  const listRef = useRef(null)

  useEffect(() => {
    getBackbone().then(setData).catch((e) => setError(e.message))
  }, [])

  const total = data ? data.steps.length : 0
  const finished = data && shown >= total

  // --- Playback timer: apply one more step every 1/speed seconds ---
  useEffect(() => {
    if (!playing || !data) return
    if (shown >= total) {
      setPlaying(false)
      return
    }
    const id = setTimeout(() => setShown((s) => s + 1), 1000 / speed)
    return () => clearTimeout(id)
  }, [playing, shown, speed, data, total])

  // --- Draw the applied steps ---
  useEffect(() => {
    if (!data) return
    const lines = []
    data.steps.slice(0, shown).forEach((step, i) => {
      const coords = [positions[step.from], positions[step.to]]
      if (step.action === 'added') {
        lines.push({ id: `added-${i}`, coords, color: ADDED_COLOR })
      } else if (i === shown - 1) {
        lines.push({ id: `skipped-${i}`, coords, color: SKIPPED_COLOR, dashArray: '6 8', className: 'flash' })
      } else {
        lines.push({ id: `skipped-${i}`, coords, color: SKIPPED_COLOR, dashArray: '4 8', opacity: 0.45 })
      }
    })
    setHighlight({ lines, marker: null, rings: [], labels: [] })
  }, [data, shown, positions, setHighlight])

  // --- Keep the road being checked in view in the list ---
  useEffect(() => {
    if (shown > 0) listRef.current?.children[shown - 1]?.scrollIntoView({ block: 'nearest' })
  }, [shown])

  if (error) return <div className="panel"><p className="error" role="alert">{error}</p></div>
  if (!data) return <div className="panel"><p className="hint">Loading the backbone…</p></div>

  let builtKm = 0
  for (const step of data.steps.slice(0, shown)) if (step.action === 'added') builtKm += step.km

  function togglePlay() {
    if (finished) setShown(0)
    setPlaying(!playing || finished)
  }

  return (
    <div className="panel">
      <h2>Communications backbone</h2>
      <p className="hint">
        Link every station, hospital and district with the least total cable, laid along roads. Roads are checked
        shortest first. A road is skipped if both its ends are already linked, because it would close a loop.
      </p>

      <div className="controls">
        <button className="button-primary" onClick={togglePlay}>{playing ? 'Pause' : finished ? 'Replay' : 'Play'}</button>
        <button className="button-quiet" onClick={() => { setPlaying(false); setShown(total) }} disabled={finished}>Skip to end</button>
        <button className="button-quiet" onClick={() => { setPlaying(false); setShown(0) }} disabled={shown === 0}>Reset</button>
      </div>

      <div className="field speed">
        <label htmlFor="backbone-speed">Speed</label>
        <input
          id="backbone-speed"
          type="range"
          min="1"
          max="12"
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          aria-valuetext={`${speed} roads a second`}
        />
        <output htmlFor="backbone-speed">{speed} roads a second</output>
      </div>

      <p className="backbone-count">
        Step <strong>{shown}</strong> of {total}, <strong>{round(builtKm)} km</strong> of cable laid
      </p>

      <ol className="road-list" ref={listRef} aria-label="Roads, shortest first">
        {data.steps.map((step, i) => {
          const state = i >= shown ? 'pending' : step.action
          return (
            <li key={i} className={`road road-${state}${i === shown - 1 ? ' is-current' : ''}`}>
              <span className="road-rank">{i + 1}</span>
              <span className="road-name">{step.from} – {step.to}</span>
              <span className="road-km">{step.km} km</span>
              <span className="road-state">
                {state === 'added' && 'Added'}
                {state === 'skipped' && 'Skipped, would close a loop'}
              </span>
            </li>
          )
        })}
      </ol>

      {finished && (
        <p className="backbone-summary" role="status">
          <strong>{data.edges.length} links</strong> join all {graph.nodes.length} places using{' '}
          <strong>{round(data.total_km)} km</strong> of cable. Laying cable along every road would take{' '}
          {round(data.all_km)} km, so the backbone saves <strong>{round(data.all_km - data.total_km)} km</strong>.
          {graph.edges.length > total && (
            <> The last {graph.edges.length - total} {graph.edges.length - total === 1 ? 'road was' : 'roads were'} never
            checked: once every place is linked, no longer road can be needed.</>
          )}
        </p>
      )}
    </div>
  )
}

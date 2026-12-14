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
    // Scroll only the list (not the whole panel), keeping the current road mid-box.
    const list = listRef.current
    const item = list?.children[shown - 1]
    if (item) list.scrollTop = item.offsetTop - (list.clientHeight - item.offsetHeight) / 2
  }, [shown])

  if (error) return <div className="panel"><p className="error" role="alert">{error}</p></div>
  if (!data) return <div className="panel"><p className="hint">Loading the backbone…</p></div>

  let builtKm = 0
  for (const step of data.steps.slice(0, shown)) if (step.action === 'added') builtKm += step.km

  function togglePlay() {
    if (finished) setShown(0)
    setPlaying(!playing || finished)
  }

  const secondsLeft = Math.ceil((total - shown) / speed)
  const unchecked = graph.edges.length - total

  let stepText
  if (playing) stepText = 'Simulation running…'
  else if (finished) stepText = <>Step {total} of {total} · {round(builtKm)} km</>
  else stepText = <>Step <strong>{shown}</strong> of {total}, <strong>{round(builtKm)} km</strong> of cable laid</>

  return (
    <div className="panel">
      <header className="panel-head">
        <h2 className="gradient-text panel-title-sm">Communications Backbone</h2>
        <p className="panel-intro">
          Link every hospital, station, and district with the least amount of cable, laid along the roads. Shortest
          roads are checked first, skipping if both of its ends are already linked to avoid loops
        </p>
      </header>

      <div className="tiles">
        <button className="tile tile-primary" onClick={togglePlay} aria-label={playing ? 'Pause' : undefined}>
          {playing ? 'Running' : finished ? 'Replay' : 'Play'}
        </button>
        <button className="tile" onClick={() => { setPlaying(false); setShown(total) }} disabled={finished}>
          Skip to End
        </button>
        <button className="tile" onClick={() => { setPlaying(false); setShown(0) }} disabled={shown === 0}>
          Reset
        </button>
      </div>

      <div className="speed">
        <label htmlFor="backbone-speed">Speed</label>
        <input
          id="backbone-speed"
          type="range"
          min="1"
          max="12"
          value={speed}
          style={{ '--fill': `${((speed - 1) / 11) * 100}%` }}
          onChange={(e) => setSpeed(Number(e.target.value))}
          aria-valuetext={`${speed} roads per second`}
        />
        <output htmlFor="backbone-speed">{speed} roads per second</output>
        <p className="speed-step">{stepText}</p>
      </div>

      {shown > 0 && (
        <section className="sim-box" aria-label="Roads, shortest first">
          <div className="sim-box-head" role="status">
            {finished ? (
              <>
                <h3>Backbone simulation complete</h3>
                <p>{total} roads checked. See the network totals below.</p>
              </>
            ) : playing ? (
              <>
                <h3>Checking {total} roads…</h3>
                <p>About {secondsLeft} {secondsLeft === 1 ? 'second' : 'seconds'} left</p>
              </>
            ) : (
              <>
                <h3>Paused at road {shown} of {total}</h3>
                <p>Press Play to carry on.</p>
              </>
            )}
          </div>
          <ol className="road-list" ref={listRef}>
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
        </section>
      )}

      {finished && (
        <>
          <dl className="backbone-totals">
            <div>
              <dt className="gradient-text">Links joined</dt>
              <dd>{data.edges.length} links</dd>
            </div>
            <div>
              <dt className="gradient-text">Cable laid</dt>
              <dd>{round(data.total_km)} km</dd>
            </div>
            <div>
              <dt className="gradient-text">Initial Cable Length</dt>
              <dd>{round(data.all_km)} km</dd>
            </div>
            <div>
              <dt className="gradient-text">Cable Length Saved</dt>
              <dd>{round(data.all_km - data.total_km)} km</dd>
            </div>
          </dl>
          <p className="backbone-note">
            Joins all {graph.nodes.length} places. The initial length is cable along every road.
            {unchecked > 0 && (
              <> The last {unchecked} {unchecked === 1 ? 'road was' : 'roads were'} never checked: once every place
              is linked, no longer road can be needed.</>
            )}
          </p>
        </>
      )}
    </div>
  )
}

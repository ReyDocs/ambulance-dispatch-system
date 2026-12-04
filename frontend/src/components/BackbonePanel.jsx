/* Group members: <MEMBERS> */
// Backbone mode: replays the backend's Kruskal steps on the map.
// Green = road added to the backbone, red flash = skipped (would close a loop).

import { useEffect, useState } from 'react'
import { getBackbone } from '../api.js'
import { ADDED_COLOR, SKIPPED_COLOR } from '../theme.js'

const round = (x) => Math.round(x * 100) / 100

export default function BackbonePanel({ positions, setHighlight }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [shown, setShown] = useState(0) // how many steps are applied
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(3) // steps per second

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
        lines.push({ id: `skipped-${i}`, coords, color: SKIPPED_COLOR, className: 'flash' })
      }
    })
    setHighlight({ lines, marker: null, rings: [] })
  }, [data, shown, positions, setHighlight])

  if (error) return <div className="panel"><div className="error">{error}</div></div>
  if (!data) return <div className="panel"><p className="hint">Loading backbone…</p></div>

  const applied = data.steps.slice(0, shown)
  let builtKm = 0
  for (const step of applied) if (step.action === 'added') builtKm += step.km
  const last = applied[applied.length - 1]

  function togglePlay() {
    if (finished) setShown(0)
    setPlaying(!playing || finished)
  }

  return (
    <div className="panel">
      <h2>Communications backbone</h2>
      <p className="hint">
        Link every station, hospital and barangay with the least total cable length (km), laid along roads.
        Shortest road first; skip any road that would close a loop.
      </p>

      <div className="controls">
        <button className="primary" onClick={togglePlay}>{playing ? 'Pause' : finished ? 'Replay' : 'Play'}</button>
        <button onClick={() => setShown(total)} disabled={finished}>Skip</button>
        <button onClick={() => { setPlaying(false); setShown(0) }} disabled={shown === 0}>Reset</button>
      </div>
      <label>Speed: {speed} steps/s</label>
      <input type="range" min="1" max="12" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />

      <div className="progress"><div style={{ width: `${(shown / total) * 100}%` }} /></div>
      <div className="step-counter mono">step {shown} / {total} · {round(builtKm)} km laid</div>

      {last && (
        <div className={`last-step ${last.action}`}>
          {last.action === 'added' ? 'Added' : 'Skipped'} {last.from} – {last.to} ({last.km} km)
          {last.action === 'skipped' && <small> would close a loop</small>}
        </div>
      )}

      {finished && (
        <div className="result summary">
          <div>Backbone <span className="mono">{data.total_km} km</span> vs all roads <span className="mono">{data.all_km} km</span></div>
          <div className="big-number" style={{ color: ADDED_COLOR }}>
            saves {round(data.all_km - data.total_km)} <small>km</small>
          </div>
          <div className="hint">{data.edges.length} links join all {data.edges.length + 1} places.</div>
        </div>
      )}
    </div>
  )
}

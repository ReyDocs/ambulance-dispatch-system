/* Group members: <MEMBERS> */
// Dispatch mode: an incident at a barangay with a severity → nearest
// station (leg 1, red) and nearest qualifying hospital (leg 2, blue).
// The ambulance marker drives leg 1, then leg 2.

import { useEffect, useRef, useState } from 'react'
import { getDispatch } from '../api.js'
import { animate, partialPath } from '../animate.js'
import { EMPTY_HIGHLIGHT, LEG1_COLOR, LEG2_COLOR } from '../theme.js'
import NodeSelect from './NodeSelect.jsx'

const SEVERITIES = [
  { id: 'minor', label: 'Minor', note: 'any hospital' },
  { id: 'serious', label: 'Serious', note: 'level 2 or 3' },
  { id: 'critical', label: 'Critical', note: 'level 3 only' },
]

// Animation length grows with the leg's minutes, within limits.
const legDuration = (minutes) => Math.min(4000, Math.max(1200, minutes * 80))

export default function DispatchPanel({ graph, positions, setHighlight }) {
  const [incident, setIncident] = useState('')
  const [severity, setSeverity] = useState('serious')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [phase, setPhase] = useState('') // '', 'leg1', 'leg2', 'arrived'
  const animation = useRef(null)

  useEffect(() => () => animation.current?.cancel(), [])

  // --- Animation: leg 1, then leg 2 ---

  async function play(dispatch) {
    const leg1 = dispatch.leg1.path.map((name) => positions[name])
    const leg2 = dispatch.leg2.path.map((name) => positions[name])
    const rings = [dispatch.leg1.path[dispatch.leg1.path.length - 1]]
    const leg1Line = (coords) => ({ id: 'leg1', coords, color: LEG1_COLOR })
    const leg2Line = (coords) => ({ id: 'leg2', coords, color: LEG2_COLOR })

    setPhase('leg1')
    animation.current = animate(legDuration(dispatch.leg1.minutes), (t) => {
      const part = partialPath(leg1, t)
      setHighlight({ lines: [leg1Line(part.coords)], marker: part.tip, rings })
    })
    await animation.current.promise

    setPhase('leg2')
    animation.current = animate(legDuration(dispatch.leg2.minutes), (t) => {
      const part = partialPath(leg2, t)
      setHighlight({ lines: [leg1Line(leg1), leg2Line(part.coords)], marker: part.tip, rings })
    })
    await animation.current.promise
    setPhase('arrived')
  }

  async function sendAmbulance() {
    animation.current?.cancel()
    setError('')
    setResult(null)
    setPhase('')
    setHighlight(EMPTY_HIGHLIGHT)
    try {
      const dispatch = await getDispatch(incident, severity)
      setResult(dispatch)
      play(dispatch)
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="panel">
      <h2>Dispatch an ambulance</h2>
      <label>Incident barangay</label>
      <NodeSelect nodes={graph.nodes} types={['barangay']} value={incident} onChange={setIncident} placeholder="Where is the emergency?" />

      <label>Severity</label>
      <div className="severity-buttons">
        {SEVERITIES.map((s) => (
          <button key={s.id} className={`sev sev-${s.id}${severity === s.id ? ' active' : ''}`} onClick={() => setSeverity(s.id)}>
            {s.label}
            <small>{s.note}</small>
          </button>
        ))}
      </div>
      <button className="primary danger" disabled={!incident} onClick={sendAmbulance}>Dispatch</button>

      {error && <div className="error">{error}</div>}

      {result && (
        <div className="result">
          <div className="status-line">
            {phase === 'leg1' && 'En route to incident…'}
            {phase === 'leg2' && 'Patient on board, heading to hospital…'}
            {phase === 'arrived' && 'Arrived at hospital.'}
          </div>
          <div className="pick">
            <span className="pick-label">Station</span>
            <span>{result.station}</span>
          </div>
          <div className="pick">
            <span className="pick-label">Hospital</span>
            <span>{result.hospital} <span className="badge">Level {result.hospital_level}</span></span>
          </div>
          <ol className="legs">
            <li style={{ borderColor: LEG1_COLOR }}>
              <span><strong>Leg 1</strong> {result.leg1.path.join(' → ')}</span>
              <span className="mono">{result.leg1.minutes} min</span>
            </li>
            <li style={{ borderColor: LEG2_COLOR }}>
              <span><strong>Leg 2</strong> {result.leg2.path.join(' → ')}</span>
              <span className="mono">{result.leg2.minutes} min</span>
            </li>
          </ol>
          <div className="eta">
            ETA <span className="big-number">{result.eta_minutes} <small>min</small></span>
          </div>
          {phase === 'arrived' && <button onClick={() => play(result)}>Replay</button>}
        </div>
      )}
    </div>
  )
}

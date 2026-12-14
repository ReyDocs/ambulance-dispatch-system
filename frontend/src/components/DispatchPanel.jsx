/* Group members: <MEMBERS> */
// Dispatch mode: an incident at a district with a severity → nearest
// station (leg 1, red) and nearest qualifying hospital (leg 2, blue).
// The ambulance marker drives leg 1, then leg 2, and the trip strip in the
// panel fills in step with it.

import { useEffect, useRef, useState } from 'react'
import { getDispatch } from '../api.js'
import { animate, partialPath } from '../animate.js'
import { EMPTY_HIGHLIGHT, LEG1_COLOR, LEG2_COLOR } from '../theme.js'
import NodeSelect from './NodeSelect.jsx'
import LevelBars from './LevelBars.jsx'
import TripStrip from './TripStrip.jsx'

// level = the lowest hospital level that qualifies.
const SEVERITIES = [
  { id: 'minor', label: 'Minor', level: 1, note: 'Any Hospital', hospitalNote: 'Nearest hospital' },
  { id: 'serious', label: 'Serious', level: 2, note: 'Level 2 or 3 Hospital', hospitalNote: 'Nearest level 2 or 3 hospital' },
  { id: 'critical', label: 'Critical', level: 3, note: 'Level 3 Hospital', hospitalNote: 'Nearest level 3 hospital' },
]

// Animation length grows with the leg's minutes, within limits.
const legDuration = (minutes) => Math.min(4000, Math.max(1200, minutes * 80))

// The places between a leg's two ends.
const via = (path) => path.slice(1, -1)

export default function DispatchPanel({ graph, positions, setHighlight }) {
  const [incident, setIncident] = useState('')
  const [severity, setSeverity] = useState('') // none until picked, as in the design
  const [notice, setNotice] = useState('') // what to fix before dispatching
  const [result, setResult] = useState(null) // { dispatch, severity } as sent
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [phase, setPhase] = useState('') // '', 'leg1', 'leg2', 'arrived'
  const [fill, setFill] = useState({ leg1: 0, leg2: 0 })
  const animation = useRef(null)

  useEffect(() => () => animation.current?.cancel(), [])

  // --- Animation: leg 1, then leg 2 ---

  async function play(dispatch) {
    animation.current?.cancel()
    const leg1 = dispatch.leg1.path.map((name) => positions[name])
    const leg2 = dispatch.leg2.path.map((name) => positions[name])
    const incidentName = dispatch.leg1.path[dispatch.leg1.path.length - 1]
    const shared = { rings: [incidentName], labels: [dispatch.station, incidentName, dispatch.hospital] }
    const leg1Line = (coords) => ({ id: 'leg1', coords, color: LEG1_COLOR })
    const leg2Line = (coords) => ({ id: 'leg2', coords, color: LEG2_COLOR })

    setPhase('leg1')
    setFill({ leg1: 0, leg2: 0 })
    animation.current = animate(legDuration(dispatch.leg1.minutes), (t) => {
      const part = partialPath(leg1, t)
      setFill({ leg1: t, leg2: 0 })
      setHighlight({ ...shared, lines: [leg1Line(part.coords)], marker: { position: part.tip, heading: part.heading } })
    })
    await animation.current.promise

    setPhase('leg2')
    animation.current = animate(legDuration(dispatch.leg2.minutes), (t) => {
      const part = partialPath(leg2, t)
      setFill({ leg1: 1, leg2: t })
      setHighlight({
        ...shared,
        lines: [leg1Line(leg1), leg2Line(part.coords)],
        marker: { position: part.tip, heading: part.heading },
      })
    })
    await animation.current.promise
    setPhase('arrived')
  }

  async function sendAmbulance() {
    if (!incident || !severity) {
      setNotice('Choose an emergency location and severity first.')
      return
    }
    setNotice('')
    animation.current?.cancel()
    setError('')
    setResult(null)
    setPhase('')
    setHighlight(EMPTY_HIGHLIGHT)
    setLoading(true)
    try {
      const dispatch = await getDispatch(incident, severity)
      setResult({ dispatch, severity: SEVERITIES.find((s) => s.id === severity) })
      play(dispatch)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  // --- Result as a trip strip ---

  let trip = null
  if (result) {
    const { dispatch, severity: sev } = result
    const incidentName = dispatch.leg1.path[dispatch.leg1.path.length - 1]
    trip = (
      <TripStrip
        stops={[
          { name: dispatch.station, type: 'station', note: 'Nearest ambulance station' },
          { name: incidentName, type: 'district', incident: true, note: `Incident, ${sev.label.toLowerCase()}` },
          {
            name: dispatch.hospital,
            type: 'hospital',
            note: (
              <>
                {sev.hospitalNote}, <LevelBars level={dispatch.hospital_level} /> level {dispatch.hospital_level}
              </>
            ),
          },
        ]}
        segments={[
          { color: LEG1_COLOR, label: 'Leg 1', minutes: dispatch.leg1.minutes, via: via(dispatch.leg1.path), fill: fill.leg1 },
          { color: LEG2_COLOR, label: 'Leg 2', minutes: dispatch.leg2.minutes, via: via(dispatch.leg2.path), fill: fill.leg2 },
        ]}
        total={{ label: 'Estimated arrival at hospital', minutes: dispatch.eta_minutes }}
      />
    )
  }

  const status = notice || (result && {
    leg1: `Ambulance heading to ${result.dispatch.leg1.path.at(-1)}`,
    leg2: `Patient on board, heading to ${result.dispatch.hospital}`,
    arrived: `Arrived at ${result.dispatch.hospital}`,
  }[phase])

  return (
    <div className="panel">
      <header className="panel-head">
        <h2 className="gradient-text">Dispatch an Ambulance</h2>
        <p className="panel-intro">
          Select a location of the emergency and select the severity level to dispatch an ambulance to the hospital
          with the proper level based on the severity
        </p>
      </header>

      <div className="field">
        <label htmlFor="dispatch-incident" className="visually-hidden">Incident district</label>
        <NodeSelect
          id="dispatch-incident"
          nodes={graph.nodes}
          types={['district']}
          value={incident}
          onChange={(name) => {
            setIncident(name)
            setNotice('')
          }}
          placeholder="Where is the Emergency?"
        />
      </div>

      <fieldset className="severity">
        <legend>Select Severity</legend>
        <div className="severity-options">
          {SEVERITIES.map((s) => (
            <label key={s.id} className="severity-option">
              <input
                type="radio"
                name="severity"
                value={s.id}
                checked={severity === s.id}
                onChange={() => {
                  setSeverity(s.id)
                  setNotice('')
                }}
              />
              <span className="severity-card">
                <span className="severity-name">{s.label}</span>
                <LevelBars level={s.level} />
                <span className="severity-note">{s.note}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <button className="button-pill-red" disabled={loading} onClick={sendAmbulance}>
        {loading ? 'Finding the nearest ambulance…' : 'START DISPATCH'}
      </button>

      <p className="status-line" aria-live="polite">{status}</p>
      {error && <p className="error" role="alert">{error}</p>}

      {trip}
      {phase === 'arrived' && (
        <button className="button-quiet" onClick={() => play(result.dispatch)}>Replay drive</button>
      )}
    </div>
  )
}

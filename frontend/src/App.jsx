/* Group members: <MEMBERS> */
// Top-level layout and state: full-screen map plus a side panel with the
// Overview | Dispatch | Route | Backbone tabs. Overview holds the Lookup.
// Styled after the "Main system" frames of the DAVEM Figma file.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getGraph } from './api.js'
import { ADDED_COLOR, EMPTY_HIGHLIGHT, LEG1_COLOR, LEG2_COLOR, ROUTE_COLOR, SKIPPED_COLOR } from './theme.js'
import MapView from './components/MapView.jsx'
import OverviewPanel from './components/OverviewPanel.jsx'
import RoutePanel from './components/RoutePanel.jsx'
import DispatchPanel from './components/DispatchPanel.jsx'
import BackbonePanel from './components/BackbonePanel.jsx'
import PanelBackdrop from './components/PanelBackdrop.jsx'
import stationMark from './assets/panel/legend-station.svg'
import districtMark from './assets/panel/legend-district.svg'
import roadMark from './assets/panel/legend-road.svg'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'dispatch', label: 'Dispatch' },
  { id: 'route', label: 'Route' },
  { id: 'backbone', label: 'Backbone' },
]

// Line keys added to the map key for each tab, after the place types.
const LEGEND_LINES = {
  overview: [],
  dispatch: [
    { color: LEG1_COLOR, label: 'Leg 1, to incident' },
    { color: LEG2_COLOR, label: 'Leg 2, to hospital' },
  ],
  route: [{ color: ROUTE_COLOR, label: 'Fastest route' }],
  backbone: [
    { color: ADDED_COLOR, label: 'Added' },
    { color: SKIPPED_COLOR, label: 'Skipped, loop', dashed: true },
  ],
}

// --- Map key: the place types and roads, plus what the current tab draws ---

function Legend({ tab }) {
  return (
    <ul className={`map-key${LEGEND_LINES[tab].length ? ' has-lines' : ''}`} aria-label="Map key">
      <li>
        <span className="map-key-hospital" aria-hidden="true">H</span>
        Hospital
      </li>
      <li>
        <img src={stationMark} alt="" width="27.656" height="27.656" />
        Stations
      </li>
      <li>
        <img src={districtMark} alt="" width="27.656" height="27.656" />
        Districts
      </li>
      <li>
        <span className="map-key-line">
          <img src={roadMark} alt="" width="59.7967" height="8" />
        </span>
        Roads
      </li>
      {LEGEND_LINES[tab].map((line) => (
        <li key={line.label}>
          <span className="map-key-line">
            <svg width="60" height="8" aria-hidden="true">
              <line x1="0" y1="4" x2="60" y2="4" stroke={line.color} strokeWidth="8" strokeDasharray={line.dashed ? '8 6' : undefined} />
            </svg>
          </span>
          {line.label}
        </li>
      ))}
    </ul>
  )
}

// --- App ---

export default function App() {
  const [graph, setGraph] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState('overview')
  const [highlight, setHighlight] = useState(EMPTY_HIGHLIGHT)
  const [lookupName, setLookupName] = useState('')
  const panelRef = useRef(null)

  useEffect(() => {
    getGraph().then(setGraph).catch((e) => setLoadError(e.message))
  }, [])

  // name -> [lat, lng], used to turn backend paths into map lines.
  const positions = useMemo(() => {
    const result = {}
    if (graph) for (const n of graph.nodes) result[n.name] = [n.lat, n.lng]
    return result
  }, [graph])

  const switchTab = (id) => {
    setTab(id)
    setHighlight(EMPTY_HIGHLIGHT)
  }

  // Clicking a place on the map, from any tab, opens its Lookup in Overview.
  const selectNode = useCallback((name) => {
    setLookupName(name)
    setTab('overview')
    setHighlight(EMPTY_HIGHLIGHT)
    if (window.matchMedia('(max-width: 900px)').matches) panelRef.current?.scrollIntoView()
  }, [])

  // Arrow keys move between tabs (the standard tablist pattern).
  function onTabKey(e) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!step) return
    const next = TABS[(TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length]
    switchTab(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }

  const panelProps = { graph, positions, setHighlight }

  return (
    <div className="app">
      <div className="map-wrap" role="region" aria-label="Map of the Davao City road network">
        <MapView
          graph={graph}
          positions={positions}
          highlight={highlight}
          selectedName={tab === 'overview' ? lookupName : ''}
          onSelectNode={selectNode}
        />
        <Legend tab={tab} />
      </div>

      <aside className="side-panel" ref={panelRef}>
        <PanelBackdrop />
        <div className="side-panel-scroll">
          {/* Not in the Figma frames: the way back to the other two pages. */}
          <nav className="panel-links" aria-label="Pages">
            <a href="#/">Home</a>
            <a href="#/graph">View the graph in 3D</a>
          </nav>

          <header className="brand">
            <h1 className="gradient-text">Dispatch System</h1>
          </header>

          <nav className="tabs" role="tablist" aria-label="Modes" onKeyDown={onTabKey}>
            {TABS.map((t) => (
              <button
                key={t.id}
                id={`tab-${t.id}`}
                role="tab"
                aria-selected={tab === t.id}
                aria-controls="tab-panel"
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => switchTab(t.id)}
              >
                <span>{t.label}</span>
              </button>
            ))}
          </nav>

          <section id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="tab-panel">
            {loadError && <p className="error" role="alert">{loadError}</p>}
            {!graph && !loadError && <p className="hint">Loading the road network…</p>}
            {graph && tab === 'overview' && <OverviewPanel graph={graph} lookupName={lookupName} onLookup={setLookupName} />}
            {graph && tab === 'dispatch' && <DispatchPanel {...panelProps} />}
            {graph && tab === 'route' && <RoutePanel {...panelProps} />}
            {graph && tab === 'backbone' && <BackbonePanel {...panelProps} />}
          </section>
        </div>
      </aside>
    </div>
  )
}

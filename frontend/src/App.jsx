/* Group members: <MEMBERS> */
// Top-level layout and state: full-screen map plus a side panel with the
// Overview | Dispatch | Route | Backbone tabs. Overview holds the Lookup.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getGraph } from './api.js'
import { ADDED_COLOR, COLORS, EMPTY_HIGHLIGHT, LEG1_COLOR, LEG2_COLOR, ROUTE_COLOR, SKIPPED_COLOR, TYPE_LABELS } from './theme.js'
import MapView from './components/MapView.jsx'
import OverviewPanel from './components/OverviewPanel.jsx'
import RoutePanel from './components/RoutePanel.jsx'
import DispatchPanel from './components/DispatchPanel.jsx'
import BackbonePanel from './components/BackbonePanel.jsx'
import PlaceIcon from './components/PlaceIcon.jsx'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'dispatch', label: 'Dispatch' },
  { id: 'route', label: 'Route' },
  { id: 'backbone', label: 'Backbone' },
]

// Line keys shown in the legend for each tab, below the place types.
const LEGEND_LINES = {
  overview: [{ color: COLORS.road, label: 'Road (hover for minutes and km)' }],
  dispatch: [
    { color: LEG1_COLOR, label: 'Leg 1: station to incident' },
    { color: LEG2_COLOR, label: 'Leg 2: incident to hospital' },
  ],
  route: [{ color: ROUTE_COLOR, label: 'Fastest route' }],
  backbone: [
    { color: ADDED_COLOR, label: 'Added to the backbone' },
    { color: SKIPPED_COLOR, label: 'Skipped, would close a loop', dashed: true },
  ],
}

// --- Map legend: only what the current tab draws ---

function Legend({ tab }) {
  return (
    <div className="legend" aria-label="Map key">
      {['hospital', 'station', 'barangay'].map((type) => (
        <div key={type} className="legend-row">
          <span className="legend-mark"><PlaceIcon type={type} size={type === 'barangay' ? 12 : 16} /></span>
          {TYPE_LABELS[type]}
        </div>
      ))}
      {LEGEND_LINES[tab].map((line) => (
        <div key={line.label} className="legend-row">
          <svg className="legend-mark" width="22" height="8" aria-hidden="true">
            <line x1="2" y1="4" x2="20" y2="4" stroke={line.color} strokeWidth="4" strokeLinecap="round" strokeDasharray={line.dashed ? '3 5' : undefined} />
          </svg>
          {line.label}
        </div>
      ))}
    </div>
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
        <header className="brand">
          <h1>Davao City Ambulance Dispatch</h1>
          <a className="brand-link" href="#/graph">View the graph in 3D</a>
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
              {t.label}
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
      </aside>
    </div>
  )
}

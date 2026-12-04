/* Group members: <MEMBERS> */
// Top-level layout and state: full-screen map plus a side panel with the
// Route | Dispatch | Backbone tabs and the Lookup card.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { getGraph } from './api.js'
import { EMPTY_HIGHLIGHT, LEG1_COLOR, LEG2_COLOR, TYPE_COLORS } from './theme.js'
import MapView from './components/MapView.jsx'
import RoutePanel from './components/RoutePanel.jsx'
import DispatchPanel from './components/DispatchPanel.jsx'
import BackbonePanel from './components/BackbonePanel.jsx'
import NodeInfoCard from './components/NodeInfoCard.jsx'

const TABS = [
  { id: 'route', label: 'Route' },
  { id: 'dispatch', label: 'Dispatch' },
  { id: 'backbone', label: 'Backbone' },
]

// --- Map legend ---

function Legend() {
  return (
    <div className="legend">
      {Object.entries(TYPE_COLORS).map(([type, color]) => (
        <div key={type}><span className="dot" style={{ background: color }} />{type}</div>
      ))}
      <div><span className="bar" style={{ background: LEG1_COLOR }} />leg 1</div>
      <div><span className="bar" style={{ background: LEG2_COLOR }} />leg 2</div>
    </div>
  )
}

// --- App ---

export default function App() {
  const [graph, setGraph] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState('dispatch')
  const [highlight, setHighlight] = useState(EMPTY_HIGHLIGHT)
  const [lookupName, setLookupName] = useState('')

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
  const selectNode = useCallback((name) => setLookupName(name), [])

  const panelProps = { graph, positions, setHighlight }

  return (
    <div className="app">
      <div className="map-wrap">
        <MapView
          graph={graph}
          positions={positions}
          highlight={highlight}
          selectedName={lookupName}
          onSelectNode={selectNode}
        />
        <Legend />
      </div>

      <aside className="side-panel">
        <header className="brand">
          <span className="brand-light" />
          <div>
            <h1>Davao City Ambulance Dispatch</h1>
            <p>{graph ? `${graph.nodes.length} places · ${graph.edges.length} roads` : 'loading network…'}</p>
          </div>
        </header>

        {loadError && <div className="error">{loadError}</div>}

        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => switchTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>

        {graph && (
          <section className="card">
            {tab === 'route' && <RoutePanel {...panelProps} />}
            {tab === 'dispatch' && <DispatchPanel {...panelProps} />}
            {tab === 'backbone' && <BackbonePanel {...panelProps} />}
          </section>
        )}

        <NodeInfoCard graph={graph} name={lookupName} onSearch={setLookupName} />
      </aside>
    </div>
  )
}

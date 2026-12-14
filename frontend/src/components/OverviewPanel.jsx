/* Group members: <MEMBERS> */
// Overview mode (the default): the whole network with nothing highlighted,
// a summary of what is on the map, and the Lookup search and record.

import NodeSelect from './NodeSelect.jsx'
import NodeInfoCard from './NodeInfoCard.jsx'

const count = (nodes, type) => nodes.filter((n) => n.type === type).length

export default function OverviewPanel({ graph, lookupName, onLookup }) {
  const { nodes, edges } = graph
  return (
    <div className="panel">
      <header className="panel-head">
        <h2 className="gradient-text">Emergency Road Network</h2>
        <p className="panel-intro panel-intro-lg">
          <strong>{count(nodes, 'hospital')}</strong> hospitals, <strong>{count(nodes, 'station')}</strong> ambulance
          stations and <strong>{count(nodes, 'district')}</strong> districts, joined by <strong>{edges.length}</strong>{' '}
          roads. Hover a road to see its drive time and distance.
        </p>
      </header>

      <div className="field field-lookup">
        <label htmlFor="lookup-search" className="visually-hidden">Look up a place</label>
        <NodeSelect
          id="lookup-search"
          nodes={nodes}
          value={lookupName}
          onChange={onLookup}
          onSubmitText={onLookup}
          placeholder="Type a place, or click a place on the map"
        />
      </div>

      <NodeInfoCard graph={graph} name={lookupName} />
    </div>
  )
}

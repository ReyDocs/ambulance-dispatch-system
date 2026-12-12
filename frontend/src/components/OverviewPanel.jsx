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
      <h2>Davao City’s emergency road network</h2>
      <p className="network-summary">
        <strong>{count(nodes, 'hospital')}</strong> hospitals, <strong>{count(nodes, 'station')}</strong> ambulance
        stations and <strong>{count(nodes, 'barangay')}</strong> barangays, joined by <strong>{edges.length}</strong>{' '}
        roads. Hover a road to see its drive time and distance.
      </p>

      <div className="field">
        <label htmlFor="lookup-search">Look up a place</label>
        <NodeSelect
          id="lookup-search"
          nodes={nodes}
          value={lookupName}
          onChange={onLookup}
          onSubmitText={onLookup}
          placeholder="Type a name, or click a place on the map"
        />
      </div>

      <NodeInfoCard graph={graph} name={lookupName} />
    </div>
  )
}

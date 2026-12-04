/* Group members: <MEMBERS> */
// Lookup card: search a place by name (case-insensitive) and show its record
// from the backend's own hash table, with its bucket and chain position.

import { useEffect, useState } from 'react'
import { getNode } from '../api.js'
import { TYPE_COLORS } from '../theme.js'

const FIELD_LABELS = {
  district: 'District',
  address: 'Address',
  level: 'Hospital level',
  beds: 'Beds',
  ambulances: 'Ambulances',
  population: 'Population',
  lat: 'Latitude',
  lng: 'Longitude',
}

export default function NodeInfoCard({ graph, name, onSearch }) {
  const [query, setQuery] = useState('')
  const [lookup, setLookup] = useState(null)
  const [error, setError] = useState('')

  // Fetch whenever the looked-up name changes (search box or map click).
  useEffect(() => {
    if (!name) return
    let current = true
    setQuery(name)
    setError('')
    getNode(name)
      .then((result) => current && setLookup(result))
      .catch((e) => {
        if (!current) return
        setLookup(null)
        setError(e.message)
      })
    return () => {
      current = false
    }
  }, [name])

  function submit(e) {
    e.preventDefault()
    if (query.trim()) onSearch(query.trim())
  }

  const record = lookup?.record
  const fields = record ? Object.keys(record).filter((k) => k !== 'name' && k !== 'type') : []

  return (
    <section className="card lookup">
      <h2>Lookup</h2>
      <form onSubmit={submit} className="search">
        <input list="node-names" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a place or click the map…" />
        <datalist id="node-names">
          {graph?.nodes.map((n) => <option key={n.name} value={n.name} />)}
        </datalist>
        <button type="submit">Find</button>
      </form>

      {error && <div className="error">Not found: {error}</div>}

      {record && (
        <div className="record">
          <div className="record-title">
            <span className="dot" style={{ background: TYPE_COLORS[record.type] }} />
            <strong>{record.name}</strong>
            <span className="badge">{record.type}</span>
          </div>
          <table>
            <tbody>
              {fields.map((key) => (
                <tr key={key}>
                  <th>{FIELD_LABELS[key] || key}</th>
                  <td>{typeof record[key] === 'number' ? record[key].toLocaleString() : String(record[key])}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="hash-info mono">
            bucket {lookup.bucket}, position {lookup.chain_position} in chain
          </div>
        </div>
      )}
    </section>
  )
}

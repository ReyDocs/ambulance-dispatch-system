/* Group members: <MEMBERS> */
// Lookup result: a place's record from the backend's own hash table, plus a
// picture of where the table keeps it: every bucket as a column with one
// square per stored place, and this place's bucket chain spelled out.
// The bucket of every place comes from the backend (one lookup per place);
// the frontend never hashes anything itself.

import { useEffect, useState } from 'react'
import { getNode } from '../api.js'
import { TABLE_SIZE, TYPE_LABELS } from '../theme.js'
import LevelBars from './LevelBars.jsx'

// [key, label, format?]. A district node's `district` field is its own name,
// so that row is left out for districts.
const FIELDS = [
  ['district', 'District'],
  ['address', 'Address'],
  ['level', 'Hospital level'],
  ['beds', 'Beds'],
  ['lat', 'Latitude', (v) => v.toFixed(4)],
  ['lng', 'Longitude', (v) => v.toFixed(4)],
]

const shownFields = (record) =>
  FIELDS.filter(([key]) => record[key] !== undefined && !(key === 'district' && record.district === record.name))

const formatValue = (value, format) => {
  if (format) return format(value)
  return typeof value === 'number' ? value.toLocaleString() : String(value)
}

// --- Every place's bucket, fetched once per network ---

const bucketCache = new WeakMap()

function loadBuckets(graph) {
  if (!bucketCache.has(graph)) {
    const promise = Promise.all(graph.nodes.map((n) => getNode(n.name))).then((results) => {
      const buckets = Array.from({ length: TABLE_SIZE }, () => [])
      for (const r of results) buckets[r.bucket][r.chain_position] = r.record.name
      return buckets
    })
    promise.catch(() => bucketCache.delete(graph)) // let a later visit retry
    bucketCache.set(graph, promise)
  }
  return bucketCache.get(graph)
}

function HashPicture({ graph, name, bucket, position }) {
  const [buckets, setBuckets] = useState(null)

  useEffect(() => {
    let current = true
    loadBuckets(graph).then((b) => current && setBuckets(b)).catch(() => {})
    return () => {
      current = false
    }
  }, [graph])

  const chain = buckets?.[bucket] ?? []
  return (
    <div className="hash">
      <h3>Where the hash table keeps it</h3>
      <p>
        Bucket <strong>{bucket}</strong> of {TABLE_SIZE}, position <strong>{position}</strong> in that bucket’s chain
        (the first place in a chain is position 0).
      </p>

      {buckets && (
        <>
          <div
            className="buckets"
            role="img"
            aria-label={`All ${TABLE_SIZE} buckets, one square per stored place. Bucket ${bucket} holds ${chain.length}.`}
          >
            {buckets.map((entries, i) => (
              <div key={i} className={`bucket${i === bucket ? ' is-current' : ''}`}>
                {entries.map((entry) => (
                  <span key={entry} className={entry === name ? 'is-place' : ''} />
                ))}
              </div>
            ))}
          </div>
          <div className="bucket-axis" aria-hidden="true">
            <span>0</span>
            <span>{Math.floor((TABLE_SIZE - 1) / 2)}</span>
            <span>{TABLE_SIZE - 1}</span>
          </div>

          <h4>Chain in bucket {bucket}</h4>
          <ol className="chain">
            {chain.map((entry, i) => (
              <li key={entry} className={entry === name ? 'is-place' : ''}>
                <span className="chain-position">{i}</span>
                {entry}
              </li>
            ))}
          </ol>
          {chain.length === 1 && <p className="hint">No other place shares this bucket.</p>}
        </>
      )}
    </div>
  )
}

// --- Card ---

export default function NodeInfoCard({ graph, name }) {
  const [lookup, setLookup] = useState(null)
  const [error, setError] = useState('')

  // Fetch whenever the looked-up name changes (search box or map click).
  useEffect(() => {
    if (!name) return
    let current = true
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

  if (!name) return null
  if (error) {
    const message = error.charAt(0).toUpperCase() + error.slice(1)
    return <p className="error" role="alert">{message}. Check the spelling, or pick a place from the list.</p>
  }
  if (!lookup) return <p className="hint">Looking up {name}…</p>

  const record = lookup.record
  return (
    <article className="record" aria-live="polite">
      <header className="record-title">
        <h3 className="gradient-text">{record.name}</h3>
        <span className="record-type">{TYPE_LABELS[record.type]}</span>
      </header>

      <dl className="record-fields">
        {shownFields(record).map(([key, label, format]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>
              {key === 'level' && <LevelBars level={record.level} />}
              {formatValue(record[key], format)}
            </dd>
          </div>
        ))}
      </dl>

      <HashPicture graph={graph} name={record.name} bucket={lookup.bucket} position={lookup.chain_position} />
    </article>
  )
}

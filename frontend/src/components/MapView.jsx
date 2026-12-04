/* Group members: <MEMBERS> */
// Leaflet map of Davao City: grey roads, node markers by type, and the
// current highlight (paths, moving ambulance, pulsing rings) on top.
// Leaflet only draws; every path shown here comes from the backend.

import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import L from 'leaflet'
import { TYPE_COLORS } from '../theme.js'

const DAVAO_CENTER = [7.07, 125.6]
const GLYPHS = { hospital: 'H', station: '✚', barangay: '' }
const SIZES = { hospital: 24, station: 24, barangay: 14 }

// --- Icons ---

function nodeIcon(type, selected) {
  const size = SIZES[type]
  return L.divIcon({
    className: '',
    html: `<div class="node-icon node-${type}${selected ? ' selected' : ''}"
             style="--node-color:${TYPE_COLORS[type]};width:${size}px;height:${size}px">${GLYPHS[type]}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

const ambulanceIcon = L.divIcon({
  className: '',
  html: '<div class="ambulance-icon">🚑</div>',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
})

const ringIcon = L.divIcon({
  className: '',
  html: '<div class="pulse-ring"></div>',
  iconSize: [44, 44],
  iconAnchor: [22, 22],
})

// --- Fit the map to the nodes once they load ---

function FitToNodes({ nodes }) {
  const map = useMap()
  useEffect(() => {
    if (nodes.length) map.fitBounds(nodes.map((n) => [n.lat, n.lng]), { padding: [40, 40] })
  }, [map, nodes])
  return null
}

// --- Map ---

export default function MapView({ graph, positions, highlight, selectedName, onSelectNode }) {
  const nodes = graph ? graph.nodes : []
  const edges = graph ? graph.edges : []

  // Build icons once per node/selection, not on every animation frame.
  const markers = useMemo(
    () =>
      nodes.map((n) => (
        <Marker
          key={n.name}
          position={[n.lat, n.lng]}
          icon={nodeIcon(n.type, n.name === selectedName)}
          zIndexOffset={n.type === 'barangay' ? 0 : 500}
          eventHandlers={{ click: () => onSelectNode(n.name) }}
        >
          <Tooltip direction="top" offset={[0, -10]}>{n.name}</Tooltip>
        </Marker>
      )),
    [nodes, selectedName, onSelectNode],
  )

  const roads = useMemo(
    () =>
      edges.map((e) => (
        <Polyline
          key={`${e.from}|${e.to}`}
          positions={[positions[e.from], positions[e.to]]}
          pathOptions={{ color: '#6b7489', weight: 4, opacity: 0.75 }}
        >
          <Tooltip sticky>
            <strong>{e.minutes} min · {e.km} km</strong>
            <br />
            <span className="tooltip-sub">{e.from} – {e.to}</span>
          </Tooltip>
        </Polyline>
      )),
    [edges, positions],
  )

  return (
    <MapContainer center={DAVAO_CENTER} zoom={11} className="map">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitToNodes nodes={nodes} />
      {roads}

      {highlight.lines.map((line) => (
        <Polyline
          key={line.id}
          positions={line.coords}
          interactive={false}
          pathOptions={{ color: line.color, weight: 7, opacity: 0.95, className: line.className || '' }}
        />
      ))}

      {markers}

      {highlight.rings.map((name) =>
        positions[name] ? <Marker key={`ring-${name}`} position={positions[name]} icon={ringIcon} interactive={false} /> : null,
      )}
      {highlight.marker && (
        <Marker position={highlight.marker} icon={ambulanceIcon} interactive={false} zIndexOffset={1000} />
      )}
    </MapContainer>
  )
}

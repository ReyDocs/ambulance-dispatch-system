/* Group members: <MEMBERS> */
// Leaflet map of Davao City: plain roads, place markers by type, and the
// current highlight (paths, moving ambulance, rings, name labels) on top.
// Leaflet only draws; every path shown here comes from the backend.

import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import L from 'leaflet'
import { COLORS } from '../theme.js'
import { AMBULANCE_SVG, placeIconSvg } from '../icons.js'

const DAVAO_CENTER = [7.07, 125.6]
const SIZES = { hospital: 22, station: 22, barangay: 14 }
// Labels sit on different sides by type, so a station and the barangay or
// hospital next to it don't print their names on top of each other.
const LABEL_SIDE = { hospital: 'right', station: 'left', barangay: 'top' }
function labelOffset(type) {
  const gap = SIZES[type] / 2 + 2
  return { right: [gap, 0], left: [-gap, 0], top: [0, -gap] }[LABEL_SIDE[type]]
}

// Esri's dark grey basemap (no key, no labels: the map labels its own places).
// If it fails, plain OSM tiles darkened in CSS.
const TILES = {
  esri: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    maxNativeZoom: 16,
    className: 'tiles-esri',
  },
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxNativeZoom: 19,
    className: 'tiles-osm',
  },
}

// --- Icons ---

function nodeIcon(type, { selected, dim }) {
  const size = SIZES[type]
  const classes = ['node-icon', selected && 'is-selected', dim && 'is-dim'].filter(Boolean).join(' ')
  return L.divIcon({
    className: '',
    html: `<div class="${classes}" style="width:${size}px;height:${size}px">${placeIconSvg(type, size)}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

const ambulanceIcon = L.divIcon({
  className: '',
  html: `<div class="ambulance-icon">${AMBULANCE_SVG}</div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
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

// --- Moving ambulance: one icon, turned to face where it drives ---

function Ambulance({ position, heading }) {
  const ref = useRef(null)
  useEffect(() => {
    const svg = ref.current?.getElement()?.querySelector('.ambulance-icon')
    if (svg) svg.style.transform = `rotate(${heading}deg)`
  })
  return <Marker ref={ref} position={position} icon={ambulanceIcon} interactive={false} keyboard={false} zIndexOffset={1000} />
}

// --- Map ---

export default function MapView({ graph, positions, highlight, selectedName, onSelectNode }) {
  const nodes = graph ? graph.nodes : []
  const edges = graph ? graph.edges : []
  const [tiles, setTiles] = useState('esri')
  const tileErrors = useRef(0)

  // Strings, so the memos below only rebuild when these really change,
  // not on every animation frame.
  const labelKey = highlight.labels.join('|')
  const ringKey = highlight.rings.join('|')
  const focused = highlight.lines.length > 0 && highlight.labels.length > 0
  const dimmed = highlight.lines.length > 0

  const markers = useMemo(() => {
    const labels = new Set(labelKey ? labelKey.split('|') : [])
    const selected = (selectedName || '').trim().toLowerCase()
    return nodes.map((n) => {
      const isSelected = n.name.toLowerCase() === selected
      const showLabel = labels.has(n.name) || isSelected
      return (
        <Marker
          key={n.name}
          position={[n.lat, n.lng]}
          icon={nodeIcon(n.type, { selected: isSelected, dim: focused && !showLabel })}
          zIndexOffset={n.type === 'barangay' ? 0 : 500}
          eventHandlers={{
            click: () => onSelectNode(n.name),
            add: (e) => {
              const el = e.target.getElement()
              el?.setAttribute('aria-label', `${n.name}, show details`)
              el?.setAttribute('role', 'button')
            },
          }}
        >
          <Tooltip
            key={showLabel ? 'label' : 'hover'}
            permanent={showLabel}
            direction={showLabel ? LABEL_SIDE[n.type] : 'top'}
            offset={showLabel ? labelOffset(n.type) : [0, -SIZES[n.type] / 2 - 2]}
            className={showLabel ? 'place-label' : ''}
          >
            {n.name}
          </Tooltip>
        </Marker>
      )
    })
  }, [nodes, selectedName, onSelectNode, labelKey, focused])

  const roads = useMemo(
    () =>
      edges.map((e) => (
        <Polyline
          key={`${e.from}|${e.to}`}
          positions={[positions[e.from], positions[e.to]]}
          pathOptions={{ color: COLORS.road, weight: 3, opacity: dimmed ? 0.3 : 0.85 }}
        >
          <Tooltip sticky>
            <strong>{e.minutes} min, {e.km} km</strong>
            <br />
            <span className="tooltip-sub">{e.from} – {e.to}</span>
          </Tooltip>
        </Polyline>
      )),
    [edges, positions, dimmed],
  )

  const tileLayer = TILES[tiles]
  return (
    <MapContainer center={DAVAO_CENTER} zoom={11} className="map">
      <TileLayer
        key={tiles}
        url={tileLayer.url}
        attribution={tileLayer.attribution}
        className={tileLayer.className}
        maxNativeZoom={tileLayer.maxNativeZoom}
        eventHandlers={{
          tileerror: () => {
            tileErrors.current += 1
            if (tiles === 'esri' && tileErrors.current > 4) setTiles('osm')
          },
        }}
      />
      <FitToNodes nodes={nodes} />
      {roads}

      {highlight.lines.map((line) => (
        <Polyline
          key={line.id}
          positions={line.coords}
          interactive={false}
          pathOptions={{
            color: line.color,
            weight: 6,
            opacity: line.opacity ?? 1,
            dashArray: line.dashArray ?? null,
            lineCap: 'round',
            className: line.className || '',
          }}
        />
      ))}

      {markers}

      {ringKey.split('|').filter((name) => name && positions[name]).map((name) => (
        <Marker key={`ring-${name}`} position={positions[name]} icon={ringIcon} interactive={false} keyboard={false} />
      ))}
      {highlight.marker && <Ambulance position={highlight.marker.position} heading={highlight.marker.heading} />}
    </MapContainer>
  )
}

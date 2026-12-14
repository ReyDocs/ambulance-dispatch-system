/* Group members: <MEMBERS> */
// The road graph as a flat 3D model: places at their real positions on a
// ground plane, roads as lines between them. The third dimension is only for
// orbiting the view; heights carry no data. three.js only draws here: the
// nodes and roads come straight from the backend's /api/graph.
//
// Place tokens match the map's markers: hospitals are blue blocks and
// stations red discs, each with the map icon on top; districts are paper
// spheres.

import { useMemo } from 'react'
import { Html, Line, OrbitControls, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { COLORS, TYPE_COLORS, TYPE_LABELS } from '../theme.js'
import { placeIconSvg } from '../icons.js'

const SPAN = 120 // world units across the widest side of the network
// The page's backdrop colour (see .graph-page): the canvas is transparent
// so the grid and glows show through, and the fog fades into the same colour.
const BACKDROP = '#0a0000'
const ICON_URLS = {
  hospital: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(placeIconSvg('hospital', 256))}`,
  station: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(placeIconSvg('station', 256))}`,
}
// Labels sit beside their token, on a side that depends on type (as on the
// map), so a station and the district next to it don't print over each other.
const LABEL_SIDE = { hospital: 'right', station: 'left', district: 'top' }

// --- Lat/lng → ground plane (x east, z south), centred and scaled ---

function project(nodes) {
  const lats = nodes.map((n) => n.lat)
  const lngs = nodes.map((n) => n.lng)
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2
  const midLng = (Math.min(...lngs) + Math.max(...lngs)) / 2
  const shrink = Math.cos((midLat * Math.PI) / 180) // a degree of longitude is shorter
  const width = (Math.max(...lngs) - Math.min(...lngs)) * shrink
  const height = Math.max(...lats) - Math.min(...lats)
  const scale = SPAN / Math.max(width, height, 1e-6)
  const result = {}
  for (const n of nodes) result[n.name] = [(n.lng - midLng) * shrink * scale, 0, -(n.lat - midLat) * scale]
  return result
}

// --- Road under the pointer ---
// Thin lines are hard to hit with a ray, so road hover works from the
// pointer's spot on the ground: the nearest road within a small distance
// (scaled with the camera's distance, so it feels the same at any zoom).

function distanceToSegment(px, pz, a, b) {
  const dx = b[0] - a[0]
  const dz = b[2] - a[2]
  const lengthSq = dx * dx + dz * dz
  const t = lengthSq ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[2]) * dz) / lengthSq)) : 0
  return Math.hypot(px - (a[0] + t * dx), pz - (a[2] + t * dz))
}

function nearestRoad(edges, positions, point, camera) {
  const reach = camera.position.distanceTo(point) * 0.012
  let best = null
  let bestDistance = reach
  for (const e of edges) {
    const d = distanceToSegment(point.x, point.z, positions[e.from], positions[e.to])
    if (d < bestDistance) {
      best = e
      bestDistance = d
    }
  }
  return best
}

// --- Place tokens ---

function Token({ node, position, hovered, onHover }) {
  const icons = useTexture(ICON_URLS, (loaded) => {
    for (const t of Object.values(loaded)) t.colorSpace = THREE.SRGBColorSpace
  })
  const side = useMemo(() => new THREE.Color(TYPE_COLORS[node.type]).multiplyScalar(0.7), [node.type])
  const lift = hovered ? 0.6 : 0
  const handlers = {
    onPointerOver: (e) => {
      e.stopPropagation()
      onHover({ kind: 'node', name: node.name })
    },
    onPointerOut: () => onHover(null),
  }

  if (node.type === 'hospital') {
    // Box faces: +x, -x, +y (top), -y, +z, -z
    return (
      <mesh position={[position[0], 0.9 + lift, position[2]]} castShadow {...handlers}>
        <boxGeometry args={[3.8, 1.8, 3.8]} />
        {[0, 1, 2, 3, 4, 5].map((i) =>
          i === 2 ? (
            <meshStandardMaterial key={i} attach={`material-${i}`} map={icons.hospital} />
          ) : (
            <meshStandardMaterial key={i} attach={`material-${i}`} color={side} />
          ),
        )}
      </mesh>
    )
  }
  if (node.type === 'station') {
    // Cylinder groups: side, top, bottom
    return (
      <mesh position={[position[0], 0.65 + lift, position[2]]} castShadow {...handlers}>
        <cylinderGeometry args={[2, 2, 1.3, 40]} />
        <meshStandardMaterial attach="material-0" color={side} />
        <meshStandardMaterial attach="material-1" map={icons.station} />
        <meshStandardMaterial attach="material-2" color={side} />
      </mesh>
    )
  }
  return (
    <mesh position={[position[0], 1.25 + lift, position[2]]} castShadow {...handlers}>
      <sphereGeometry args={[1.25, 24, 16]} />
      <meshStandardMaterial color={COLORS.paper} roughness={0.6} />
    </mesh>
  )
}

// --- Scene ---

export default function GraphScene({ graph, rotating, showNames, hovered, onHover, onUserMove, controlsRef }) {
  const positions = useMemo(() => project(graph.nodes), [graph])
  const degree = useMemo(() => {
    const d = {}
    for (const e of graph.edges) {
      d[e.from] = (d[e.from] || 0) + 1
      d[e.to] = (d[e.to] || 0) + 1
    }
    return d
  }, [graph])

  const hoveredNode = hovered?.kind === 'node' ? hovered.name : null
  const hoveredRoad = hovered?.kind === 'road' ? hovered.key : null
  const lift = (p, y) => [p[0], y, p[2]]

  return (
    <>
      <fog attach="fog" args={[BACKDROP, 160, 420]} />
      <ambientLight intensity={1.1} />
      <directionalLight
        position={[60, 120, 40]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
      />

      {/* Ground */}
      <mesh
        rotation-x={-Math.PI / 2}
        position-y={-0.02}
        receiveShadow
        onPointerMove={(ev) => {
          const road = nearestRoad(graph.edges, positions, ev.point, ev.camera)
          const key = road && `${road.from}|${road.to}`
          if (key && key !== hoveredRoad) onHover({ kind: 'road', key, edge: road })
          else if (!key && hoveredRoad) onHover(null)
        }}
        onPointerOut={() => hoveredRoad && onHover(null)}
      >
        <circleGeometry args={[SPAN * 0.85, 96]} />
        {/* See-through, so the page's grid backdrop stays visible under the network */}
        <meshStandardMaterial color={BACKDROP} roughness={1} transparent opacity={0.45} depthWrite={false} />
      </mesh>

      {/* Roads */}
      {graph.edges.map((e) => {
        const key = `${e.from}|${e.to}`
        const touchesHovered = hoveredNode && (e.from === hoveredNode || e.to === hoveredNode)
        const isHovered = hoveredRoad === key
        const dim = (hoveredNode && !touchesHovered) || (hoveredRoad && !isHovered)
        const points = [lift(positions[e.from], 0.15), lift(positions[e.to], 0.15)]
        return (
          <group key={key}>
            <Line
              points={points}
              color={touchesHovered || isHovered ? COLORS.paper : COLORS.road}
              lineWidth={touchesHovered || isHovered ? 4 : 2.5}
              transparent
              opacity={dim ? 0.25 : 1}
              raycast={() => null}
            />
          </group>
        )
      })}

      {/* Places */}
      {graph.nodes.map((n) => (
        <Token key={n.name} node={n} position={positions[n.name]} hovered={hoveredNode === n.name} onHover={onHover} />
      ))}

      {/* Names */}
      {graph.nodes
        .filter((n) => showNames || n.name === hoveredNode)
        .map((n) => (
          <Html
            key={`label-${n.name}`}
            position={lift(positions[n.name], 1.5)}
            center
            zIndexRange={[10, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <div className={`graph-label side-${LABEL_SIDE[n.type]}${n.name === hoveredNode ? ' is-hovered' : ''}`}>
              {n.name}
              {n.name === hoveredNode && (
                <span className="graph-label-sub">
                  {TYPE_LABELS[n.type]}, {degree[n.name] || 0} roads
                </span>
              )}
            </div>
          </Html>
        ))}

      {/* Road details at the road's midpoint */}
      {hovered?.kind === 'road' && (
        <Html
          position={positions[hovered.edge.from].map((v, i) => (i === 1 ? 1.5 : (v + positions[hovered.edge.to][i]) / 2))}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div className="graph-label is-hovered">
            {hovered.edge.minutes} min, {hovered.edge.km} km
            <span className="graph-label-sub">{hovered.edge.from} – {hovered.edge.to}</span>
          </div>
        </Html>
      )}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        autoRotate={rotating}
        autoRotateSpeed={0.5}
        minDistance={30}
        maxDistance={320}
        maxPolarAngle={1.2} // about 70° from overhead: never edge-on, where a flat graph collapses into a line
        onStart={onUserMove} // a drag or zoom stops the slow spin
      />
    </>
  )
}

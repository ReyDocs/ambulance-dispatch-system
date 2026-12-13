/* Group members: <MEMBERS> */
// Shared colours and the empty highlight, so every view uses the same ones.
// Each colour means one thing. Keep these in step with :root in app.css.

// --- Colours ---

export const COLORS = {
  asphalt: '#182120', // page and map background
  kerb: '#22302D', // panel surface
  paper: '#ECE8DF', // text, districts, main buttons
  road: '#7A8783', // plain roads on the map
  red: '#F2554A', // stations, leg 1, skipped backbone roads
  blue: '#4C9BFF', // hospitals, leg 2
  amber: '#F5B540', // Route mode's path
  green: '#5BC27A', // roads added to the backbone
}

export const TYPE_COLORS = {
  hospital: COLORS.blue,
  station: COLORS.red,
  district: COLORS.paper,
}

export const TYPE_LABELS = {
  hospital: 'Hospital',
  station: 'Ambulance station',
  district: 'District',
}

export const ROUTE_COLOR = COLORS.amber
export const LEG1_COLOR = COLORS.red
export const LEG2_COLOR = COLORS.blue
export const ADDED_COLOR = COLORS.green
export const SKIPPED_COLOR = COLORS.red

// Size of the backend's hash table (ADR-0003). Used only to draw the buckets.
export const TABLE_SIZE = 31

// --- Highlight state shown on the map ---
// lines:  [{ id, coords: [[lat, lng], ...], color, dashArray?, opacity?, className? }]
// marker: { position: [lat, lng], heading: degrees clockwise from north } of
//         the moving ambulance, or null
// rings:  node names to mark with a ring (the incident, route ends)
// labels: node names whose name stays shown on the map

export const EMPTY_HIGHLIGHT = { lines: [], marker: null, rings: [], labels: [] }

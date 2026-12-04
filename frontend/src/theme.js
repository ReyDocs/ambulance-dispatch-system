/* Group members: <MEMBERS> */
// Shared colours and the empty highlight, so every view uses the same ones.

// --- Colours ---

export const TYPE_COLORS = {
  hospital: '#f472b6',
  station: '#fbbf24',
  barangay: '#a78bfa',
}

export const ROUTE_COLOR = '#22d3ee'
export const LEG1_COLOR = '#ef4444'
export const LEG2_COLOR = '#3b82f6'
export const ADDED_COLOR = '#22c55e'
export const SKIPPED_COLOR = '#ef4444'

// --- Highlight state shown on the map ---
// lines:  [{ id, coords: [[lat, lng], ...], color, className? }]
// marker: [lat, lng] of the moving ambulance, or null
// rings:  node names to mark with a pulsing ring

export const EMPTY_HIGHLIGHT = { lines: [], marker: null, rings: [] }

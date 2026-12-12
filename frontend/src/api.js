/* Group members: <MEMBERS> */
// Fetch wrappers for the FastAPI backend (proxied at /api by Vite).
// Every call throws an Error carrying the backend's `detail` message, so
// panels can show it instead of crashing.

// --- Core request helper ---

async function request(path) {
  let response
  try {
    response = await fetch(path)
  } catch {
    throw new Error("Can't reach the backend on port 8000. Start it with uvicorn, then reload this page.")
  }
  let body = null
  try {
    body = await response.json()
  } catch {
    // Non-JSON body (e.g. proxy error page); handled below.
  }
  if (!response.ok) {
    const detail = body && typeof body.detail === 'string' ? body.detail : `request failed (${response.status})`
    throw new Error(detail)
  }
  return body
}

const q = encodeURIComponent

// --- Endpoints ---

export const getGraph = () => request('/api/graph')
export const getRoute = (from, to) => request(`/api/route?from=${q(from)}&to=${q(to)}`)
export const getDispatch = (incident, severity) =>
  request(`/api/dispatch?incident=${q(incident)}&severity=${q(severity)}`)
export const getBackbone = () => request('/api/backbone')
export const getNode = (name) => request(`/api/nodes/${q(name)}`)

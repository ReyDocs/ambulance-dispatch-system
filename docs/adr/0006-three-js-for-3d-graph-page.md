# 0006: three.js for a separate 3D graph page

Status: accepted (2026-12-13)

## Context
The map page shows the graph over Davao City, together with the side panel. We also want the graph on its own, with nothing else on screen, as a view that can be orbited for the demo video.

## Decision
Add a second page at `#/graph`, drawn with `three` through `@react-three/fiber` and `@react-three/drei`. Places sit at their real lat/lng positions on a flat ground plane, and roads are straight lines between them. The third dimension is only for orbiting: heights carry no data. As with Leaflet (ADR-0004), three.js only draws; the nodes and roads come from `/api/graph`, so no graph or algorithm code comes from a library.

## Consequences
- The page is loaded only when it is opened, so the map page doesn't download three.js (about 260 KB gzipped).
- Pages are picked by the URL hash; no router library.
- Algorithm playback (routes, backbone) is not on this page yet. If it is added later, the backend's results are drawn exactly as the map page draws them.

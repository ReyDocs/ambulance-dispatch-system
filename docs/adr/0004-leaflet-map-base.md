# 0004: Leaflet + OpenStreetMap tiles as the map base

Status: accepted (2026-12-02)

## Context
Output creativity matters for the video. A real map of Davao City under the graph looks much better than plain SVG.

## Decision
Use `leaflet` + `react-leaflet` with OSM tiles. Nodes sit at real lat/lng; roads are drawn as straight polylines between nodes. Leaflet only draws the map: no graph, routing, hashing or MST functionality comes from it, so the course restrictions are kept.

## Consequences
- Tiles need internet; the demo video is recorded online. If tiles fail, the graph still draws on the dark background.
- `network.json` stores `lat`/`lng` instead of screen `x`/`y`.
- The scaffold's SVG `GraphCanvas` becomes a Leaflet map component.

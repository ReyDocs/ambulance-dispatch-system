# Spec: Davao City Ambulance Dispatch

Status: ready-for-agent (code) / ready-for-human (network data)

CMSC 122 final project. The instructor has approved it. Terms follow `GLOSSARY.md`; decisions are in `docs/adr/0001`–`0005`.

## Goal
A web app over a road graph of Davao City that (1) routes ambulances to incidents and on to a suitable hospital with Dijkstra, (2) plans an emergency communications backbone with Kruskal, and (3) looks up any place through a custom hash table.

## Requirement map (course guideline → feature)

| Guideline | Feature |
|---|---|
| 1a weighted, connected | Undirected roads with `minutes` + `km`; connectivity checked on load (ADR-0005) |
| 1b ≥ 20 edges | ~22 nodes, ≥ 35 roads; checked on load |
| 1c visual graph | Full graph on a Leaflet map of Davao City when the app opens (ADR-0004) |
| 2a input 2 nodes | **Route** mode: From/To dropdowns |
| 2b show path + total | Animated polyline + total minutes; Dispatch shows both legs + ETA |
| 2c purpose | Dispatch: nearest station → incident → nearest qualifying hospital |
| 3a Prim/Kruskal | Kruskal + own union-find (ADR-0002) |
| 3b show MST | **Backbone** mode: step-by-step Kruskal animation |
| 3c purpose | Emergency comms backbone on km |
| 4a own hash table, name + ≥3 fields | Chaining, size 31 (ADR-0003); type, district, address, capacity, level |
| 4b collisions | Chaining; UI shows bucket + chain position |
| 5 comments/cleanliness | Header comment with all members on every file; sectioned code |

## Network data
- **Nodes (~22)**: one hub barangay per area (Poblacion, Agdao, Buhangin, Bunawan, Paquibato, Baguio, Calinan, Marilog, Talomo, Toril, Tugbok), ~6 real hospitals covering levels 1–3, ~5 ambulance stations. Real lat/lng.
- **Roads (≥ 35)**: undirected; `minutes` and `km` read off Google Maps by hand at one fixed off-peak time. Remote areas (Marilog, Paquibato) connect with long roads, which is intended.
- **Fields**: all nodes: `name`, `type`, `lat`, `lng`, `district`, `address`. Hospital: `beds`, `level`. Station: `ambulances`. Barangay: `population`.
- Hospital levels and all numbers must be checked by a human; an agent must not make them up.

## Modes (side-panel tabs in order Overview, Dispatch, Route, Backbone; switching tabs clears highlights)
1. **Overview (default)**: full graph, nothing highlighted. Node colour/icon by type, grey roads; hovering a road shows minutes + km. Holds the **Lookup** search and record (mode 5). Clicking a node on the map from any tab switches to Overview and shows that node's Lookup record.
2. **Route**: any From/To → fastest path by minutes, animated, with the total.
3. **Dispatch**: incident barangay (dropdown filtered to barangays) + severity → nearest station (leg 1, red) and nearest qualifying hospital (leg 2, blue), moving ambulance marker, per-leg minutes and ETA. Ties are broken alphabetically by name.
4. **Backbone**: Kruskal animation. Edges in km order; green = added, red flash = skipped (cycle). Speed slider + skip button. Ends with backbone km against total km of all roads ("saves X km").
5. **Lookup** (inside Overview, not its own tab): search box (exact name, case-insensitive) → record + bucket index + chain position. "Not found" handled gracefully.

**3D graph page** (`#/graph`, ADR-0006): the graph alone, without the map or side panel, drawn in 3D for orbiting. Places at real positions on a flat plane, heights carry no data. Hover a place for its type and road count, hover a road for minutes + km. Static graph only for now.

## Out of scope
Road closures / live edits, ambulance availability, real-time traffic, offline map tiles, directed roads, authentication.

## Acceptance
- Backend refuses to start on invalid data, with a clear message.
- Small pytest tests for the hash table, Dijkstra, Kruskal, dispatch and the loader all pass.
- Every mode works end to end with no console or server errors.

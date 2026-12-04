# Implementation guide (for the builder agent)

Read first: `GLOSSARY.md`, `docs/adr/*`, `.scratch/ambulance-dispatch/spec.md`. Use the glossary's terms in names.

## Hard rules (course restrictions)
- **Never** use a library that provides graphs, hashing, shortest path or MST: no `networkx`, `heapq`, `dict`-as-the-hash-table, `scipy.sparse.csgraph`, or JS graph libs. Python `dict`/`list` are fine for plain glue (JSON, API responses), but node lookup must go through our `HashTable`, and the graph's adjacency list is our own class. Dijkstra's priority queue is our `MinHeap`.
- Built-in `sorted()` is allowed (sorting isn't MST functionality).
- Leaflet only draws the map.
- Every file (py, jsx, js, css, json-excepted) starts with a header comment listing all group members. Members are not decided yet: use this exact placeholder so it can be replaced in one go:
  - Python: `"""Group members: <MEMBERS>\n<file purpose>"""`
  - JS/JSX/CSS: `/* Group members: <MEMBERS> */`
- Section code with comments (`# --- Section ---`); clear names; short docstrings that explain the *how* (graders read them).
- Every student must be able to explain the code: prefer plain, readable code over clever code.

## Data: `backend/data/network.json`
```json
{
  "nodes": [
    {"name": "Southern Philippines Medical Center", "type": "hospital", "lat": 7.0985, "lng": 125.6195,
     "district": "Poblacion", "address": "J.P. Laurel Ave, Bajada", "beds": 1500, "level": 3},
    {"name": "Station Name", "type": "station", "lat": 0, "lng": 0, "district": "...", "address": "...", "ambulances": 4},
    {"name": "Calinan Poblacion", "type": "barangay", "lat": 0, "lng": 0, "district": "Calinan", "address": "...", "population": 0}
  ],
  "edges": [
    {"from": "A", "to": "B", "minutes": 12, "km": 6.4}
  ]
}
```
The example values are placeholders.

### Where the data comes from
- **Real data (ready-for-human, in progress):** humans fill `backend/data/nodes.csv` and `backend/data/edges.csv`; `backend/tools/build_network.py` fetches minutes/km from the Google Routes API, validates, and **generates** `network.json`. Never hand-edit `network.json` and never edit the CSVs or the tool unless asked.
- **Sample data (use now):** `backend/data/network.sample.json` has the same 22 nodes / 36 roads as the CSV templates, with approximate coordinates and **invented** minutes, km, beds, levels, ambulances and populations. It passes every ADR-0005 rule. Use it for development and manual testing only; never cite its numbers as real.
  - It has an extra top-level `"_note"` key: the loader must ignore unknown top-level keys.
  - Sample hospital levels: level 3 = SPMC, Davao Doctors; level 2 = Brokenshire, San Pedro; level 1 = DMSF, Hospital (Toril area). Good for checking that a critical dispatch skips nearer level 1/2 hospitals.

### Choosing the file
`loader.py` reads the path in the `NETWORK_FILE` environment variable, relative to `backend/`, defaulting to `data/network.json`. If the chosen file has no nodes (the real file is still empty), fail with a message that suggests `NETWORK_FILE=data/network.sample.json`. Run the backend with the sample like this:
```bash
cd backend && NETWORK_FILE=data/network.sample.json .venv/bin/uvicorn main:app --reload
```
pytest unit tests build their own small graphs in code. Only one smoke test loads `network.sample.json` (loads, validates, and gives a dispatch result for every severity from every barangay).

## Backend (`backend/core/`, FastAPI in `backend/main.py`)

### `hash_table.py`
- `HashTable(size=31)`, buckets of our own singly linked `_Entry(key, value, next)`.
- `_hash(key)`: normalise (`strip().lower()`), then `h = (h * 131 + ord(ch)) % size`.
- `put(key, value)` (replaces an existing key), `get(key) -> value | None`, `locate(key) -> (bucket, chain_position) | None`, `keys()`, `__len__`.

### `graph.py`
- `Graph`: adjacency list built on our own structure. Map node name → list of `(neighbour, minutes, km)` edges, using `HashTable` for name → adjacency list, or an index-based list of lists with names held in a HashTable. Undirected: `add_edge` inserts both directions.
- `nodes()`, `neighbours(name)`, `edges()` (each undirected edge once), `edge_count()`.

### `min_heap.py`
- Binary min-heap of `(priority, tiebreak, item)`; `push`, `pop`, `is_empty`. The tiebreak is the node name so results are always the same.

### `dijkstra.py`
- `shortest_paths(graph, source, weight="minutes") -> (dist, prev)`: single-source, lazy deletion (skip stale heap entries).
- `path_to(prev, target) -> list[str]`.
- `shortest_path(graph, a, b)` → `{path, total_minutes, legs:[{from,to,minutes}]}`.

### `dispatch.py` (new file)
- `dispatch(graph, table, incident, severity)`:
  1. Check `incident` is a barangay (via `table`); check severity ∈ {minor, serious, critical}.
  2. **One** `shortest_paths(graph, incident)` run. Roads are undirected, so the distance incident→X equals X→incident.
  3. Station = argmin dist over `type == station`; hospital = argmin dist over hospitals whose `level` (read from `table`) ≥ {minor:1, serious:2, critical:3}. Ties → alphabetical.
  4. Leg 1 = reversed path incident→station (so it reads station→incident); leg 2 = path incident→hospital.
  5. Return `{station, hospital, severity, leg1:{path, minutes}, leg2:{path, minutes}, eta_minutes}`.
- The paper point: one Dijkstra run answers both "nearest of type X" questions.

### `kruskal.py`
- `UnionFind` (path compression + union by rank), our own.
- `kruskal(graph) -> {steps, edges, total_km, all_km}`; `steps` = list of `{from, to, km, action: "added"|"skipped"}` in the order considered, stopping once V−1 edges are added (still list the skipped ones before that point).

### `loader.py`
- `load(path) -> (graph, table)`: parse JSON, run every check from ADR-0005 (own BFS for connectivity), and on failure raise `NetworkDataError` with a message naming the problem node/edge. Store each node's full record in the `HashTable`.

### `main.py` routes (load once at startup; 400/404 with a `detail` message on bad input)
| Method + path | Returns |
|---|---|
| `GET /api/health` | `{status}` |
| `GET /api/graph` | `{nodes:[{name,type,lat,lng}], edges:[{from,to,minutes,km}]}` |
| `GET /api/route?from=&to=` | shortest_path result |
| `GET /api/dispatch?incident=&severity=` | dispatch result |
| `GET /api/backbone` | kruskal result |
| `GET /api/nodes/{name}` | `{record, bucket, chain_position}` or 404 |

### Tests (`backend/tests/`, pytest, keep them small)
- hash table: put/get, overwrite, missing key, two keys forced into one bucket (a small size, e.g. 2) both retrievable, with the right chain positions.
- Dijkstra: a 5-node graph checked by hand, including a case where the direct edge is slower than a detour.
- Kruskal: a known small graph; total km and skipped-edge (cycle) steps.
- Dispatch: a critical incident skips a nearer level-1 hospital; ties alphabetical.
- Loader: rejects a disconnected graph, < 20 edges, an unknown endpoint, and missing hospital levels.
Add `pytest` to `requirements.txt`.

## Frontend (`frontend/src/`)
- Add deps: `leaflet`, `react-leaflet`. Import `leaflet/dist/leaflet.css`.
- `api.js`: `getGraph, getRoute, getDispatch, getBackbone, getNode`. Show `detail` errors in the UI, never crash.
- `App.jsx`: holds graph + active tab + highlight state; layout = full-screen map + right side panel with tabs **Route | Dispatch | Backbone**, plus a Lookup card. Switching tabs clears highlights.
- `components/MapView.jsx` (replaces `GraphCanvas.jsx`): Leaflet map centred on Davao City, dark-styled background behind the tiles (so it still reads if tiles fail), custom marker icons/colours by type, grey road polylines with hover tooltips (`12 min · 6.4 km`), click node → Lookup.
- `RoutePanel.jsx`: From/To dropdowns (all nodes), Find Route; animated path polyline + total minutes.
- `DispatchPanel.jsx` (new): incident dropdown (barangays only), severity buttons (Minor / Serious / Critical), Dispatch; leg 1 red and leg 2 blue drawn in turn, an ambulance marker moving along the path, a list of legs with minutes and the ETA, and which station and hospital were picked (with level).
- `BackbonePanel.jsx` (rename of `MstPanel.jsx`): play/pause, speed slider, skip; replays `steps` (green = added, red flash = skipped); ends with backbone km against all km and "saves X km".
- `NodeInfoCard.jsx`: search box + card with all fields + "bucket 17, position 2 in chain".
- Style: a dark "dispatch console" theme; give hospital / station / barangay distinct colours and keep them the same in every view.

## Suggested order
1. HashTable, MinHeap, Graph, UnionFind + their tests.
2. Dijkstra, Kruskal, dispatch + tests.
3. Loader + validation + tests, then the smoke test with `network.sample.json`.
4. API routes.
5. Map view → Lookup → Route → Dispatch → Backbone animation.
6. Once humans have run `tools/build_network.py`, drop `NETWORK_FILE` so the real `network.json` is used; fill in `<MEMBERS>`.

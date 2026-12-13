# Davao City Ambulance Dispatch

CMSC 122 Final Project: Data Structures and Applications.

A map-based ambulance dispatch and emergency-planning tool for Davao City, built on a weighted road graph. It shows three algorithms working on one real problem:

- **Dispatch (Dijkstra's shortest path):** pick the district where an incident happened and how severe it is. The system sends the nearest ambulance station and routes the patient to the nearest hospital that can handle that severity, showing both legs and the total ETA in minutes.
- **Route (Dijkstra's shortest path):** the fastest drive between any two places.
- **Communications Backbone (Kruskal's MST):** the shortest total length of links (km) that connects every station, hospital and district hub, animated step by step.
- **Lookup (custom hash table):** search any place for its details; the card also shows which hash bucket it landed in and its position in that bucket's chain.

All data structures and algorithms (graph, hash table, min-heap, union-find, Dijkstra, Kruskal) are written by the group; no graph, hashing, shortest-path or MST libraries are used.

## Members

- <MEMBERS>

## The network

- About 22 places: district hubs across Davao City, hospitals (levels 1–3) and ambulance stations.
- 30+ two-way roads. Each road has **minutes** (drive time, used for routing) and **km** (distance, used for the backbone), read from Google Maps at a fixed off-peak time.
- Data lives in `backend/data/network.json` and is checked when the backend starts (connected, at least 20 roads, all hospital levels present).

## Severity rules

| Severity | Hospitals that qualify |
|---|---|
| Minor | Any level (1–3) |
| Serious | Level 2 or 3 |
| Critical | Level 3 only |

## How to run

Run the backend and frontend in two separate terminals.

### Backend (FastAPI, port 8000)

```bash
cd backend
python3 -m venv .venv                      # first time only
.venv/bin/pip install -r requirements.txt  # first time only
.venv/bin/uvicorn main:app --reload
```

On Windows, use `.venv\Scripts\` in place of `.venv/bin/`.

The backend loads the real Davao City network from `data/network.json`, which is generated from `data/nodes.csv` and `data/edges.csv`. After changing the CSV files, rebuild it from `backend/`:

```bash
python3 tools/build_network.py --offline   # validate the CSVs and rewrite network.json
```

Edit the CSV files, not `network.json`: every rebuild overwrites it. To run on the invented sample network instead (development only):

```bash
NETWORK_FILE=data/network.sample.json .venv/bin/uvicorn main:app --reload
```

### Frontend (React + Vite + Leaflet, port 5173)

```bash
cd frontend
npm install   # first time only
npm run dev
```

Open http://localhost:5173. Requests to `/api` are proxied to the backend. An internet connection is needed for the map tiles; the graph itself still draws without one.

### Tests

```bash
cd backend
.venv/bin/pytest
```

## Project layout

```
backend/
  main.py            API routes
  data/network.json  places and roads
  core/              graph, hash_table, min_heap, dijkstra, dispatch, kruskal, loader
  tests/             small pytest tests
frontend/src/
  App.jsx            layout, tabs, shared state
  components/        MapView, RoutePanel, DispatchPanel, BackbonePanel, NodeInfoCard
```

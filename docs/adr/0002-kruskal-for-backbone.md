# 0002: Kruskal's algorithm for the communications backbone

Status: accepted (2026-12-02)

## Context
The MST must serve the project. The chosen purpose is an emergency communications backbone: the least total link length (km) connecting every station, hospital and barangay hall, laid along road corridors. The guidelines allow only Prim's or Kruskal's algorithm.

## Decision
Use Kruskal with our own union-find (path compression + union by rank). Sort edges by km (built-in sorting is allowed, since it isn't MST functionality). Record every step (edge considered, added or skipped as a cycle) so the frontend can animate it.

## Consequences
- "Cheapest link first, skip if it closes a loop" is easy to explain in the paper and in the video.
- The step log is returned by the API; the backend stays the only place the algorithm runs.
- An MST spans all nodes, so the backbone links barangays and hospitals too, not only stations.

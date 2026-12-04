# 0001: Each road carries two weights (minutes and km)

Status: accepted (2026-12-02)

## Context
Dijkstra serves ambulance routing, where travel time is what matters. Kruskal serves the communications backbone, whose cost depends on physical length, not drive time. Running both on a single weight would force one of them to use a measure that doesn't fit ("minimum total minutes of radio cable").

## Decision
Every road stores `minutes` (Dijkstra) and `km` (Kruskal). It is still one weighted, connected, undirected graph.

## Consequences
- The paper can justify each algorithm with the weight that matches its purpose.
- `network.json` needs both values for every edge, read from Google Maps at one fixed off-peak time.
- Code must always name which weight it uses; never a bare `weight`.

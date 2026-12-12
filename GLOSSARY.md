# Glossary

Domain terms for the Davao City Ambulance Dispatch system. Use these words in code, issues, tests and the paper; avoid the listed synonyms.

## Places (nodes)

- **Node**: one place on the map. Every node has exactly one **type**: `hospital`, `station` or `barangay`. There are no plain road-intersection nodes.
- **Hospital**: a node that receives patients. Has a **level** (1, 2 or 3, after the DOH hospital levels) and a bed count.
- **Station**: an ambulance base (a node an ambulance departs from). Has an ambulance count, which is shown only and never affects routing (the network is static).
- **Barangay**: a node standing for one area of Davao City (a hub barangay chosen per district/area). The only type an **Incident** can happen at. Has a population.
- **District**: the administrative district a node belongs to (e.g. Poblacion, Talomo, Buhangin). A text field, not a node.

## Roads (edges)

- **Road**: an undirected edge between two nodes. Carries two weights:
  - **minutes**: drive time, read from Google Maps at a fixed off-peak time. Used by Dijkstra.
  - **km**: road distance, read from Google Maps. Used by Kruskal.
  - _Avoid_: "weight" alone; always say which one.

## Features

- **Route**: the free mode. The user picks any two nodes; Dijkstra on **minutes** gives the fastest path and its total minutes.
- **Incident**: an emergency at a barangay, with a **severity**.
- **Severity**: `minor`, `serious` or `critical`. Decides which hospitals **qualify**:
  - minor → any hospital (level ≥ 1)
  - serious → level ≥ 2
  - critical → level 3 only
- **Dispatch**: the main mode. Given an incident, find the nearest station and the nearest qualifying hospital (both by minutes) and produce two **legs**.
- **Leg**: one stretch of a dispatch route. **Leg 1** = station → incident barangay. **Leg 2** = incident barangay → hospital.
- **ETA**: total minutes of both legs.
- **Backbone**: the emergency communications backbone, the minimum spanning tree of the road graph on **km**, built with Kruskal. It links every node (stations, hospitals, barangay halls) with the least total cable/link length, running along road corridors. _Avoid_: "MST" in UI text (fine in code/paper when talking about the algorithm).
- **Lookup**: fetching a node's record from the custom **hash table** by name. Shows the bucket index and position in that bucket's chain.

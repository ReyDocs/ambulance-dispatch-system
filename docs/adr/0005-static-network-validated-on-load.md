# 0005: Static network, validated when it loads

Status: accepted (2026-12-02)

## Decision
The network is read once from `backend/data/network.json` and never changes while the program runs (no road closures, no busy ambulances). `loader.py` refuses to start, with a clear message, if any rule fails:
- at least 20 edges; every edge's endpoints exist; no self-loops or duplicate edges
- unique node names (after normalisation)
- connected (checked with our own BFS)
- `minutes > 0` and `km > 0` on every edge
- at least one hospital of each level 1, 2 and 3, and at least one station and one barangay

## Why
Execution is worth 30 pts. Bad data fails right away and loudly, never mid-demo. A road-closure toggle was considered and left out to keep the number of possible errors down.

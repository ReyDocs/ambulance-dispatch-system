"""Group members: <MEMBERS>
Dijkstra's shortest path on road minutes, using our MinHeap.

Lazy deletion: instead of decreasing a key inside the heap, a node is pushed
again whenever a shorter distance is found. When an entry is popped whose
distance is larger than the best known one, it is stale and skipped.
"""

from .hash_table import HashTable
from .min_heap import MinHeap

INFINITY = float("inf")
_WEIGHT_POSITION = {"minutes": 1, "km": 2}  # position in (neighbour, minutes, km)


# --- Single-source shortest paths ---

def shortest_paths(graph, source, weight="minutes"):
    """Return (dist, prev) HashTables for every node reachable from source.

    dist[name] = best total weight from source; prev[name] = the node before
    it on that best path (None for the source).
    """
    if weight not in _WEIGHT_POSITION:
        raise ValueError(f"unknown weight '{weight}'")
    position = _WEIGHT_POSITION[weight]

    dist = HashTable()
    prev = HashTable()
    done = HashTable()  # nodes whose distance is final
    for name in graph.nodes():
        dist.put(name, INFINITY)
        prev.put(name, None)
    dist.put(source, 0)

    heap = MinHeap()
    heap.push(0, source, source)
    while not heap.is_empty():
        d, _, node = heap.pop()
        if node in done or d > dist.get(node):
            continue  # stale entry
        done.put(node, True)
        for road in graph.neighbours(node):
            neighbour = road[0]
            candidate = d + road[position]
            if candidate < dist.get(neighbour):
                dist.put(neighbour, candidate)
                prev.put(neighbour, node)
                heap.push(candidate, neighbour, neighbour)
    return dist, prev


def path_to(prev, target):
    """Follow prev links back from target; return the path source → target."""
    path = []
    node = target
    while node is not None:
        path.append(node)
        node = prev.get(node)
    path.reverse()
    return path


# --- Two-node query (Route mode) ---

def _road_minutes(graph, a, b):
    """Minutes of the fastest direct road between a and b."""
    best = INFINITY
    for neighbour, minutes, _ in graph.neighbours(a):
        if neighbour == b and minutes < best:
            best = minutes
    return best


def legs_of(graph, path):
    """Split a path into legs [{from, to, minutes}]."""
    legs = []
    for i in range(len(path) - 1):
        legs.append({"from": path[i], "to": path[i + 1],
                     "minutes": _road_minutes(graph, path[i], path[i + 1])})
    return legs


def shortest_path(graph, a, b):
    """Fastest path from a to b by minutes: {path, total_minutes, legs}."""
    dist, prev = shortest_paths(graph, a)
    if dist.get(b) == INFINITY:
        return {"path": [], "total_minutes": None, "legs": []}
    path = path_to(prev, b)
    return {"path": path, "total_minutes": dist.get(b), "legs": legs_of(graph, path)}

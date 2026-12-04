"""Group members: <MEMBERS>
Reads the network JSON, validates it (ADR-0005) and builds the graph and
the node HashTable.

Any broken rule raises NetworkDataError naming the bad node or edge, so the
backend refuses to start instead of failing mid-demo.
"""

import json
import os

from .graph import Graph
from .hash_table import HashTable

NODE_TYPES = ("hospital", "station", "barangay")
MIN_EDGES = 20
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class NetworkDataError(Exception):
    """The network file breaks one of the ADR-0005 rules."""


# --- Choosing the file ---

def network_path():
    """Path from the NETWORK_FILE env var (relative to backend/), default data/network.json."""
    relative = os.environ.get("NETWORK_FILE", "data/network.json")
    return os.path.join(BACKEND_DIR, relative)


# --- Node checks ---

def _is_positive_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and value > 0


def _check_node(node, position):
    name = node.get("name")
    if not isinstance(name, str) or not name.strip():
        raise NetworkDataError(f"node #{position + 1} has no name")
    for field in ("type", "lat", "lng", "district", "address"):
        if field not in node:
            raise NetworkDataError(f"node '{name}' is missing '{field}'")
    if node["type"] not in NODE_TYPES:
        raise NetworkDataError(f"node '{name}' has unknown type '{node['type']}'")
    if node["type"] == "hospital":
        if node.get("level") not in (1, 2, 3):
            raise NetworkDataError(f"hospital '{name}' needs a level of 1, 2 or 3")


def _load_nodes(raw_nodes, graph, table):
    for position, node in enumerate(raw_nodes):
        _check_node(node, position)
        if node["name"] in table:
            raise NetworkDataError(f"duplicate node name '{node['name']}'")
        table.put(node["name"], node)
        graph.add_node(node["name"])


# --- Edge checks ---

def _load_edges(raw_edges, graph, table):
    seen = HashTable(size=97)  # "a|b" keys of roads already added
    for edge in raw_edges:
        a, b = edge.get("from"), edge.get("to")
        label = f"{a} - {b}"
        for end in (a, b):
            if not isinstance(end, str) or end not in table:
                raise NetworkDataError(f"road '{label}' has unknown endpoint '{end}'")
        a, b = table.get(a)["name"], table.get(b)["name"]
        if a.strip().lower() == b.strip().lower():
            raise NetworkDataError(f"road '{label}' is a self-loop")
        pair = sorted([a.strip().lower(), b.strip().lower()])
        key = pair[0] + "|" + pair[1]
        if key in seen:
            raise NetworkDataError(f"duplicate road '{label}'")
        seen.put(key, True)
        if not _is_positive_number(edge.get("minutes")) or not _is_positive_number(edge.get("km")):
            raise NetworkDataError(f"road '{label}' needs minutes > 0 and km > 0")
        graph.add_edge(a, b, edge["minutes"], edge["km"])


# --- Whole-network checks ---

def _check_connected(graph):
    """Breadth-first search from the first node; every node must be reached."""
    names = graph.nodes()
    visited = HashTable()
    queue = [names[0]]
    visited.put(names[0], True)
    head = 0  # queue[head] is the next node to visit
    while head < len(queue):
        node = queue[head]
        head += 1
        for neighbour, _, _ in graph.neighbours(node):
            if neighbour not in visited:
                visited.put(neighbour, True)
                queue.append(neighbour)
    for name in names:
        if name not in visited:
            raise NetworkDataError(f"network is not connected: '{name}' cannot be reached from '{names[0]}'")


def _check_coverage(table):
    present = HashTable()
    for key in table.keys():
        node = table.get(key)
        present.put(node["type"], True)
        if node["type"] == "hospital":
            present.put(f"level {node['level']}", True)
    for need in ("station", "barangay", "level 1", "level 2", "level 3"):
        if need not in present:
            what = f"hospital of {need}" if need.startswith("level") else need
            raise NetworkDataError(f"network needs at least one {what}")


# --- Entry point ---

def load(path=None):
    """Read and validate the network file. Return (graph, table)."""
    path = path or network_path()
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
    except FileNotFoundError:
        raise NetworkDataError(f"network file not found: {path}")
    except json.JSONDecodeError as e:
        raise NetworkDataError(f"network file is not valid JSON: {e}")

    raw_nodes = data.get("nodes") or []
    raw_edges = data.get("edges") or []
    if not raw_nodes:
        raise NetworkDataError(
            f"{path} has no nodes. Until the real data is built, run with "
            "NETWORK_FILE=data/network.sample.json")

    graph, table = Graph(), HashTable()
    _load_nodes(raw_nodes, graph, table)
    if len(raw_edges) < MIN_EDGES:
        raise NetworkDataError(f"network has {len(raw_edges)} roads; at least {MIN_EDGES} are required")
    _load_edges(raw_edges, graph, table)
    _check_coverage(table)
    _check_connected(graph)
    return graph, table

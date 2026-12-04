"""Group members: <MEMBERS>
Tests for MinHeap, Dijkstra, Kruskal and dispatch on small hand-checked graphs.
"""

import pytest

from core.dijkstra import shortest_path
from core.dispatch import DispatchError, dispatch
from core.graph import Graph
from core.hash_table import HashTable
from core.kruskal import kruskal
from core.min_heap import MinHeap


# --- MinHeap ---

def test_min_heap_pops_in_order_with_name_tiebreak():
    heap = MinHeap()
    for priority, name in [(5, "e"), (1, "b"), (3, "c"), (1, "a"), (2, "d")]:
        heap.push(priority, name, name)
    order = [heap.pop()[2] for _ in range(5)]
    assert order == ["a", "b", "d", "c", "e"]
    assert heap.is_empty()


# --- Dijkstra ---

def five_node_graph():
    #   A --10-- B --1-- D
    #   |       /        |
    #   2     3          2
    #   |   /            |
    #   C -------8------ E
    g = Graph()
    g.add_edge("A", "B", 10, 1)
    g.add_edge("A", "C", 2, 1)
    g.add_edge("C", "B", 3, 1)
    g.add_edge("B", "D", 1, 1)
    g.add_edge("C", "E", 8, 1)
    g.add_edge("D", "E", 2, 1)
    return g


def test_detour_beats_slow_direct_road():
    result = shortest_path(five_node_graph(), "A", "B")
    assert result["path"] == ["A", "C", "B"]
    assert result["total_minutes"] == 5


def test_longer_path_by_hops_can_be_faster():
    result = shortest_path(five_node_graph(), "A", "E")
    assert result["path"] == ["A", "C", "B", "D", "E"]
    assert result["total_minutes"] == 8
    assert [leg["minutes"] for leg in result["legs"]] == [2, 3, 1, 2]


def test_path_to_itself():
    result = shortest_path(five_node_graph(), "D", "D")
    assert result["path"] == ["D"]
    assert result["total_minutes"] == 0


# --- Kruskal ---

def test_kruskal_skips_cycle_and_totals_km():
    g = Graph()
    g.add_edge("A", "B", 1, 1)
    g.add_edge("B", "C", 1, 2)
    g.add_edge("A", "C", 1, 2.5)  # closes A-B-C
    g.add_edge("C", "D", 1, 3)
    g.add_edge("D", "A", 1, 4)    # never considered: 3 roads already added
    result = kruskal(g)
    assert [(s["from"], s["to"], s["action"]) for s in result["steps"]] == [
        ("A", "B", "added"), ("B", "C", "added"),
        ("A", "C", "skipped"), ("C", "D", "added"),
    ]
    assert result["total_km"] == 6
    assert result["all_km"] == 12.5
    assert len(result["edges"]) == 3


# --- Dispatch ---

def dispatch_network():
    nodes = [
        {"name": "Incident", "type": "barangay"},
        {"name": "Beta Station", "type": "station"},
        {"name": "Alpha Station", "type": "station"},
        {"name": "Near Clinic", "type": "hospital", "level": 1},
        {"name": "Mid Hospital", "type": "hospital", "level": 2},
        {"name": "Big Hospital", "type": "hospital", "level": 3},
    ]
    table = HashTable()
    for node in nodes:
        table.put(node["name"], node)
    g = Graph()
    g.add_edge("Incident", "Beta Station", 4, 1)
    g.add_edge("Incident", "Alpha Station", 4, 1)   # tie with Beta
    g.add_edge("Incident", "Near Clinic", 1, 1)
    g.add_edge("Near Clinic", "Mid Hospital", 2, 1)
    g.add_edge("Mid Hospital", "Big Hospital", 6, 1)
    return g, table


def test_critical_skips_nearer_lower_level_hospitals():
    g, table = dispatch_network()
    result = dispatch(g, table, "incident", "critical")
    assert result["hospital"] == "Big Hospital"
    assert result["leg2"] == {"path": ["Incident", "Near Clinic", "Mid Hospital", "Big Hospital"], "minutes": 9}


def test_minor_takes_nearest_hospital():
    g, table = dispatch_network()
    assert dispatch(g, table, "Incident", "minor")["hospital"] == "Near Clinic"
    assert dispatch(g, table, "Incident", "serious")["hospital"] == "Mid Hospital"


def test_station_tie_goes_alphabetical_and_leg1_reads_station_first():
    g, table = dispatch_network()
    result = dispatch(g, table, "Incident", "minor")
    assert result["station"] == "Alpha Station"
    assert result["leg1"] == {"path": ["Alpha Station", "Incident"], "minutes": 4}
    assert result["eta_minutes"] == 5


def test_dispatch_rejects_non_barangay_and_bad_severity():
    g, table = dispatch_network()
    with pytest.raises(DispatchError):
        dispatch(g, table, "Big Hospital", "minor")
    with pytest.raises(DispatchError):
        dispatch(g, table, "Incident", "deadly")

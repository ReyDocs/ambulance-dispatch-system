"""Group members: <MEMBERS>
Tests for loader validation, plus one smoke test on network.sample.json.
"""

import json
import os

import pytest

from core.dispatch import dispatch
from core.kruskal import kruskal
from core.loader import NetworkDataError, load

SAMPLE = os.path.join(os.path.dirname(__file__), "..", "data", "network.sample.json")


# --- Helpers ---

def valid_network():
    """7 nodes, every pair joined: 21 roads."""
    nodes = [
        {"name": "H1", "type": "hospital", "level": 1},
        {"name": "H2", "type": "hospital", "level": 2},
        {"name": "H3", "type": "hospital", "level": 3},
        {"name": "S", "type": "station"},
        {"name": "B1", "type": "barangay"},
        {"name": "B2", "type": "barangay"},
        {"name": "B3", "type": "barangay"},
    ]
    for node in nodes:
        node.update({"lat": 7.0, "lng": 125.6, "district": "D", "address": "A"})
    edges = []
    for i in range(len(nodes)):
        for j in range(i + 1, len(nodes)):
            edges.append({"from": nodes[i]["name"], "to": nodes[j]["name"], "minutes": 5, "km": 2})
    return {"nodes": nodes, "edges": edges}


def write(tmp_path, data):
    path = tmp_path / "network.json"
    path.write_text(json.dumps(data))
    return str(path)


# --- Validation ---

def test_valid_network_loads(tmp_path):
    graph, table = load(write(tmp_path, valid_network()))
    assert graph.edge_count() == 21
    assert table.get("h3")["level"] == 3


def test_rejects_disconnected_graph(tmp_path):
    data = valid_network()
    data["nodes"].append({"name": "Island", "type": "barangay", "lat": 0, "lng": 0,
                          "district": "D", "address": "A"})
    with pytest.raises(NetworkDataError, match="Island"):
        load(write(tmp_path, data))


def test_rejects_fewer_than_20_edges(tmp_path):
    data = valid_network()
    data["edges"] = data["edges"][:19]
    with pytest.raises(NetworkDataError, match="at least 20"):
        load(write(tmp_path, data))


def test_rejects_unknown_endpoint(tmp_path):
    data = valid_network()
    data["edges"][0]["to"] = "Atlantis"
    with pytest.raises(NetworkDataError, match="Atlantis"):
        load(write(tmp_path, data))


def test_rejects_missing_hospital_level(tmp_path):
    data = valid_network()
    del data["nodes"][2]["level"]
    with pytest.raises(NetworkDataError, match="H3"):
        load(write(tmp_path, data))


def test_rejects_network_without_a_level_3_hospital(tmp_path):
    data = valid_network()
    data["nodes"][2]["level"] = 2
    with pytest.raises(NetworkDataError, match="level 3"):
        load(write(tmp_path, data))


def test_empty_file_suggests_sample(tmp_path):
    with pytest.raises(NetworkDataError, match="network.sample.json"):
        load(write(tmp_path, {"nodes": [], "edges": []}))


# --- Smoke test on the sample data ---

def test_sample_network_dispatches_every_barangay_and_severity():
    graph, table = load(SAMPLE)
    assert kruskal(graph)["total_km"] > 0
    barangays = [n for n in graph.nodes() if table.get(n)["type"] == "barangay"]
    assert barangays
    for name in barangays:
        for severity, min_level in (("minor", 1), ("serious", 2), ("critical", 3)):
            result = dispatch(graph, table, name, severity)
            assert table.get(result["hospital"])["level"] >= min_level
            assert result["leg1"]["path"][-1] == name
            assert result["leg2"]["path"][0] == name

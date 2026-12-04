"""Group members: <MEMBERS>

Data-preparation tool (not part of the running program).

Reads backend/data/nodes.csv and backend/data/edges.csv, asks the Google Routes API
for the drive time (minutes) and distance (km) of every road whose values are still
blank, writes those values back into edges.csv (so the API is only called once per
road), validates the network, and writes backend/data/network.json.

Usage (from the backend/ folder):
    export GOOGLE_MAPS_API_KEY=...        # never commit this key
    python3 tools/build_network.py        # fill blanks, validate, write network.json
    python3 tools/build_network.py --offline   # no API calls; fails if any blank remains
    python3 tools/build_network.py --refresh   # re-fetch every road, even filled ones
"""

import argparse
import csv
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

# --- Paths and settings ---

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
NODES_CSV = DATA_DIR / "nodes.csv"
EDGES_CSV = DATA_DIR / "edges.csv"
NETWORK_JSON = DATA_DIR / "network.json"

ROUTES_URL = "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix"
FIELD_MASK = "originIndex,destinationIndex,duration,distanceMeters,status,condition"

# All roads are measured at the same off-peak moment: next Tuesday, 10:00 Manila time.
OFF_PEAK_WEEKDAY = 1  # Monday = 0, Tuesday = 1
OFF_PEAK_HOUR = 10
MANILA = ZoneInfo("Asia/Manila")

NODE_TYPES = {"hospital", "station", "barangay"}
MIN_EDGES = 20


# --- Reading the CSV files ---

def blank(value):
    return value is None or value.strip() == ""


def read_nodes():
    """Return a list of node records (dicts) built from nodes.csv, with type-specific fields."""
    nodes = []
    with open(NODES_CSV, newline="", encoding="utf-8") as f:
        for row_number, row in enumerate(csv.DictReader(f), start=2):
            name = row["name"].strip()
            node_type = row["type"].strip().lower()
            if blank(row["lat"]) or blank(row["lng"]):
                fail(f"nodes.csv line {row_number}: '{name}' has no lat/lng yet")
            node = {
                "name": name,
                "type": node_type,
                "lat": float(row["lat"]),
                "lng": float(row["lng"]),
                "district": row["district"].strip(),
                "address": row["address"].strip(),
            }
            # Only the fields that belong to this node type are kept.
            if node_type == "hospital":
                node["beds"] = to_int(row["beds"], name, "beds")
                node["level"] = to_int(row["level"], name, "level")
            elif node_type == "station":
                node["ambulances"] = to_int(row["ambulances"], name, "ambulances")
            elif node_type == "barangay":
                node["population"] = to_int(row["population"], name, "population")
            nodes.append(node)
    return nodes


def to_int(value, name, field):
    if blank(value):
        fail(f"nodes.csv: '{name}' is missing '{field}'")
    return int(value.replace(",", ""))


def read_edges():
    """Return edges.csv rows as dicts with keys from, to, minutes, km (strings, may be blank)."""
    with open(EDGES_CSV, newline="", encoding="utf-8") as f:
        return [{k: (v or "").strip() for k, v in row.items()} for row in csv.DictReader(f)]


def write_edges(edges):
    with open(EDGES_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["from", "to", "minutes", "km"])
        writer.writeheader()
        writer.writerows(edges)


# --- Google Routes API ---

def off_peak_departure():
    """RFC 3339 timestamp for the next Tuesday at 10:00 Manila time (always in the future)."""
    now = datetime.now(MANILA)
    days_ahead = (OFF_PEAK_WEEKDAY - now.weekday()) % 7 or 7
    moment = (now + timedelta(days=days_ahead)).replace(
        hour=OFF_PEAK_HOUR, minute=0, second=0, microsecond=0
    )
    return moment.isoformat()


def waypoint(node):
    return {"waypoint": {"location": {"latLng": {"latitude": node["lat"], "longitude": node["lng"]}}}}


def fetch_road(api_key, origin, destination, departure):
    """Ask Google for one road's drive time and distance. Returns (minutes, km)."""
    body = {
        "origins": [waypoint(origin)],
        "destinations": [waypoint(destination)],
        "travelMode": "DRIVE",
        "routingPreference": "TRAFFIC_AWARE",
        "departureTime": departure,
    }
    request = urllib.request.Request(
        ROUTES_URL,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": FIELD_MASK,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            elements = json.loads(response.read())
    except urllib.error.HTTPError as error:
        fail(f"Routes API error {error.code}: {error.read().decode('utf-8', 'replace')}")

    element = elements[0]
    if element.get("condition") != "ROUTE_EXISTS":
        fail(f"No driving route between '{origin['name']}' and '{destination['name']}'")
    seconds = int(element["duration"].rstrip("s"))
    minutes = max(1, round(seconds / 60))
    km = round(element["distanceMeters"] / 1000, 1)
    return minutes, km


def fill_weights(edges, nodes_by_name, refresh, offline):
    """Fill blank minutes/km in place. Returns how many roads were fetched."""
    todo = [e for e in edges if refresh or blank(e["minutes"]) or blank(e["km"])]
    if not todo:
        return 0
    if offline:
        names = ", ".join(f"{e['from']} - {e['to']}" for e in todo[:5])
        fail(f"{len(todo)} road(s) still have no minutes/km (e.g. {names}); run without --offline")

    api_key = os.environ.get("GOOGLE_MAPS_API_KEY")
    if not api_key:
        fail("Set the GOOGLE_MAPS_API_KEY environment variable first")

    departure = off_peak_departure()
    print(f"Fetching {len(todo)} road(s), departure {departure}")
    for edge in todo:
        for end in ("from", "to"):
            if edge[end] not in nodes_by_name:
                fail(f"edges.csv: unknown node '{edge[end]}' (check spelling against nodes.csv)")
        minutes, km = fetch_road(api_key, nodes_by_name[edge["from"]], nodes_by_name[edge["to"]], departure)
        edge["minutes"], edge["km"] = str(minutes), str(km)
        print(f"  {edge['from']} - {edge['to']}: {minutes} min, {km} km")
        write_edges(edges)  # save after every road so a crash loses nothing
    return len(todo)


# --- Validation (same rules as ADR-0005) ---

def validate(nodes, edges):
    names = [n["name"] for n in nodes]
    lowered = [n.lower() for n in names]
    duplicates = {n for n in lowered if lowered.count(n) > 1}
    if duplicates:
        fail(f"Duplicate node names: {sorted(duplicates)}")

    for node in nodes:
        if node["type"] not in NODE_TYPES:
            fail(f"'{node['name']}' has unknown type '{node['type']}'")
        if node["type"] == "hospital" and node["level"] not in (1, 2, 3):
            fail(f"Hospital '{node['name']}' must have level 1, 2 or 3")

    levels = {n["level"] for n in nodes if n["type"] == "hospital"}
    for level in (1, 2, 3):
        if level not in levels:
            fail(f"No level {level} hospital: every severity needs somewhere to go")
    for node_type in ("station", "barangay"):
        if not any(n["type"] == node_type for n in nodes):
            fail(f"Network needs at least one {node_type}")

    if len(edges) < MIN_EDGES:
        fail(f"Only {len(edges)} roads; at least {MIN_EDGES} are required")

    known = set(names)
    seen_pairs = set()
    neighbours = {name: [] for name in names}
    for edge in edges:
        a, b = edge["from"], edge["to"]
        for end in (a, b):
            if end not in known:
                fail(f"Road {a} - {b}: unknown node '{end}'")
        if a == b:
            fail(f"Road {a} - {b} connects a node to itself")
        pair = frozenset((a, b))
        if pair in seen_pairs:
            fail(f"Road {a} - {b} is listed twice")
        seen_pairs.add(pair)
        if float(edge["minutes"]) <= 0 or float(edge["km"]) <= 0:
            fail(f"Road {a} - {b} must have minutes > 0 and km > 0")
        neighbours[a].append(b)
        neighbours[b].append(a)

    # Connectivity check with a simple breadth-first search.
    start = names[0]
    visited = {start}
    queue = [start]
    while queue:
        current = queue.pop(0)
        for nxt in neighbours[current]:
            if nxt not in visited:
                visited.add(nxt)
                queue.append(nxt)
    unreachable = known - visited
    if unreachable:
        fail(f"Graph is not connected; cannot reach: {sorted(unreachable)}")


# --- Output ---

def write_network(nodes, edges):
    network = {
        "nodes": nodes,
        "edges": [
            {"from": e["from"], "to": e["to"], "minutes": int(float(e["minutes"])), "km": float(e["km"])}
            for e in edges
        ],
    }
    with open(NETWORK_JSON, "w", encoding="utf-8") as f:
        json.dump(network, f, indent=2, ensure_ascii=False)
        f.write("\n")


def fail(message):
    print(f"ERROR: {message}", file=sys.stderr)
    sys.exit(1)


# --- Main ---

def main():
    parser = argparse.ArgumentParser(description="Build network.json from the CSV files.")
    parser.add_argument("--offline", action="store_true", help="make no API calls")
    parser.add_argument("--refresh", action="store_true", help="re-fetch every road")
    args = parser.parse_args()

    nodes = read_nodes()
    nodes_by_name = {n["name"]: n for n in nodes}
    edges = read_edges()

    fetched = fill_weights(edges, nodes_by_name, args.refresh, args.offline)
    validate(nodes, edges)
    write_network(nodes, edges)
    print(f"OK: {len(nodes)} nodes, {len(edges)} roads ({fetched} fetched) -> {NETWORK_JSON}")


if __name__ == "__main__":
    main()

"""Group members: <MEMBERS>
Dispatch: nearest station → incident barangay → nearest qualifying hospital.

Roads are undirected, so the time from X to the incident equals the time
from the incident to X. One Dijkstra run from the incident therefore answers
both "nearest station" and "nearest qualifying hospital".
"""

from .dijkstra import INFINITY, path_to, shortest_paths

# Minimum hospital level that qualifies for each severity (see GLOSSARY.md).
MIN_LEVEL = {"minor": 1, "serious": 2, "critical": 3}


class DispatchError(ValueError):
    """Bad incident or severity."""


# --- Helpers ---

def _nearest(candidates, dist):
    """Candidate with the smallest distance; ties go to the alphabetical first."""
    best = None
    for name in candidates:
        d = dist.get(name)
        if d == INFINITY:
            continue
        if best is None or (d, name) < (dist.get(best), best):
            best = name
    return best


# --- Dispatch ---

def dispatch(graph, table, incident, severity):
    """Return {station, hospital, severity, leg1, leg2, eta_minutes}.

    table is the node HashTable (name -> full record); hospital levels are
    read from it to decide which hospitals qualify.
    """
    record = table.get(incident)
    if record is None:
        raise DispatchError(f"unknown place '{incident}'")
    if record["type"] != "barangay":
        raise DispatchError(f"'{record['name']}' is a {record['type']}; incidents happen at barangays")
    if severity not in MIN_LEVEL:
        raise DispatchError(f"severity must be minor, serious or critical, not '{severity}'")
    incident = record["name"]

    # One Dijkstra run from the incident.
    dist, prev = shortest_paths(graph, incident, weight="minutes")

    stations, hospitals = [], []
    for name in graph.nodes():
        node = table.get(name)
        if node["type"] == "station":
            stations.append(name)
        elif node["type"] == "hospital" and node["level"] >= MIN_LEVEL[severity]:
            hospitals.append(name)

    station = _nearest(stations, dist)
    hospital = _nearest(hospitals, dist)
    if station is None or hospital is None:
        raise DispatchError("no reachable station or qualifying hospital")

    # Leg 1 reads station -> incident, so reverse the incident -> station path.
    leg1_path = path_to(prev, station)
    leg1_path.reverse()
    leg2_path = path_to(prev, hospital)
    leg1_minutes = dist.get(station)
    leg2_minutes = dist.get(hospital)

    return {
        "station": station,
        "hospital": hospital,
        "hospital_level": table.get(hospital)["level"],
        "severity": severity,
        "leg1": {"path": leg1_path, "minutes": leg1_minutes},
        "leg2": {"path": leg2_path, "minutes": leg2_minutes},
        "eta_minutes": leg1_minutes + leg2_minutes,
    }

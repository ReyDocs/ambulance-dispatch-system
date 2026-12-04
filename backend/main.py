"""Group members: <MEMBERS>
FastAPI app: routes only. The network is loaded and validated once at
startup; all algorithm work happens in core/.
"""

from fastapi import FastAPI, HTTPException, Query

from core.dijkstra import shortest_path
from core.dispatch import DispatchError, dispatch
from core.kruskal import kruskal
from core.loader import NetworkDataError, load

# --- Startup: load once (raises NetworkDataError on bad data) ---

try:
    graph, table = load()
except NetworkDataError as e:
    raise SystemExit(f"Network data error: {e}")
backbone = kruskal(graph)  # the network is static, so compute it once

app = FastAPI(title="Ambulance Dispatch")


def _require_node(name, label):
    """Stored spelling of a node name, or a 404 naming the field."""
    canonical = graph.canonical_name(name or "")
    if canonical is None:
        raise HTTPException(status_code=404, detail=f"{label}: no place named '{name}'")
    return canonical


# --- Routes ---

@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/graph")
def get_graph():
    nodes = []
    for name in graph.nodes():
        record = table.get(name)
        nodes.append({"name": name, "type": record["type"],
                      "lat": record["lat"], "lng": record["lng"]})
    edges = [{"from": a, "to": b, "minutes": minutes, "km": km}
             for a, b, minutes, km in graph.edges()]
    return {"nodes": nodes, "edges": edges}


# "from" is a Python keyword, so the parameter is named start with an alias.
@app.get("/api/route")
def get_route(start: str = Query("", alias="from"), to: str = ""):
    if not start or not to:
        raise HTTPException(status_code=400, detail="choose both a From and a To place")
    a = _require_node(start, "From")
    b = _require_node(to, "To")
    return shortest_path(graph, a, b)


@app.get("/api/dispatch")
def get_dispatch(incident: str = "", severity: str = ""):
    if not incident or not severity:
        raise HTTPException(status_code=400, detail="choose an incident barangay and a severity")
    _require_node(incident, "Incident")
    try:
        return dispatch(graph, table, incident, severity.strip().lower())
    except DispatchError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/backbone")
def get_backbone():
    return backbone


@app.get("/api/nodes/{name}")
def get_node(name: str):
    record = table.get(name)
    if record is None:
        raise HTTPException(status_code=404, detail=f"no place named '{name.strip()}'")
    bucket, chain_position = table.locate(name)
    return {"record": record, "bucket": bucket, "chain_position": chain_position}

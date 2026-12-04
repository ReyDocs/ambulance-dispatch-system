"""Group members: <MEMBERS>
Kruskal's algorithm on road km for the communications backbone (ADR-0002).

Roads are sorted by km (built-in sorted() is allowed); each road is added
unless its endpoints are already joined, which union-find answers quickly.
Every decision is logged so the frontend can replay it step by step.
"""

from .hash_table import HashTable


# --- Union-find ---

class UnionFind:
    """Disjoint sets with path compression and union by rank."""

    def __init__(self, names):
        self.parent = HashTable()
        self.rank = HashTable()
        for name in names:
            self.parent.put(name, name)
            self.rank.put(name, 0)

    def find(self, name):
        """Root of name's set; every node on the way is re-pointed at the root."""
        root = name
        while self.parent.get(root) != root:
            root = self.parent.get(root)
        while self.parent.get(name) != root:  # path compression
            next_node = self.parent.get(name)
            self.parent.put(name, root)
            name = next_node
        return root

    def union(self, a, b):
        """Join the sets of a and b. Return False if they were already joined."""
        root_a, root_b = self.find(a), self.find(b)
        if root_a == root_b:
            return False
        rank_a, rank_b = self.rank.get(root_a), self.rank.get(root_b)
        # Union by rank: hang the shorter tree under the taller one.
        if rank_a < rank_b:
            self.parent.put(root_a, root_b)
        elif rank_a > rank_b:
            self.parent.put(root_b, root_a)
        else:
            self.parent.put(root_b, root_a)
            self.rank.put(root_a, rank_a + 1)
        return True


# --- Kruskal ---

def kruskal(graph):
    """Build the backbone: {steps, edges, total_km, all_km}.

    steps lists every road considered, in km order, with action "added" or
    "skipped" (would close a cycle); it stops once V-1 roads are added.
    Ties in km are broken by the endpoint names so the result never changes.
    """
    roads = sorted(graph.edges(), key=lambda road: (road[3], road[0], road[1]))
    union_find = UnionFind(graph.nodes())
    needed = len(graph.nodes()) - 1

    steps, chosen = [], []
    total_km, all_km = 0, 0
    for a, b, minutes, km in roads:
        all_km += km
    for a, b, minutes, km in roads:
        if len(chosen) == needed:
            break
        if union_find.union(a, b):
            chosen.append({"from": a, "to": b, "km": km, "minutes": minutes})
            total_km += km
            steps.append({"from": a, "to": b, "km": km, "action": "added"})
        else:
            steps.append({"from": a, "to": b, "km": km, "action": "skipped"})

    return {"steps": steps, "edges": chosen,
            "total_km": round(total_km, 2), "all_km": round(all_km, 2)}

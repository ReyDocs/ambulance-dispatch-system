"""Group members: <MEMBERS>
Undirected weighted graph stored as an adjacency list.

Node names map to an index through our own HashTable; adjacency[index] is a
list of (neighbour_name, minutes, km) tuples. Every road carries both
weights (ADR-0001): minutes for Dijkstra, km for Kruskal.
"""

from .hash_table import HashTable


# --- Graph ---

class Graph:
    """Adjacency list: names[i] is node i, adjacency[i] its roads."""

    def __init__(self):
        self.index_of = HashTable()  # node name -> index into names/adjacency
        self.names = []
        self.adjacency = []

    def add_node(self, name):
        """Add a node if it is not already there."""
        if name in self.index_of:
            return
        self.index_of.put(name, len(self.names))
        self.names.append(name)
        self.adjacency.append([])

    def has_node(self, name):
        return name in self.index_of

    def add_edge(self, a, b, minutes, km):
        """Add an undirected road: stored once in each direction."""
        self.add_node(a)
        self.add_node(b)
        self.adjacency[self.index_of.get(a)].append((b, minutes, km))
        self.adjacency[self.index_of.get(b)].append((a, minutes, km))

    def nodes(self):
        return list(self.names)

    def neighbours(self, name):
        """List of (neighbour, minutes, km) for the node's roads."""
        index = self.index_of.get(name)
        if index is None:
            raise KeyError(name)
        return list(self.adjacency[index])

    def canonical_name(self, name):
        """The stored spelling of a name given in any case, or None."""
        index = self.index_of.get(name)
        return None if index is None else self.names[index]

    def edges(self):
        """Each undirected road once, as (a, b, minutes, km).

        A road is reported from the endpoint with the lower index, so the
        other direction is skipped.
        """
        result = []
        for i, name in enumerate(self.names):
            for neighbour, minutes, km in self.adjacency[i]:
                if i < self.index_of.get(neighbour):
                    result.append((name, neighbour, minutes, km))
        return result

    def edge_count(self):
        total = 0
        for roads in self.adjacency:
            total += len(roads)
        return total // 2

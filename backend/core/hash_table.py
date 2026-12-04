"""Group members: <MEMBERS>
HashTable with separate chaining (ADR-0003).

Keys are node names, normalised (trimmed, lower-cased) so lookups are
case-insensitive. Each bucket holds a singly linked list of _Entry objects;
a new key is appended at the end of its bucket's chain.
"""


# --- Chain entry ---

class _Entry:
    """One key/value pair in a bucket's linked list."""

    def __init__(self, key, value):
        self.key = key
        self.value = value
        self.next = None


# --- Hash table ---

class HashTable:
    """Fixed-size hash table (default 31 buckets, a prime) using chaining."""

    BASE = 131  # polynomial base; must not be a multiple of the size

    def __init__(self, size=31):
        self.size = size
        self.buckets = [None] * size  # each slot: head _Entry or None
        self.count = 0

    @staticmethod
    def _normalise(key):
        return key.strip().lower()

    def _hash(self, key):
        """Polynomial rolling hash: h = (h * 131 + ord(ch)) mod size, per char."""
        h = 0
        for ch in self._normalise(key):
            h = (h * self.BASE + ord(ch)) % self.size
        return h

    def put(self, key, value):
        """Insert key, or replace its value if the key is already there."""
        norm = self._normalise(key)
        index = self._hash(norm)
        entry = self.buckets[index]
        if entry is None:
            self.buckets[index] = _Entry(norm, value)
            self.count += 1
            return
        # Walk the chain: replace on match, otherwise append at the tail.
        while True:
            if entry.key == norm:
                entry.value = value
                return
            if entry.next is None:
                entry.next = _Entry(norm, value)
                self.count += 1
                return
            entry = entry.next

    def _find(self, key):
        """Return (entry, bucket, chain_position) for key, or None."""
        norm = self._normalise(key)
        index = self._hash(norm)
        entry = self.buckets[index]
        position = 0
        while entry is not None:
            if entry.key == norm:
                return entry, index, position
            entry = entry.next
            position += 1
        return None

    def get(self, key):
        """Return the value stored for key, or None if it is missing."""
        found = self._find(key)
        return found[0].value if found else None

    def locate(self, key):
        """Return (bucket, chain_position) of key, or None if it is missing."""
        found = self._find(key)
        return (found[1], found[2]) if found else None

    def keys(self):
        """All stored (normalised) keys, bucket by bucket, chain order."""
        result = []
        for head in self.buckets:
            entry = head
            while entry is not None:
                result.append(entry.key)
                entry = entry.next
        return result

    def __contains__(self, key):
        return self._find(key) is not None

    def __len__(self):
        return self.count

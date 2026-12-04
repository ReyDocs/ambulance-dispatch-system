"""Group members: <MEMBERS>
Binary min-heap used as Dijkstra's priority queue.

Items are tuples (priority, tiebreak, item). Python compares tuples left to
right, so equal priorities are ordered by the tiebreak (the node name), which
keeps results the same on every run.
"""


# --- Min-heap ---

class MinHeap:
    """Array-backed binary heap: children of index i are 2i+1 and 2i+2."""

    def __init__(self):
        self.data = []

    def is_empty(self):
        return len(self.data) == 0

    def __len__(self):
        return len(self.data)

    def push(self, priority, tiebreak, item):
        """Add at the end, then sift up while smaller than the parent."""
        self.data.append((priority, tiebreak, item))
        self._sift_up(len(self.data) - 1)

    def pop(self):
        """Remove and return the smallest (priority, tiebreak, item)."""
        if self.is_empty():
            raise IndexError("pop from empty heap")
        smallest = self.data[0]
        last = self.data.pop()
        if self.data:
            # Move the last element to the root and sift it down.
            self.data[0] = last
            self._sift_down(0)
        return smallest

    # --- Helpers ---

    def _sift_up(self, i):
        while i > 0:
            parent = (i - 1) // 2
            if self.data[i] < self.data[parent]:
                self.data[i], self.data[parent] = self.data[parent], self.data[i]
                i = parent
            else:
                break

    def _sift_down(self, i):
        n = len(self.data)
        while True:
            left, right = 2 * i + 1, 2 * i + 2
            smallest = i
            if left < n and self.data[left] < self.data[smallest]:
                smallest = left
            if right < n and self.data[right] < self.data[smallest]:
                smallest = right
            if smallest == i:
                break
            self.data[i], self.data[smallest] = self.data[smallest], self.data[i]
            i = smallest

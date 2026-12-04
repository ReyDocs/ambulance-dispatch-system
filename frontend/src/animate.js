/* Group members: <MEMBERS> */
// Small animation helpers: a cancellable timer and a "draw part of a path"
// function. Pure drawing glue; no routing happens here.

// --- Timer ---

// Calls onFrame(t) every frame with t going 0 → 1 over durationMs.
// Returns { promise, cancel }; promise resolves when t reaches 1.
// After cancel() the promise never resolves, so a waiting sequence just stops.
export function animate(durationMs, onFrame) {
  let frame = null
  let cancelled = false
  const promise = new Promise((resolve) => {
    const start = performance.now()
    const tick = (now) => {
      if (cancelled) return
      const t = Math.min(1, (now - start) / durationMs)
      onFrame(t)
      if (t < 1) frame = requestAnimationFrame(tick)
      else resolve()
    }
    frame = requestAnimationFrame(tick)
  })
  return {
    promise,
    cancel: () => {
      cancelled = true
      cancelAnimationFrame(frame)
    },
  }
}

// --- Partial path ---

function distance(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1])
}

// The first fraction t (0..1) of a polyline, by straight-line length.
// Returns { coords, tip } where tip is the current end point.
export function partialPath(coords, t) {
  if (coords.length < 2) return { coords, tip: coords[0] ?? null }
  const lengths = []
  let total = 0
  for (let i = 1; i < coords.length; i++) {
    const d = distance(coords[i - 1], coords[i])
    lengths.push(d)
    total += d
  }
  let remaining = total * t
  const drawn = [coords[0]]
  for (let i = 0; i < lengths.length; i++) {
    if (remaining >= lengths[i]) {
      drawn.push(coords[i + 1])
      remaining -= lengths[i]
      continue
    }
    // Stop part-way along this segment.
    const f = lengths[i] ? remaining / lengths[i] : 0
    const [a, b] = [coords[i], coords[i + 1]]
    const tip = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
    drawn.push(tip)
    return { coords: drawn, tip }
  }
  return { coords: drawn, tip: drawn[drawn.length - 1] }
}

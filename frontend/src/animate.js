/* Group members: <MEMBERS> */
// Small animation helpers: a cancellable timer and a "draw part of a path"
// function. Pure drawing glue; no routing happens here.

// --- Timer ---

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Calls onFrame(t) every frame with t going 0 → 1 over durationMs.
// Returns { promise, cancel }; promise resolves when t reaches 1.
// After cancel() the promise never resolves, so a waiting sequence just stops.
// If the viewer asked for reduced motion, it jumps straight to t = 1.
export function animate(durationMs, onFrame) {
  let frame = null
  let cancelled = false
  const duration = reduceMotion() ? 1 : durationMs
  const promise = new Promise((resolve) => {
    const start = performance.now()
    const tick = (now) => {
      if (cancelled) return
      const t = Math.min(1, (now - start) / duration)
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

// Compass heading from a to b ([lat, lng]), degrees clockwise from north.
function heading(a, b) {
  const east = (b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180)
  const north = b[0] - a[0]
  return (Math.atan2(east, north) * 180) / Math.PI
}

// The first fraction t (0..1) of a polyline, by straight-line length.
// Returns { coords, tip, heading, segment, fraction }: tip is the current end
// point, segment the index of the segment being drawn, fraction how much of
// that segment is drawn.
export function partialPath(coords, t) {
  if (coords.length < 2) return { coords, tip: coords[0] ?? null, heading: 0, segment: 0, fraction: 1 }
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
    const [a, b] = [coords[i], coords[i + 1]]
    // Stop part-way along this segment (the last one always ends the loop).
    if (remaining < lengths[i] || i === lengths.length - 1) {
      const f = lengths[i] ? Math.min(1, remaining / lengths[i]) : 1
      const tip = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
      drawn.push(tip)
      return { coords: drawn, tip, heading: heading(a, b), segment: i, fraction: f }
    }
    drawn.push(b)
    remaining -= lengths[i]
  }
}

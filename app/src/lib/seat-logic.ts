// Pure helpers, checked by seat-logic.test.ts (run: node src/lib/seat-logic.test.ts).
export type Run = { start: number; len: number }
export type Group = { seats: string[]; run: Run }

// Longest run of true in a boolean array.
export function longestRun(a: boolean[]): Run {
  let best = { start: 0, len: 0 }, s = 0
  for (let i = 0; i <= a.length; i++) {
    if (i < a.length && a[i]) continue
    if (i - s > best.len) best = { start: s, len: i - s }
    s = i + 1
  }
  return best
}

// Consecutive true slots starting at i.
export function runFrom(a: boolean[], i: number): number {
  let n = 0
  while (a[i + n]) n++
  return n
}

// Groups of n seats next to each other: each seat is a neighbour of another in the group, where neighbours are
// closer than 1.25x either seat's nearest-neighbour distance. n = 1 gives every seat on its own.
// seats in pixels; avail: name -> bool[]. Sorted by the longest stretch all seats share.
export function groups(seats: { key: string; x: number; y: number }[], avail: Record<string, boolean[]>, n: number): Group[] {
  const d = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)
  const nn = seats.map(a => Math.min(...seats.filter(b => b !== a).map(b => d(a, b))))
  const near = seats.map((a, i) => seats.flatMap((b, j) => j !== i && d(a, b) <= 1.25 * Math.min(nn[i], nn[j]) ? [j] : []))
  const seen = new Set<string>(), out: Group[] = []
  const grow = (g: number[]) => {
    g = [...g].sort((a, b) => a - b)
    if (seen.has(g.join())) return
    seen.add(g.join())
    const run = longestRun((avail[seats[g[0]].key] || []).map((_, t) => g.every(i => avail[seats[i].key]?.[t])))
    if (!run.len) return // no shared free hour; adding seats cannot fix that
    if (g.length === n) return void out.push({ seats: g.map(i => seats[i].key).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), run })
    for (const i of g) for (const j of near[i]) if (!g.includes(j)) grow([...g, j])
  }
  seats.forEach((_, i) => grow([i]))
  return out.sort((p, q) => q.run.len - p.run.len)
}

// "S1-S12, s20, R3" (or "S1-12") -> seat names. Unknown names are kept; callers filter to real seats.
export function parseSeats(text: string): Set<string> {
  const out = new Set<string>()
  for (const part of text.toUpperCase().split(/[\s,]+/).filter(Boolean)) {
    const m = part.match(/^([A-Z]+)(\d+)(?:[-–]([A-Z]*)(\d+))?$/)
    if (!m) continue
    const [, p, a, p2, b] = m
    if (p2 && p2 !== p) continue
    const lo = Math.min(+a, +(b ?? a)), hi = Math.max(+a, +(b ?? a))
    if (hi - lo < 500) for (let i = lo; i <= hi; i++) out.add(p + i) // ignore absurd ranges
  }
  return out
}

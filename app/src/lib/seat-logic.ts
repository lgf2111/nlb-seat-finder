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
    if (/^[A-Z]+\d+[A-Z]$/.test(part)) { out.add(part); continue } // lettered seat, e.g. S48A (no ranges)
    const m = part.match(/^([A-Z]+)(\d+)(?:[-–]([A-Z]*)(\d+))?$/)
    if (!m) continue
    const [, p, a, p2, b] = m
    if (p2 && p2 !== p) continue
    const lo = Math.min(+a, +(b ?? a)), hi = Math.max(+a, +(b ?? a))
    if (hi - lo < 500) for (let i = lo; i <= hi; i++) out.add(p + i) // ignore absurd ranges
  }
  return out
}

// Inverse of parseSeats: seat names -> "S1-S4, S27", runs of consecutive numbers collapsed.
export function formatSeats(names: Iterable<string>): string {
  const all = [...new Set(names)], other = all.filter(n => !/^[A-Z]+\d+$/.test(n)).sort() // e.g. S48A: listed as is
  const seats = all.map(n => n.match(/^([A-Z]+)(\d+)$/)!).filter(Boolean).map(m => [m[1], +m[2]] as const)
    .sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1])
  const out: string[] = []
  for (let i = 0; i < seats.length; i++) {
    let j = i
    while (j + 1 < seats.length && seats[j + 1][0] === seats[i][0] && seats[j + 1][1] === seats[j][1] + 1) j++
    out.push(seats[i][0] + seats[i][1] + (j > i ? `-${seats[j][0]}${seats[j][1]}` : ''))
    i = j
  }
  return [...out, ...other].join(', ')
}

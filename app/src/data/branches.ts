// Every library, normalised to one shape. WRL's seats/plans come from wrl.ts (hand-checked first); the rest from
// branches.json (data-wip/emit.py). Seat x/y/w/h are fractions of the area's seat plan (sp, w×h px).
import RAW from './branches.json'
import { WRL_AREAS, LEVEL_PLANS, type Seat } from './wrl'
import { SHAPES, shape, type Shape } from './wrl-shapes'

export type Area = {
  id: number; name: string; zone: string; code: string; level: string; maxMins: number; open: string; close: string
  fp?: string; fw?: number; fh?: number; poly?: [number, number][]  // poly: 4 corners as fractions of fp
  sp?: string; w?: number; h?: number; seats: Seat[]; shapes: Record<string, Shape>
  unplaced: string[]; names: string[]  // unplaced: bookable but not on the plan; names: every seat
}
export type Branch = { id: number; code: string; name: string; short: string; hours: [string, string][]; areas: Area[] }

type RawArea = Omit<Area, 'shapes' | 'unplaced' | 'names' | 'seats'> & { seats: Seat[]; shapes?: Record<string, string>; unplaced?: string[] }
const raw = RAW as unknown as (Omit<Branch, 'areas'> & { areas: RawArea[] })[]

export const BRANCHES: Branch[] = raw.map(b => ({
  ...b,
  areas: b.code === 'WRL'
    ? WRL_AREAS.map(a => {
      const t = b.areas.find(x => x.id === a.id)!
      return {
        ...a, zone: a.name.replace(/^Level \d+ /, ''), level: String(a.level), fp: LEVEL_PLANS[a.level], open: t.open, close: t.close,
        shapes: SHAPES, unplaced: [], names: a.seats.map(s => s[0]),
      }
    })
    : b.areas.map(a => ({
      ...a,
      shapes: Object.fromEntries(Object.entries(a.shapes ?? {}).map(([n, p]) => [n, shape(p)])),
      unplaced: a.unplaced ?? [], names: [...a.seats.map(s => s[0]), ...(a.unplaced ?? [])],
    })),
}))

const hr = (t: string) => +t.slice(0, 2) + +t.slice(3) / 60
// Start hours bookable for an hour in at least one area: inside a library session and inside the area's own hours.
export function slotsOf(b: Branch) {
  const out = new Set<number>()
  for (const [o, c] of b.hours) for (const a of b.areas)
    for (let h = Math.ceil(Math.max(hr(o), hr(a.open))); h + 1 <= Math.min(hr(c), hr(a.close)); h++) out.add(h)
  return [...out].sort((x, y) => x - y)
}

// Self-check: Woodlands keeps its 10:00-19:00 starts; Lee Kong Chian skips the 13:00 and 17:00 breaks.
const byCode = (c: string) => BRANCHES.find(b => b.code === c)!
console.assert(slotsOf(byCode('WRL')).join() === '10,11,12,13,14,15,16,17,18,19', 'WRL slots')
console.assert(!slotsOf(byCode('LKCRL11')).includes(13) && !slotsOf(byCode('LKCRL11')).includes(17), 'LKC slots')

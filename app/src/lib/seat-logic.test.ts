// node src/lib/seat-logic.test.ts
import assert from 'node:assert'
import { longestRun, runFrom, groups, parseSeats, formatSeats } from './seat-logic.ts'

assert.deepStrictEqual(longestRun([0, 1, 1, 0, 1, 1, 1].map(Boolean)), { start: 4, len: 3 })
assert.deepStrictEqual(longestRun([true, true]), { start: 0, len: 2 })
assert.deepStrictEqual(longestRun([false]), { start: 0, len: 0 })
assert.strictEqual(runFrom([true, true, false, true], 0), 2)
assert.strictEqual(runFrom([true, true, false, true], 2), 0)

// a-b-e in a row (10px apart), c across the table (30px), d far away
const seats = [{ key: 'a', x: 0, y: 0 }, { key: 'b', x: 10, y: 0 }, { key: 'c', x: 0, y: 30 }, { key: 'd', x: 500, y: 0 }, { key: 'e', x: 20, y: 0 }]
const T = true, F = false
const avail = { a: [T, T, T, F], b: [F, T, T, T], c: [T, T, T, T], d: [T, T, T, T], e: [F, F, T, T] }
const key = (g: { seats: string[] }) => g.seats.join('')
assert.deepStrictEqual(groups(seats, avail, 1).length, 5)
const p = groups(seats, avail, 2)
assert.deepStrictEqual(p.map(key), ['ab', 'be'])
assert.deepStrictEqual(p[0].run, { start: 1, len: 2 })
assert.deepStrictEqual(groups(seats, avail, 3).map(key), ['abe'])
assert.deepStrictEqual(groups(seats, avail, 3)[0].run, { start: 2, len: 1 })
console.log('ok')

assert.deepStrictEqual([...parseSeats('S1-S3, r5 S9–7,junk, S2-R4')], ['S1', 'S2', 'S3', 'R5', 'S7', 'S8', 'S9'])
assert.deepStrictEqual([...parseSeats('')], [])
assert.strictEqual(formatSeats(['S27', 'S2', 'S1', 'R5', 'S3', 'S4', 'R6']), 'R5-R6, S1-S4, S27')
assert.strictEqual(formatSeats(parseSeats('S1-S3, S5')), 'S1-S3, S5')
assert.strictEqual(formatSeats(parseSeats('s48a, S48B, ES12-ES13')), 'ES12-ES13, S48A, S48B')

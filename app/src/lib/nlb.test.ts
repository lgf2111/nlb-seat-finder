// node src/lib/nlb.test.ts
import assert from 'node:assert'
import { BRANCH, HOURS, SLOTS, MAX_HOURS, hh, setBranch, canCancel } from './nlb.ts'

assert.strictEqual(hh(0), '00:00')
assert.strictEqual(hh(9), '09:00')
assert.strictEqual(hh(14), '14:00')
assert.strictEqual(hh(-1), '-1:00')
assert.strictEqual(MAX_HOURS, 4)

const original = { branch: BRANCH, hours: HOURS, slots: SLOTS }
try {
  setBranch(8, [9, 11, 12])
  const mod = await import('./nlb.ts')
  assert.strictEqual(mod.BRANCH, 8)
  assert.deepStrictEqual(mod.SLOTS, [9, 11, 12])
  assert.deepStrictEqual(mod.HOURS, [9, 10, 11, 12]) // HOURS spans unavailable gaps; SLOTS does not

  setBranch(9, [12])
  assert.strictEqual(mod.BRANCH, 9)
  assert.deepStrictEqual(mod.HOURS, [12])
  assert.deepStrictEqual(mod.SLOTS, [12])

  setBranch(10, [])
  assert.strictEqual(mod.BRANCH, 10)
  assert.deepStrictEqual(mod.HOURS, [])
  assert.deepStrictEqual(mod.SLOTS, [])
} finally {
  setBranch(original.branch, original.slots)
}

const end = Date.parse('2026-11-30T12:00:00Z')
const booking = (overrides: Record<string, unknown> = {}) => ({
  bookingId: 1, seat: 'S1', area: 'A', floor: '1', startTime: '2026-11-30T10:00:00Z',
  endTime: '2026-11-30T12:00:00Z', canCancelStatus: true, ...overrides,
}) as any

assert.strictEqual(canCancel(booking(), end - 60 * 60e3 - 1), true)
assert.strictEqual(canCancel(booking(), end - 60 * 60e3), false) // strict cutoff
assert.strictEqual(canCancel(booking(), end), false)
assert.strictEqual(canCancel(booking({ canCancelStatus: false }), end - 90 * 60e3), false)
assert.strictEqual(canCancel(booking({ bookingTimeslotInMinutes: 30 }), end - 30 * 60e3 - 1), true)
assert.strictEqual(canCancel(booking({ bookingTimeslotInMinutes: 30 }), end - 30 * 60e3), false)
assert.strictEqual(canCancel(booking({ bookingTimeslotInMinutes: 0 }), end - 1), true)
assert.strictEqual(canCancel(booking({ endTime: 'not a date' }), end), false)
assert.strictEqual(canCancel(booking({ endTime: '' }), end), false)
console.log('ok')

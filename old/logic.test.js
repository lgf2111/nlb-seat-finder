// node logic.test.js
const assert = require('assert');
const L = require('./logic.js');

assert.deepStrictEqual(L.longestRun([0, 1, 1, 0, 1, 1, 1].map(Boolean)), { start: 4, len: 3 });
assert.deepStrictEqual(L.longestRun([true, true]), { start: 0, len: 2 });
assert.deepStrictEqual(L.longestRun([false]), { start: 0, len: 0 });
assert.strictEqual(L.runFrom([true, true, false, true], 0), 2);
assert.strictEqual(L.runFrom([true, true, false, true], 2), 0);

// a-b side by side (10px apart), c across the table (30px), d far away
const seats = [{ key: 'a', x: 0, y: 0 }, { key: 'b', x: 10, y: 0 }, { key: 'c', x: 0, y: 30 }, { key: 'd', x: 500, y: 0 }];
const T = true, F = false;
const avail = { a: [T, T, T, F], b: [F, T, T, T], c: [T, T, T, T], d: [T, T, T, T] };
const p = L.pairs(seats, avail);
assert.deepStrictEqual(p.map(x => x.a + x.b), ['ab']);
assert.deepStrictEqual(p[0].run, { start: 1, len: 2 });
console.log('ok');

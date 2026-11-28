// Pure helpers shared by the content script and logic.test.js.
const SeatLogic = {
  // Longest run of true in a boolean array -> {start, len}.
  longestRun(a) {
    let best = { start: 0, len: 0 }, s = 0;
    for (let i = 0; i <= a.length; i++) {
      if (i < a.length && a[i]) continue;
      if (i - s > best.len) best = { start: s, len: i - s };
      s = i + 1;
    }
    return best;
  },

  // Consecutive true slots starting at i.
  runFrom(a, i) {
    let n = 0;
    while (a[i + n]) n++;
    return n;
  },

  // Side-by-side pairs: seats closer than 1.25x either seat's nearest-neighbour distance.
  // seats: [{key, x, y}] in pixels; avail: key -> bool[]. Returns pairs sorted by shared longest run.
  pairs(seats, avail) {
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const nn = seats.map(a => Math.min(...seats.filter(b => b !== a).map(b => d(a, b))));
    const out = [];
    for (let i = 0; i < seats.length; i++)
      for (let j = i + 1; j < seats.length; j++) {
        if (d(seats[i], seats[j]) > 1.25 * Math.min(nn[i], nn[j])) continue;
        const A = avail[seats[i].key] || [], B = avail[seats[j].key] || [];
        const both = A.map((v, k) => v && !!B[k]);
        const run = SeatLogic.longestRun(both);
        if (run.len) out.push({ a: seats[i].key, b: seats[j].key, run });
      }
    return out.sort((p, q) => q.run.len - p.run.len);
  },
};
if (typeof module !== 'undefined') module.exports = SeatLogic;

(() => {
  const API = '/seatbooking/api/';
  const IMG = '/seatbooking/img/areas/';
  // shortcut: start hours hard-coded to Woodlands' 10:00–20:30 day (API returns nothing at 20:00); read opening hours from GetAccountInfo if other branches are added.
  const HOURS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
  const MAX_HOURS = 4; // NLB quota: 240 min per account per day
  const PENDING = 'sbpPendingPartner';

  const areaOf = {};
  for (const a of WRL_AREAS) for (const s of a.seats) areaOf[s[0]] = a;

  let date = new Date(Date.now() + 864e5).toLocaleDateString('en-CA'); // tomorrow, local time
  let area = WRL_AREAS[0];
  let avail = null, codes = {};

  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids.filter(k => k != null));
    return e;
  };
  const hh = h => String(h).padStart(2, '0') + ':00';
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function api(path, opts = {}) {
    const r = await fetch(API + path, { credentials: 'include', ...opts });
    let j = null;
    try { j = await r.json(); } catch { /* empty body */ }
    return { ok: r.ok, status: r.status, j };
  }

  // ---------- UI shell ----------
  const toggle = el('button', { className: 'sbp-toggle', textContent: 'Seat Booking Plus' });
  const root = el('div', { className: 'sbp-root', hidden: true });
  const dateIn = el('input', { type: 'date', value: date, min: new Date().toLocaleDateString('en-CA'), max: date });
  const areaSel = el('select', {}, ...WRL_AREAS.map(a => el('option', { value: a.id, textContent: `${a.name} (${a.seats.length})` })));
  const scanBtn = el('button', { className: 'sbp-primary', textContent: 'Scan availability' });
  const status = el('span', { className: 'sbp-status' });
  const login = el('span', { className: 'sbp-login' });
  const closeBtn = el('button', { textContent: '×', title: 'Close', className: 'sbp-close' });
  const banner = el('div', { className: 'sbp-banner', hidden: true });
  const fpImg = el('img', { className: 'sbp-fp', alt: 'Floor plan' });
  const rankList = el('ol', { className: 'sbp-list' });
  const pairList = el('ol', { className: 'sbp-list' });
  const spImg = el('img', { className: 'sbp-sp', alt: 'Seat plan' });
  const spWrap = el('div', { className: 'sbp-spwrap' }, spImg);
  const tip = el('div', { className: 'sbp-tip', hidden: true });
  const dialog = el('div', { className: 'sbp-dialog', hidden: true });

  root.append(
    el('header', {}, el('b', { textContent: 'Woodlands Seat Booking Plus' }), dateIn, areaSel, scanBtn, status, login, closeBtn),
    banner,
    el('main', {},
      el('aside', {},
        el('h3', { textContent: 'Floor plan' }), fpImg,
        el('h3', { textContent: 'Longest free stretch' }), rankList,
        el('h3', { textContent: 'Best side-by-side pairs' }), pairList),
      el('section', {}, el('h3', { className: 'sbp-areaname' }), spWrap)),
    tip, dialog);
  document.body.append(toggle, root);

  toggle.onclick = () => { root.hidden = false; checkLogin(); renderBanner(); };
  closeBtn.onclick = () => { root.hidden = true; };
  dateIn.onchange = () => { date = dateIn.value; avail = null; status.textContent = 'Date changed: scan again.'; renderAll(); };
  areaSel.onchange = () => { area = WRL_AREAS.find(a => a.id == areaSel.value); renderArea(); };
  scanBtn.onclick = () => scan().catch(e => { status.textContent = 'Scan failed: ' + e.message; scanBtn.disabled = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dialog.hidden = true; });

  // ---------- data ----------
  async function checkLogin() {
    const { j } = await api('accounts/GetAccountInfo');
    const info = j && j.accountInfo;
    if (!info) { login.textContent = 'Not logged in: log in on this page to book.'; login.className = 'sbp-login sbp-warn'; return; }
    const quotas = [];
    JSON.stringify(info, (k, v) => { if (k === 'remainingQuotaInMinutes') quotas.push(v); return v; });
    login.textContent = 'Logged in' + (quotas.length ? ` · quota left: ${quotas.join(' / ')} min` : '');
    login.className = 'sbp-login';
  }

  async function scan() {
    scanBtn.disabled = true;
    const next = {};
    codes = {};
    for (const [i, h] of HOURS.entries()) {
      status.textContent = `Scanning ${hh(h)} (${i + 1}/${HOURS.length})…`;
      const r = await api(`areas/SearchAvailableAreas?Mode=OffsiteMode&BranchId=31&StartTime=${date}T${hh(h)}:00&DurationInMinutes=60`);
      if (!r.ok) throw new Error(r.j?.title || 'HTTP ' + r.status);
      for (const a of r.j.areas || [])
        for (const s of a.availableSeats || []) {
          (next[s.name] ||= HOURS.map(() => false))[i] = true;
          codes[s.name] = s.code;
        }
      await sleep(400); // be gentle with NLB
    }
    avail = next;
    status.textContent = `Scanned ${date} at ${new Date().toLocaleTimeString()}`;
    scanBtn.disabled = false;
    renderAll();
  }

  const seatAvail = name => (avail && avail[name]) || HOURS.map(() => false);
  const runText = r => r.len ? `${hh(HOURS[r.start])}–${hh(HOURS[r.start] + r.len)} (${r.len}h)` : 'none';

  // ---------- rendering ----------
  function renderAll() { renderArea(); renderLists(); }

  function renderArea() {
    areaSel.value = area.id;
    root.querySelector('.sbp-areaname').textContent = area.name;
    fpImg.src = IMG + area.fp;
    spImg.src = IMG + area.sp;
    spWrap.querySelectorAll('.sbp-seat').forEach(b => b.remove());
    for (const [name, x, y, w] of area.seats) {
      const run = SeatLogic.longestRun(seatAvail(name));
      const b = el('button', { className: 'sbp-seat', textContent: avail ? run.len : '' });
      b.dataset.seat = name;
      b.setAttribute('aria-label', `${name}: ${runText(run)}`);
      Object.assign(b.style, { left: x * 100 + '%', top: y * 100 + '%', width: Math.max(w * 100, 2.5) + '%' });
      if (avail) b.style.background = run.len ? `hsl(${(run.len / HOURS.length) * 120} 70% 40%)` : '#9aa0a6';
      b.onmouseenter = () => showTip(b, name);
      b.onmouseleave = () => { tip.hidden = true; };
      b.onclick = () => openBook(name);
      spWrap.append(b);
    }
  }

  function showTip(btn, name) {
    const a = seatAvail(name);
    tip.replaceChildren(
      el('b', { textContent: `${name} · ${date}` }),
      el('div', { className: 'sbp-strip' }, ...HOURS.map((h, i) =>
        el('span', { className: a[i] ? 'sbp-free' : 'sbp-busy', textContent: h, title: `${hh(h)}–${hh(h + 1)} ${a[i] ? 'free' : 'taken'}` }))),
      el('div', { textContent: avail ? `Longest: ${runText(SeatLogic.longestRun(a))}` : 'Scan to see availability' }));
    const r = btn.getBoundingClientRect();
    tip.style.left = Math.min(r.left, innerWidth - 300) + 'px';
    tip.style.top = r.bottom + 6 + 'px';
    tip.hidden = false;
  }

  function renderLists() {
    rankList.replaceChildren();
    pairList.replaceChildren();
    if (!avail) return;
    const ranked = Object.keys(areaOf)
      .map(name => ({ name, run: SeatLogic.longestRun(seatAvail(name)) }))
      .filter(s => s.run.len)
      .sort((p, q) => q.run.len - p.run.len)
      .slice(0, 15);
    for (const s of ranked)
      rankList.append(el('li', {}, el('button', {
        className: 'sbp-link', textContent: `${s.name} · ${areaOf[s.name].name} · ${runText(s.run)}`,
        onclick: () => focusSeat(s.name),
      })));

    const pairs = WRL_AREAS.flatMap(a => SeatLogic.pairs(a.seats.map(([key, x, y]) => ({ key, x: x * a.w, y: y * a.h })), avail)).slice(0, 10);
    for (const p of pairs) {
      const hours = Math.min(p.run.len, MAX_HOURS);
      pairList.append(el('li', {},
        el('button', { className: 'sbp-link', textContent: `${p.a} + ${p.b} · ${areaOf[p.a].name} · ${runText(p.run)}`, onclick: () => focusSeat(p.a, p.b) }),
        el('button', { className: 'sbp-small', textContent: `Book pair (${hours}h)`, onclick: () => bookPair(p, hours) })));
    }
  }

  function focusSeat(...names) {
    area = areaOf[names[0]];
    renderArea();
    for (const n of names) spWrap.querySelector(`[data-seat="${n}"]`)?.classList.add('sbp-flash');
    spWrap.scrollIntoView({ block: 'nearest' });
  }

  // ---------- booking ----------
  async function book(name, h, hours) {
    const a = areaOf[name];
    const xsrf = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
    const r = await api('bookings/Book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(xsrf ? { 'X-XSRF-TOKEN': decodeURIComponent(xsrf[1]) } : {}) },
      body: JSON.stringify({
        areaId: a.id,
        seatCode: codes[name] || `${a.code}.${name.slice(1)}`,
        startTime: `${date}T${hh(h)}:00`,
        durationInMinutes: hours * 60,
        mode: 'OffsiteMode',
      }),
    });
    const errs = r.j && r.j.errors ? Object.values(r.j.errors).flat().join('; ') : '';
    if (!r.ok || errs) return errs || r.j?.title || 'HTTP ' + r.status;
    return null;
  }

  // Opens the booking dialog; the user's own click + confirm() is what books.
  function openBook(name, startIdx, hours, onBooked) {
    const a = seatAvail(name);
    const starts = HOURS.map((h, i) => i).filter(i => a[i]);
    const maxH = i => Math.min(SeatLogic.runFrom(a, i), areaOf[name].maxMins / 60, MAX_HOURS);
    const msg = el('div', { className: 'sbp-msg' });
    if (!avail || !starts.length) {
      dialog.replaceChildren(el('b', { textContent: name }), el('p', { textContent: avail ? 'No free slot on ' + date : 'Scan availability first.' }),
        el('button', { textContent: 'Close', onclick: () => { dialog.hidden = true; } }));
      dialog.hidden = false;
      return;
    }
    const startSel = el('select', {}, ...starts.map(i => el('option', { value: i, textContent: hh(HOURS[i]) })));
    const durSel = el('select');
    const fillDur = () => {
      durSel.replaceChildren(...Array.from({ length: maxH(+startSel.value) }, (_, k) => el('option', { value: k + 1, textContent: `${k + 1}h` })));
    };
    if (startIdx != null) startSel.value = startIdx;
    startSel.onchange = fillDur;
    fillDur();
    if (hours) durSel.value = hours;
    const go = el('button', { className: 'sbp-primary', textContent: 'Book' });
    go.onclick = async () => {
      const h = HOURS[+startSel.value], n = +durSel.value;
      if (!confirm(`Book ${name} (${areaOf[name].name}) on ${date}, ${hh(h)}–${hh(h + n)}?`)) return;
      go.disabled = true;
      msg.textContent = 'Booking…';
      const err = await book(name, h, n);
      go.disabled = false;
      msg.textContent = err ? 'Failed: ' + err : `Booked ${name} ${hh(h)}–${hh(h + n)}.`;
      msg.className = 'sbp-msg ' + (err ? 'sbp-warn' : 'sbp-ok');
      if (!err) { checkLogin(); onBooked?.(); }
    };
    dialog.replaceChildren(
      el('b', { textContent: `${name} · ${areaOf[name].name} · ${date}` }),
      el('label', {}, 'Start ', startSel), el('label', {}, 'Duration ', durSel),
      el('div', {}, go, el('button', { textContent: 'Close', onclick: () => { dialog.hidden = true; } })),
      msg);
    dialog.hidden = false;
  }

  // Pair: book seat A on this account now, keep seat B pending for the 2nd account.
  function bookPair(p, hours) {
    focusSeat(p.a, p.b);
    openBook(p.a, p.run.start, hours, () => {
      localStorage.setItem(PENDING, JSON.stringify({ name: p.b, date, h: HOURS[p.run.start], hours }));
      renderBanner();
    });
  }

  function renderBanner() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(PENDING)); } catch { /* bad value */ }
    banner.hidden = !p;
    if (!p) return;
    const msg = el('span');
    banner.replaceChildren(
      el('span', { textContent: `Partner seat pending: ${p.name} on ${p.date}, ${hh(p.h)}–${hh(p.h + p.hours)}. Log out, log in with the 2nd account, reopen Seat Booking Plus, then ` }),
      el('button', {
        className: 'sbp-primary', textContent: `Book ${p.name} now`, onclick: async () => {
          if (!confirm(`Book ${p.name} on ${p.date}, ${hh(p.h)}–${hh(p.h + p.hours)} with the account that is logged in now?`)) return;
          const prev = date; date = p.date; // book() uses the current date
          const err = await book(p.name, p.h, p.hours);
          date = prev;
          if (err) { msg.textContent = ' Failed: ' + err; return; }
          localStorage.removeItem(PENDING);
          renderBanner();
          status.textContent = `Booked partner seat ${p.name}.`;
          checkLogin();
        },
      }),
      el('button', { textContent: 'Discard', onclick: () => { localStorage.removeItem(PENDING); renderBanner(); } }),
      msg);
  }

  renderArea();
})();

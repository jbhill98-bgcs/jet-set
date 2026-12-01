/* Jet Set UI part 3: passport, teacher, privacy, actions, render loop */
(function () {
'use strict';
const J = window.JS; const U = window.UI; const esc = J.esc; const m$ = J.money;
const A = U.act = {};

/* ---------- stickers, stamps, passport ---------- */
U.LOCK = () => '<span class="lk">' + ART.icon.lock + '</span>';
U.availStickers = () => {
  const s = U.S; const t = J.trip(s); const out = [];
  if (t && J.unlocked(s, 'tripset') && ART.motifs['badge_' + t.id]) out.push({ k: 'badge', label: 'Trip badge', art: ART.motifs['badge_' + t.id] });
  const pack = t ? (ART.PACKS[t.id] || []) : [];
  pack.forEach((p, i) => { if (J.unlocked(s, 'stk' + (i + 1)) && ART.motifs[p[0]]) out.push({ k: 't' + i, label: p[1], art: ART.motifs[p[0]] }); });
  if (J.unlocked(s, 'bg2')) out.push({ k: 'bonus', label: 'Frequent Flyer', art: ART.motifs.ffWings });
  J.BADGES.forEach((b) => { if (s.badges.includes(b.k)) out.push({ k: 'b-' + b.k, label: b.name, art: ART.badges[b.k] }); });
  if (J.unlocked(s, 'plat')) out.push({ k: 'star', label: 'Platinum', art: ART.motifs.platStar });
  return out;
};
U.stamps = () => {
  const s = U.S; const t = J.trip(s); const out = []; const st = J.status(J.xp(s).total);
  const short = t && ART.BADGES[t.id] ? ART.BADGES[t.id][0].split(/[·&,(]/)[0].trim() : (t ? t.name.split(' ')[0].toUpperCase() : '');
  if (J.unlocked(s, 'tripset') && t) out.push(['rect', '#1F4E8C', short, 'JET SET · 2 TRAVELERS']);
  if (J.unlocked(s, 'stk2')) { const o = J.opt(s); out.push(['hex', '#3B4A6B', 'CMH', o && o.mode === 'Drive' ? 'ROAD TRIP · OHIO' : 'COLUMBUS · OHIO']); }
  s.closedDays.slice().sort((x, y) => x - y).forEach((d) => out.push(['circle', d % 2 ? '#1F4E8C' : '#8F1F12', 'GATE ' + (d + 1), 'PAID']));
  if (J.unlocked(s, 'stk4')) out.push(['ticket', '#6B4A9C', 'ACTIVITY', 'ADMISSION']);
  if (J.unlocked(s, 'copper')) out.push(['banner', '#8F1F12', 'BON VOYAGE', 'JET SET']);
  if (s.finalDone) out.push(['oval', '#1E6B34', 'ARRIVED', st ? st.name.toUpperCase() : 'JET SET']);
  if (s.finalDone && st) out.push(['square', '#A35A00', st.name.split(' ')[0].toUpperCase(), 'FLYER · ' + J.xp(s).total + ' XP']);
  return out;
};
const SPOTS = [[16, 34, -8], [158, 40, 6], [300, 30, -4], [20, 176, 5], [160, 182, -7], [300, 170, 9], [24, 318, -6], [164, 326, 4], [302, 312, -10], [90, 420, 7], [240, 424, -5]];
const COVER_NAMES = { navy: 'Navy', maroon: 'Maroon', forest: 'Forest', sky: 'Sky', black: 'Black', gold: 'Gold' };
const EMB_LIST = ['plane', 'compass', 'globe', 'mountain', 'anchor', 'sun', 'wave', 'wreath', 'balloon', 'lighthouse', 'palm', 'roadtrip', 'skyline', 'columns', 'castle', 'pagoda', 'pyramid', 'ship', 'tent', 'safari', 'cactus', 'snowflake', 'shell', 'volcano', 'star'];
U.passport = () => {
  const s = U.S; const t = J.trip(s); const c = s.custom; const av = U.availStickers(); const P = s.passport;
  if (!J.coverOk(s, c.cover)) c.cover = 'navy'; if (!J.emblemOk(s, c.emblem)) c.emblem = 'plane'; if (!c.foil || !J.foilOk(s, c.foil)) c.foil = 'gold';
  const coverOpts = Object.keys(COVER_NAMES).map((k) => { const ok = J.coverOk(s, k); return '<button type="button" class="sw' + (c.cover === k ? ' on' : '') + '" data-a="custom" data-arg="cover:' + k + '"' + (ok ? '' : ' disabled') + '><span class="chip" style="background:' + ART.LEATHER[k] + '"></span><span>' + (ok ? '' : U.LOCK()) + COVER_NAMES[k] + '</span></button>'; }).join('');
  const foilOpts = Object.keys(ART.FOILS).map((k) => { const ok = J.foilOk(s, k); const f = ART.FOILS[k]; return '<button type="button" class="sw' + (c.foil === k ? ' on' : '') + '" data-a="custom" data-arg="foil:' + k + '"' + (ok ? '' : ' disabled') + '><span class="chip" style="background:linear-gradient(135deg,' + f[1] + ',' + f[0] + ' 45%,' + f[1] + ' 55%,' + f[2] + ')"></span><span>' + (ok ? '' : U.LOCK()) + f[3] + '</span></button>'; }).join('');
  const fl = ART.FOILS[c.foil] || ART.FOILS.gold;
  const embOpts = '<div class="embg">' + EMB_LIST.map((k) => { const ok = J.emblemOk(s, k); return '<button type="button" class="embb' + (c.emblem === k ? ' on' : '') + '" data-a="custom" data-arg="emblem:' + k + '"' + (ok ? '' : ' disabled') + ' aria-label="' + k + ' emblem' + (ok ? '' : ', locked') + '"><svg viewBox="0 0 100 100" width="40" height="40" style="color:' + (ok ? fl[1] : '#B8B0A0') + '">' + ART.emblems[k] + '</svg>' + (ok ? '' : U.LOCK()) + '</button>'; }).join('') + '</div>';
  const stampHtml = U.stamps().slice(0, SPOTS.length).map((x, i) => '<div class="pstamp" style="left:' + SPOTS[i][0] + 'px;top:' + SPOTS[i][1] + 'px;transform:rotate(' + SPOTS[i][2] + 'deg)">' + ART.stamp(x[0], x[1], esc(x[2]), esc(x[3]), { seed: i + 3, size: 128 }) + '</div>').join('');
  const stickerHtml = P.stickers.map((p, i) => { const a = av.find((x) => x.k === p.k); if (!a) return ''; return '<div class="stk' + (U.selStk === i ? ' sel' : '') + '" data-stk="' + i + '" style="left:' + p.x + 'px;top:' + p.y + 'px;transform:rotate(' + p.r + 'deg)" tabindex="0" aria-label="' + esc(a.label) + ' sticker">' + ART.sticker(a.art, { size: p.k === 'badge' ? 130 : 108, label: a.label }) + '</div>'; }).join('');
  const tray = av.length ? av.map((a) => '<button type="button" class="tray" data-a="addStk" data-arg="' + a.k + '">' + ART.sticker(a.art, { size: 64, label: a.label }) + '<span>' + esc(a.label) + '</span></button>').join('') : '<p class="mut">Pick your trip and pass your math checks to unlock stickers.</p>';
  const sel = U.selStk != null && P.stickers[U.selStk] ? '<div class="stktools"><b>Selected sticker</b>' + U.btn('ROTATE LEFT', 'rotStk', { arg: -1, cls: 'sec sm' }) + U.btn('ROTATE RIGHT', 'rotStk', { arg: 1, cls: 'sec sm' }) + U.btn('REMOVE', 'delStk', { cls: 'sec sm' }) + '</div>' : '';
  return U.header('PASSPORT', 'DECORATE YOUR PASSPORT BOOK') + '<main class="wrap"><section class="main">' +
    '<div class="pbook"><div class="pcov">' + ART.cover(c.cover, c.emblem, esc(s.name.toUpperCase()), { foil: c.foil, w: 200, h: 282 }) + '</div>' +
    '<div class="spreadw" id="spreadw"><div class="spread" id="spread"><div class="pg pgl"><div class="pgh">VISAS & STAMPS</div></div><div class="pg pgr"><div class="pgh">STICKERS</div><div class="pinfo">' + U.buddySvg(s.custom.buddy, 44) + '<div><b>' + esc(s.name) + '</b><div class="mut sm">' + (t ? esc(t.name) : 'Trip not picked yet') + '</div></div></div></div>' + stampHtml + stickerHtml + '</div></div></div>' +
    '<div class="stkbar"><label class="tog"><input type="checkbox" data-in="snap"' + (P.snap ? ' checked' : '') + '> Snap stickers into place</label>' + sel + '</div>' +
    U.card(U.kick('Sticker tray · tap to add, then drag') + '<div class="trayw">' + tray + '</div>') + '<p class="mut sm">Stamps land on the left page as you finish parts of your trip.</p></section>' +
    '<aside class="side">' + U.card(U.kick('Leather') + '<div class="czg">' + coverOpts + '</div>') + U.card(U.kick('Foil') + '<div class="czg">' + foilOpts + '</div>') + U.card(U.kick('Emblem') + embOpts) +
    U.card(U.kick('Printable book') + '<p>Fill in your folded passport book as you go: your work for each check, each gate\'s receipt and gate code, and your stamps.</p>') + '</aside></main>';
};
U.initPassport = () => {
  const sp = document.getElementById('spread'); if (!sp) return; const wr = document.getElementById('spreadw'); const fit = () => { const sc = Math.min(1, wr.clientWidth / 900); sp.style.transform = 'scale(' + sc + ')'; wr.style.height = (560 * sc) + 'px'; }; fit(); if (!U._fitBound) { U._fitBound = true; window.addEventListener('resize', () => { const w = document.getElementById('spreadw'); if (w) U.initPassportFit(); }); } U.initPassportFit = fit;
  let drag = null;
  sp.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.stk'); if (!el) { if (U.selStk != null) { U.selStk = null; U.render(); } return; }
    const i = Number(el.dataset.stk); const p = U.S.passport.stickers[i]; const r = sp.getBoundingClientRect(); const sc = 900 / r.width;
    drag = { i, el, ox: (e.clientX - r.left) * sc - p.x, oy: (e.clientY - r.top) * sc - p.y, sc, r, moved: false };
    el.setPointerCapture(e.pointerId); e.preventDefault();
  });
  sp.addEventListener('pointermove', (e) => {
    if (!drag) return; const p = U.S.passport.stickers[drag.i];
    let x = (e.clientX - drag.r.left) * drag.sc - drag.ox; let y = (e.clientY - drag.r.top) * drag.sc - drag.oy;
    x = Math.max(0, Math.min(790, x)); y = Math.max(0, Math.min(450, y));
    p.x = Math.round(x); p.y = Math.round(y); drag.moved = true; drag.el.style.left = p.x + 'px'; drag.el.style.top = p.y + 'px';
  });
  const up = () => { if (!drag) return; const p = U.S.passport.stickers[drag.i]; if (U.S.passport.snap) { p.x = Math.round(p.x / 20) * 20; p.y = Math.round(p.y / 20) * 20; } U.selStk = drag.i; drag = null; U.save(); U.render(); };
  sp.addEventListener('pointerup', up); sp.addEventListener('pointercancel', up);
  sp.addEventListener('keydown', (e) => { const el = e.target.closest('.stk'); if (!el) return; const p = U.S.passport.stickers[Number(el.dataset.stk)]; const st = U.S.passport.snap ? 20 : 6;
    if (e.key === 'ArrowLeft') p.x -= st; else if (e.key === 'ArrowRight') p.x += st; else if (e.key === 'ArrowUp') p.y -= st; else if (e.key === 'ArrowDown') p.y += st; else return; e.preventDefault(); U.selStk = Number(el.dataset.stk); U.save(); U.render(); const n = document.querySelector('[data-stk="' + U.selStk + '"]'); if (n) n.focus(); });
};

/* ---------- teacher ---------- */
const KEYH = J.hash('BOARDING-7Q3X');
// suggested grade from the manual's 100-point split (and the optional accuracy version)
U.gradeOf = (st) => {
  const p = J.plan(st.settings.days); const last = p.length - 1; let g = 0, a = 0;
  for (let i = 1; i <= 6; i++) { const c = st.checks[i]; if (c && c.done) { g += 10; a += c.tries <= 1 ? 10 : (c.tries === 2 ? 8 : 6); } }
  // day receipts: 20 points across every day but the last (5-day: the no-spending Day 1 is worth 2, Days 2–4 are 6 each)
  const rd = p.map((_, i) => i).filter((i) => i < last); const wt = st.settings.days === 5 ? [2, 6, 6, 6] : rd.map(() => 20 / rd.length); rd.forEach((d, k) => { if (st.closedDays.includes(d)) { g += wt[k]; a += wt[k]; } });
  if (st.closes[last] && st.closes[last].done) { g += 10; a += 10; } if (st.closes.pct && st.closes.pct.done) { g += 10; a += 10; }
  return { g: Math.round(g * 10) / 10, a: Math.round(a * 10) / 10 };
};
const CK_NAMES = ['', 'Price rise', 'Getting there', 'Where to stay', 'Things to do', 'One day of meals', 'Required costs'];
U.checkAnswers = (st) => { const keep = U.S; const out = {}; U.S = st; try { if (st.travel && !st.fw) U.fwInit(st); for (let i = 1; i <= 6; i++) { if (st.checks[i] && st.checks[i].done) { try { out[i] = U['cfg' + i]().answer; } catch (e) { out[i] = null; } } } } finally { U.S = keep; } return out; };
U.studentDetail = (st, flag, opt) => {
  const held = !!(opt && opt.held);
  const t = J.trip(st); const xp = J.xp(st); const stat = J.status(xp.total); const p = J.plan(st.settings.days); const last = p.length - 1; const A = U.checkAnswers(st); const o = t && st.travel ? J.opt(st) : null; const l = J.lodge(st);
  const meals = st.food && st.steps.food ? (() => { const R = J.restos(st); const n = {}; st.food.slots.forEach((v) => { const r = J.restoAt(R, v); if (r) n[r.kind] = (n[r.kind] || 0) + 1; }); return Object.keys(n).map((k) => n[k] + ' ' + J.KIND_LABEL[k].toLowerCase()).join(', '); })() : '';
  const choices = [
    ['Trip', t ? esc(t.name) : '—'], ['Fund', st.fund ? m$(st.fund) + (st.card && st.card !== 'standard' ? ' (' + st.card + ')' : '') : '—'],
    ['Getting there', o ? esc(o.mode + (o.mode === 'Fly' ? ' · ' + o.fares[st.travel.fare || 0].airline : '') + ' · ' + o.detail) + (st.fw && st.fw.booked ? ' · Fare Watch: ' + (st.fw.waits.length ? st.fw.waits.length + ' week' + (st.fw.waits.length > 1 ? 's' : '') + (st.fw.frozen ? ', froze' : ' waited') : 'booked right away') : '') : '—'],
    ['Stay', l ? esc(l.name) : '—'], ['Activities', st.steps.acts ? J.pickedActs(st).map((a) => esc(a.name) + (typeof st.acts[a.id] === 'number' ? ' (day ' + st.acts[a.id] + ')' : '')).join(', ') : '—'],
    ['Meals', meals ? esc(meals) + (st.food.snack ? ' · snacks $' + st.food.snack + '/day' : '') : '—'], ['Add-ons', st.steps.checkout ? ((st.optional.length ? J.optionalItems(st).filter((m) => st.optional.includes(m.id)).map((m) => esc(m.name.replace(' (optional)', ''))).join(', ') : 'none') + ' · souvenirs $' + (st.souv || 0) + ' each') : '—']
  ];
  const ck = [1, 2, 3, 4, 5, 6].map((i) => { const c = st.checks[i]; return '<tr><td>Check ' + i + '</td><td>' + CK_NAMES[i] + '</td><td>' + (c && c.done ? (A[i] != null ? m$(A[i]) : '✓') : '—') + '</td><td>' + (c ? (c.done ? (c.tries + 1) + ' tr' + (c.tries ? 'ies' : 'y') : c.tries + ' misses') : '—') + '</td><td class="mut">' + (c && c.wrong && c.wrong.length ? esc(c.wrong.join(' · ')) : '') + '</td></tr>'; }).join('');
  const rc = p.map((_, d) => { const c = st.closes[d]; const closed = st.closedDays.includes(d) && c && c.done; const spend = J.dayHasSpending(st, d);
    return '<tr><td>' + (d === last ? 'Final · left over' : 'Gate ' + (d + 1) + ' receipt') + '</td><td>' + (closed ? (d === last ? m$(J.balance(st)) : (spend ? m$(J.endBalance(st, d)) : 'no spending')) : '—') + '</td><td>' + (closed ? (c.tries + 1) + ' tr' + (c.tries ? 'ies' : 'y') : '—') + '</td></tr>'; }).join('') +
    '<tr><td>Final · percent</td><td>' + (st.closes.pct && st.closes.pct.done ? J.pctShow(J.pctSpent(st)) : '—') + '</td><td>' + (st.closes.pct && st.closes.pct.done ? (st.closes.pct.tries + 1) + ' tr' + (st.closes.pct.tries ? 'ies' : 'y') : '—') + '</td></tr>';
  const gr = U.gradeOf(st);
  return (flag || '') + '<div class="rows">' + choices.map((r) => '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join('') +
    '<div><span>Settings</span><b>' + (st.settings.simple ? 'simplified' : 'standard') + (st.settings.fixed ? ', $5,000' : '') + ' · class ' + esc(st.settings.cls) + '</b></div>' +
    '<div><span>XP · status</span><b>' + xp.total + ' · ' + (st.finalDone && stat ? stat.name : (stat ? stat.name + ' (in progress)' : 'none yet')) + '</b></div>' +
    '<div><span>XP breakdown</span><b>steps ' + xp.steps + '/400 · checks ' + xp.checks + '/360 · receipts ' + xp.closes + '/120 · smart choices ' + xp.smart + '/120</b></div>' +
    '<div><span>Badges</span><b>' + (st.badges.length ? st.badges.map((b) => (J.BADGES.find((x) => x.k === b) || {}).name).join(', ') : 'none yet') + '</b></div>' +
    '<div><span>Bonus question</span><b>' + (st.bonus && st.bonus.a ? esc(st.bonus.a) + ' weeks' + (st.bonus.ok ? ' ✓' : ' (not right yet)') : (st.finalDone ? 'skipped' : (held ? 'can\'t tell until the code is fixed' : 'not reached yet'))) + '</b></div>' +
    (held ? '<div class="tot"><span>Suggested grade</span><b class="red">Held until the student fixes the code with the typo</b></div></div>' : '<div class="tot"><span>Suggested grade</span><b>' + gr.g + ' / 100 · accuracy version ' + gr.a + '</b></div></div>') +
    '<table class="tgt"><thead><tr><th>Check</th><th>For</th><th>Right answer</th><th>Tries</th><th>Wrong answers</th></tr></thead><tbody>' + ck + '</tbody></table>' +
    '<table class="tgt"><thead><tr><th>Receipt</th><th>Amount</th><th>Tries</th></tr></thead><tbody>' + rc + '</tbody></table>' +
    (held && opt.raw ? '<div class="kick mt">Codes turned in</div>' + (() => { const good = (st.saveCodes || []).map((c) => String(c.str).replace(/[^A-Z0-9]/g, '')); const tk = J.codeTokens(opt.raw).raw.match(new RegExp('.{1,' + J.CODE_LEN + '}', 'g')) || []; let seen = false; return tk.map((x, i) => { const ok = good.includes(x); const first = !ok && !seen; if (!ok) seen = true; return '<div class="sm"><b>' + (i + 1) + (['st', 'nd', 'rd'][i] || 'th') + ' code:</b> <span class="pcode nowrap">' + esc(J.chunkFmt(x)) + '</span> ' + (ok ? '<span class="grn">✓ read</span>' : (first ? '<span class="red">✗ typo: check this one</span>' : '<span class="mut">not read yet (comes after the typo)</span>')) + '</div>'; }).join(''); })()
    : '<div class="kick mt">Codes turned in</div>' + U.codeList(st).map((x) => '<div class="sm"><b>' + esc(x[0]) + ':</b> <span class="pcode nowrap">' + x[1].map(J.chunkFmt).join(' · ') + '</span></div>').join('')) +
    (st.restored ? '<p class="mut sm">Wrong answers only show when you paste a student\'s long backup code. Gate codes keep tries, not the wrong answers.</p>' : '');
};
/* ---------- Trip Report Card: one printable page a student turns in ---------- */
U.report = () => {
  const st = U.S; const t = J.trip(st); if (!st.finalDone || !t) return U.home();
  const xp = J.xp(st); const stat = J.status(xp.total); const p = J.plan(st.settings.days); const last = p.length - 1; const A = U.checkAnswers(st);
  const tri = (c) => c ? (c.tries + 1) + ' tr' + (c.tries ? 'ies' : 'y') : '—';
  const ck = [1, 2, 3, 4, 5, 6].map((i) => '<tr><td>Check ' + i + '</td><td>' + CK_NAMES[i] + '</td><td>' + (A[i] != null ? m$(A[i]) : '✓') + '</td><td>' + tri(st.checks[i]) + '</td></tr>').join('');
  const rc = p.map((_, d) => d === last ? '' : '<tr><td>Gate ' + (d + 1) + '</td><td>' + (J.dayHasSpending(st, d) ? m$(J.endBalance(st, d)) : 'no spending') + '</td><td>' + (J.dayHasSpending(st, d) ? tri(st.closes[d]) : (st.closedDays.includes(d) ? 'closed' : '—')) + '</td></tr>').join('') +
    '<tr><td>Final · left over</td><td>' + m$(J.balance(st)) + '</td><td>' + tri(st.closes[last]) + '</td></tr><tr><td>Final · percent spent</td><td>' + J.pctShow(J.pctSpent(st)) + '</td><td>' + tri(st.closes.pct) + '</td></tr>' +
    '<tr><td>Bonus · weeks of saving $40</td><td>' + (st.bonus && st.bonus.ok ? esc(st.bonus.a) + ' weeks ✓' : 'skipped') + '</td><td></td></tr>';
  const codes = U.codeList(st).map((x) => '<tr><td>' + esc(x[0]) + '</td><td class="rcodes">' + x[1].map((c) => '<div>' + J.chunkFmt(c) + '</div>').join('') + '</td></tr>').join('');
  const o = J.opt(st); const l = J.lodge(st);
  return U.header('REPORT', 'TRIP REPORT CARD · TURN THIS IN') + '<main class="wrap"><section class="main" style="flex:1">' +
    '<div class="rcard"><div class="kick am">JET SET · TRIP REPORT CARD</div><h2>' + esc(st.name) + '</h2><div class="mut">Class ' + esc(st.settings.cls) + (st.settings.simple ? ' · simplified' : '') + (st.settings.fixed ? ' · $5,000 budget' : '') + '</div>' +
    '<div class="rgrid"><div><span>Trip</span><b>' + esc(t.name) + '</b></div><div><span>Travel fund</span><b>' + m$(st.fund) + '</b></div><div><span>Left over</span><b>' + m$(J.balance(st)) + '</b></div><div><span>Status</span><b>' + (stat ? stat.name : 'Finished') + ' · ' + xp.total + ' XP</b></div></div>' +
    '<p class="sm"><b>Getting there:</b> ' + esc(o.mode + (o.mode === 'Fly' ? ' · ' + o.fares[st.travel.fare || 0].airline : '') + ' · ' + o.detail) + ' &nbsp; <b>Stay:</b> ' + esc(l.name) + ' &nbsp; <b>Things to do:</b> ' + J.pickedActs(st).map((a) => esc(a.name)).join(', ') + ' &nbsp; <b>Meals + snacks:</b> ' + m$(J.foodTotal(st)) + ' &nbsp; <b>Total spent:</b> ' + m$(J.spent(st)) + '</p>' +
    '<table><thead><tr><th>Math check</th><th>For</th><th>Right answer</th><th>Tries</th></tr></thead><tbody>' + ck + '</tbody></table>' +
    '<table><thead><tr><th>Receipt</th><th>Amount</th><th>Tries</th></tr></thead><tbody>' + rc + '</tbody></table>' +
    '<p class="sm"><b>Badges:</b> ' + (st.badges.length ? st.badges.map((b) => (J.BADGES.find((x) => x.k === b) || {}).name).join(', ') : 'none') + ' &nbsp; <b>XP:</b> steps ' + xp.steps + ' · checks ' + xp.checks + ' · receipts ' + xp.closes + ' · smart choices ' + xp.smart + '</p>' +
    '<table><thead><tr><th>My codes</th><th>Teachers can paste these into the teacher page to check this card</th></tr></thead><tbody>' + codes + '</tbody></table>' +
    '<div class="noprint ctarow">' + U.btn('PRINT OR SAVE AS PDF', 'printReport', { cls: 'big' }) + U.btn('BACK TO MY TERMINAL', 'goHome', { cls: 'sec' }) + '</div><p class="noprint mut sm">To turn it in: press <b>PRINT OR SAVE AS PDF</b> and choose <b>Save as PDF</b>, or take a screenshot (Ctrl + Show windows on a Chromebook). Upload it where your teacher asks.</p></div>' +
    '</section></main>';
};
U.flagFor = (res, cls) => !cls && !res.jetset ? '' : res.jetset ? '<div class="note warn"><b>Practice class JETSET.</b> This student worked without your class link (standard settings). Their work is real.</div>'
  : (!res.classOk ? '<div class="note warn"><b>Other class.</b> These codes were made with a different class code than ' + esc(cls) + (res.st && res.st.settings && res.st.settings.cls && J.clsHash(res.st.settings.cls) === (res.st.settings.ch != null ? res.st.settings.ch : J.clsHash(res.st.settings.cls)) && res.st.settings.cls !== cls ? ' (the student\'s class reads ' + esc(res.st.settings.cls) + ')' : '') + '. Check the class code you typed, or the link the student used.</div>' : '');
// roster: one student per row from a form or spreadsheet; copes with quoted multi-line cells, labels, headers and repeats
const isCodeField = (x) => J.codeTokens(x).raw.length >= J.CODE_LEN;
const nameKey = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const tsvRows = (txt) => { const rows = []; let row = [], cell = '', q = false; const t = String(txt || '').replace(/\r/g, '');
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; continue; }
    if (c === '"' && cell === '') { q = true; continue; } if (c === '\t') { row.push(cell); cell = ''; continue; } if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; continue; } cell += c; }
  row.push(cell); rows.push(row); return rows; };
U.parseRoster = (txt, cls) => {
  const out = []; const seen = {}; let lastRow = null;
  tsvRows(txt).forEach((f0, n) => {
    let f = f0.map((x) => x.trim()).filter(Boolean); if (!f.length) return;
    if (f.length === 1 && !isCodeField(f[0]) && /,/.test(f[0])) f = f[0].split(',').map((x) => x.trim()).filter(Boolean);
    const isName = (x) => /[A-Za-z]/.test(x) && !/\d+\/\d+/.test(x) && !/@/.test(x) && !isCodeField(x) && !/^(timestamp|name|(?:day|part|gate) codes?|codes?|email|score)$/i.test(x);
    const codeF = f.filter(isCodeField); const name = f.find(isName);
    if (!codeF.length && !name) return; // header or blank line
    if (!codeF.length && name) { out.push({ name, res: { err: 'empty', sps: 0 }, line: n + 1, key: nameKey(name) }); return; }
    if (!name && lastRow && lastRow.open) { lastRow.codes += '\n' + codeF.join('\n'); lastRow.res = U.fromCodes(lastRow.codes, { name: lastRow.name, cls }); return; } // codes on the next line of the same cell
    const nm = name || '(no name) line ' + (n + 1); const codes = codeF.join('\n');
    const row = { name: nm, codes, res: U.fromCodes(codes, { name: nm, cls }), line: n + 1, key: nameKey(nm), open: !!name };
    if (seen[row.key] != null) { const old = out[seen[row.key]]; if ((row.res.sps || 0) >= (old.res.sps || 0)) { out[seen[row.key]] = row; lastRow = row; } return; }
    seen[row.key] = out.length; out.push(row); lastRow = row;
  });
  return out;
};
U.linkDesc = (f) => 'This link: class ' + (f.cls || '?') + (f.simple ? ' · simplified' : '') + (f.fixed ? ' · everyone $5,000' : '');
U.teacher = () => {
  let ok = false; try { ok = sessionStorage.getItem('jetset-t') === '1'; } catch (e) { ok = U.tOk; } ok = ok || U.tOk;
  const top = '<header class="hdr"><div class="hrow"><a href="#home" data-nav="home" class="logo">' + U.flaps('JET SET', 'sm') + '</a><nav><a class="nav on" href="#teacher">TEACHER</a><a class="nav" href="#privacy" data-nav="privacy">PRIVACY</a></nav></div></header>';
  if (!ok) return top + '<main class="wrap narrow">' + U.card('<div class="kick">Teacher page</div><p>Enter the teacher key from your teacher guide.</p><input class="inp" id="tkey" data-in="tkey" autocomplete="off" aria-label="Teacher key">' + U.btn('OPEN', 'tkey') + (U.tMsg ? '<div class="note warn">' + esc(U.tMsg) + '</div>' : '')) + '</main>';
  const f = U.tf || (U.tf = { days: 5, simple: false, fixed: false, cls: '' });
  const tr = U.tr || (U.tr = { cls: '', txt: '', rows: null, open: {}, sort: 'name' });
  const clsOk = f.cls && f.cls !== 'JETSET';
  const link = clsOk ? location.origin + location.pathname + '?k=' + J.encodeSettings(f) : '';
  let roster = '';
  if (tr.rows) {
    const rows = tr.rows.slice(); const gk = (r) => (r.res.st && !r.res.err ? U.gradeOf(r.res.st).g : -1);
    rows.sort((a, b) => tr.sort === 'grade' ? gk(b) - gk(a) : (tr.sort === 'progress' ? (b.res.sps || 0) - (a.res.sps || 0) : a.name.localeCompare(b.name)));
    
    const plural = rows.length === 1 ? '1 student' : rows.length + ' students';
    roster = rows.length ? '<div class="tform"><label>Sort <select class="inp sm" data-in="trsort"><option value="name"' + (tr.sort === 'name' ? ' selected' : '') + '>Name</option><option value="progress"' + (tr.sort === 'progress' ? ' selected' : '') + '>Progress</option><option value="grade"' + (tr.sort === 'grade' ? ' selected' : '') + '>Grade</option></select></label>' + U.btn('COPY GRADES', 'tcopy', { arg: 'gradesout', cls: 'sm' }) + '<span class="mut sm">' + plural + ' · click a name to open or close details</span></div>' +
      '<textarea id="gradesout" class="hidecopy" readonly>' + esc('Name\tGrade\tAccuracy grade\tNote\n' + rows.map((r) => { const st = r.res.st; if (!st || !r.res.sps) return r.name + '\t\t\t' + (r.res.err === 'empty' ? 'no codes turned in' : 'CHECK CODES: ' + U.codeErrText(r.res)); const g = U.gradeOf(st); const hold = !!r.res.err; return r.name + '\t' + (hold ? '' : g.g) + '\t' + (hold ? '' : g.a) + '\t' + [r.res.err ? 'CHECK CODES: ' + U.codeErrText(r.res).replace(/^Some of your trip came back\. /, '').replace(/^Your /, 'The ').replace(/\.\s*$/, '') : '', r.res.fixed && !r.res.err ? 'a look-alike letter in a code was fixed automatically' : '', r.res.jetset ? 'no class link (JETSET)' : (!r.res.classOk ? 'other class code' : ''), st.finalDone ? '' : (r.res.err ? 'rest of the trip can\'t be read until the code is fixed' : 'not finished: ' + U.progressTxt(st))].filter(Boolean).join('; '); }).join('\n')) + '</textarea>' +
      '<table class="tgt roster"><thead><tr><th>Student</th><th>Class</th><th>Trip</th><th>Days</th><th>XP · status</th><th>Left · spent</th><th>Grade</th></tr></thead><tbody>' + rows.map((r) => {
        const st = r.res.st; const k = r.key;
        if (!st || !r.res.sps) return '<tr class="bad"><td><b>' + esc(r.name) + '</b></td><td colspan="6" class="red">' + (r.res.err === 'empty' ? 'No codes turned in.' : esc(U.codeErrText(r.res)) + ' Ask the student to check it against My Terminal.') + '</td></tr>';
        const xp = J.xp(st); const ss = J.status(xp.total); const g = U.gradeOf(st);
        const cl = r.res.jetset ? '<span class="red">JETSET</span>' : (r.res.classOk ? esc(st.settings.cls) : '<span class="red">Other class</span>');
        return '<tr class="rrow' + (tr.open[k] ? ' on' : '') + '" data-a="trOpen" data-arg="' + esc(k) + '" tabindex="0" title="Click to open or close"><td><b>' + esc(r.name) + '</b>' + (r.res.fixed && !r.res.err ? '<div class="mut sm">A look-alike letter was fixed</div>' : '') + (r.res.err ? '<div class="red sm">⚠ ' + esc(U.codeErrText(r.res).replace(/^Some of your trip came back\. /, '').replace(/^Your /, 'The ').replace(/ Check it letter by letter\.$/, '')) + '</div>' : '') + '</td><td>' + cl + '</td><td>' + esc(J.trip(st) ? J.trip(st).name : '—') + '</td><td>' + U.progressTxt(st) + '</td><td>' + xp.total + (st.finalDone && ss ? ' · ' + ss.name.split(' ')[0] : '') + '</td><td>' + (st.finalDone ? m$(J.balance(st)) + ' · ' + J.pctShow(J.pctSpent(st)) : '—') + '</td><td>' + (r.res.err ? '<span class="red sm" title="Grade held until the code is fixed">check code</span>' : '<b>' + g.g + '</b> <span class="mut">(' + g.a + ')</span>') + '</td></tr>' +
          (tr.open[k] ? '<tr class="rdet"><td colspan="7">' + (r.res.err ? '<div class="note warn">' + esc(r.name) + '\'s ' + esc(U.codeErrText(r.res).replace(/^Your /, '').replace(/^Some of your trip came back\. /, '')) + ' Their trip is shown up to that code, and the grade is held.</div>' : '') + U.studentDetail(st, U.flagFor(r.res, tr.cls), { held: !!r.res.err, raw: r.codes }) + '</td></tr>' : '');
      }).join('') + '</tbody></table><p class="mut sm">Grade = the manual\'s 100-point split, from the codes. The number in parentheses is the optional accuracy version. A code with a typo shows <b>check code</b> until the student fixes it. Work shown in the passport book is still yours to judge.</p>'
      : '<div class="note warn">No gate codes found. Paste the Name and Gate codes columns: each student\'s name, then their codes.</div>';
  }
  let one = '';
  if (U.t1Busy) one = '<p class="mut">Reading…</p>';
  else if (U.t1Err) one = '<div class="note warn">' + esc(U.t1Err) + '</div>';
  else if (U.t1St) one = U.studentDetail(U.t1St.st, U.t1St.flag, U.t1St.opt);
  return top + '<main class="wrap"><section class="main">' +
    U.card(U.kick('1 · Make a class link') + '<div class="tform"><label><input type="checkbox" data-in="tf" data-key="simple"' + (f.simple ? ' checked' : '') + '> Simplified mode</label><label><input type="checkbox" data-in="tf" data-key="fixed"' + (f.fixed ? ' checked' : '') + '> Everyone gets $5,000</label><label>Class code <input class="inp" data-in="tf" data-key="cls" value="' + esc(f.cls) + '" maxlength="8" placeholder="e.g. P1"></label></div>' +
      '<div id="tlinkw"' + (clsOk ? '' : ' hidden') + '><p class="mut sm">Students who open this link get these settings, saved the moment they open it. For simplified students, use the <b>same class code</b> with Simplified mode on: they grade in the same roster, and their row says "simplified".</p><p class="sm"><b id="tlinkdesc">' + esc(U.linkDesc(f)) + '</b></p><textarea id="tlink" class="inp mono" rows="2" readonly>' + esc(link) + '</textarea>' + U.btn('COPY LINK', 'tcopy', { arg: 'tlink', cls: 'sm' }) + '</div>' +
      '<div id="tnolink" class="note warn"' + (clsOk ? ' hidden' : '') + '>Type your class code (letters and numbers, up to 8), like P1 or PERIOD2. JETSET can\'t be used: it\'s the practice class students land in without a link.</div>') +
    U.card(U.kick('2 · Grade a class') + '<p class="mut sm">Collect gate codes in a Google Form or a Canvas assignment, then copy the <b>Name</b> and <b>Gate codes</b> columns and paste them here. Codes can sit on one line or several, in any order. Each submission holds every code so far, so the newest one is enough.</p>' +
      '<div class="tform"><label>Class code <input class="inp" id="trcls" data-in="trcls" value="' + esc(tr.cls) + '" maxlength="8" placeholder="e.g. P1"></label></div><textarea class="inp mono" rows="6" id="trtxt" data-in="trtxt" placeholder="Ava M.	K7QM-3XRA-9PTB-…">' + esc(tr.txt) + '</textarea>' + U.btn('SHOW CLASS', 'trGo') + (tr.err ? '<div class="note warn">' + esc(tr.err) + '</div>' : '') + roster) +
    U.card(U.kick('3 · Look at one student') + '<p class="mut sm">Paste one student\'s gate codes (or their long backup code from My Terminal), then press SHOW.</p><textarea class="inp mono" rows="3" id="t1txt" data-in="t1txt">' + esc(U.t1Txt || '') + '</textarea><div class="tform"><label>Class code <input class="inp" id="t1cls" data-in="t1cls" value="' + esc(U.t1Cls || '') + '" maxlength="8" placeholder="e.g. P1"></label>' + U.btn('SHOW', 't1Go') + '</div>' + one) +
    '</section><aside class="side">' + U.card(U.kick('XP and status') + '<p>Steps 400 · math checks 360 · receipts 120 · smart choices 120.</p><p>Bronze 600 · Silver 750 · Gold 900 · Platinum 975.</p><p class="mut sm">Checks are worth 60 XP on the first try, 45 on the second, 30 on the third and 20 after that. A hint shows after every miss. Hints never give the final answer.</p>') +
    U.card(U.kick('Gate codes') + '<p class="mut sm">Each closed gate gives a student one code of 24 letters and numbers. The last gate gives two: a meal-plan code and a final code. Together, a student\'s codes rebuild their whole trip, on another Chromebook or here for grading. A code with a typo says which code to check.</p>') + '</aside></main>';
};
A.trGo = () => { const tr = U.tr; tr.txt = (document.getElementById('trtxt') || {}).value || tr.txt; tr.cls = ((document.getElementById('trcls') || {}).value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); tr.err = !tr.cls ? 'Type the class code for this period first (the one in its class link).' : ''; tr.rows = tr.err ? null : U.parseRoster(tr.txt, tr.cls); tr.open = {}; U.render(); };
A.trOpen = (el) => { const k = el.dataset.arg; const was = U.tr.open[k]; U.tr.open = {}; U.tr.open[k] = !was; U.render(); };
A.t1Go = async () => {
  U.t1Txt = ((document.getElementById('t1txt') || {}).value || '').trim(); U.t1Cls = ((document.getElementById('t1cls') || {}).value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  U.t1Err = ''; U.t1St = null;
  if (!U.t1Txt) { U.t1Err = 'Paste a student\'s gate codes or backup code first.'; U.render(); return; }
  if (/^JS[12]-/i.test(U.t1Txt)) {
    U.t1Busy = true; U.render(); const st = await J.restoreAsync(U.t1Txt); U.t1Busy = false;
    if (!st) U.t1Err = 'That backup code isn\'t valid. It was changed or cut off: ask the student to use COPY on My Terminal.';
    else { const ch = st.settings.ch != null ? st.settings.ch : J.clsHash(st.settings.cls); const res = { jetset: ch === J.clsHash('JETSET'), classOk: !U.t1Cls || J.clsHash(U.t1Cls) === ch }; U.t1St = { st, flag: U.flagFor(res, U.t1Cls) }; }
  } else {
    const res = U.fromCodes(U.t1Txt, { name: 'Student', cls: U.t1Cls });
    if (!res.sps) U.t1Err = U.codeErrText(res); else U.t1St = { st: res.st, opt: { held: !!res.err, raw: U.t1Txt }, flag: (res.err ? '<div class="note warn">' + esc(U.codeErrText(res).replace(/^Your /, 'The ')) + ' The trip is shown up to that code, and the grade is held.</div>' : '') + U.flagFor(res, U.t1Cls) };
  }
  U.render();
};
U.privacy = () => '<header class="hdr"><div class="hrow"><a href="#home" data-nav="home" class="logo">' + U.flaps('JET SET', 'sm') + '</a><nav><a class="nav" href="#home" data-nav="home">BACK</a></nav></div></header><main class="wrap narrow">' + U.card('<div class="kick">Privacy</div><h3>Nothing you type leaves this device.</h3><p>Jet Set has no accounts, no logins and no tracking. Your name, choices and answers are saved only in this browser. Backup codes hold your work so you can move it yourself. Nobody else can see it unless you share the code.</p><p>The site loads no fonts, ads or scripts from other websites. The company that hosts the page may keep standard security logs, like any website.</p>') + '</main>';

/* ---------- actions ---------- */
const S = () => U.S;
const after = () => { U.checkUnlocks(); U.save(); U.render(); };
A.start = () => { S().started = true; U.go('trip', 'survey'); after(); };
A.restore = async () => {
  const v = (document.getElementById('bk').value || '').trim(); const nm = (document.getElementById('nm') || {}).value || U.S.name;
  let st = null; let note = '';
  if (/^JS[12]-/i.test(v)) { st = await J.restoreAsync(v); if (!st) note = 'That backup code isn\'t valid. It may be cut off: copy the whole code and try again.'; }
  else {
    if (!String(nm).trim()) { U.linkNote = 'Type your name first, then your gate codes.'; U.openRestore = true; U.render(); return; }
    const res = U.fromCodes(v, { name: String(nm).trim().slice(0, 24), cls: U.S.settings.cls });
    if (!res.sps) note = U.codeErrText(res);
    else { st = res.st; note = res.err ? 'Some of your trip came back. ' + U.codeErrText(res) : ''; U.restoredMsg = 'Welcome back! Your trip is restored. ' + (st.finalDone ? 'It\'s all done.' : 'Pick up with ' + U.progressTxt(st) + '.'); }
  }
  if (!st) { U.linkNote = note; U.openRestore = true; U.render(); return; }
  if (U.pendingLink && st.settings.ch === U.pendingLink.ch) st.settings.cls = U.pendingLink.cls;
  U.S = st; U.S.seen = U.S.seen || {}; U.linkNote = note; U.openRestore = false; U.save(); if (U.restoredMsg) { U.toast([U.restoredMsg]); U.restoredMsg = ''; } U.go('home');
};
A.finalCode = () => { const s = S(); const last = J.plan(s.settings.days).length - 1; if (!s.closes.pct || !s.closes.pct.done) return; U.spEmit(s, last + 1); after(); };
A.skipBonus = () => A.finalCode();
A.report = () => U.go('report');
A.printReport = () => { document.body.classList.add('print-report'); try { window.print(); } catch (e) { /* printing blocked in preview */ } };
A.startOver = () => { if (!U.confirmReset) { U.confirmReset = true; U.render(); return; } const st = U.S.settings; const keep = { seed: U.S.seed, fund: U.S.fund, card: U.S.card }; J.clear(); U.S = J.newState(st); U.S.seed = keep.seed; if (keep.fund != null) { U.S.fund = keep.fund; U.S.card = keep.card; } U.confirmReset = false; U.save(); U.go('home'); };
A.cancelReset = () => { U.confirmReset = false; U.render(); };
A.copySave = async () => { const ok = await copyText('savecode'); U.saveCopied = ok; if (!ok) U.toast(['Press Ctrl+C to copy the highlighted code.'], 'warn'); U.render(); };
A.useLink = () => { const s = S(); if (!U.pendingLink) return; s.settings = U.pendingLink; U.pendingLink = null; U.linkNote = ''; U.toast(['Switched to class ' + s.settings.cls + '.']); after(); };
A.openStep = (el) => { const st = el.dataset.arg; if (!J.stepOpen(S(), st)) { U.toast(['Finish the earlier steps and close out the gate first.']); return; } U.go('trip', st); };
A.openReceipt = (el) => U.go('receipt', el.dataset.arg);
A.goHome = () => U.go('home'); A.goPassport = () => U.go('passport'); A.goDone = () => U.go('done');
A.goTrip = () => U.go('trip');
A.afterStep = () => { const s = S(); const n = J.nextStep(s); if (n && J.stepOpen(s, n)) U.go('trip', n); else U.go('receipt', J.currentDay(s)); };
A.surveyDone = () => { const s = S(); s.steps.survey = true; if (!s.custom.buddy) s.custom.buddy = 'bear'; U.go('trip', 'scratch'); after(); };
A.reveal = () => { const s = S(); if (s.scratched) return; if (s.fund == null) { const f = J.makeFund(s); s.fund = f.fund; s.card = f.card; } s.scratched = true; after(); };
A.scratchDone = () => { S().steps.scratch = true; U.go('trip', 'pick'); after(); };
A.pickAll = () => { U.pickAll = !U.pickAll; U.render(); };
A.chooseTrip = (el) => { const s = S(); if (s.steps.pick) return; s.trip = el.dataset.arg; if (!s.viewed.includes(s.trip)) s.viewed.push(s.trip); after(); };
A.pickDone = () => { const s = S(); s.steps.pick = true; const t = J.trip(s); if (J.isAbroad(t)) J.award(s, 'globe'); U.go('trip', 'travel'); after(); };
A.pickTravel = (el) => { const s = S(); if (s.steps.travel || (s.fw && (s.fw.booked || s.fw.waits.length))) return; const [opt, fare] = el.dataset.arg.split(':'); const oldK = s.travel ? s.travel.opt + ':' + s.travel.fare : null; const newK = opt + ':' + fare; if (oldK !== newK) { s.c1By = s.c1By || {}; if (oldK && s.checks[1]) s.c1By[oldK] = s.checks[1]; if (s.c1By[newK]) s.checks[1] = s.c1By[newK]; else delete s.checks[1]; delete U.nearMiss['k:1']; delete U.ansIn['k:1']; Object.keys(U.stepIn).forEach((x) => { if (x.indexOf('k:1') === 0) delete U.stepIn[x]; }); } s.travel = { opt, fare: Number(fare) }; const k = opt + ':' + fare; if (!s.smart.compared.includes(k)) s.smart.compared.push(k); after(); };
U.fwCur = (s) => { const w = s.fw.waits; if (!w.length) return J.watchBase(s); const l = w[w.length - 1]; return l.frozen ? l.paid : l.unit; };
const moveUnit = U.moveUnit = (s, u, o) => { const isGas = J.opt(s).mode === 'Drive'; const v = o.up ? u * (1 + o.pct / 100) : u * (1 - o.pct / 100); return isGas ? J.r2(v) : Math.round(v); };
const fwBadge = (s, k) => { J.award(s, k); };
const fwStart = (s) => { if (s.fw.start == null) s.fw.start = J.watchBase(s); };
A.fwBook = () => { U.fwDo(S(), 'book'); after(); };
A.fwWait = () => { U.fwDo(S(), 'wait'); after(); };
A.fwFreeze = () => { U.fwDo(S(), 'freeze'); after(); };
A.travelDone = () => { const s = S(); s.steps.travel = true; if (J.opt(s).mode === 'Drive') J.award(s, 'road'); A.afterStep(); after(); };
A.pickLodging = (el) => { S().lodging = el.dataset.arg; after(); };
A.lodgingDone = () => { S().steps.lodging = true; A.afterStep(); after(); };
A.toggleAct = (el) => { const s = S(); const id = el.dataset.arg; if (s.acts[id]) delete s.acts[id]; else s.acts[id] = true; after(); };
A.actsDone = () => { const s = S(); s.steps.acts = true; const p = J.pickedActs(s); if (p.every((a) => typeof s.acts[a.id] === 'number')) { s.smart.actsPlanned = true; J.award(s, 'planner'); } A.afterStep(); after(); };
U.copyDay = (s, from, d) => { const F = s.food; for (let m = 0; m < 3; m++) F.slots[d * 3 + m] = F.slots[from * 3 + m]; F.ok[d] = true; F.copied[d] = from + 1; F.tries[d] = 0; F.open = Math.max(F.open || 1, Math.min(7, d + 2)); if (s.checks[5] && s.checks[5].done) { s.checks[5].done = false; s.checks[5].xp = 0; } };
A.checkDay = (el) => { const s = S(); const F = s.food; const d = Number(el.dataset.arg); const v = J.parseNum(F.typed[d]); if (isNaN(v)) { U.toast(['Type a number first.'], 'warn'); return; }
  const ans = J.dayFood(s, d).sub; if (J.sameCents(v, ans)) { F.ok[d] = true; F.copied[d] = false; F.open = Math.max(F.open || 1, Math.min(7, d + 2)); U.toast(['Trip day ' + (d + 1) + ' adds up!']); } else F.tries[d] = (F.tries[d] || 0) + 1; after(); };
A.foodDone = () => { const s = S(); s.steps.food = true; if (U.tiersUsed(s)) { s.smart.allTiers = true; J.award(s, 'foodie'); } U.spEmit(s, J.plan(s.settings.days).length - 1); U.toast(['Meal plan locked in. Copy your meal-plan code from the top of this screen into your passport book.']); A.afterStep(); after(); };
A.checkoutDone = () => { S().steps.checkout = true; U.go('receipt', J.plan(S().settings.days).length - 1); after(); };
A.redo = (el) => { const s = S(); const id = { lodging: 3, acts: 4, food: 5 }[el.dataset.arg]; if (s.checks[id]) { s.checks[id].done = false; s.checks[id].xp = 0; } after(); };
A.closeNoSpend = (el) => { const s = S(); const d = Number(el.dataset.arg); s.closes[d] = { done: true, xp: 0, tries: 0 }; if (!s.closedDays.includes(d)) s.closedDays.push(d); U.spEmit(s, d); after(); };
A.showBackup = async () => { U.showBk = !U.showBk; U.bkCopied = false; U.bkText = ''; U.render(); if (!U.showBk) return; U.bkText = await J.backupAsync(S()); U.render(); const el = document.getElementById('bkout'); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.select(); } };
const copyText = async (id) => { const el = document.getElementById(id); if (!el) return false; try { await navigator.clipboard.writeText(el.value); return true; } catch (e) { el.select(); try { return document.execCommand('copy'); } catch (e2) { return false; } } };
A.copyBk = async () => { const ok = await copyText('bkout'); U.bkCopied = ok; if (!ok) U.toast(['Press Ctrl+C to copy the highlighted code.']); U.render(); };
A.tcopy = async (el) => { const ok = await copyText(el.dataset.arg); const b = el; b.textContent = ok ? 'COPIED ✓' : 'SELECTED: PRESS CTRL+C'; setTimeout(() => { b.textContent = el.dataset.lab || 'COPY'; }, 2500); };
A.pickRegion = (el) => { U.pickRegion = el.dataset.arg; U.render(); };
A.custom = (el) => { const [g, k] = el.dataset.arg.split(':'); S().custom[g] = k; after(); };
A.exRegion = (el) => { U.exf.region = el.dataset.arg; U.render(); };
A.exOpen = (el) => { const s = S(); const id = el.dataset.arg; if (!s.viewed.includes(id)) s.viewed.push(id); if (s.viewed.length >= 10) J.award(s, 'explorer'); U.sub = id; history.replaceState(null, '', '#explore/' + id); after(); const a = document.querySelector('.side .card'); if (a) { const r = a.getBoundingClientRect(); if (r.top > window.innerHeight - 80 || r.bottom < 0) a.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
const STK_SPOTS = [[480, 110], [640, 110], [480, 250], [640, 250], [480, 390], [640, 390], [560, 180], [560, 320], [760, 180], [760, 320], [760, 60], [760, 420]];
A.addStk = (el) => { const s = S(); const used = s.passport.stickers; const free = STK_SPOTS.find((p) => !used.some((u) => Math.abs(u.x - p[0]) < 90 && Math.abs(u.y - p[1]) < 90)) || [470 + Math.round(Math.random() * 280), 110 + Math.round(Math.random() * 300)];
  used.push({ k: el.dataset.arg, x: free[0], y: free[1], r: [-8, 6, -4, 9, -6, 4][used.length % 6] }); U.selStk = used.length - 1; after(); };
A.rotStk = (el) => { const s = S(); const p = s.passport.stickers[U.selStk]; if (!p) return; p.r = (p.r + Number(el.dataset.arg) * (s.passport.snap ? 15 : 5) + 360) % 360; after(); };
A.delStk = () => { const s = S(); s.passport.stickers.splice(U.selStk, 1); U.selStk = null; after(); };
A.print = () => { try { window.print(); } catch (e) { /* printing blocked in preview */ } };
A.bonus = () => { const s = S(); const raw = U.ansIn.bonus != null ? U.ansIn.bonus : ((s.bonus && s.bonus.a) || ''); const v = J.parseNum(raw); const ans = Math.round(J.balance(s) / 40 * 10) / 10;
  if (isNaN(v)) { U.toast(['Type a number first.'], 'warn'); return; }
  const ok = J.sameTenth(v, ans); s.bonus = { a: String(raw).trim(), ok, msg: ok ? '' : 'Not quite. Divide your left over by $40, then round to the tenth.' }; U.ansIn.bonus = null; after(); };
A.tkey = () => { const v = (document.getElementById('tkey').value || '').trim().toUpperCase(); if (J.hash(v) === KEYH) { U.tOk = true; try { sessionStorage.setItem('jetset-t', '1'); } catch (e) { /* ignore */ } U.tMsg = ''; } else U.tMsg = 'That key isn\'t right.'; U.render(); };

/* grading */
A.check = (el) => {
  const s = S(); const key = el.dataset.arg; const raw = U.ansIn[key]; const v = J.parseNum(raw);
  if (isNaN(v)) { U.toast(['Type a number first.'], 'warn'); return; }
  const miss = (st, ans, pct) => { st.tries++; st.wrong = (st.wrong || []).concat([String(raw).trim()]).slice(-3); const dv = Math.abs(v - ans); U.nearMiss[key] = dv > 0 && (dv <= (pct ? 0.1 : 0.05) + 1e-9 || (Number.isInteger(v) && dv < 1) || Math.abs(Math.round(ans) - v) < 1e-9); };
  if (key[0] === 'k') {
    const id = Number(key.slice(2)); const cfg = U['cfg' + id](); const st = s.checks[id] || (s.checks[id] = { tries: 0 });
    if (J.sameCents(v, cfg.answer)) { st.done = true; st.xp = J.checkXp(st.tries);
      const first = [1, 2, 3, 4, 5, 6].filter((i) => s.checks[i] && s.checks[i].done && s.checks[i].tries === 0).length; if (first >= 3) J.award(s, 'first3'); if (first === 6) J.award(s, 'perfect');
      U.toast(['Correct! +' + st.xp + ' XP']); } else miss(st, cfg.answer);
  } else {
    const k = key.slice(2); const p = J.plan(s.settings.days); const lastD = p.length - 1;
    const isPct = k === 'pct'; const d = isPct ? lastD : Number(k); const final = d === lastD;
    const ans = isPct ? J.pctSpent(s) : (final ? J.balance(s) : J.endBalance(s, d));
    const st = s.closes[k] || (s.closes[k] = { tries: 0 });
    if (isPct ? J.sameTenth(v, ans) : J.sameCents(v, ans)) {
      st.done = true; st.xp = Math.round(J.closeXp(s, st.tries) * (final ? 0.5 : 1));
      if (!final && !s.closedDays.includes(d)) { s.closedDays.push(d); U.spEmit(s, d); }
      if (isPct) { if (!s.closedDays.includes(lastD)) s.closedDays.push(lastD); s.finalDone = true; if (J.balance(s) > 0) J.award(s, 'saver'); if (J.closeoutDays(s).every((i) => s.closes[i] && s.closes[i].tries === 0) && s.closes.pct.tries === 0) J.award(s, 'closer'); }
      U.toast(['Correct! +' + st.xp + ' XP']);
    } else miss(st, ans, isPct);
  }
  U.ansIn[key] = v === v ? raw : '';
  after();
};

/* ---------- toasts + unlock tracking ---------- */
U.toast = (lines, kind) => { const l = lines.slice(); if (kind === 'warn') l.warn = true; U.toasts.push(l); U.render(); };
U.toastTimer = () => { const keep = U.toasts.some((t) => t.some((l) => /^(Badge|Unlocked|.* status reached)/.test(l))); if (U.toasts.length && !U._tt && !keep) U._tt = setTimeout(() => { U._tt = null; U.toasts = []; const t = document.querySelector('.toast'); if (t) t.remove(); }, 9000); };
U.checkUnlocks = () => {
  const s = U.S; s.seen = s.seen || {}; const lines = [];
  J.UNLOCKS.forEach((u) => { if (!s.seen[u.k] && J.unlocked(s, u.k)) { s.seen[u.k] = 1; lines.push('Unlocked: ' + u.t); } });
  const st = J.status(J.xp(s).total); if (st && s.seen.st !== st.k) { s.seen.st = st.k; lines.push(st.name + ' status reached'); }
  s.badges.forEach((b) => { if (!s.seen['b-' + b]) { s.seen['b-' + b] = 1; const B = J.BADGES.find((x) => x.k === b); lines.push('Badge: ' + B.name); } });
  if (lines.length) U.toasts.push(lines);
};
U.toastHtml = () => {
  if (!U.toasts.length) return '';
  // newest news first, short enough that it never covers a code for long
  if (U.toasts.length > 2) U.toasts = U.toasts.slice(-2);
  const flat = [].concat(...U.toasts.slice().reverse()); const all = flat.length > 5 ? flat.slice(0, 4).concat(['…and ' + (flat.length - 4) + ' more on My Terminal']) : flat;
  const warn = U.toasts.some((t) => t.warn);
  return '<div class="toast' + (warn ? ' warn' : '') + '" role="status"><b>' + (warn ? 'Heads up' : 'Nice work') + '</b><ul>' + all.map((l) => '<li>' + esc(l) + '</li>').join('') + '</ul>' + U.btn('DISMISS', 'dismiss', { cls: 'sec sm' }) + '</div>';
};
A.dismiss = () => { U.toasts = []; U.render(); };

/* ---------- render ---------- */
U.render = () => {
  const s = U.S; const app = document.getElementById('app'); let html; J.aboutSeed = s.seed;
  document.body.className = 'bg-' + (s.custom.bg || 'board') + (U.view === 'report' && s.started ? ' print-report' : '') + (U.view === 'done' && s.finalDone ? ' print-pass' : '');
  document.body.style.setProperty('--acc', U.letterColor());
  if (U.view === 'teacher') html = U.teacher();
  else if (U.view === 'privacy') html = U.privacy();
  else if (!s.started) html = U.welcome();
  else if (U.view === 'explore') html = U.explore();
  else if (U.view === 'passport') html = U.passport();
  else if (U.view === 'receipt') html = U.receipt();
  else if (U.view === 'done') html = s.finalDone ? U.done() : U.home();
  else if (U.view === 'report') html = U.report();
  else if (U.view === 'trip') {
    let st = U.sub; if (!st || !J.stepOpen(s, st)) { st = J.nextStep(s); if (!st || !J.stepOpen(s, st)) { U.view = 'receipt'; U.sub = J.currentDay(s); return U.render(); } U.sub = st; }
    html = { survey: U.survey, scratch: U.scratch, pick: U.pick, travel: U.travel, lodging: U.lodging, acts: U.acts, food: U.food, checkout: U.checkout }[st]();
  } else html = U.home();
  const focus = document.activeElement && document.activeElement.dataset ? { k: document.activeElement.dataset.key || document.activeElement.dataset.in, id: document.activeElement.id, pos: document.activeElement.selectionStart } : null;
  app.innerHTML = html + U.toastHtml(); U.toastTimer();
  if (focus && (focus.id || focus.k)) { const el = focus.id ? document.getElementById(focus.id) : document.querySelector('[data-key="' + focus.k + '"],[data-in="' + focus.k + '"]'); if (el && el.tagName === 'INPUT' && el.type !== 'radio' && el.type !== 'checkbox') { el.focus(); try { el.setSelectionRange(focus.pos, focus.pos); } catch (e) { /* ignore */ } } }
  U.initScratch(); U.initPassport();
};

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  const nav = e.target.closest('[data-nav]'); if (nav) { e.preventDefault(); U.go(nav.dataset.nav); return; }
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  if (el.tagName === 'A') e.preventDefault();
  const f = A[el.dataset.a]; if (f) f(el);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { const t = e.target; if (t.dataset && t.dataset.in === 'daytot') { const b = t.parentElement.querySelector('[data-a="checkDay"]'); if (b) b.click(); } else if (t.dataset && t.dataset.in === 'ans') { const b = t.parentElement.querySelector('[data-a="check"]'); if (b) b.click(); } else if (t.tagName === 'TR' && t.dataset.a) t.click(); }
});
const onIn = (e) => {
  const el = e.target; const k = el.dataset && el.dataset.in; if (!k) return; const s = U.S;
  if (k === 'name') { s.name = el.value.slice(0, 24); U.save(); const b = document.querySelector('[data-a="start"]'); if (b) b.disabled = !s.name.trim(); return; }
  if (k === 'ans') { U.ansIn[el.dataset.key] = el.value; return; }
  if (k === 'stepin') { U.stepIn[el.dataset.key] = el.value; const a = U.stepAns[el.dataset.key]; const mk = el.parentElement && el.parentElement.querySelector('.smk'); if (mk && a != null) { const v = J.parseNum(el.value); const ok = el.value !== '' && J.sameStep(v, a); mk.className = 'smk ' + (ok ? 'ok' : (e.type === 'change' && el.value !== '' ? 'red' : 'mut')); mk.textContent = ok ? '✓' : (e.type === 'change' && el.value !== '' ? '✗' : ''); } return; }
  if (k === 'bonus') { U.ansIn.bonus = el.value; return; }
  if (k === 'daytot') { s.food.typed[el.dataset.key] = el.value; U.save(); return; }
  if (k === 'exq') { U.exf.q = el.value; U.render(); return; }
  if (k === 'exsort') { U.exf.sort = el.value; U.render(); return; }
  if (k === 'survey') { s.survey[el.name] = el.value; }
  else if (k === 'actday') { s.acts[el.dataset.key] = el.value ? Number(el.value) : true; }
  else if (k === 'copyfrom') { if (el.value === '') return; U.copyDay(s, Number(el.value), Number(el.dataset.day)); }
  else if (k === 'fillrest') { if (el.value === '') return; const from = Number(el.value); for (let d = 0; d < 7; d++) if (!J.foodDayOk(s, d)) U.copyDay(s, from, d); s.food.open = 7; }
  else if (k === 'souv') { s.souv = Number(el.value); }
  else if (k === 'meal') { const i = Number(el.dataset.key); const d = Math.floor(i / 3); s.food.slots[i] = el.value; s.food.ok[d] = false; s.food.copied[d] = false; s.food.tries[d] = 0; if (s.checks[5] && s.checks[5].done) { s.checks[5].done = false; s.checks[5].xp = 0; } }
  else if (k === 'snack') { s.food.snack = Number(el.value); }
  else if (k === 'optional') { const id = el.value; if (el.checked) { if (!s.optional.includes(id)) s.optional.push(id); } else s.optional = s.optional.filter((x) => x !== id); }
  else if (k === 'anim') { s.custom.anim = el.checked; }
  else if (k === 'snap') { s.passport.snap = el.checked; }
  else if (k === 'tkey') return;
  else if (k === 'tf') {
    const key = el.dataset.key; const old = U.tf.cls; U.tf[key] = el.type === 'checkbox' ? el.checked : (key === 'days' ? Number(el.value) : el.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8));
    // keep the grading class codes in step with the link, and update the link in place (no redraw, so the next click lands)
    const ok = U.tf.cls && U.tf.cls !== 'JETSET'; const w = document.getElementById('tlinkw'); const n = document.getElementById('tnolink'); const tl = document.getElementById('tlink');
    if (w) w.hidden = !ok; if (n) n.hidden = ok; if (tl && ok) tl.value = location.origin + location.pathname + '?k=' + J.encodeSettings(U.tf);
    const ds = document.getElementById('tlinkdesc'); if (ds) ds.textContent = U.linkDesc(U.tf);
    return;
  }
  else if (k === 'trsort') { U.tr.sort = el.value; U.render(); return; }
  else if (k === 'trtxt') { U.tr.txt = el.value; return; }
  else if (k === 'trcls') { U.tr.cls = el.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); return; }
  else if (k === 't1txt') { U.t1Txt = el.value; return; }
  else if (k === 't1cls') { U.t1Cls = el.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); return; }

  else return;
  U.checkUnlocks(); U.save(); U.render();
};
document.addEventListener('change', onIn);
document.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.in; if (['name', 'ans', 'stepin', 'bonus', 'daytot', 'exq', 'tf', 'trtxt', 'trcls', 't1txt', 't1cls'].includes(k)) onIn(e); });

/* ---------- boot ---------- */
U.boot = () => {
  const q = new URLSearchParams(location.search); const k = q.get('k'); let linkSet = null;
  if (k) { linkSet = J.decodeSettings(k); if (!linkSet) U.linkNote = 'This class link was changed or is incomplete, so the standard settings are on. Ask your teacher for the class link.'; }
  let s = J.load(); let fresh = false;
  if (!s) { s = J.newState(linkSet || J.defaultSettings()); fresh = true; }
  else if (linkSet && !s.started) s.settings = linkSet;
  if (s.settings) s.settings.days = 5;
  else if (linkSet && s.started && J.encodeSettings(linkSet) !== J.encodeSettings(s.settings)) {
    // a trip is already going on this Chromebook under other settings
    if (!s.steps.scratch && !s.closedDays.length) { U.pendingLink = linkSet; U.linkNote = ''; }
    else U.linkNote = 'This Chromebook already has a trip going in class ' + s.settings.cls + '. Keep going here. Your teacher can still check your work.';
  }
  // gate codes carry a 16-bit trip number; older saves get one now (only before anything is closed)
  if (s.seed > 65535 && !s.closedDays.length) { s.seed &= 0xFFFF; if (s.fw && !s.fw.booked && !s.fw.waits.length) s.fw = null; }
  if (s.settings && s.settings.ch == null) s.settings.ch = J.clsHash(s.settings.cls);
  s.saveCodes = s.saveCodes || [];
  U.S = s;
  // save right away, so a class link is never lost on reload
  if (fresh || linkSet) U.save();
  const hasHash = !!location.hash && location.hash.length > 1;
  const h = (location.hash || '#home').slice(1).split('/');
  U.view = h[0] || 'home'; U.sub = h[1] != null ? h[1] : null;
  if (!['home', 'explore', 'trip', 'passport', 'receipt', 'done', 'report', 'teacher', 'privacy'].includes(U.view)) U.view = 'home';
  // reopening the plain link picks up at the step you were on
  const lastD = J.plan(s.settings.days).length - 1;
  if (!hasHash && s.started && s.finalDone && !U.codesFor(s, lastD + 1).length) { U.view = 'receipt'; U.sub = lastD; }
  else if (!hasHash && s.started && !s.finalDone) { const n = J.nextStep(s); if (n && J.stepOpen(s, n)) { U.view = 'trip'; U.sub = n; } else { U.view = 'receipt'; U.sub = J.currentDay(s); } }
  U.render();
};
window.addEventListener('hashchange', () => { const h = location.hash.slice(1).split('/'); if (h[0] && (h[0] !== U.view || (h[1] || null) !== U.sub)) { U.view = h[0]; U.sub = h[1] || null; U.render(); } });
U.boot();
})();

/* Jet Set gate codes: one short code per closed gate. Together they rebuild a student's trip. */
(function () {
'use strict';
const J = window.JS; const U = window.UI;
const CARDS = ['standard', 'bonus', 'jackpot', 'fixed'];
const SNACK = [0, 5, 10, 15]; const SOUV = [0, 25, 50, 100];
const nb = (n) => (n <= 1 ? 0 : Math.ceil(Math.log2(n)));
const tri = (s, id) => Math.min(7, (s.checks[id] && s.checks[id].tries) || 0);
const ctri = (s, k) => Math.min(7, (s.closes[k] && s.closes[k].tries) || 0);
const elig = (R, m) => R.filter((r) => r.meals.includes(m));
const setBits = (st) => ({ 2: 0, 3: 1, 5: 2 }[st.days] | (st.simple ? 4 : 0) | (st.fixed ? 8 : 0));

/* ---------- Fare Watch moves without touching the screen (shared with the live buttons) ---------- */
const fwStart = (s) => { if (s.fw.start == null) s.fw.start = J.watchBase(s); };
U.fwDo = (s, what) => {
  fwStart(s); const fw = s.fw;
  if (what === 'book') { fw.final = U.fwCur(s); fw.booked = true; if (!fw.waits.length) J.award(s, 'early'); return; }
  const o = fw.outcomes[fw.waits.length]; const cur = U.fwCur(s); const u = U.moveUnit(s, cur, o);
  if (what === 'wait') { fw.waits.push({ up: o.up, pct: o.pct, unit: u }); if (!o.up) J.award(s, 'lucky'); return; }
  const paid = Math.min(cur, u); fw.waits.push({ up: o.up, pct: o.pct, unit: u, frozen: true, paid }); fw.frozen = true; fw.booked = true; fw.final = paid; J.award(s, o.up ? 'freeze' : 'lucky');
};

/* ---------- writers: what each step locks in ---------- */
const W = {
  survey() {},
  scratch(s, w) { w.w(Math.max(0, CARDS.indexOf(s.card)), 2); w.w(Math.round((s.fund - 5000) / 50), 9); },
  pick(s, w) { w.w(J.TRIPS.findIndex((t) => t.id === s.trip), 6); w.w(s.badges.includes('explorer') ? 1 : 0, 1); },
  travel(s, w) { const t = J.trip(s); w.w(t.travel.findIndex((o) => o.id === s.travel.opt), 2); w.w(s.travel.fare || 0, 2); w.w(s.fw.waits.filter((x) => !x.frozen).length, 2); w.w(s.fw.frozen ? 1 : 0, 1); w.w(s.smart.compared.length >= 2 ? 1 : 0, 1); w.w(tri(s, 1), 3); w.w(tri(s, 2), 3); },
  lodging(s, w) { const t = J.trip(s); w.w(t.lodging.findIndex((l) => l.id === s.lodging), 3); w.w(tri(s, 3), 3); },
  acts(s, w) { const t = J.trip(s); t.acts.forEach((a) => w.w(s.acts[a.id] ? 1 : 0, 1)); t.acts.forEach((a) => { if (s.acts[a.id]) w.w(typeof s.acts[a.id] === 'number' ? s.acts[a.id] : 0, 3); }); w.w(tri(s, 4), 3); },
  food(s, w) {
    const R = J.restos(s); const F = s.food;
    for (let d = 0; d < 7; d++) {
      let same = -1; for (let e = 0; e < d; e++) if ([0, 1, 2].every((m) => String(F.slots[e * 3 + m]) === String(F.slots[d * 3 + m]))) { same = e; break; }
      if (same >= 0) { w.w(1, 1); w.w(same, 3); } else { w.w(0, 1); for (let m = 0; m < 3; m++) { const E = elig(R, m); w.w(Math.max(0, E.findIndex((r) => r.i === Number(F.slots[d * 3 + m]))), nb(E.length)); } }
    }
    w.w(Math.max(0, SNACK.indexOf(F.snack || 0)), 2); w.w(tri(s, 5), 3);
  },
  checkout(s, w) { J.optionalItems(s).forEach((m) => w.w(s.optional.includes(m.id) ? 1 : 0, 1)); w.w(Math.max(0, SOUV.indexOf(s.souv || 0)), 2); w.w(tri(s, 6), 3); }
};
const done = (s, id, tries) => { s.checks[id] = { tries, done: true, xp: J.checkXp(tries) }; };

/* ---------- readers: the same, in reverse ---------- */
const R = {
  survey(s) { s.steps.survey = true; if (!s.custom.buddy) s.custom.buddy = 'bear'; },
  scratch(s, r) { s.card = CARDS[r.r(2)]; s.fund = 5000 + r.r(9) * 50; s.scratched = true; s.steps.scratch = true; },
  pick(s, r) { const i = r.r(6); const t = J.TRIPS[i]; if (!t) throw new Error('trip'); s.trip = t.id; s.viewed = [t.id]; if (r.r(1)) J.award(s, 'explorer'); s.steps.pick = true; if (J.isAbroad(t)) J.award(s, 'globe'); },
  travel(s, r) {
    const t = J.trip(s); const o = t.travel[r.r(2)]; const fare = r.r(2); if (!o) throw new Error('travel');
    s.travel = { opt: o.id, fare }; U.fwInit(s); const n = r.r(2); const fz = r.r(1);
    s.smart.compared = r.r(1) ? [o.id + ':' + fare, 'x:x'] : [o.id + ':' + fare];
    for (let i = 0; i < n; i++) U.fwDo(s, 'wait'); U.fwDo(s, fz ? 'freeze' : 'book');
    done(s, 1, r.r(3)); done(s, 2, r.r(3)); s.steps.travel = true; if (o.mode === 'Drive') J.award(s, 'road');
  },
  lodging(s, r) { const t = J.trip(s); const l = t.lodging[r.r(3)]; if (!l) throw new Error('lodging'); s.lodging = l.id; done(s, 3, r.r(3)); s.steps.lodging = true; },
  acts(s, r) {
    const t = J.trip(s); const on = t.acts.map(() => r.r(1)); s.acts = {};
    t.acts.forEach((a, i) => { if (on[i]) { const d = r.r(3); s.acts[a.id] = d || true; } });
    done(s, 4, r.r(3)); s.steps.acts = true;
    const p = J.pickedActs(s); if (p.length && p.every((a) => typeof s.acts[a.id] === 'number')) { s.smart.actsPlanned = true; J.award(s, 'planner'); }
  },
  food(s, r) {
    s.food = { slots: new Array(21).fill(''), snack: 0, ok: {}, typed: {}, tries: {}, copied: {}, open: 7 };
    const Rs = J.restos(s); const F = s.food;
    for (let d = 0; d < 7; d++) {
      if (r.r(1)) { const e = r.r(3); for (let m = 0; m < 3; m++) F.slots[d * 3 + m] = F.slots[e * 3 + m]; F.copied[d] = e + 1; }
      else for (let m = 0; m < 3; m++) { const E = elig(Rs, m); const x = E[r.r(nb(E.length))]; if (!x) throw new Error('meal'); F.slots[d * 3 + m] = String(x.i); }
      F.ok[d] = true;
    }
    F.snack = SNACK[r.r(2)]; done(s, 5, r.r(3)); s.steps.food = true;
    if (U.tiersUsed(s)) { s.smart.allTiers = true; J.award(s, 'foodie'); }
  },
  checkout(s, r) { s.optional = J.optionalItems(s).filter(() => r.r(1)).map((m) => m.id); s.souv = SOUV[r.r(2)]; done(s, 6, r.r(3)); s.steps.checkout = true; }
};

/* ---------- save points: one per day, and the last day has two (meal plan, then final) ---------- */
// sp < last: day sp · sp === last: last day through the food plan · sp === last + 1: the rest of the trip
U.spSteps = (days, sp) => { const p = J.plan(days); const last = p.length - 1; if (sp < last) return p[sp]; const L = p[last]; const f = L.indexOf('food'); return sp === last ? L.slice(0, f + 1) : L.slice(f + 1); };
U.spCount = (days) => J.plan(days).length + 1;
U.spLabel = (days, sp) => { const last = J.plan(days).length - 1; return sp < last ? 'Gate ' + (sp + 1) + ' code' : (sp === last ? 'Gate ' + (last + 1) + ' meal-plan code' : 'Final code'); };
U.spBits = (s, sp) => {
  const w = J.bitW(); const p = J.plan(s.settings.days); const last = p.length - 1;
  if (sp === 0) { w.w(s.seed & 0xFFFF, 16); w.w(s.settings.ch != null ? s.settings.ch : J.clsHash(s.settings.cls), 10); w.w(setBits(s.settings), 4); }
  U.spSteps(s.settings.days, sp).forEach((st) => W[st](s, w));
  if (sp < last && J.dayHasSpending(s, sp)) w.w(ctri(s, sp), 3);
  if (sp === last + 1) { w.w(ctri(s, last), 3); w.w(ctri(s, 'pct'), 3); w.w(s.bonus && s.bonus.ok ? 1 : 0, 1); }
  return w.b;
};
// add this save point's code(s) to the student's list (a rare very full day spills into a second code)
U.spEmit = (s, sp) => {
  s.saveCodes = s.saveCodes || [];
  if (s.saveCodes.some((c) => c.sp === sp)) return;
  const bits = U.spBits(s, sp); const ch = s.settings.ch != null ? s.settings.ch : J.clsHash(s.settings.cls); const ctx = J.chunkCtx(s.seed & 0xFFFF, ch);
  for (let k = 0; k * J.CODE_BITS < Math.max(1, bits.length); k++) {
    const idx = s.saveCodes.length; const more = (k + 1) * J.CODE_BITS < bits.length;
    s.saveCodes.push({ sp, str: J.codeMake(idx, more, bits.slice(k * J.CODE_BITS, (k + 1) * J.CODE_BITS), idx === 0 ? 'J' : ctx) });
  }
};
U.codesFor = (s, sp) => (s.saveCodes || []).filter((c) => c.sp === sp).map((c) => c.str);
U.saveCode = (s) => (s.saveCodes || []).map((c) => c.str);
U.codeHtml = (s, sp, big) => U.codesFor(s, sp).map((c) => '<div class="' + (big ? 'savebox' : 'dcode') + ' pcode nowrap">' + J.chunkFmt(c) + '</div>').join('');
U.codeList = (s) => { const n = U.spCount(s.settings.days); const out = []; for (let sp = 0; sp < n; sp++) { const c = U.codesFor(s, sp); if (c.length) out.push([U.spLabel(s.settings.days, sp), c]); } return out; };
U.saveCodeTxt = (s) => U.saveCode(s).map(J.chunkFmt).join('\n');

/* ---------- rebuild a student from their codes ---------- */
// opts: {name, cls} -> {st, sps, err, errCode, fixed, classOk, jetset}
U.fromCodes = (txt, opts) => {
  const o = opts || {}; const pr = J.codeParse(txt);
  if (!pr.codes.length) return { err: pr.err || 'empty', errCode: pr.errCode || 0, sps: 0 };
  // group codes into save points
  const groups = []; let cur = [];
  pr.codes.forEach((c) => { cur.push(c); if (!c.more) { groups.push(cur); cur = []; } });
  const r0bits = groups.length ? [].concat(...groups[0].map((c) => c.bits)) : [];
  const r0 = J.bitR(r0bits); const seed = r0.r(16); const ch = r0.r(10); const sb = r0.r(4);
  if ((sb & 3) === 3) return { err: 'sum', errCode: 0, sps: 0 };
  const known = [o.cls, 'JETSET'].filter(Boolean).find((c) => J.clsHash(c) === ch);
  const settings = { days: 5, simple: !!(sb & 4), fixed: !!(sb & 8), ch, cls: known ? String(known).toUpperCase() : (o.cls ? 'another class' : 'not checked') };
  const st = J.newState(settings); st.seed = seed; st.started = true; st.name = o.name || 'Traveler'; st.saveCodes = []; st.restored = true;
  const p = J.plan(settings.days); const last = p.length - 1; const keep = U.S; let done = 0; let err = pr.err || ''; let errCode = pr.errCode;
  if (cur.length && !err) { err = 'missing'; errCode = pr.codes.length; }
  U.S = st;
  try {
    for (let sp = 0; sp < groups.length && sp <= last + 1; sp++) {
      const r = sp === 0 ? r0 : J.bitR([].concat(...groups[sp].map((c) => c.bits)));
      U.spSteps(settings.days, sp).forEach((step) => R[step](st, r));
      if (sp < last) {
        if (J.dayHasSpending(st, sp)) { const tries = r.r(3); st.closes[sp] = { done: true, tries, xp: J.closeXp(st, tries) }; }
        else st.closes[sp] = { done: true, xp: 0, tries: 0 };
        if (!st.closedDays.includes(sp)) st.closedDays.push(sp);
      }
      if (sp === last + 1) {
        const lt = r.r(3); st.closes[last] = { done: true, tries: lt, xp: Math.round(J.closeXp(st, lt) * 0.5) };
        const pt = r.r(3); st.closes.pct = { done: true, tries: pt, xp: Math.round(J.closeXp(st, pt) * 0.5) };
        if (r.r(1)) st.bonus = { a: (Math.round(J.balance(st) / 40 * 10) / 10).toFixed(1), ok: true };
        if (!st.closedDays.includes(last)) st.closedDays.push(last); st.finalDone = true;
        if (J.balance(st) > 0) J.award(st, 'saver');
        if (J.closeoutDays(st).every((i) => st.closes[i] && st.closes[i].tries === 0) && pt === 0) J.award(st, 'closer');
      }
      groups[sp].forEach((c) => st.saveCodes.push({ sp, str: c.str }));
      done = sp + 1;
    }
  } catch (e) { if (!err) { err = 'sum'; errCode = st.saveCodes.length; } } finally { U.S = keep; }
  const first = [1, 2, 3, 4, 5, 6].filter((i) => st.checks[i] && st.checks[i].done && st.checks[i].tries === 0).length;
  if (first >= 3) J.award(st, 'first3'); if (first === 6) J.award(st, 'perfect');
  st.seen = {}; J.UNLOCKS.forEach((u) => { if (J.unlocked(st, u.k)) st.seen[u.k] = 1; }); st.badges.forEach((b) => { st.seen['b-' + b] = 1; });
  st.seen.lvl = J.level(J.xp(st).total); const ss = J.status(J.xp(st).total); if (ss) st.seen.st = ss.k;
  return { st, sps: done, err: done ? err : (err || 'sum'), errCode, fixed: pr.codes.some((c) => c.fixed), classOk: !!known && known !== 'JETSET' && J.clsHash(o.cls || '') === ch, jetset: ch === J.clsHash('JETSET') };
};
U.progressTxt = (st) => st.finalDone ? 'Finished' : 'Gate ' + (st.closedDays.length + 1) + ' of ' + J.plan(st.settings.days).length;
U.codeErrText = (res) => {
  if (!res.err) return '';
  const n = (res.errCode || 0) + 1; const nth = n === 1 ? '1st' : (n === 2 ? '2nd' : (n === 3 ? '3rd' : n + 'th'));
  return { empty: 'Type or paste your codes first.', chars: 'Codes never use the letters I or O or the numbers 0 or 1. Check those letters.', short: 'Your ' + nth + ' code looks cut off. Every code has 24 letters and numbers (6 groups of 4).', sum: 'Your ' + nth + ' code has a typo. Check it letter by letter.', missing: 'Your ' + nth + ' code is missing. Type every code, in order.', dup: 'The same code is in there twice.' }[res.err] || 'That code didn\'t work.';
};
})();

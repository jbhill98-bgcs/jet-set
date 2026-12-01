/* Jet Set UI part 2: math checks, booking steps, receipts, final */
(function () {
'use strict';
const J = window.JS; const U = window.UI; const esc = J.esc; const m$ = J.money;

/* ---------- check component ---------- */
// cfg: {id, title, prompt, answer, kind:'money'|'pct', method, setup:[str], last:[str], steps:[{q,a}], where:'' , xpLabel}
U.checkBox = (cfg) => {
  const s = U.S; const c = s.checks[cfg.id] || (cfg.close != null ? (s.closes[cfg.close] || {}) : {});
  const st = cfg.close != null ? (s.closes[cfg.close] || { tries: 0 }) : (s.checks[cfg.id] || { tries: 0 });
  const tries = st.tries || 0; const done = !!st.done;
  const worth = cfg.close != null ? J.closeXp(s, tries) * (cfg.half ? 0.5 : 1) : J.checkXp(tries);
  const key = cfg.close != null ? 'c:' + cfg.close : 'k:' + cfg.id;
  let hint = '';
  if (!done && tries >= 1 && cfg.method) {
    const lvl = tries >= 3 ? 3 : tries;
    const title = ['', 'HINT 1 · THE METHOD', 'HINT 2 · SET IT UP WITH YOUR NUMBERS', 'HINT 3 · ONE STEP LEFT'][lvl];
    const lines = lvl === 1 ? [cfg.method] : (lvl === 2 ? cfg.setup : cfg.last);
    hint = '<div class="hint"><div class="kick am3">' + title + '</div>' + lines.map((l, i) => '<div class="' + (lvl === 1 ? '' : 'b') + (lvl === 3 && i === lines.length - 1 ? ' lastline' : '') + '">' + esc(l) + '</div>').join('') + '</div>';
  }
  if (cfg.steps && cfg.steps.length > 1 && J.sameCents(cfg.steps[cfg.steps.length - 1].a, cfg.answer)) cfg.steps = cfg.steps.slice(0, -1);
  const simple = s.settings.simple && cfg.steps && cfg.steps.length && !done;
  const steps = simple ? '<div class="simple"><div class="kick blue">ONE STEP AT A TIME</div>' + cfg.steps.map((x, i) => { U.stepAns[key + i] = x.a; const v = (U.stepIn[key + i] || ''); const ok = v !== '' && J.sameStep(J.parseNum(v), x.a); const bad = v !== '' && !ok; return '<div class="srow"><span>' + esc(x.q) + '</span><input class="inp" data-in="stepin" data-key="' + key + i + '" value="' + esc(v) + '" inputmode="decimal" aria-label="' + esc(x.q) + '"><span class="smk ' + (ok ? 'ok' : (bad ? 'red' : 'mut')) + '">' + (ok ? '✓' : (bad ? '✗' : '')) + '</span></div>'; }).join('') + '</div>' : '';
  const body = done
    ? '<div class="right"><div><div class="kick grn">✓ CORRECT · +' + Math.round(st.xp) + ' XP</div><div class="mut2">' + esc(cfg.done || 'Check it off in your passport book. Your next code comes when you close out the gate.') + '</div></div></div>'
    : '<label class="lab" for="in-' + key + '">' + esc(cfg.ask) + '</label><div class="ansrow">' + (cfg.kind === 'pct' ? '' : '<span class="cur">' + esc(cfg.sym || '$') + '</span>') + '<input id="in-' + key + '" class="inp ans" inputmode="decimal" data-in="ans" data-key="' + key + '" value="' + esc(U.ansIn[key] || '') + '"' + (tries ? ' aria-describedby="fb-' + key + '"' : '') + '>' + (cfg.kind === 'pct' ? '<span class="cur">%</span>' : '') + U.btn('CHECK', 'check', { arg: key }) + '</div>' +
      (tries ? '<div class="miss" id="fb-' + key + '">Not yet. ' + (U.nearMiss[key] ? 'So close! Check your rounding: ' + (cfg.kind === 'pct' ? 'round to the nearest tenth.' : 'round each step to the cent (2 decimal places).') : 'Check each part of your work and try again.') + ' <span class="mut2">Tries: ' + tries + '</span></div>' : '') + hint;
  return '<article class="check' + (done ? ' isdone' : '') + '"><div class="chd"><div><div class="kick am">' + esc(cfg.label) + '</div><div class="ct">' + esc(cfg.title) + '</div></div><span class="worth">' + (done ? 'DONE' : 'WORTH ' + Math.round(worth) + ' XP') + '</span></div><div class="cbody">' + (cfg.info || '') + steps + body + '</div></article>';
};
U.stepIn = {}; U.ansIn = {}; U.stepAns = {}; U.nearMiss = {};
U.CHECKS = {}; // key -> cfg builder for grading
const fmtL = (t, x) => J.local(x, t);
U.rate = (t) => '<span class="rate">1 ' + esc(t.cur) + ' = $' + t.fx + '</span>';
const lineTxt = (l, t) => l[0] + ': ' + l[1] + ' = ' + (t ? fmtL(t, l[2]) : m$(l[2]));
const lineBlank = (l) => /×|÷|%/.test(l[1]) ? l[0] + ': ' + l[1] + ' = ___' : l[0] + ': ' + J.money(l[2]) + ' (' + l[1] + ')';

/* ---------- getting there ---------- */
U.fwInit = (s) => {
  if (s.fw) return;
  const r = J.rng(s.seed ^ 0xFA11);
  const odds = Math.round((0.55 + r() * 0.25) * 100) / 100;
  const forecast = 8 + Math.floor(r() * 11);
  const outcomes = []; for (let i = 0; i < 3; i++) { const up = r() < odds; outcomes.push({ up, pct: up ? 8 + Math.floor(r() * 11) : 5 + Math.floor(r() * 8) }); }
  s.fw = { odds, forecast, outcomes, waits: [], frozen: false, booked: false, final: null };
};
U.cfg1 = () => {
  const s = U.S; const o = J.opt(s); const base = J.watchBase(s); const X = s.fw.forecast;
  if (o.mode === 'Drive') {
    const np = J.r2(base * (1 + X / 100)); const gal = o.miles / 30; const ans = J.r2(gal * np);
    return { id: 1, label: 'CHECK MY MATH · 1 OF 6', title: 'What if gas prices rise?', ask: 'Gas for your whole drive at the higher price', answer: ans,
      info: '<p>Gas Watch says gas could rise <b>' + X + '%</b> from <b>$' + base.toFixed(2) + '</b> a gallon. Your drive is <b>' + o.miles.toLocaleString() + ' miles</b> round trip, and the car gets <b>30 miles per gallon</b>. Round the new gas price to the cent first.</p>',
      method: 'Find the new price per gallon (add ' + X + '%), round it to the cent, then multiply by the gallons you need (miles ÷ 30).',
      setup: ['New price: $' + base.toFixed(2) + ' × ' + (1 + X / 100).toFixed(2) + ' = ___', 'Gallons: ' + o.miles.toLocaleString() + ' ÷ 30 = ___', 'Gas cost: gallons × new price = ___'],
      last: ['New price: $' + np.toFixed(2) + ' a gallon', 'Gallons: ' + o.miles.toLocaleString() + ' ÷ 30 = ' + (Math.round(gal * 100) / 100), 'Last step: ' + o.miles.toLocaleString() + ' ÷ 30 × $' + np.toFixed(2) + ' = ___'],
      steps: [{ q: 'New price per gallon', a: np }, { q: 'Gas cost for the drive', a: ans }] };
  }
  const per = J.r2(base * (1 + X / 100)); const ans = J.r2(per * 2); const inc = J.r2(base * X / 100);
  return { id: 1, label: 'CHECK MY MATH · 1 OF 6', title: 'What if prices rise?', ask: 'Cost of 2 tickets after the rise', answer: ans,
    info: '<p>' + (o.mode === 'Fly' ? 'Fare' : 'Bus fare') + ' Watch says prices could rise <b>' + X + '%</b> this week. One ticket costs <b>' + m$(base) + '</b> right now.</p>',
    method: 'Find ' + X + '% of one ticket, add it to the ticket price, then multiply by 2 travelers.',
    setup: ['Increase: ' + m$(base) + ' × ' + (X / 100).toFixed(2) + ' = ___', 'New ticket: ' + m$(base) + ' + increase = ___', '2 tickets: new ticket × 2 = ___'],
    last: ['Increase: ' + m$(inc), 'New ticket: ' + m$(base) + ' + ' + m$(inc) + ' = ' + m$(per), 'Last step: ' + m$(per) + ' × 2 = ___'],
    steps: [{ q: 'Increase on one ticket', a: inc }, { q: 'New price for one ticket', a: per }, { q: 'Price for 2 tickets', a: ans }] };
};
U.cfg2 = () => {
  const s = U.S; const lines = J.travelLines(s); const fee = J.freezeFee(s); if (fee) lines.push(['Price freeze', 'one time', fee]);
  const ans = J.r2(lines.reduce((a, l) => a + l[2], 0));
  return { id: 2, label: 'CHECK MY MATH · 2 OF 6', title: 'What does getting there cost in all?', ask: 'Total cost to get there and back', answer: ans,
    info: '<div class="lines">' + lines.map((l) => '<div><span>' + esc(l[0]) + '</span><span class="mut">' + esc(/×|÷/.test(l[1]) ? l[1] : l[1] + ': ' + m$(l[2])) + '</span></div>').join('') + '</div>',
    method: 'Work out each line, round it to the cent, then add all the lines together.',
    setup: lines.map(lineBlank).concat(['Total: add every line = ___']),
    last: lines.map((l) => lineTxt(l)).concat(['Last step: ' + lines.map((l) => m$(l[2])).join(' + ') + ' = ___']),
    steps: lines.map((l) => ({ q: l[0] + ' (' + l[1] + ')', a: l[2] })).concat([{ q: 'Total', a: ans }]) };
};
U.travel = () => {
  const s = U.S; const t = J.trip(s); U.fwInit(s); const fw = s.fw; const o = J.opt(s); const done = s.steps.travel;
  const c1 = s.checks[1] && s.checks[1].done; const c2 = s.checks[2] && s.checks[2].done;
  const locked = done || fw.booked || fw.waits.length > 0;
  const flyOpt = t.travel.find((x) => x.mode === 'Fly');
  const rental = flyOpt ? J.required({ ...s, travel: { opt: flyOpt.id, fare: 0 } }).filter((m) => m.flag === 'fly' && /rental car/i.test(m.name)) : [];
  const optCards = t.travel.map((op) => {
    if (op.mode === 'Fly') return op.fares.map((f, i) => { const tot = f.fare * 2 + f.bag * 4 + f.seat * 4 + 80 + op.extra.reduce((a, e) => a + e[2], 0); const on = s.travel && s.travel.opt === op.id && (s.travel.fare || 0) === i;
      const fk = U.fareKey(f.airline); return '<article class="opt2' + (on ? ' on' : '') + '" style="--k:' + U.icoOf('go', fk)[0] + '"><div class="ob"><div class="kick ik">' + U.icon('go', fk) + 'FLY · ' + esc(f.airline.toUpperCase()) + '</div><h3>' + esc(op.detail) + '</h3><div class="mut sm">' + esc(f.note) + '</div><div class="tags">' + (f.bag ? U.tag('BAG $' + f.bag + ' EACH WAY', 'amb') : U.tag('BAGS INCLUDED', 'grn')) + (f.seat ? U.tag('SEAT $' + f.seat + ' EACH WAY', 'amb') : '') + U.tag('CMH PARKING $10/DAY') + (rental.length ? U.tag('+ RENTAL CAR AT CHECKOUT', 'amb') : '') + '</div></div><div class="op"><div class="mut sm">PER TICKET · ROUND TRIP</div><div class="am2 b">' + m$(f.fare, { whole: true }) + '</div><div class="mut sm">roughly ' + J.whole(J.about(tot, op.id + i)) + ' all-in</div>' + (locked ? '' : U.btn(on ? '✓ PICKED' : 'SELECT', 'pickTravel', { arg: op.id + ':' + i, cls: 'sm pickb' + (on ? ' sec' : ''), dis: on })) + '</div></article>'; }).join('');
    const tot = op.mode === 'Drive' ? op.gas + op.extra.reduce((a, e) => a + e[2], 0) : op.pp * 2;
    const on = s.travel && s.travel.opt === op.id;
    return '<article class="opt2' + (on ? ' on' : '') + '" style="--k:' + U.icoOf('go', op.mode)[0] + '"><div class="ob"><div class="kick ik">' + U.icon('go', op.mode) + esc(op.mode.toUpperCase()) + '</div><h3>' + esc(op.detail) + '</h3><div class="mut sm">' + esc(op.note || '') + '</div><div class="tags">' + (op.mode === 'Drive' ? U.tag('30 MPG · GAS $3.32') : '') + op.extra.map((e) => U.tag(e[0].toUpperCase() + ' ' + m$(e[2], { whole: true }), 'amb')).join('') + '</div></div><div class="op"><div class="mut sm">' + (op.mode === 'Drive' ? 'GAS' : 'PER TICKET') + '</div><div class="am2 b">' + (op.mode === 'Drive' ? m$(op.gas) : m$(op.pp, { whole: true })) + '</div><div class="mut sm">roughly ' + J.whole(J.about(tot, op.id)) + ' all-in</div>' + (locked ? '' : U.btn(on ? '✓ PICKED' : 'SELECT', 'pickTravel', { arg: op.id + ':0', cls: 'sm pickb' + (on ? ' sec' : ''), dis: on })) + '</div></article>';
  }).join('');
  let watch = '';
  if (o) {
    const isGas = o.mode === 'Drive'; const unit = fw.booked ? J.watchFinal(s) : U.fwCur(s); const word = isGas ? 'gas' : 'fares';
    const maxW = s.settings.simple ? 1 : 2;
    const hist = fw.waits.map((w, i) => '<div class="fwh">Week ' + (i + 1) + ': ' + word + ' went <b class="' + (w.up ? 'red' : 'grn') + '">' + (w.up ? 'up ' : 'down ') + w.pct + '%</b> to ' + (isGas ? '$' + w.unit.toFixed(2) + '/gal' : m$(w.unit, { whole: true })) + (w.frozen ? ' · your freeze kept ' + (isGas ? '$' + w.paid.toFixed(2) : m$(w.paid, { whole: true })) : '') + '</div>').join('');
    const choices = (c1 && !fw.booked) ? '<div class="fwbtns">' + U.btn('BOOK NOW', 'fwBook') + U.btn('WAIT A WEEK', 'fwWait', { cls: 'sec', dis: fw.waits.length >= maxW }) + U.btn('PRICE FREEZE ' + (isGas ? '$10' : '$25 EACH'), 'fwFreeze', { cls: 'sec', dis: fw.waits.length >= maxW }) + '</div><p class="mut sm">Wait: prices move up or down. Freeze: pay ' + (isGas ? '$10' : '$25 per traveler') + ' to hold today\'s price for a week, and get the lower price if it drops. You can wait or freeze ' + (maxW === 1 ? 'once' : 'up to 2 times') + ', then you have to book.</p>' + (s.smart.compared.length < 2 && !fw.waits.length ? '<div class="note">Mission: you\'ve looked at ' + s.smart.compared.length + ' of 2 ways to get there. Pick another option above first if you want the +20 XP. Booking or waiting locks your choice.</div>' : '') : '';
    watch = '<div class="fw"><div class="fwtop"><div><div class="kick am">' + (isGas ? 'GAS WATCH' : 'FARE WATCH') + '</div><div class="big2">' + Math.round(fw.odds * 100) + '% chance ' + (isGas ? 'gas prices' : 'fares') + ' go up this week</div></div><div class="fwnow"><div class="mut sm">' + (fw.booked ? 'YOU PAID' : 'RIGHT NOW') + '</div>' + U.flaps(isGas ? '$' + unit.toFixed(2) : J.whole(unit), 'sm') + '<div class="mut sm">' + (isGas ? 'per gallon' : 'per ticket') + '</div></div></div>' + hist + choices + (fw.booked ? '<div class="note okb">Booked at ' + (isGas ? '$' + unit.toFixed(2) + ' a gallon' : m$(unit, { whole: true }) + ' a ticket') + (J.freezeFee(s) ? ' · freeze fee ' + m$(J.freezeFee(s)) : '') + '.</div>' : '') + '</div>';
  }
  const ck1 = o ? U.checkBox(U.cfg1()) : '';
  const ck2 = (o && fw.booked) ? U.checkBox(U.cfg2()) : '';
  const twarn = o && !done ? U.budgetWarn('travel') : '';
  const cta = done ? U.btn('NEXT: ' + J.STEP_NAMES[J.nextStep(s) || 'lodging'].toUpperCase(), 'afterStep', { cls: 'big' }) : (c2 ? U.btn('CONFIRM MY BOOKING · +50 XP', 'travelDone', { cls: 'big', dis: !!twarn }) : '');
  return U.header(!o ? 'GETTING THERE' : (o.mode === 'Drive' ? 'ROAD TRIP' : (o.mode === 'Fly' ? 'FLIGHTS' : 'BUS')), U.dayKick('travel')) + '<main class="wrap"><section class="main">' + U.stepTabs('travel') +
    '<p class="lead">Compare at least two ways to get to <b>' + esc(t.name) + '</b>. The cheapest ticket isn\'t always the cheapest trip.</p>' + optCards +
    (o && !locked ? '<p class="mut sm">You can switch until you book or wait on the ' + (o.mode === 'Drive' ? 'Gas' : 'Fare') + ' Watch. Switching changes the numbers in Check 1' + (c1 ? ' and resets it' : '') + '.</p>' : '') +
    (o && locked && !done ? '<p class="mut sm">' + (fw.booked ? 'Your ' + (o.mode === 'Drive' ? 'gas price is' : 'tickets are') + ' booked, so this choice can\'t change now.' : 'You waited on the ' + (o.mode === 'Drive' ? 'Gas' : 'Fare') + ' Watch, so you\'re sticking with this choice. Book it below.') + '</p>' : '') +
    (o ? twarn + watch + ck1 + ck2 : '') + '<div class="ctarow">' + cta + '</div></section><aside class="side">' +
    U.card(U.kick('Mission') + '<div class="mrow"><b>Compare 2 ways to get there</b><span class="' + (s.smart.compared.length >= 2 ? 'ok' : 'mut') + '">' + Math.min(2, s.smart.compared.length) + '/2' + (s.smart.compared.length >= 2 ? ' ✓' : '') + ' · +20 XP</span></div>') +
    U.card(U.kick('Hidden costs to watch') + '<p><b>Bag fees</b> per bag, each way<br><b>Seat picks</b> on budget airlines<br><b>Airport parking</b> while you\'re gone<br><b>Tolls and parking</b> when you drive</p>') + '</aside></main>';
};

/* ---------- lodging ---------- */
U.cfg3 = () => {
  const s = U.S; const t = J.trip(s); const l = J.lodge(s); const nat = l.native; const intl = !!nat;
  const NL = (v) => J.local(v, { sym: nat.sym, whole: nat.whole }); const tot = l.total; const ans = intl ? nat.total : l.usd;
  const pctLine = l.lines.some((x) => /%/.test(x[1]));
  const lines = l.lines.map((x) => [x[0], x[1], x[2]]);
  const setup = []; let run = 0;
  lines.forEach((x) => { if (/%/.test(x[1])) setup.push('Subtotal so far (every line above ' + x[0].toLowerCase() + ') = ' + m$(J.r2(run))); setup.push(x[0] + ': ' + x[1] + ' = ___'); run += x[2]; });
  if (lines.length > 1) setup.push('Total in dollars: add the lines = ___'); if (intl) setup.push('In ' + nat.cur + ': total ÷ ' + nat.fx + ' = ___');
  const last = l.lines.map((x) => x[0] + ': ' + m$(x[2])).concat(intl ? [(l.lines.length > 1 ? l.lines.map((x) => m$(x[2])).join(' + ') + ' = ' + m$(tot) : 'Total ' + m$(tot)), 'Last step: ' + m$(tot) + ' ÷ ' + nat.fx + ' = ___'] : ['Last step: ' + l.lines.map((x) => m$(x[2])).join(' + ') + ' = ___']);
  const steps = []; let run2 = 0;
  lines.forEach((x, i) => { if (/%/.test(x[1]) && i > 1) steps.push({ q: 'Subtotal of the lines above ' + x[0].toLowerCase(), a: J.r2(run2) }); steps.push({ q: x[0] + ' (' + x[1] + ')', a: x[2] }); run2 += x[2]; });
  if (lines.length > 1 || intl) steps.push({ q: 'Total in dollars', a: tot }); if (intl) steps.push({ q: 'Total in ' + nat.cur, a: ans });
  const rnd = intl ? (nat.whole ? 'Round to the whole ' + nat.cur + '.' : 'Round to the hundredth.') : '';
  return { id: 3, label: 'CHECK MY MATH · 3 OF 6', title: intl ? 'What does your stay cost in ' + nat.cur + '?' : 'What does your stay cost in all?', ask: intl ? 'Total for your stay, in ' + nat.cur : 'Total for your stay', answer: ans, sym: intl ? nat.sym : '$',
    info: '<div class="lines">' + lines.map((x) => '<div><span>' + esc(x[0]) + '</span><span class="mut">' + esc(x[1]) + '</span></div>').join('') + '</div>' + (intl ? '<div class="fxline"><b>Exchange rate:</b> ' + U.rate(nat) + '<span class="mut sm">You book in dollars. Find the dollar total first, then show the hotel what it costs in ' + esc(nat.cur) + ': divide the dollar total by the rate. ' + rnd + '</span></div>' : '') + (t.cruise || !pctLine ? (l.lines.length > 1 ? '<p class="mut sm">Work out each line in dollars, then add them. Round each line to the cent.</p>' : '') : '<p class="mut sm"><b>Subtotal</b> means every line above it added together. A percent fee or tax is figured on that subtotal. Round each line to the cent.</p>'),
    method: (t.cruise ? 'Multiply the per-person fare by 2 travelers.' : (pctLine ? 'Find the room cost for 7 nights, then each fee in order. For a percent line, first add up every line above it (the subtotal), then take the percent of that.' : (lines.length > 1 ? 'Find the room cost for 7 nights, then each fee, then add the lines.' : 'Multiply the nightly price by 7 nights.'))) + (intl ? ' Then divide the dollar total by ' + nat.fx + ' to get ' + nat.cur + '. ' + rnd : ''),
    setup, last, steps };
};
U.lodging = () => {
  const s = U.S; const t = J.trip(s); const done = s.steps.lodging; const ck = s.checks[3];
  const locked = done || (ck && ck.done);
  const opts = J.lodgingOptions(s).map((l) => { const on = s.lodging === l.id; const lt = { sym: l.sym, whole: t.whole && l.cur === t.cur };
    const ik = U.icoOf('stay', l.kind); return '<article class="stay' + (on ? ' on' : '') + '" style="--k:' + ik[0] + '"><div class="sk" style="background:' + ik[0] + '">' + U.icon('stay', l.kind, 40) + '<div>' + esc(l.kind.toUpperCase()) + '</div></div><div class="sb"><h3>' + esc(l.name) + '</h3><div class="mut">' + esc(l.tradeoff) + '</div><div class="mut sm">' + esc(l.fees) + '</div>' + (l.allInc ? U.tag('MEALS INCLUDED', 'grn') : '') + '</div><div class="sp"><div class="kick lt">' + (t.cruise ? 'PER PERSON' : 'PER NIGHT') + '</div><div class="am2 b">' + J.local(l.nightly, lt) + '</div><div class="kick lt">7 NIGHTS · ROUGHLY</div><div class="b">' + J.local(Math.round(J.about(l.total, l.id)), Object.assign({}, lt, { whole: true })) + '</div>' + (l.native ? '<div class="mut sm">≈ ' + J.local(Math.round(J.about(l.native.total, l.id + 'n')), { sym: l.native.sym, whole: true }) + ' in ' + esc(l.native.cur) + '</div>' : '') + (locked ? '' : U.btn(on ? '✓ PICKED' : 'SELECT', 'pickLodging', { arg: l.id, cls: 'sm pickb' + (on ? ' sec' : ''), dis: on })) + '</div></article>'; }).join('');
  const l = J.lodge(s);
  const warn = l && !done ? U.budgetWarn('lodging') : '';
  return U.header(t.cruise ? 'CABINS' : 'HOTELS', U.dayKick('lodging')) + '<main class="wrap"><section class="main">' + U.stepTabs('lodging') +
    '<p class="lead">' + (t.cruise ? 'Pick a cabin. Meals on the ship are included.' : '7 nights for 2 travelers' + (t.cur !== 'USD' ? ' · prices in dollars, with ' + esc(t.cur) + ' underneath' : '') + '. Look for the fees: cheaper places often cost more to get around from.') + '</p>' + opts + warn +
    (l ? U.checkBox(U.cfg3()) : '') + (ck && ck.done && !done ? '<p class="mut sm">' + U.btn('CHANGE MY PICK', 'redo', { arg: 'lodging', cls: 'sec sm' }) + ' resets this check.</p>' : '') +
    '<div class="ctarow">' + (done ? U.btn('NEXT: ' + J.STEP_NAMES[J.nextStep(s) || 'acts'].toUpperCase(), 'afterStep', { cls: 'big' }) : (ck && ck.done ? U.btn('BOOK MY STAY · +50 XP', 'lodgingDone', { cls: 'big', dis: !!warn }) : '')) + '</div></section>' +
    '<aside class="side">' + (t.cruise ? U.card(U.kick('Cruise costs to watch') + '<p><b>Fare</b> is per person, so double it for 2<br><b>Port fees and crew tips</b> show up at checkout<br><b>Drinks, Wi-Fi and shore trips</b> cost extra</p>') : U.card(U.kick('Hidden fees to watch') + '<p><b>City tax:</b> some cities charge it for each person, each night<br><b>Cleaning fee:</b> one time, rentals<br><b>Service fee:</b> a percent of the stay<br><b>Resort fee:</b> every night</p>')) + U.moneyCard() + '</aside></main>';
};
U.todoParts = () => { const s = U.S; const t = J.trip(s); const out = []; let sum = 0; if (!t) return { out, sum };
  const add = (lab, v) => { out.push(lab + ' ~' + J.whole(J.about(v, lab.length))); sum += v; };
  if (!s.steps.lodging && !s.lodging) add('cheapest stay', Math.min(...J.lodgingOptions(s).map((l) => l.usd)));
  if (!s.steps.acts && !J.pickedActs(s).length) add(J.MIN_ACTS + ' cheapest activities', [...t.acts].sort((a, b) => a.usd - b.usd).slice(0, J.MIN_ACTS).reduce((a, x) => a + x.usd, 0));
  if (!s.steps.food) { let left = 0; for (let d = 0; d < 7; d++) if (!J.dayFilled(s, d)) left++; if (left) add(left === 7 ? 'cheapest meals' : 'cheapest meals for ' + left + ' more day' + (left > 1 ? 's' : ''), J.minFoodUsd(s) * left / 7); }
  if (!s.steps.checkout && !s.steps.food) add('required costs', J.requiredTotal(s));
  return { out, sum: J.r2(sum) }; };
U.moneyCard = () => { const s = U.S; const ld = J.lastClosed(s); const t = J.trip(s); const pend = J.pending(s); const todo = U.todoParts(); const out = J.r2(J.balance(s) - pend - todo.sum);
  return U.card(U.kick('Your money') + '<div class="rows"><div><span>Travel fund</span><b>' + m$(s.fund) + '</b></div>' + (ld < 0 ? '' : '<div><span>Left after Gate ' + (ld + 1) + ' receipt</span><b>' + m$(J.shownBalance(s)) + '</b></div>') + (J.shownBalance(s) - J.balance(s) > 0.005 ? '<div><span>Booked, goes on your next receipt (about)</span><b>' + J.whole(J.about(J.shownBalance(s) - J.balance(s), 11)) + '</b></div>' : '') + (pend > 0 ? '<div><span>Picked, not booked yet (about)</span><b>' + J.whole(J.about(pend, 7)) + '</b></div>' : '') + (t && todo.out.length ? '<div><span>Not picked yet: ' + todo.out.join(', ') + '</span><b></b></div>' : '') + '<div class="tot"><span>Left if you book it all (about)</span><b>' + J.whole(J.about(out, 13)) + '</b></div></div><p class="mut sm">Rounded on purpose: the exact numbers come from your own math. “Left if you book it all” takes out what you\'ve booked, what you\'ve picked, and the cheapest choice for anything you haven\'t picked yet. LEFT* at the top changes when you close out a gate.</p>'); };
// minimum still needed after a step so a student can't paint themselves into a corner
U.minAfter = (step) => {
  const s = U.S; const t = J.trip(s); let need = 0;
  if (!s.steps.lodging && step !== 'lodging') need += Math.min(...J.lodgingOptions(s).map((l) => l.usd));
  if (!s.steps.acts && step !== 'acts') need += [...t.acts].sort((a, b) => a.usd - b.usd).slice(0, J.MIN_ACTS).reduce((a, x) => a + x.usd, 0);
  if (!s.steps.food && step !== 'food') need += J.minFoodUsd(s);
  if (!s.steps.checkout) need += J.requiredTotal(s);
  return J.r2(need);
};
U.needParts = (step) => { const s = U.S; const t = J.trip(s); const out = [];
  if (!s.steps.lodging && step !== 'lodging') out.push('cheapest stay ' + J.whole(Math.min(...J.lodgingOptions(s).map((l) => l.usd))));
  if (!s.steps.acts && step !== 'acts') out.push(J.MIN_ACTS + ' cheapest activities ' + J.whole([...t.acts].sort((a, b) => a.usd - b.usd).slice(0, J.MIN_ACTS).reduce((a, x) => a + x.usd, 0)));
  if (!s.steps.food && step !== 'food') out.push('cheapest meals ' + J.whole(J.minFoodUsd(s)));
  if (!s.steps.checkout) out.push('required costs about ' + J.whole(J.about(J.requiredTotal(s), 5)));
  return out; };
U.budgetWarn = (step) => {
  const s = U.S; const after = J.r2(J.balance(s) - J.pending(s)); const need = U.minAfter(step);
  if (after - need >= 0) return '';
  return '<div class="note warn">This choice leaves you about ' + J.whole(J.aboutDown(after)) + ', but you still need about ' + J.whole(J.about(need, 3)) + ' for the rest of the trip (' + U.needParts(step).join(', ') + '). Pick something cheaper.</div>';
};

/* ---------- activities ---------- */
U.cfg4 = () => {
  const s = U.S; const t = J.trip(s); const picks = J.pickedActs(s); const ans = J.actsTotal(s); const intl = t.cur !== 'USD';
  const info = '<div class="lines">' + picks.map((a) => '<div><span>' + esc(a.name) + '</span><span class="mut">' + (a.qty ? m$(a.usd) : 'free') + '</span></div>').join('') + '</div>' + (intl ? '<p class="mut sm">These are the dollar prices for what you picked.</p>' : '');
  const paid = picks.filter((a) => a.usd > 0); const half = Math.ceil(paid.length / 2);
  const first = J.r2(paid.slice(0, half).reduce((a, x) => a + x.usd, 0));
  return { id: 4, label: 'CHECK MY MATH · 4 OF 6', title: 'What does your activity pool cost?', ask: 'Total for all your activities, in dollars', answer: ans, info,
    method: 'Add the dollar price of every activity you picked. Free ones count as $0.', setup: ['Add the first ' + half + ' paid activities = ___', 'Add the rest = ___', 'Total = ___'],
    last: ['First ' + half + ': ' + m$(first), 'Last step: ' + m$(first) + ' + ' + paid.slice(half).map((a) => m$(a.usd)).join(' + ') + ' = ___'],
    steps: [{ q: 'First ' + half + ' paid activities', a: first }, { q: 'Total for activities', a: ans }] };
};
U.acts = () => {
  const s = U.S; const t = J.trip(s); const done = s.steps.acts; const ck = s.checks[4]; const locked = done || (ck && ck.done);
  const planned = J.pickedActs(s).length > 0 && J.pickedActs(s).every((a) => typeof s.acts[a.id] === 'number');
  const n = J.pickedActs(s).length;
  const rows = t.acts.map((a) => { const on = !!s.acts[a.id];
    const ak = U.actKind(a.name); const ai = U.icoOf('act', ak); return '<article class="act' + (on ? ' on' : '') + '" style="--k:' + ai[0] + '"><div class="ab"><div class="kick ik" style="color:' + ai[0] + '">' + U.icon('act', ak, 22) + esc(ai[2].toUpperCase()) + '</div><h3>' + esc(a.name) + '</h3><div class="mut sm">' + (a.qty ? J.local(a.price, t) + ' ' + esc(a.unit) + ' ' + esc(a.qlabel) : esc(a.unit)) + '</div></div><div class="ap"><div class="b">' + (a.qty ? m$(a.usd) : 'FREE') + '</div>' + (t.cur !== 'USD' && a.qty ? '<div class="mut sm">' + J.local(a.local, t) + ' in ' + esc(t.cur) + '</div>' : '') + '</div><div class="aa">' +
      (on ? '<select class="inp sm" data-in="actday" data-key="' + a.id + '" aria-label="Day for ' + esc(a.name) + '"' + (done ? ' disabled' : '') + '><option value="">Any trip day</option>' + [1, 2, 3, 4, 5, 6, 7].map((d) => '<option value="' + d + '"' + (s.acts[a.id] === d ? ' selected' : '') + '>Trip day ' + d + '</option>').join('') + '</select>' : '') +
      (locked ? '' : U.btn(on ? 'REMOVE' : 'ADD', 'toggleAct', { arg: a.id, cls: 'sm pickb' + (on ? ' sec' : '') })) + '</div></article>'; }).join('');
  const warn = !done && n ? U.budgetWarn('acts') : '';
  return U.header('ACTIVITIES', U.dayKick('acts')) + '<main class="wrap"><section class="main">' + U.stepTabs('acts') +
    '<p class="lead">Build your activity pool for the week. Pick at least ' + J.MIN_ACTS + '. Tag a trip day (1–7) for each one if you want a plan.</p>' + rows + warn +
    (n >= J.MIN_ACTS ? U.checkBox(U.cfg4()) : '<div class="note">Add ' + (J.MIN_ACTS - n) + ' more to unlock the math check.</div>') +
    (ck && ck.done && !done ? '<p class="mut sm">' + U.btn('CHANGE MY PICKS', 'redo', { arg: 'acts', cls: 'sec sm' }) + ' resets this check.</p>' : '') +
    '<div class="ctarow">' + (done ? U.btn('NEXT: ' + J.STEP_NAMES[J.nextStep(s) || 'food'].toUpperCase(), 'afterStep', { cls: 'big' }) : (ck && ck.done ? U.btn('BOOK MY ACTIVITIES · +50 XP', 'actsDone', { cls: 'big', dis: !!warn }) : '')) + '</div></section>' +
    '<aside class="side">' + U.card(U.kick('Mission') + '<div class="mrow"><b>Give every activity a day</b><span class="' + (s.smart.actsPlanned || planned ? 'ok' : 'mut') + '">' + (s.smart.actsPlanned ? 'DONE · ' : (planned ? '✓ ON TRACK · ' : '')) + '+20 XP</span></div>') + U.moneyCard() + '</aside></main>';
};

/* ---------- food ---------- */
U.cfg5 = () => {
  const s = U.S; const t = J.trip(s); const d = J.foodCheckDay(s); const R = J.restos(s); const df = J.dayFood(s, d); const intl = t.cur !== 'USD';
  const L = (x) => J.local(x, J.foodCur(t));
  const meals = J.MEALS.map((nm, m) => [nm, J.restoAt(R, s.food.slots[d * 3 + m])]);
  const tipTxt = !t.food.tip ? 'Tipping isn\'t expected here.' : (df.sit ? 'Tip ' + J.pctTxt(t.food.tip) + ' on the meals marked TIP (both travelers)' + (t.food.tax ? ', before tax.' : '.') : 'None of these meals are marked TIP, so there\'s no tip.');
  const info = '<p class="mut sm">Check 5 uses <b>Trip day ' + (d + 1) + '</b>: ' + (t.food.tip ? 'the day in your plan with the most meals marked TIP (a tie goes to the bigger bill).' : 'the day in your plan with the biggest bill.') + '</p><div class="lines">' + meals.map((x) => '<div><span>' + x[0] + ' · ' + esc(x[1].name) + (x[1].tip ? ' <span class="tag sm">TIP</span>' : '') + '</span><span class="mut">' + (x[1].free ? 'included' : L(x[1].local) + ' per person') + '</span></div>').join('') + '</div>' +
    '<p class="mut sm">Trip day ' + (d + 1) + ' for 2 travelers: ' + L(df.sub) + ' (you found this in your meal plan). ' + (t.food.tax ? 'Sales tax is ' + J.pctTxt(t.food.tax) + ' of that. ' : 'Tax is already in the menu prices here. ') + tipTxt + '</p>' +
    (intl ? '<div class="fxline"><b>Exchange rate:</b> ' + U.rate(t) + '<span class="mut sm">Find the day\'s bill in dollars first. Then show the restaurant what it costs in ' + esc(t.cur) + ': divide the dollar bill by the rate. ' + (t.whole ? 'Round to the whole ' + esc(t.cur) + '.' : 'Round to the hundredth.') + '</span></div>' : '');
  const tipOn = t.food.tip && df.sit;
  const setup = ['Subtotal for 2: ' + L(df.sub)].concat(t.food.tax ? ['Tax: subtotal × ' + t.food.tax + ' = ___'] : []).concat(tipOn ? ['Tip: TIP meals for 2 (' + L(df.sit) + ') × ' + t.food.tip + ' = ___'] : []).concat(['Bill: subtotal' + (t.food.tax ? ' + tax' : '') + (tipOn ? ' + tip' : '') + ' = ___']).concat(intl ? ['In ' + t.cur + ': bill ÷ ' + t.fx + ' = ___'] : []);
  const last = ['Subtotal for 2: ' + L(df.sub)].concat(t.food.tax ? ['Tax: ' + L(df.tax)] : []).concat(tipOn ? ['Tip: ' + L(df.sit) + ' × ' + t.food.tip + ' = ' + L(df.tip)] : [])
    .concat(intl ? ['Bill: ' + L(df.total), 'Last step: ' + L(df.total) + ' ÷ ' + t.fx + ' = ___'] : ['Last step: ' + L(df.sub) + (t.food.tax ? ' + ' + L(df.tax) : '') + (tipOn ? ' + ' + L(df.tip) : '') + ' = ___']);
  const steps = (t.food.tax ? [{ q: 'Tax', a: df.tax }] : []).concat(tipOn ? [{ q: 'Tip', a: df.tip }] : []).concat([{ q: 'Bill for the day' + (intl ? ' in dollars' : ''), a: df.total }]).concat(intl ? [{ q: 'Bill in ' + t.cur, a: df.nat }] : []);
  return { id: 5, done: 'Check it off in your passport book. Lock in your food plan to get your meal-plan code.', label: 'CHECK MY MATH · 5 OF 6', title: intl ? 'What does Trip day ' + (d + 1) + ' of meals cost in ' + t.cur + '?' : 'What does Trip day ' + (d + 1) + ' of meals cost?', ask: 'Trip day ' + (d + 1) + ' meal bill' + (t.food.tax ? ' with tax' : '') + (tipOn ? (t.food.tax ? ' and tip' : ' with tip') : '') + (intl ? ', in ' + t.cur : ''), answer: intl ? df.nat : df.usd, sym: intl ? (t.sym || '$') : '$', info,
    method: (t.food.tax ? 'Find the tax on the whole subtotal. ' : '') + (tipOn ? 'Find the tip on only the meals marked TIP. ' : '') + 'Add it all to get the bill in dollars.' + (intl ? ' Then divide the bill by ' + t.fx + ' to get ' + t.cur + '. ' + (t.whole ? 'Round to the whole ' + t.cur + '.' : 'Round to the hundredth.') : ''), setup, last, steps };
};
U.food = () => {
  const s = U.S; const t = J.trip(s);
  if (!s.food || !s.food.ok) s.food = { slots: new Array(21).fill(''), snack: 0, ok: {}, typed: {}, tries: {}, copied: {}, open: 1 };
  const F = s.food; const R = J.restos(s); const L = (x) => J.local(x, J.foodCur(t)); const intl = t.cur !== 'USD'; const simple = s.settings.simple;
  const done = s.steps.food; const ck = s.checks[5]; const locked = done || (ck && ck.done);
  if (simple) { for (let d = 0; d < 7; d++) F.ok[d] = J.dayFilled(s, d); F.open = 7; }
  const byKind = ['bfast', 'quick', 'sit', 'fancy', 'cook', 'inc'].map((k) => [k, R.filter((r) => r.kind === k)]).filter((x) => x[1].length);
  const menu = '<div class="restos">' + byKind.map((g) => '<div class="rgroup" style="--k:' + U.icoOf('meal', g[0])[0] + '"><div class="kick ik">' + U.icon('meal', g[0], 22) + esc(J.KIND_LABEL[g[0]].toUpperCase()) + (g[0] === 'bfast' ? ' · BREAKFAST ONLY' : (g[0] === 'fancy' ? ' · DINNER ONLY' : '')) + '</div>' +
    g[1].map((r) => '<div class="resto"><span>' + esc(r.name) + (r.tip ? ' <span class="tag sm">TIP</span>' : '') + '</span><b>' + (r.free ? 'Included' : L(r.local)) + '</b></div>').join('') + '</div>').join('') + '</div>' +
    '<p class="mut sm"><b>Menu prices are per person.</b> You\'re feeding 2 travelers, so each meal costs twice the menu price.' + (t.food.tip ? ' Places marked TIP are sit-down: the site adds a ' + J.pctTxt(t.food.tip) + ' tip there.' : ' Tipping isn\'t expected here, so no meals get a tip.') + (t.food.tax ? ' The site adds ' + J.pctTxt(t.food.tax) + ' sales tax to every day.' : '') + (R.some((r) => r.kind === 'cook') ? ' Your rental has a kitchen, so you can cook some meals.' : '') + (intl ? ' Menu prices are in dollars. Check 5 asks what one day costs in ' + esc(t.cur) + ' (' + U.rate(t) + ').' : '') + '</p>';
  const open = Math.max(1, Math.min(7, F.open || 1));
  const okDays = [0, 1, 2, 3, 4, 5, 6].filter((d) => J.foodDayOk(s, d));
  const dayCard = (d) => {
    const ok = J.foodDayOk(s, d); const filled = J.dayFilled(s, d); const df = J.dayFood(s, d); const tries = F.tries[d] || 0;
    const sel = J.MEALS.map((nm, m) => { const v = F.slots[d * 3 + m]; return '<label class="meal"><span class="kick">' + nm.toUpperCase() + '</span><select class="inp sm" data-in="meal" data-key="' + (d * 3 + m) + '"' + (locked ? ' disabled' : '') + ' aria-label="Trip day ' + (d + 1) + ' ' + nm + '"><option value="">Pick a place…</option>' +
      R.filter((r) => r.meals.includes(m)).map((r) => '<option value="' + r.i + '"' + (String(v) === String(r.i) ? ' selected' : '') + '>' + esc(r.name) + ' · ' + (r.free ? 'included' : L(r.local)) + '</option>').join('') + '</select></label>'; }).join('');
    const from = okDays.filter((x) => x !== d);
    const copyBtn = !locked && !ok && from.length ? '<select class="inp sm copyf" data-in="copyfrom" data-day="' + d + '" aria-label="Copy another day into trip day ' + (d + 1) + '"><option value="">Same as another day…</option>' + from.map((x) => '<option value="' + x + '">Same as Trip day ' + (x + 1) + '</option>').join('') + '</select>' : '';
    let tail;
    if (simple) tail = '<div class="dtot"><span>Trip day ' + (d + 1) + ' for 2</span><b>' + (filled ? L(df.sub) : '—') + '</b></div>';
    else if (ok) tail = '<div class="dtot ok"><span>' + (F.copied[d] ? 'Same as Trip day ' + (F.copied[d] === true ? d : F.copied[d]) + ' ✓' : 'Trip day ' + (d + 1) + ' for 2 ✓') + '</span><b>' + L(df.sub) + '</b></div>';
    else if (filled) tail = '<div class="ansrow"><label class="lab" for="day-' + d + '">Trip day ' + (d + 1) + ' total for 2 travelers' + (t.food.tax || t.food.tip ? ' (before ' + [t.food.tax ? 'tax' : '', t.food.tip ? 'tip' : ''].filter(Boolean).join(' and ') + ')' : '') + '</label><span class="cur">' + esc(t.sym.trim()) + '</span><input id="day-' + d + '" class="inp ans" inputmode="decimal" data-in="daytot" data-key="' + d + '" value="' + esc(F.typed[d] || '') + '">' + U.btn('CHECK TRIP DAY ' + (d + 1), 'checkDay', { arg: d }) + '</div>' +
      (tries ? '<div class="miss">Not yet. Add the 3 menu prices, then multiply by 2 travelers.' + (tries >= 2 ? ' <b>' + J.MEALS.map((nm, m) => { const r = J.restoAt(R, F.slots[d * 3 + m]); return r.free ? '0' : L(r.local); }).join(' + ') + ' = ___, then × 2.</b>' : '') + '</div>' : '');
    else tail = '<div class="mut sm">Pick all 3 meals, then add up the day.</div>';
    return '<article class="fday' + (ok ? ' isok' : '') + '"><div class="fdh"><b>TRIP DAY ' + (d + 1) + '</b>' + copyBtn + '</div><div class="fmeals">' + sel + '</div>' + tail + '</article>';
  };
  const days = [0, 1, 2, 3, 4, 5, 6].slice(0, simple ? 7 : open).map(dayCard).join('');
  const allOk = J.foodAllOk(s);
  const typedOk = okDays.filter((d) => !F.copied[d]).length;
  const fill = !simple && !locked && !allOk && typedOk >= 2 ? '<div class="note"><b>Fill the rest of the week</b> (only the days not done yet) with a day you already checked: <select class="inp sm" data-in="fillrest" aria-label="Fill the rest of the week"><option value="">Pick a day…</option>' + okDays.map((x) => '<option value="' + x + '">Like Trip day ' + (x + 1) + '</option>').join('') + '</select></div>' : '';
  const warn = !done && allOk ? U.budgetWarn('food') : '';
  const exact = locked || (ck && ck.done);
  return U.header('FOOD', U.dayKick('food')) + '<main class="wrap"><section class="main">' + U.stepTabs('food') +
    '<p class="lead">Plan 7 trip days of meals for 2 travelers, one day at a time. Mix it up: quick bites save money' + (t.food.tip ? ', and sit-down meals add a tip.' : '.') + ' Try the local food: ' + esc(t.food.local) + '.</p>' + menu +
    '<div class="fdays">' + days + '</div>' + (!simple && open < 7 && !allOk ? '<div class="note">Get Trip day ' + open + ' right to unlock Trip day ' + (open + 1) + '. If a day is the same as one you already did, pick it under <b>Same as another day</b>.</div>' : '') + fill +
    '<div class="snack"><b>Snack & treat fund</b> (per traveler, per day, in dollars) ' + [0, 5, 10, 15].map((v) => '<label class="opt sm' + (F.snack === v ? ' on' : '') + '"><input type="radio" name="snack" value="' + v + '" data-in="snack"' + (F.snack === v ? ' checked' : '') + (done ? ' disabled' : '') + '>$' + v + '</label>').join('') + '</div>' +
    '<div class="rows food"><div class="tot"><span>Whole food plan' + (t.food.tax || t.food.tip ? ' with ' + [t.food.tax ? 'tax' : '', t.food.tip ? 'tips' : ''].filter(Boolean).join(' and ') : '') + (intl ? ', in dollars' : '') + (exact ? '' : ' (rough' + (allOk ? '' : ', so far') + ')') + '</span><b>' + (exact ? m$(J.foodTotal(s)) : J.whole(J.about(J.foodTotal(s), 'food'))) + '</b></div></div>' + warn +
    (allOk ? U.checkBox(U.cfg5()) : '<div class="note">Finish all 7 trip days to unlock the math check (' + okDays.length + '/7 days done).</div>') +
    (ck && ck.done && !done ? '<p class="mut sm">' + U.btn('CHANGE MY MEALS', 'redo', { arg: 'food', cls: 'sec sm' }) + ' Changed days get checked again, and so does this check.</p>' : '') +
    (done ? U.mealCodeCard(s) : (ck && ck.done ? '<p class="mut sm">Locking in your meals gives you your <b>meal-plan code</b>. You\'ll see it on the next screen.</p>' : '')) + '<div class="ctarow">' + (done ? U.btn('NEXT: CHECKOUT', 'afterStep', { cls: 'big' }) : (ck && ck.done ? U.btn('LOCK IN MY FOOD PLAN · +50 XP', 'foodDone', { cls: 'big', dis: !!warn }) : '')) + '</div></section>' +
    '<aside class="side">' + U.card(U.kick('Mission') + '<div class="mrow"><b>Eat at a quick bite, a sit-down and a fancy place</b><span class="' + (s.smart.allTiers || U.tiersUsed(s) ? 'ok' : 'mut') + '">' + (s.smart.allTiers ? 'DONE · ' : (U.tiersUsed(s) ? '✓ ON TRACK · ' : '')) + '+20 XP</span></div>') + U.moneyCard() + '</aside></main>';
};
U.tiersUsed = (s) => { const R = J.restos(s); const used = new Set((s.food ? s.food.slots : []).map((v) => { const r = J.restoAt(R, v); return r && r.kind; })); return (used.has('quick') || used.has('bfast')) && used.has('sit') && used.has('fancy'); };

/* ---------- checkout ---------- */
U.cfg6 = () => {
  const s = U.S; const t = J.trip(s); const req = J.required(s); const ans = J.requiredTotal(s);
  const pr = (m) => m.cur === 'USD' ? m$(m.price) : m.sym + Number(m.price).toLocaleString('en-US');
  const simpleLine = (m) => m.qty <= 1 && m.cur === 'USD';
  const who = req.some((m) => /under 16/.test(m.name)) ? '<p class="mut sm"><b>Who\'s going:</b> 2 travelers, one adult and you (under 16). So it\'s 1 adult passport and 1 under-16 passport.</p>' : '<p class="mut sm"><b>Who\'s going:</b> 2 travelers, one adult and you.</p>';
  const fxOn = req.some((m) => m.cur !== 'USD');
  const txt = (m) => pr(m) + ' ' + m.unit + ' ' + m.qlabel;
  return { id: 6, label: 'CHECK MY MATH · 6 OF 6', title: 'What do your required costs add up to?', ask: 'Total of the required costs, in dollars', answer: ans,
    info: who + '<div class="lines">' + req.map((m) => '<div><span>' + esc(m.name) + '</span><span class="mut">' + esc(simpleLine(m) ? pr(m) + ' ' + m.unit + (m.qlabel && m.qlabel !== '× 1' ? ' ' + m.qlabel : '') : txt(m) + ' = ___') + '</span></div>').join('') + '</div>' +
      (fxOn ? '<div class="fxline"><b>Exchange rate:</b> ' + U.rate(t) + '<span class="mut sm">Find a line in ' + esc(t.cur) + ' first, then convert it to dollars. Round each line to the cent.</span></div>' : '<p class="mut sm">Work out each line (price × how many), then add the lines.</p>'),
    method: 'Work out each line: the price times how many' + (fxOn ? ', converted to dollars for lines in ' + t.cur : '') + '. Round each line to the cent, then add them all.',
    setup: req.map((m) => m.name + ': ' + (simpleLine(m) ? m$(m.usd) : txt(m) + (m.cur !== 'USD' ? ' × ' + t.fx : '') + ' = ___')).concat(['Total = ___']),
    last: req.map((m) => m.name + ': ' + m$(m.usd)).concat(['Last step: ' + req.map((m) => m$(m.usd)).join(' + ') + ' = ___']),
    steps: req.map((m) => ({ q: m.name, a: m.usd })).concat([{ q: 'Total of required costs', a: ans }]) };
};
U.mealCodeCard = (s) => { const sp = J.plan(s.settings.days).length - 1; const c = U.codesFor(s, sp); if (!c.length) return ''; return '<div class="card mealcode"><div class="kick grn">YOUR MEAL-PLAN CODE</div><p class="sm">You earned this code when you locked in your meals. Copy it into your passport book on the Check 5 page before you go on.</p>' + U.codeHtml(s, sp, true) + '</div>'; };
U.checkout = () => {
  const s = U.S; const t = J.trip(s); const done = s.steps.checkout; const ck = s.checks[6];
  const opt = J.optionalItems(s).map((m) => '<label class="opt' + (s.optional.includes(m.id) ? ' on' : '') + '"><input type="checkbox" data-in="optional" value="' + m.id + '"' + (s.optional.includes(m.id) ? ' checked' : '') + (done ? ' disabled' : '') + '>' + esc(m.name.replace(' (optional)', '').replace('(alternative)', '(instead of paying each park\'s entry)')) + ' · ' + m$(m.usd) + '</label>').join('');
  const after = J.r2(J.balance(s) - J.pending(s));
  return U.header('CHECKOUT', U.dayKick('checkout')) + '<main class="wrap"><section class="main">' + U.stepTabs('checkout') + U.mealCodeCard(s) +
    '<p class="lead">Every trip has costs you can\'t skip. ' + (t.intl ? 'You\'re leaving the country, so you need a passport.' : '') + '</p>' +
    U.checkBox(U.cfg6()) + (opt ? U.card(U.kick('Optional add-ons') + '<div class="opts">' + opt + '</div>') : '') +
    U.card(U.kick('Souvenir fund · per traveler') + '<div class="opts">' + [0, 25, 50, 100].map((v) => '<label class="opt sm' + ((s.souv || 0) === v ? ' on' : '') + '"><input type="radio" name="souv" value="' + v + '" data-in="souv"' + ((s.souv || 0) === v ? ' checked' : '') + (done ? ' disabled' : '') + '>$' + v + '</label>').join('') + '</div><p class="mut sm">Remember your survey answer about souvenirs? This is where it counts. It\'s added to your final receipt, not to Check 6.</p>') +
    (after < 0 ? '<div class="note warn">You\'re ' + m$(-after) + ' over budget. Change your food plan or add-ons before you check out.</div>' : '') +
    '<div class="ctarow">' + (done ? U.btn('GO TO MY FINAL RECEIPT', 'openReceipt', { arg: J.plan(s.settings.days).length - 1, cls: 'big' }) : (ck && ck.done ? U.btn('CHECK OUT · +75 XP', 'checkoutDone', { cls: 'big', dis: after < 0 }) : '')) + '</div></section>' +
    '<aside class="side">' + U.moneyCard() + '</aside></main>';
};

/* ---------- receipts ---------- */
U.receiptPaper = (d, final) => {
  const s = U.S; const t = J.trip(s); const lines = final ? null : J.dayLines(s, d); const closed = s.closedDays.includes(d);
  let body;
  if (final) {
    const p = J.plan(s.settings.days);
    const days = p.map((steps, i) => ({ i, amt: J.r2(J.dayLines(s, i).reduce((a, l) => a + l.amt, 0)), items: J.dayLines(s, i).map((l) => l.item).join(', ') })).filter((x) => x.amt > 0);
    body = '<div class="rl b"><span>Travel fund (scratch-off)</span><span>' + m$(s.fund) + '</span></div><div class="dash"></div>' + days.map((x) => '<div class="rl"><span>Gate ' + (x.i + 1) + '<br><span class="mut sm">' + esc(x.items) + '</span></span><span>' + m$(x.amt) + '</span></div>').join('') +
      '<div class="dash"></div><div class="rl b"><span>Total spent</span><span>' + m$(J.spent(s)) + '</span></div>' + '<div class="rl bb"><span>Left over</span><span class="' + (s.closes[d] && s.closes[d].done ? 'grn' : '') + '">' + (s.closes[d] && s.closes[d].done ? m$(J.balance(s)) : '?') + '</span></div><div class="rl b"><span>Percent of fund spent</span><span>' + (s.closes.pct && s.closes.pct.done ? J.pctShow(J.pctSpent(s)) : '?') + '</span></div>' + (s.bonus && s.bonus.ok ? '<div class="dash"></div><div class="rl"><span>Bonus: weeks of saving $40</span><span>' + esc(s.bonus.a) + '</span></div>' : '');
  } else {
    const spentToday = J.r2(lines.reduce((a, l) => a + l.amt, 0));
    body = '<div class="rl b"><span>Starting balance</span><span>' + m$(J.startBalance(s, d)) + '</span></div><div class="dash"></div>' + (lines.length ? lines.map((l) => '<div class="rl rli"><span class="rlic">' + U.lineIcon(s, l) + '<span>' + esc(l.item) + '<br><span class="mut sm">' + esc(l.note) + '</span></span></span><span>' + m$(l.amt) + '</span></div>').join('') : '<div class="mut">No spending today. You planned your trip.</div>') +
      '<div class="dash"></div><div class="rl b"><span>Spent today</span><span>' + (closed ? m$(spentToday) : '?') + '</span></div><div class="rl bb"><span>Ending balance</span><span class="' + (closed ? 'grn' : '') + '">' + (closed ? m$(J.endBalance(s, d)) : '?') + '</span></div>';
  }
  const stamp = closed ? '<div class="stampw"><div class="rstamp">' + (final ? ART.stamp('oval', '#1E6B34', 'ARRIVED', J.status(J.xp(s).total) ? J.status(J.xp(s).total).name.toUpperCase() : 'JET SET', { seed: 9, size: 150 }) : ART.stamp('circle', '#8F1F12', 'GATE ' + (d + 1), 'PAID', { seed: d + 4, size: 130 })) + '</div>' + (final ? (U.codesFor(s, d + 1).length ? '<div class="kick">FINAL CODE</div>' + U.codeHtml(s, d + 1) : '<div class="kick">FINAL CODE</div><div class="mut sm">Answer or skip the bonus, then get your final code.</div>') : (U.codesFor(s, d).length ? '<div class="kick">GATE ' + (d + 1) + ' CODE</div>' + U.codeHtml(s, d) : '')) + '</div>' : '';
  return '<div class="paper"><div class="ptop"><div class="pl">JET SET</div><div class="mut sm">' + (final ? 'TRIP RECEIPT' : 'GATE ' + (d + 1) + ' RECEIPT') + ' · ' + esc((t ? t.name : '').toUpperCase()) + ' · 2 TRAVELERS</div></div><div class="dash"></div>' + body + stamp + '</div>';
};
U.receipt = () => {
  const s = U.S; const d = Number(U.sub) || 0; const p = J.plan(s.settings.days); const final = d === p.length - 1;
  const stepsDone = p[d].every((st) => s.steps[st]); const closed = s.closedDays.includes(d);
  const spend = J.dayHasSpending(s, d);
  let panel;
  if (!stepsDone) panel = U.card(U.kick('Not yet') + '<p>Finish today\'s steps first: ' + p[d].filter((st) => !s.steps[st]).map((st) => J.STEP_NAMES[st]).join(', ') + '.</p>' + U.btn('BACK TO MY TRIP', 'goTrip', { cls: 'sec' }));
  else if (!spend && !closed) panel = U.card(U.kick('Gate ' + (d + 1) + ' is planned') + '<p>No money spent yet. Close out the gate to get your gate code.</p>' + U.btn('CLOSE OUT GATE ' + (d + 1), 'closeNoSpend', { arg: d, cls: 'big' }), 'dark');
  else if (final) {
    const left = U.checkBox({ close: d, half: true, label: 'FINAL CLOSEOUT · REQUIRED', title: 'How much money is left over?', ask: 'Money left over', answer: J.balance(s), kind: 'money',
      method: 'Add up what you spent in each gate, then subtract the total from your travel fund.', setup: J.plan(s.settings.days).map((_, i) => i).filter((i) => J.dayLines(s, i).length).map((i) => 'Gate ' + (i + 1) + ': ' + m$(J.r2(J.dayLines(s, i).reduce((a, l) => a + l.amt, 0)))).concat(['Total spent: add the days = ___', 'Left over: ' + m$(s.fund) + ' − total spent = ___']), last: ['Total spent: ' + m$(J.spent(s)), 'Last step: ' + m$(s.fund) + ' − ' + m$(J.spent(s)) + ' = ___'], steps: [{ q: 'Total spent', a: J.spent(s) }, { q: 'Left over', a: J.balance(s) }], done: 'Write the left-over amount on your final receipt page. One more check to go.' });
    const pct = (s.closes[d] && s.closes[d].done) ? U.checkBox({ close: 'pct', half: true, label: 'FINAL CLOSEOUT · REQUIRED', title: 'What percent of your fund did you spend?', ask: 'Percent spent (nearest tenth)', answer: J.pctSpent(s), kind: 'pct',
      method: 'Divide what you spent by your travel fund, multiply by 100, then round to the nearest tenth.', setup: ['Spent ÷ fund: ' + m$(J.spent(s)) + ' ÷ ' + m$(s.fund) + ' = ___', '× 100 = ___ %, then round to the tenth'], last: ['Spent ÷ fund: ' + m$(J.spent(s)) + ' ÷ ' + m$(s.fund) + ' = ' + (J.spent(s) / s.fund).toFixed(4), 'Last step: ' + (J.spent(s) / s.fund).toFixed(4) + ' × 100, rounded to the tenth = ___'], steps: [{ q: 'Spent ÷ fund (4 decimals)', a: Math.round(J.spent(s) / s.fund * 10000) / 10000 }, { q: 'Percent spent', a: J.pctSpent(s) }], done: 'Write the percent on your final receipt page.' }) : '';
    const bonus = (s.closes.pct && s.closes.pct.done) ? U.bonusCard() : '';
    const lastCode = U.codesFor(s, d + 1).length;
    const fin = (s.closes.pct && s.closes.pct.done) ? (lastCode ? U.card('<div class="kick grn">FINAL CODE</div>' + U.codeHtml(s, d + 1, true) + '<p class="mut sm">Write it in the Final code boxes in your passport book. Then open your Trip Report Card to turn in.</p>' + U.btn('MY TRIP REPORT CARD', 'report', { cls: 'big' }) + ' ' + U.btn('STATUS + BOARDING PASS', 'goDone', { cls: 'sec' }), 'dark')
      : U.card('<div class="kick">ONE LAST STEP</div><p>Answer the bonus question, or skip it. Then get your final code.</p>' + U.btn('GET MY FINAL CODE', 'finalCode', { cls: 'big' }) + (s.bonus && s.bonus.ok ? '' : ' ' + U.btn('SKIP THE BONUS', 'skipBonus', { cls: 'sec' })), 'dark')) : '';
    panel = left + pct + (lastCode ? '' : bonus) + fin;
  } else {
    panel = closed ? U.card('<div class="kick grn">GATE ' + (d + 1) + ' IS DONE</div>' + (U.codesFor(s, d).length ? '<div class="kick">GATE ' + (d + 1) + ' CODE</div>' + U.codeHtml(s, d, true) : '') + '<p>Copy the receipt and your gate code into your passport book. Your gate codes also bring your work back on another Chromebook.</p>' + U.btn('GO TO MY TERMINAL', 'goHome', { cls: 'big' }) + ' ' + U.btn('DECORATE PASSPORT', 'goPassport', { cls: 'sec' }), 'dark')
      : U.checkBox({ close: d, label: 'CLOSEOUT CHECK', title: 'What\'s your ending balance?', ask: 'Ending balance', answer: J.endBalance(s, d), kind: 'money',
        method: 'Add up today\'s charges, then subtract them from your starting balance.', setup: J.dayLines(s, d).map((l) => l.item + ': ' + m$(l.amt)).concat(['Spent today: add those lines = ___', 'Ending balance: ' + m$(J.startBalance(s, d)) + ' − spent today = ___']),
        last: ['Spent today: ' + m$(J.r2(J.dayLines(s, d).reduce((a, l) => a + l.amt, 0))), 'Last step: ' + m$(J.startBalance(s, d)) + ' − ' + m$(J.r2(J.dayLines(s, d).reduce((a, l) => a + l.amt, 0))) + ' = ___'],
        steps: [{ q: 'Spent today', a: J.r2(J.dayLines(s, d).reduce((a, l) => a + l.amt, 0)) }, { q: 'Ending balance', a: J.endBalance(s, d) }], done: 'Your gate code is on the receipt. Copy it into your passport book.' });
  }
  return U.header('RECEIPT', 'GATE ' + (d + 1) + ' OF ' + p.length + ' · ' + (final ? 'FINAL TRIP RECEIPT' : 'CLOSE OUT THE GATE')) + '<main class="wrap"><section class="main center">' + U.receiptPaper(d, final) + '</section><aside class="side">' + panel + '</aside></main>';
};

U.bonusCard = () => { const s = U.S; const b = s.bonus || {};
  return U.card(U.kick('Bonus question · no XP lost if you skip it') + '<p>If you saved $40 a week, how many weeks of saving is your ' + m$(J.balance(s)) + ' left over? Round to the nearest tenth of a week.</p>' +
    (b.ok ? '<div class="note okb">Your answer: <b>' + esc(b.a) + ' weeks</b> ✓ Write it on your final receipt page.</div>' : '<div class="ansrow"><input class="inp ans" data-in="bonus" value="' + esc(U.ansIn.bonus != null ? U.ansIn.bonus : (b.a || '')) + '" aria-label="Weeks of saving"><span class="cur">weeks</span>' + U.btn('CHECK', 'bonus', { cls: 'sec' }) + '</div>' + (b.msg ? '<div class="mut">' + esc(b.msg) + '</div>' : ''))); };
/* ---------- done: status, confirmation, boarding pass ---------- */
U.done = () => {
  const s = U.S; const t = J.trip(s); const xp = J.xp(s); const st = J.status(xp.total); const o = J.opt(s);
  const conf = J.confNo(s);
  const m = /→\s*([A-Z]{3})/.exec(o.detail || ''); const drive = o.mode === 'Drive'; const dest = m ? m[1] : t.name.split(/[ &,·(]/)[0].toUpperCase().slice(0, 9);
  const passCls = 'pass ' + (s.custom.pass || 'classic') + (st && st.at >= 900 && s.custom.pass === 'gold' ? ' gold' : '');
  const pass = '<div class="' + passCls + '"><div class="pmain"><div class="kick">' + (t.cruise ? 'CRUISE BOARDING CARD' : (o.mode === 'Fly' ? 'BOARDING PASS' : (o.mode === 'Drive' ? 'ROAD TRIP PASS' : 'BUS PASS'))) + '</div><div class="route">' + U.flaps('CMH', 'md') + '<span class="arrow">' + ART.icon[o.mode === 'Fly' ? 'plane' : (o.mode === 'Drive' ? 'car' : 'bus')] + '</span>' + U.flaps(dest, 'md') + '</div><div class="pgrid"><div><span>PASSENGER</span><b>' + esc(s.name.toUpperCase()) + ' + 1</b></div><div><span>TRIP</span><b>' + esc(t.name.toUpperCase()) + '</b></div><div><span>STATUS</span><b>' + (st ? st.name.toUpperCase() : 'MEMBER') + '</b></div><div><span>CONF</span><b>' + esc(conf) + '</b></div></div></div><div class="pstub"><div class="kick">' + (drive ? 'MILES ROUND TRIP' : (t.cruise ? 'DECK' : 'GATE')) + '</div><div class="big2">' + (drive ? (o.miles || 0).toLocaleString() : (t.cruise ? '7' : (J.dayOf(s, 'checkout') + 1) + 'B')) + '</div>' + U.suitcaseSvg(s.custom.suitcase) + '</div></div>';
  const email = '<div class="email"><div class="emh"><div><b>Jet Set Bookings</b> &lt;bookings@jetset.trip&gt;</div><div class="mut sm">To: ' + esc(s.name) + '</div><div class="ems">You\'re booked: ' + esc(t.name) + ', 7 nights for 2</div></div><div class="emb"><p>Hi ' + esc(s.name.split(' ')[0]) + ',</p><p>Your trip is confirmed. Confirmation number <b>' + esc(conf) + '</b>.</p><div class="lines">' + J.ledger(s).map((l) => '<div><span>' + esc(l.item) + '</span><span>' + m$(l.amt) + '</span></div>').join('') + '<div class="tot"><span>Total paid</span><span>' + m$(J.spent(s)) + '</span></div><div><span>Left in your travel fund</span><span>' + m$(J.balance(s)) + '</span></div></div><p class="mut sm">Pack your ' + (t.intl ? 'passport and plug adapter' : 'ID') + '. Have a great trip!</p></div></div>';
  const tiers = J.STATUS.slice().reverse();
  return U.header('ARRIVED', 'TRIP COMPLETE · ' + t.name.toUpperCase()) + '<main class="wrap"><section class="main">' +
    '<div class="card dark statusc"><div class="buddyRow"><div class="medal" style="background:' + (st ? st.c : '#444') + '">' + (st ? st.name.split(' ')[0].toUpperCase() : '—') + '</div><div><div class="kick am">YOUR STATUS</div><div class="huge">' + (st ? st.name : 'Finished') + '</div><div class="mut2">' + xp.total + ' of 1,000 XP</div></div></div>' + U.statusBar(xp.total) +
    '<div class="rows">' + [['Steps completed', xp.steps, 400], ['Math checks (6)', xp.checks, 360], ['Receipt closeouts', xp.closes, 120], ['Smart choices', xp.smart, 120]].map((r) => '<div><span>' + r[0] + '</span><b>' + r[1] + ' / ' + r[2] + '</b></div>').join('') + '</div>' +
    '<p class="mut2">' + tiers.map((x) => x.name + ' ' + x.at).join(' · ') + '</p></div>' +
    '<div class="kick mt">Your boarding pass</div>' + pass + '<div class="ctarow">' + (U.codesFor(s, J.plan(s.settings.days).length).length ? U.btn('MY TRIP REPORT CARD', 'report') : '') + U.btn('PRINT PASS + POSTCARD', 'print', { cls: 'sec' }) + U.btn('DECORATE MY PASSPORT', 'goPassport', { cls: 'sec' }) + '</div>' +
    ((s.closes.pct && s.closes.pct.done && !U.codesFor(s, J.plan(s.settings.days).length).length) ? U.bonusCard() : '') +
    '<div class="kick mt">Confirmation email</div>' + email + '</section><aside class="side">' + U.receiptPaper(J.plan(s.settings.days).length - 1, true) + '</aside></main>' +
    '<div class="printonly">' + pass + '<div class="postcard"><div class="pcl"><div class="pct2">Greetings from</div>' + U.flaps(t.name.split(' ')[0].toUpperCase(), 'lg') + '<div class="mut">' + esc(t.base) + '</div></div><div class="pcr"><p>Dear ____________,</p><p>________________________________</p><p>________________________________</p><p>________________________________</p><p>From, ' + esc(s.name) + '</p></div></div></div>';
};
})();

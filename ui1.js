/* Jet Set UI part 1: shell, header, welcome, home, explore, survey, scratch, pick */
(function () {
'use strict';
const J = window.JS; const U = window.UI = {};
const esc = J.esc;
U.S = null; U.view = 'home'; U.sub = null; U.toasts = [];
U.save = () => { J.save(U.S); };
U.go = (view, sub) => { U.view = view; U.sub = sub == null ? null : sub; const h = '#' + view + (sub != null ? '/' + sub : ''); if (location.hash !== h) history.replaceState(null, '', h); U.render(); window.scrollTo(0, 0); };

/* ---------- small builders ---------- */
const LETTER = { amber: '#FFB000', green: '#7CE38B', white: '#F5F0E6', blue: '#7FB8FF' };
U.letterColor = () => LETTER[U.S.custom.letters] || LETTER.amber;
U.flaps = (txt, size, color) => {
  const c = color || U.letterColor(); const anim = U.S.custom.anim ? ' anim' : '';
  return '<span class="flaps ' + (size || '') + anim + '" role="img" aria-label="' + esc(txt) + '">' + String(txt).split('').map((ch, i) => ch === ' ' ? '<span class="fl fsp"></span>' : '<span class="fl" style="color:' + c + ';animation-delay:' + (i * 40) + 'ms"><span>' + esc(ch) + '</span></span>').join('') + '</span>';
};
U.btn = (label, act, opts) => { const o = opts || {}; return '<button type="button" class="btn ' + (o.cls || '') + '" data-a="' + act + '"' + (o.arg != null ? ' data-arg="' + esc(o.arg) + '"' : '') + (o.dis ? ' disabled' : '') + '>' + label + '</button>'; };
U.tag = (t, cls) => '<span class="tag ' + (cls || '') + '">' + esc(t) + '</span>';
U.card = (inner, cls) => '<div class="card ' + (cls || '') + '">' + inner + '</div>';
U.kick = (t) => '<div class="kick">' + esc(t) + '</div>';

/* ---------- header ---------- */
U.header = (title, kicker) => {
  const s = U.S; const xp = J.xp(s).total; const lb = J.statusBar(xp);
  // LEFT only moves when a receipt is closed, so it never gives away a check answer
  const bal = s.fund != null ? J.whole(J.shownBalance(s)) : '$?,???';
  const neg = s.fund != null && J.shownBalance(s) < 0;
  const pend = s.fund != null && J.unreconciled(s);
  const nav = [['home', 'HOME'], ['explore', 'EXPLORE'], ['trip', 'MY TRIP'], ['passport', 'PASSPORT']].map((n) => '<a href="#' + n[0] + '" data-nav="' + n[0] + '" class="nav' + ((U.view === n[0] || (n[0] === 'trip' && ['receipt', 'done'].includes(U.view))) ? ' on' : '') + '">' + n[1] + '</a>').join('');
  const p = J.plan(s.settings.days); const done = p.flat().filter((x) => s.steps[x]).length; const total = p.flat().length;
  const dots = p.flat().map((x) => '<span class="dot' + (s.steps[x] ? ' on' : '') + '" title="' + J.STEP_NAMES[x] + '"></span>').join('');
  return '<header class="hdr"><div class="hrow"><a href="#home" data-nav="home" class="logo">' + U.flaps('JET SET', 'sm') + '</a><nav aria-label="Main">' + nav + '</nav>' +
    '<div class="hstats"><span class="lvl">' + esc(lb.name.replace(' Flyer', '').toUpperCase()) + '</span><span class="xpw"><span class="xpt">' + lb.text + '</span><span class="bar"><span style="width:' + lb.pct + '%"></span></span></span>' +
    '<span class="left" title="' + (pend ? 'LEFT* updates when you close out the part' : 'Money left (rounded)') + '">LEFT' + (pend ? '*' : '') + '</span>' + U.flaps(bal, 'xs', neg ? '#FF8A7A' : '#7CE38B') + '</div></div>' +
    (U.pendingLink && s.started ? '<div class="nocls">You opened a class link for <b>' + esc(U.pendingLink.cls) + '</b>, but this trip started without it. ' + U.btn('USE MY CLASS LINK', 'useLink', { cls: 'sm' }) + '</div>' : '') +
    (U.linkNote && s.started ? '<div class="nocls">' + esc(U.linkNote) + '</div>' : '') +
    (J.isDefaultClass(s.settings) && s.started && !U.pendingLink ? '<div class="nocls">No class link: you\'re in the practice class JETSET. Ask your teacher for your class link.</div>' : '') +
    '<div class="hrow2"><div><div class="kick am">' + esc(kicker || '') + '</div><div class="ttl">' + U.flaps(title, 'lg') + '</div></div><div class="dots" aria-label="' + done + ' of ' + total + ' steps done">' + dots + '</div></div></header>';
};
U.dayKick = (step) => { const s = U.S; const d = J.dayOf(s, step); return 'PART ' + (d + 1) + ' OF ' + s.settings.days + ' · ' + J.STEP_NAMES[step].toUpperCase(); };

/* ---------- welcome ---------- */
U.welcome = () => {
  const s = U.S; const st = s.settings;
  return '<div class="welcome"><div class="wbox">' + U.flaps('JET SET', 'xl') +
    '<div class="wsub">A Real-World Vacation Simulation</div>' +
    '<p class="wlead">Take a survey, scratch off your travel fund, then plan and book a 7-day trip for two, in 5 parts. Prices are based on real 2026 prices, and every dollar has to add up.</p>' +
    '<label class="lab" for="nm">Your first name and last initial</label><input id="nm" class="inp" maxlength="24" value="' + esc(s.name) + '" data-in="name" autocomplete="off">' +
    '<div class="wset">' + (st.simple ? 'Simplified' : 'Standard') + (st.fixed ? ' · $5,000 budget' : '') + ' · class ' + esc(st.cls) + '</div>' +
    (U.linkNote ? '<div class="note warn">' + esc(U.linkNote) + '</div>' : '') +
    (J.isDefaultClass(st) && !U.linkNote ? '<div class="note warn"><b>No class link.</b> You opened Jet Set without your class link, so this is the practice class JETSET. Open the link your teacher gave you instead, or your teacher won\'t see that you\'re in their class.</div>' : '') +
    U.btn('START MY TRIP', 'start', { cls: 'big', dis: !s.name.trim() }) +
    '<details class="restore"' + (U.openRestore ? ' open' : '') + '><summary>Pick up where you left off on another Chromebook</summary><label class="lab" for="bk">Type your name above, then all your codes (from My Terminal or your passport book)</label><textarea id="bk" class="inp mono" rows="3" placeholder="Paste all your codes here, like XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"></textarea>' + U.btn('BRING BACK MY TRIP', 'restore', { cls: 'sec' }) + '</details>' +
    '<div class="wfoot"><a href="#privacy" data-nav="privacy">Privacy: nothing you type leaves this device</a></div></div></div>';
};

/* ---------- home: My Terminal ---------- */
U.home = () => {
  const s = U.S; const p = J.plan(s.settings.days); const cur = J.currentDay(s); const xp = J.xp(s); const st = J.status(xp.total);
  const rows = p.map((d, i) => d.map((step) => {
    const done = s.steps[step]; const open = J.stepOpen(s, step);
    const status = done ? '<span class="ok">BOOKED</span>' : (open ? '<span class="now">NOW BOARDING</span>' : '<span class="mut">LATER</span>');
    return '<tr' + (open && !done ? ' class="hl"' : '') + '><td>PART ' + (i + 1) + '</td><td><a href="#trip/' + step + '" data-a="openStep" data-arg="' + step + '">' + J.STEP_NAMES[step].toUpperCase() + '</a></td><td>' + status + '</td></tr>';
  }).join('') + (J.dayHasSpending(s, i) || i === 0 ? '<tr class="rc"><td>PART ' + (i + 1) + '</td><td><a href="#receipt/' + i + '" data-a="openReceipt" data-arg="' + i + '">' + (i === p.length - 1 ? 'FINAL RECEIPT' : 'RECEIPT CLOSEOUT') + '</a></td><td>' + (s.closedDays.includes(i) ? '<span class="ok">CLOSED</span>' : '<span class="mut">—</span>') + '</td></tr>' : '')).join('');
  const nxt = J.nextStep(s);
  const cta = s.finalDone ? U.btn('SEE MY TRIP SUMMARY', 'goDone', { cls: 'big' }) : (nxt && J.stepOpen(s, nxt) ? U.btn('CONTINUE: ' + J.STEP_NAMES[nxt].toUpperCase(), 'openStep', { cls: 'big', arg: nxt }) : U.btn('CLOSE OUT PART ' + (cur + 1), 'openReceipt', { cls: 'big', arg: cur }));
  const lastD = p.length - 1;
  const codes = U.codeList(s).map((x) => '<li><span class="mut sm">' + esc(x[0]) + '</span><br>' + x[1].map((c) => '<b class="pcode nowrap">' + J.chunkFmt(c) + '</b>').join('<br>') + '</li>').join('');
  const saveTxt = U.saveCodeTxt(s);
  const nst = J.nextStatus(xp.total);
  const badges = J.BADGES.map((b) => { const on = s.badges.includes(b.k); return '<div class="badge' + (on ? ' on' : '') + '" title="' + esc(b.d) + '"><svg class="pin" viewBox="0 0 100 104" width="52" height="54" aria-hidden="true">' + ART.uniq(ART.badges[b.k]) + '</svg><span>' + esc(b.name) + '</span><span class="bd">' + esc(b.d) + '</span></div>'; }).join('');
  const unl = J.UNLOCKS.map((u) => '<li class="' + (J.unlocked(s, u.k) ? 'on' : '') + '">' + (J.unlocked(s, u.k) ? '✓ ' : '<span class="lk">' + ART.icon.lock + '</span>') + esc(u.t) + '</li>').join('');
  return U.header('MY TERMINAL', 'HI ' + s.name.toUpperCase() + ' · PART ' + (cur + 1) + ' OF ' + s.settings.days) +
    '<main class="wrap"><section class="main">' +
    '<div class="board"><table><thead><tr><th>PART</th><th>STEP</th><th>STATUS</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="ctarow">' + cta + '</div>' +
    U.card(U.kick('Customize your terminal') + U.customizer(), 'cz') +
    '</section><aside class="side">' +
    U.card('<div class="buddyRow">' + U.buddySvg(s.custom.buddy) + '<div><div class="kick">Your status</div><div class="big2">' + (st ? st.name : 'No status yet') + '</div><div class="mut">' + xp.total + ' of 1,000 XP' + (nst ? ' · ' + nst.name.split(' ')[0] + ' at ' + nst.at : '') + '</div></div></div>' + U.statusBar(xp.total), 'dark') +
    U.card(U.kick('XP so far') + '<div class="rows">' + [['Steps', xp.steps, 400], ['Math checks', xp.checks, 360], ['Receipts', xp.closes, 120], ['Smart choices', xp.smart, 120]].map((r) => '<div><span>' + r[0] + '</span><b>' + r[1] + ' / ' + r[2] + '</b></div>').join('') + '</div>') +
    (codes ? U.card(U.kick('My part codes') + '<ul class="codes daycodes">' + codes + '</ul><p class="mut sm">Each closed part gives one code, and the last part gives a meal-plan code and a final code. Every code is 24 letters and numbers. Write each one in your passport book. Together they bring your trip back on any Chromebook.</p><label class="lab" for="savecode">All my codes, to copy and turn in</label><textarea id="savecode" class="inp mono savearea" rows="' + Math.max(2, U.saveCode(s).length) + '" readonly>' + esc(saveTxt) + '</textarea>' + U.btn(U.saveCopied ? 'COPIED ✓' : 'COPY MY CODES', 'copySave', { cls: 'sm' }) + (s.finalDone && U.codesFor(s, p.length).length ? ' ' + U.btn('MY TRIP REPORT CARD', 'report', { cls: 'sm' }) : '')) : U.card(U.kick('My part codes') + '<p class="mut sm">Close out Part 1 to get your first part code.</p>')) +
    U.card(U.kick('Long backup (optional)') + '<p class="mut sm">Your work saves on this Chromebook by itself, and your part codes bring it back anywhere. This longer code also keeps today\'s unfinished steps and your passport decorations.</p>' + U.btn(U.showBk ? 'HIDE LONG BACKUP' : 'SHOW LONG BACKUP', 'showBackup', { cls: 'sec' }) + (U.showBk ? '<textarea id="bkout" class="inp mono" rows="4" readonly>' + esc(U.bkText || 'Making your code…') + '</textarea>' + U.btn(U.bkCopied ? 'COPIED ✓' : 'COPY LONG BACKUP', 'copyBk', { cls: 'sm' }) : '') +
      '<div class="kick mt">Start over</div>' + (U.confirmReset ? '<div class="note warn">This erases the trip on this Chromebook. Your travel fund stays the same, and your codes can still bring the old trip back. Are you sure?</div>' + U.btn('YES, START OVER', 'startOver', { cls: 'sm' }) + ' ' + U.btn('KEEP MY TRIP', 'cancelReset', { cls: 'sec sm' }) : '<p class="mut sm">Only if your teacher says so.</p>' + U.btn('START OVER', 'startOver', { cls: 'sec sm' })), 'bkcard') +
    U.card(U.kick('Badges') + '<div class="badges">' + badges + '</div>') +
    U.card(U.kick('Unlocks') + '<ul class="unl">' + unl + '</ul>') +

    '</aside></main>';
};
U.statusBar = (xp) => '<div class="sbar"><div class="sfill" style="width:' + Math.min(100, xp / 10) + '%"></div>' + [[60, 'BRONZE'], [75, 'SILVER'], [90, 'GOLD'], [97.5, 'PLAT']].map((m, i) => '<span class="smark" style="left:' + m[0] + '%"></span><span class="slab' + (i % 2 ? ' up' : '') + '" style="left:' + m[0] + '%">' + m[1] + '</span>').join('') + '</div>';
const BUDDIES = { bear: ['#8B5A2B', '#D9A066'], fox: ['#D9622B', '#F5E6D3'], panda: ['#222', '#F5F5F5'], frog: ['#3E8E41', '#B5E3A8'], lion: ['#C98A1B', '#F3D27A'], penguin: ['#1F2A44', '#F5F5F5'] };
U.buddySvg = (k, size) => {
  const sz = size || 64; if (!k) return '<span class="buddy none" style="width:' + sz + 'px;height:' + sz + 'px">?</span>';
  const c = BUDDIES[k];
  return '<svg class="buddy" width="' + sz + '" height="' + sz + '" viewBox="0 0 64 64" role="img" aria-label="' + k + '"><circle cx="16" cy="14" r="9" fill="' + c[0] + '"/><circle cx="48" cy="14" r="9" fill="' + c[0] + '"/><circle cx="32" cy="34" r="24" fill="' + c[0] + '"/><ellipse cx="32" cy="42" rx="14" ry="11" fill="' + c[1] + '"/><circle cx="23" cy="30" r="3.5" fill="#141414"/><circle cx="41" cy="30" r="3.5" fill="#141414"/><ellipse cx="32" cy="38" rx="4" ry="3" fill="#141414"/><path d="M26 45 Q32 50 38 45" stroke="#141414" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>';
};
U.suitcaseSvg = (k) => {
  const col = { red: '#C0392B', teal: '#138D90', purple: '#6C3FA0', holo: 'url(#holo)' }[k] || '#555';
  return '<svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><defs><linearGradient id="holo" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#7FE7F5"/><stop offset=".5" stop-color="#E7A3F5"/><stop offset="1" stop-color="#F5E27F"/></linearGradient></defs><rect x="15" y="4" width="16" height="8" rx="3" fill="none" stroke="#333" stroke-width="3"/><rect x="5" y="11" width="36" height="30" rx="6" fill="' + col + '"/><rect x="12" y="11" width="4" height="30" fill="rgba(0,0,0,.25)"/><rect x="30" y="11" width="4" height="30" fill="rgba(0,0,0,.25)"/></svg>';
};
U.customizer = () => {
  const s = U.S; const c = s.custom; const opt = (group, key, label, unlockKey, swatch) => {
    const ok = !unlockKey || J.unlocked(s, unlockKey);
    return '<button type="button" class="sw' + (c[group] === key ? ' on' : '') + '" data-a="custom" data-arg="' + group + ':' + key + '"' + (ok ? '' : ' disabled title="Locked"') + '>' + (swatch || '') + '<span>' + (ok ? '' : '<span class="lk">' + ART.icon.lock + '</span>') + label + '</span></button>';
  };
  const lt = (k) => '<span class="chip" style="background:#232323;color:' + LETTER[k] + '">A</span>';
  return '<div class="czg"><div class="czl">Board letters</div>' + opt('letters', 'amber', 'Amber', null, lt('amber')) + opt('letters', 'green', 'Green', 'letters1', lt('green')) + opt('letters', 'white', 'Chalk', 'white', lt('white')) + opt('letters', 'blue', 'Blue', 'blue', lt('blue')) +
    (J.unlocked(s, 'rare') ? '<label class="tog"><input type="checkbox" data-in="anim"' + (c.anim ? ' checked' : '') + '> Animated flaps</label>' : '') + '</div>' +
    '<div class="czg"><div class="czl">Travel buddy</div>' + ['bear', 'fox', 'panda', 'frog'].map((b) => opt('buddy', b, b[0].toUpperCase() + b.slice(1), 'buddy', U.buddySvg(b, 34))).join('') + ['lion', 'penguin'].map((b) => opt('buddy', b, b[0].toUpperCase() + b.slice(1), 'blue', U.buddySvg(b, 34))).join('') + '</div>' +
    '<div class="czg"><div class="czl">Suitcase</div>' + ['red', 'teal', 'purple'].map((k) => opt('suitcase', k, k[0].toUpperCase() + k.slice(1), 'stk1', U.suitcaseSvg(k))).join('') + opt('suitcase', 'holo', 'Holographic', 'rare', U.suitcaseSvg('holo')) + '</div>' +
    '<div class="czg"><div class="czl">Background</div>' + opt('bg', 'board', 'Board', null) + opt('bg', 'sunset', 'Sunset', 'stk3') + opt('bg', 'palms', 'Palms', 'stk3') + opt('bg', 'night', 'Night sky', 'bg2') + '</div>' +
    '<div class="czg"><div class="czl">Boarding pass</div>' + opt('pass', 'classic', 'Classic') + opt('pass', 'retro', 'Retro', 'stk2') + opt('pass', 'mint', 'Mint', 'stk2') + opt('pass', 'gold', 'Gold edge', 'goldpass') + '</div>';
};

/* ---------- explore ---------- */
U.REGIONS = ['All', 'Road trips', 'Fly or drive', 'Mostly fly', 'Parks & adventure', 'Europe', 'Latin America & Caribbean', 'Asia & Pacific', 'Cruises'];
U.explore = () => {
  const s = U.S; const f = U.exf || (U.exf = { region: 'All', q: '', sort: 'low' });
  let list = J.TRIPS.filter((t) => (f.region === 'All' || t.region === f.region) && (!f.q || (t.name + ' ' + t.base).toLowerCase().includes(f.q.toLowerCase())));
  list = list.sort((a, b) => f.sort === 'low' ? a.range[0] - b.range[0] : (f.sort === 'high' ? b.range[1] - a.range[1] : a.name.localeCompare(b.name)));
  const chips = U.REGIONS.map((r) => '<button type="button" class="chipb' + (f.region === r ? ' on' : '') + '" data-a="exRegion" data-arg="' + esc(r) + '">' + esc(r.toUpperCase()) + '</button>').join('');
  const rows = list.map((t) => '<tr data-a="exOpen" data-arg="' + t.id + '" tabindex="0"><td class="dest">' + esc(t.name.toUpperCase()) + '</td><td class="hideS">' + esc(t.base) + '</td><td>' + esc(t.region.toUpperCase()) + '</td><td class="am">' + J.whole(t.range[0]) + '–' + J.whole(t.range[1]) + '</td><td>' + (s.viewed.includes(t.id) ? '<span class="ok">SEEN</span>' : '<span class="mut">VIEW</span>') + '</td></tr>').join('');
  const open = U.sub ? J.byId(U.sub) : null;
  return U.header('EXPLORE', '63 TRIPS · 7 DAYS · 2 TRAVELERS · BUDGETS FOR A DUO') +
    '<main class="wrap"><section class="main"><div class="exbar">' + chips + '</div><div class="exbar"><input class="inp" placeholder="Search a place" value="' + esc(f.q) + '" data-in="exq" aria-label="Search trips"><select class="inp" data-in="exsort" aria-label="Sort"><option value="low"' + (f.sort === 'low' ? ' selected' : '') + '>Cheapest first</option><option value="high"' + (f.sort === 'high' ? ' selected' : '') + '>Priciest first</option><option value="az"' + (f.sort === 'az' ? ' selected' : '') + '>A to Z</option></select></div>' +
    '<div class="board"><table><thead><tr><th>DESTINATION</th><th class="hideS">WHERE</th><th>TYPE</th><th>BUDGET FOR 2</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' +
    '<aside class="side">' + (open ? U.tripDetail(open) : U.card(U.kick('How budgets work') + '<p>Each range runs from the cheapest way to do the trip to the splurge version: first class, the fanciest room, every activity and fancy dinners.</p><p class="mut">You\'ll find out your own travel fund after the survey.</p>')) + '</aside></main>';
};
U.tripDetail = (t) => {
  const fx = t.cur !== 'USD' ? '<div class="fxbox"><b>1 ' + esc(t.cur) + ' = $' + t.fx + '</b><div class="mut sm">Prices on this trip are in ' + esc(t.cur) + '</div></div>' : '';
  const sample = t.lodging.map((l) => '<li>' + esc(l.name) + ' <span class="mut">· ' + esc(l.kind) + '</span></li>').join('');
  const acts = t.acts.slice(0, 6).map((a) => '<li>' + esc(a.name) + '</li>').join('');
  const how = t.travel.map((o) => o.mode).filter((v, i, a) => a.indexOf(v) === i).join(' or ');
  return '<div class="card"><div class="kick">' + esc(t.region) + '</div><h3>' + esc(t.name) + '</h3><div class="mut">' + esc(t.base) + '</div>' +
    '<div class="big2 am2">' + J.whole(t.range[0]) + '–' + J.whole(t.range[1]) + '</div><div class="mut sm">for 2 travelers · ' + esc(how) + '</div>' + fx +
    '<div class="kick mt">Places to stay</div><ul class="ul">' + sample + '</ul><div class="kick mt">Things to do</div><ul class="ul">' + acts + '</ul>' +
    '<div class="kick mt">Try the local food</div><p>' + esc(t.food.local) + '</p>' + (U.S.steps.scratch && !U.S.trip ? U.btn('SEE IF IT FITS MY FUND', 'openStep', { arg: 'pick', cls: 'sec' }) : '') + '</div>';
};

/* ---------- survey ---------- */
U.survey = () => {
  const s = U.S; const a = s.survey; const done = s.steps.survey;
  const qs = J.SURVEY.map((q, i) => '<fieldset class="q"' + (done ? ' disabled' : '') + '><legend><span class="qn">' + (i + 1) + '</span>' + esc(q.q) + (i === 5 ? ' <span class="tag blue">MONEY HABITS</span>' : '') + '</legend><div class="opts">' + q.o.map((o) => '<label class="opt' + (a[q.k] === o[0] ? ' on' : '') + '"><input type="radio" name="' + q.k + '" value="' + o[0] + '" data-in="survey"' + (a[q.k] === o[0] ? ' checked' : '') + '>' + esc(o[1]) + '</label>').join('') + '</div></fieldset>').join('');
  const n = J.SURVEY.filter((q) => a[q.k]).length;
  return U.header('SURVEY', U.dayKick('survey')) + '<main class="wrap"><section class="main">' + U.stepTabs('survey') +
    '<p class="lead">Questions 1–5 find trips that fit what you like. Questions 6–10 are about money habits. ' + (s.settings.fixed ? 'Your class has a set budget of $5,000, so these won\'t change your fund. Answer them honestly anyway.' : 'They shape your scratch-off travel fund.') + '</p>' + qs +
    '<div class="ctarow">' + (done ? U.btn('NEXT: SCRATCH-OFF', 'openStep', { arg: 'scratch', cls: 'big' }) : U.btn('SUBMIT SURVEY (' + n + '/10)', 'surveyDone', { cls: 'big', dis: n < 10 })) + '</div></section>' +
    '<aside class="side">' + U.card(U.kick('Why it matters') + (s.settings.fixed ? '<p>Everyone in your class gets the same $5,000 fund. Questions 1–5 still pick your trip matches.</p>' : '<p>Savers and early planners start with more money. Big spenders start with less, but every fund is enough for real trips.</p>')) + '</aside></main>';
};

/* ---------- scratch-off ---------- */
U.scratch = () => {
  const s = U.S; const done = s.steps.scratch;
  const amt = s.fund != null ? J.whole(s.fund) : '';
  const jack = s.card === 'jackpot'; const bonus = s.card === 'bonus';
  const counts = s.fund != null ? (() => { let c = 0, st = 0, l = 0; J.TRIPS.forEach((t) => { const f = J.fit(s, t); if (f === 'comfortable') c++; else if (f === 'stretch') st++; else l++; }); return { c, st, l }; })() : null;
  const reveal = s.scratched ? '<div class="reveal"><div class="kick ' + (jack ? 'am' : 'grn') + '">' + (jack ? 'JACKPOT!' : (bonus ? 'BONUS CARD!' : (s.card === 'fixed' ? 'CLASS BUDGET' : 'STANDARD CARD · YOUR TRAVEL FUND'))) + '</div>' + U.flaps(amt, 'xl', jack ? '#FFB000' : '#7CE38B') +
    '<p>' + (bonus ? 'A bonus card pays 15% more than a regular card would for your answers. ' : '') + (jack ? 'More than most trips cost. Dream big, spend smart.' : counts.c + ' trips fit comfortably. ' + counts.st + ' more are a stretch.' + (counts.l ? ' ' + counts.l + ' are out of reach.' : '')) + '</p></div>' : '';
  return U.header('SCRATCH', U.dayKick('scratch')) + '<main class="wrap"><section class="main center">' + U.stepTabs('scratch') +
    '<div class="ticket"><div class="tkhd"><span>JET SET TRAVEL FUND</span><span>NO. ' + String(s.seed % 100000).padStart(5, '0') + '</span></div>' +
    '<div class="scratchwrap"><div class="under">' + (s.fund != null ? U.flaps(amt, 'lg', jack ? '#FFB000' : '#7CE38B') : '') + '</div>' + (s.scratched ? '' : '<canvas id="scr" width="520" height="150" aria-label="Scratch area. Drag or tap to scratch."></canvas>') + '</div>' +
    '<div class="tkft">For 2 travelers · 7 days · spend it however you like</div></div>' +
    (s.scratched ? '' : '<p class="mut">Drag across the silver to scratch. ' + U.btn('OR TAP TO REVEAL', 'reveal', { cls: 'sec sm' }) + '</p>') + reveal +
    '<div class="ctarow">' + (done ? U.btn('NEXT: PICK YOUR TRIP', 'openStep', { arg: 'pick', cls: 'big' }) : (s.scratched ? U.btn('KEEP MY FUND', 'scratchDone', { cls: 'big' }) : '')) + '</div></section></main>';
};
U.initScratch = () => {
  const cv = document.getElementById('scr'); if (!cv) return;
  const ctx = cv.getContext('2d'); const g = ctx.createLinearGradient(0, 0, 520, 150); g.addColorStop(0, '#B8B8B8'); g.addColorStop(0.5, '#DADADA'); g.addColorStop(1, '#A9A9A9');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 520, 150); ctx.fillStyle = '#7A7A7A'; ctx.font = 'bold 22px Arial'; ctx.textAlign = 'center'; ctx.fillText('SCRATCH HERE', 260, 82);
  let down = false; let n = 0;
  const pos = (e) => { const r = cv.getBoundingClientRect(); const p = e.touches ? e.touches[0] : e; return [(p.clientX - r.left) * 520 / r.width, (p.clientY - r.top) * 150 / r.height]; };
  const rub = (e) => { if (!down) return; e.preventDefault(); const [x, y] = pos(e); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill(); n++; if (n > 70) { U.act.reveal(); } };
  cv.addEventListener('pointerdown', (e) => { down = true; rub(e); }); cv.addEventListener('pointermove', rub); window.addEventListener('pointerup', () => { down = false; });
};

/* ---------- pick ---------- */
U.pick = () => {
  const s = U.S; const ranked = J.rankTrips(s); const showAll = U.pickAll; const pr = U.pickRegion || 'All';
  const list = (showAll ? ranked.filter((x) => pr === 'All' || x.t.region === pr) : ranked.slice(0, 12));
  const pchips = showAll ? '<div class="exbar">' + U.REGIONS.map((r) => '<button type="button" class="chipb' + (pr === r ? ' on' : '') + '" data-a="pickRegion" data-arg="' + esc(r) + '">' + esc(r.toUpperCase()) + '</button>').join('') + '</div>' : '';
  const fitTag = { comfortable: U.tag('FITS COMFORTABLY', 'grn'), stretch: U.tag('A STRETCH', 'amb'), locked: U.tag('OUT OF REACH', 'red') };
  const cards = list.map((x) => { const t = x.t; const f = J.fit(s, t); const chosen = s.trip === t.id;
    return '<article class="trip' + (chosen ? ' chosen' : '') + (f === 'locked' ? ' lockd' : '') + '"><div class="tm"><div class="pct">' + x.m + '%</div><div class="mut sm">MATCH</div></div><div class="tb"><h3>' + esc(t.name) + '</h3><div class="mut">' + esc(t.base) + ' · ' + esc(t.region) + '</div><div class="tags">' + fitTag[f] + U.tag(t.tags.view.toUpperCase()) + U.tag(t.tags.day.toUpperCase()) + (t.cur !== 'USD' ? U.tag(t.cur) : '') + '</div></div><div class="tp"><div class="mut sm">BUDGET FOR 2</div><div class="am2 b">' + J.whole(t.range[0]) + '–' + J.whole(t.range[1]) + '</div>' +
      (s.steps.pick ? (chosen ? U.tag('YOUR TRIP', 'grn') : '') : (f === 'locked' ? '' : U.btn('CHOOSE', 'chooseTrip', { arg: t.id, cls: 'sm' }))) + '</div></article>'; }).join('');
  const t = J.trip(s);
  const confirm = (!s.steps.pick && t) ? U.card('<div class="kick">You picked</div><h3>' + esc(t.name) + '</h3><p>Your fund is ' + J.whole(s.fund) + '. The cheapest way to do this trip starts around ' + J.whole(t.range[0]) + '.</p><p class="mut sm">Once you lock it in, you\'re going. You can\'t switch trips later.</p>' + U.btn('LOCK IN THIS TRIP', 'pickDone', { cls: 'big' }), 'dark') : '';
  return U.header('MATCHES', U.dayKick('pick')) + '<main class="wrap"><section class="main">' + U.stepTabs('pick') +
    '<p class="lead">Your fund: <b>' + J.whole(s.fund) + '</b>. Trips are sorted by how well they match your survey.' + (showAll ? '' : ' Looking for a cruise or something else? Tap <b>SHOW ALL 63 TRIPS</b>.') + '</p>' + pchips + cards +
    '<div class="ctarow">' + (s.steps.pick ? U.btn('NEXT: GETTING THERE', 'openStep', { arg: 'travel', cls: 'big' }) : U.btn(showAll ? 'SHOW TOP 12' : 'SHOW ALL 63 TRIPS', 'pickAll', { cls: 'sec' })) + '</div></section>' +
    '<aside class="side">' + confirm + U.card(U.kick('Fits comfortably') + '<p>Your fund covers at least the middle of this trip\'s range.</p>' + U.kick('A stretch') + '<p>You can do it, but you\'ll need cheaper choices.</p>' + U.kick('Out of reach') + '<p>Even the cheapest way costs more than your fund.</p>') + '</aside></main>';
};

/* step tabs within My Trip */
U.stepTabs = (cur) => {
  const s = U.S; const p = J.plan(s.settings.days);
  return '<nav class="steps" aria-label="Trip steps">' + p.map((d, i) => '<span class="sday">D' + (i + 1) + '</span>' + d.map((st) => {
    const open = J.stepOpen(s, st); const done = s.steps[st];
    return '<a href="#trip/' + st + '" class="stp' + (st === cur ? ' on' : '') + (done ? ' done' : '') + (open ? '' : ' off') + '" ' + (open ? 'data-a="openStep" data-arg="' + st + '"' : 'aria-disabled="true"') + '>' + (done ? '✓ ' : '') + J.STEP_NAMES[st] + '</a>';
  }).join('')).join('') + '</nav>';
};
})();

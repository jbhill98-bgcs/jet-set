/* Jet Set core: state, money engine, XP, codes, saving */
(function () {
'use strict';
const J = window.JS = {};
const TRIPS = window.TRIPS;
J.TRIPS = TRIPS;
/* ---------- data clean-up (from the playtest) ---------- */
(() => {
  const r = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
  const PER = /jacket|shoes|boots|poncho|bottle|clothes|shirt|layers|snorkel|phone pouch|rain gear|hat\b/i;
  TRIPS.forEach((t) => {
    t.travel.forEach((o) => { o.detail = o.detail.replace(/\s*\([^)]*(\$|one way)[^)]*\)/i, ''); o.detail = o.detail.replace(/,? nonstop on budget airlines/i, ', nonstop'); });
    const out = [];
    t.must.forEach((m) => {
      const fx = m.cur === 'USD' ? 1 : t.fx;
      if (/rental car/i.test(m.name) && /gas/.test(m.unit)) {
        out.push({ ...m, unit: 'per day', qty: 7, qlabel: '× 7 days', usd: r(m.price * 7 * fx) });
        out.push({ id: m.id + 'g', name: 'Gas for the rental car', price: 33.2, unit: 'for the week', cur: 'USD', sym: '$', qty: 1, qlabel: '× 1', usd: 33.2, flag: m.flag, src: m.src });
        return;
      }
      if (/^Passport/.test(m.name) && m.qty === 2 && m.price > 0) {
        const card = /card/i.test(m.name); const kid = card ? 50 : 135; const base = m.name.replace(/\s*\(.*\)$/, '');
        const note = /\((.*)\)/.exec(m.name); const why = note && !/new adult/.test(note[1]) ? ', ' + note[1] : '';
        out.push({ ...m, name: base + ' (adult' + why + ')', unit: 'each', qty: 1, qlabel: '× 1 adult', usd: r(m.price * fx) });
        out.push({ ...m, id: m.id + 'k', name: base + ' (under 16' + why + ')', price: kid, unit: 'each', qty: 1, qlabel: '× 1 student', usd: r(kid * fx) });
        return;
      }
      if (m.qty === 1 && m.unit === 'each' && m.flag !== 'optional') {
        if (PER.test(m.name)) { out.push({ ...m, unit: 'per person', qty: 2, qlabel: '× 2 travelers', usd: r(m.price * 2 * fx) }); return; }
        out.push({ ...m, unit: 'to share', qlabel: '× 1 (you share it)' }); return;
      }
      out.push(m);
    });
    t.must = out;
    t.range[0] = Math.max(t.range[0], Math.ceil(t.minCost / 50) * 50);
    const ferry = t.id === 'greece' && t.acts.find((a) => /^Ferry/.test(a.name));
    if (ferry) { t.acts = t.acts.filter((a) => a !== ferry); t.must.unshift({ id: 'mferry', name: 'Ferry Athens ↔ islands', price: ferry.price, unit: ferry.unit, cur: t.cur, sym: t.sym, qty: 4, qlabel: ferry.qlabel, usd: ferry.usd, flag: '', src: ferry.src }); }
    t.lodging.forEach((l) => {
      if (/per person rate shown per cabin night/i.test(l.fees)) l.fees = 'Cabin for 2, per night · tours included';
      const nf = (v) => { const n = Number(String(v).replace(/[,$]/g, '')); return isNaN(n) ? v : (n % 1 ? n.toFixed(2) : n.toLocaleString('en-US')); };
      l.lines.forEach((x) => { if (typeof x[1] === 'string') { x[1] = x[1].replace(/^(\d+\.\d)(?=\s)/, '$10'); if (/^one time$/i.test(x[1])) x[1] = l.sym + nf(x[2]) + ', one time'; } });
      if (/^Cook makes breakfast$/i.test(l.tradeoff || '')) l.tradeoff = 'A cook comes with the villa (you still pay for food)';
      if (l.cur !== 'USD' && !t.cruise) { // book in dollars: every line is converted to dollars; the local total is what Check 3 asks for
        const fx = l.fx; const rr = (x) => Math.round(Number((x * 100).toFixed(6))) / 100; const usd = (v) => rr(v * fx);
        const first = (v) => Number(String(v).replace(/[^0-9.,]/g, ' ').trim().split(/\s+/)[0].replace(/,/g, ''));
        const out = []; let run = 0; let room = 0;
        l.lines.forEach((x, i) => { const v = String(x[1]); let txt; let amt;
          if (/%/.test(v)) { const pct = first(v); const base = /of room/i.test(v) ? room : run; amt = rr(base * pct / 100); txt = v; }
          else if (/one time/i.test(v)) { amt = usd(x[2]); txt = '$' + amt.toFixed(2) + ', one time'; }
          else { const m = v.match(/^\D*([\d.,]+)\s*×\s*(.*)$/); const u = usd(first(m ? m[1] : v)); const mult = (m ? m[2] : '').match(/\d+/g) || []; amt = rr(mult.reduce((a2, k) => a2 * Number(k), u)); txt = '$' + u.toFixed(2) + ' × ' + (m ? m[2] : '1'); }
          if (i === 0) room = amt; run = rr(run + amt); out.push([x[0], txt, amt]); });
        const places = t.whole ? 0 : 2; const loc = Number((run / fx).toFixed(places));
        l.native = { cur: l.cur, sym: l.sym, fx, whole: !!t.whole, total: loc, nightly: l.nightly };
        l.lines = out; l.total = run; l.usd = run; l.nightly = usd(l.nightly); l.cur = 'USD'; l.sym = '$';
      }
      const parts = l.lines.slice(1).map((x) => {
        const n = x[0]; const v = x[1];
        if (/% of/.test(v)) return n + ' ' + v.split(' of')[0];
        if (/people/.test(v)) return n + ' ' + l.sym + nf(v.split(' ×')[0]) + ' per person, per night';
        if (/nights/.test(v)) return n + ' ' + l.sym + nf(v.split(' ×')[0]) + ' per night';
        if (/one time/.test(v)) return n + ' ' + l.sym + nf(x[2]) + ' one time';
        return n;
      });
      if (parts.length) { const extra = /included|bring/i.exec(l.fees) ? ' · ' + l.fees.split('·').filter((p) => /included|bring/i.test(p)).map((p) => p.trim()).join(' · ') : ''; l.fees = parts.join(' + ') + extra; }
    });
  });
})();
J.byId = (id) => TRIPS.find((t) => t.id === id);

/* ---------- helpers ---------- */
const r2 = (x) => Math.round(Number((x * 100).toFixed(6))) / 100;
J.r2 = r2;
J.money = (x, opts) => {
  const neg = x < 0; const v = Math.abs(x);
  const s = v.toLocaleString('en-US', { minimumFractionDigits: opts && opts.whole ? 0 : 2, maximumFractionDigits: opts && opts.whole ? 0 : 2 });
  return (neg ? '−$' : '$') + s;
};
J.whole = (x) => J.money(Math.round(x), { whole: true });
J.local = (x, t) => {
  const sym = t.sym || '$';
  const whole = t.whole;
  const s = Number(x).toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
  return sym + s;
};
J.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
J.hash = (str) => { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
J.rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
J.parseNum = (s) => { if (s == null) return NaN; const c = String(s).replace(/[$,\s€£¥₩%]/g, '').replace(/^−/, '-'); if (c === '' || isNaN(Number(c))) return NaN; return Number(c); };

/* ---------- settings / class links ---------- */
const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
J.B32 = B32;
J.defaultSettings = () => ({ days: 5, simple: false, fixed: false, cls: 'JETSET', ch: J.clsHash('JETSET') });
J.encodeSettings = (s) => {
  const daysIdx = { 2: 0, 3: 1, 5: 2 }[s.days];
  const bits = daysIdx | (s.simple ? 4 : 0) | (s.fixed ? 8 : 0);
  const cls = (s.cls || 'JETSET').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'JETSET';
  const chk = J.hash(cls + ':' + bits + ':jetset') % 1024;
  return cls + '-' + B32[bits] + B32[chk >> 5] + B32[chk & 31];
};
J.decodeSettings = (code) => {
  const m = /^([A-Z0-9]{1,8})-([A-Z2-9]{3})$/.exec(String(code || '').toUpperCase());
  if (!m) return null;
  const bits = B32.indexOf(m[2][0]); const chk = (B32.indexOf(m[2][1]) << 5) | B32.indexOf(m[2][2]);
  if (bits < 0 || bits > 15 || (bits & 3) === 3) return null;
  if (J.hash(m[1] + ':' + bits + ':jetset') % 1024 !== chk) return null;
  return { days: 5, simple: !!(bits & 4), fixed: !!(bits & 8), cls: m[1], ch: J.clsHash(m[1]) };
};

/* ---------- check codes ---------- */
// 30 bits: type(4) value(22) checksum(4), masked by class salt
J.CODE_TYPES = { 1: 'Check 1 · Fare or gas watch', 2: 'Check 2 · Getting there', 3: 'Check 3 · Lodging', 4: 'Check 4 · Activities', 5: 'Check 5 · One day of meals', 6: 'Check 6 · Required costs', 7: 'Gate 1 receipt', 8: 'Gate 2 receipt', 9: 'Gate 3 receipt', 10: 'Gate 4 receipt', 11: 'Gate 5 receipt', 12: 'Final · percent spent', 13: 'Gate code (no spending)' };
J.makeCode = (type, value, cls) => {
  const v = Math.max(0, Math.min((1 << 22) - 1, Math.round(value)));
  const chk = (J.hash(type + ':' + v) & 15);
  let n = ((type & 15) << 26) | (v << 4) | chk;
  const mask = J.hash('salt:' + (cls || 'JETSET')) & 0x3FFFFFFF;
  n = (n ^ mask) >>> 0;
  let s = '';
  for (let i = 5; i >= 0; i--) s += B32[(n >>> (i * 5)) & 31];
  return s.slice(0, 3) + '-' + s.slice(3);
};
J.readCode = (code, cls) => {
  const c = String(code || '').toUpperCase().replace(/[^A-Z2-9]/g, '');
  if (c.length !== 6) return null;
  let n = 0;
  for (const ch of c) { const i = B32.indexOf(ch); if (i < 0) return null; n = n * 32 + i; }
  const mask = J.hash('salt:' + (cls || 'JETSET')) & 0x3FFFFFFF;
  n = (n ^ mask) >>> 0;
  const type = (n >>> 26) & 15; const v = (n >>> 4) & ((1 << 22) - 1); const chk = n & 15;
  if (!J.CODE_TYPES[type] || (J.hash(type + ':' + v) & 15) !== chk) return null;
  return { type, label: J.CODE_TYPES[type], value: v };
};

// a student may write S for 5, Z for 2 or B for 8 (and the reverse) when copying split-flap letters
const LOOK = { S: '5', '5': 'S', Z: '2', '2': 'Z', B: '8', '8': 'B', G: '6', '6': 'G' };
J.readCodeFor = (code, cls, want) => {
  const c = String(code || '').toUpperCase().replace(/O/g, '0').replace(/[^A-Z0-9]/g, '').replace(/0/g, 'Q').replace(/1/g, 'L').replace(/I/g, 'L');
  if (c.length !== 6) return { err: 'len' };
  const exact = J.readCode(c, cls);
  const ok = (r) => r && (!want || want.includes(r.type));
  if (ok(exact)) return exact;
  // try look-alike swaps
  const pos = []; for (let i = 0; i < 6; i++) if (LOOK[c[i]]) pos.push(i);
  const hits = [];
  for (let mask = 1; mask < (1 << pos.length); mask++) {
    const a = c.split(''); pos.forEach((p, j) => { if (mask & (1 << j)) a[p] = LOOK[a[p]]; });
    const r = J.readCode(a.join(''), cls); if (ok(r)) hits.push({ ...r, fixed: a.slice(0, 3).join('') + '-' + a.slice(3).join('') });
  }
  if (hits.length === 1) return hits[0];
  if (exact && want) return { err: 'slot', found: exact };
  return { err: 'nomatch' };
};
/* ---------- gate codes: every code is exactly 24 characters ---------- */
// code = [order 4 bits][continues 1 bit][100 bits of saved choices][15-bit checksum], 6 groups of 4
J.CODE_LEN = 24; J.CODE_BITS = 100;
J.bitW = () => { const b = []; return { b, w(v, n) { for (let i = n - 1; i >= 0; i--) b.push((v >>> i) & 1); } }; };
J.bitR = (bits) => { let p = 0; return { r(n) { let v = 0; for (let i = 0; i < n; i++) v = v * 2 + (bits[p++] || 0); return v; }, left: () => bits.length - p }; };
const toChars = (bits) => { let s = ''; for (let i = 0; i < bits.length; i += 5) { let v = 0; for (let j = 0; j < 5; j++) v = v * 2 + (bits[i + j] || 0); s += B32[v]; } return s; };
const toBits = (str) => { const b = []; for (const ch of str) { const v = B32.indexOf(ch); for (let i = 4; i >= 0; i--) b.push((v >>> i) & 1); } return b; };
const sumOf = (str, ctx) => J.hash(str + '|' + ctx) & 0x7FFF;
J.chunkCtx = (seed, ch) => 'S' + seed + ':' + ch;
// scramble the saved bits so codes look random (no long runs of AAAA), and unscramble on reading
const maskBits = (idx, ctx) => { const r = J.rng(J.hash('mask:' + idx + ':' + ctx)); const m = []; for (let i = 0; i < J.CODE_BITS; i++) m.push(r() < 0.5 ? 1 : 0); return m; };
// the first code's trip number (first 16 bits) is scrambled the same for everyone; the rest is scrambled by that trip number
const mask0 = (seed) => { const a = maskBits(0, 'J'); const b = maskBits(0, 'T' + seed); return a.map((x, i) => (i < 16 ? x : b[i])); };
const seedOf = (bits) => bits.slice(0, 16).reduce((v, q) => v * 2 + q, 0);
J.codeMake = (idx, more, bits, ctx) => {
  const mk = idx === 0 ? mask0(seedOf(bits)) : maskBits(idx, ctx); const w = J.bitW(); w.w(idx, 4); w.w(more ? 1 : 0, 1); for (let i = 0; i < J.CODE_BITS; i++) w.b.push((bits[i] || 0) ^ mk[i]);
  const body = toChars(w.b); const c = sumOf(body, ctx);
  return body + B32[(c >> 10) & 31] + B32[(c >> 5) & 31] + B32[c & 31];
};
J.chunkFmt = (c) => (c.match(/.{1,4}/g) || []).join('-');
// pull the code letters out of whatever a student typed or pasted (labels like "Day 1:" are fine)
J.codeTokens = (txt) => {
  const up = String(txt || '').toUpperCase().replace(/\b(DAYS?|PARTS?|GATES?|FINAL|MEALS?|PLAN|CODES?|FOOD|TRIP|MY|AND|THE)\b/g, ' ');
  const toks = up.split(/[^A-Z0-9]+/).filter((t) => t.length >= 3);
  const bad = toks.some((t) => /[IO01]/.test(t));
  return { raw: toks.filter((t) => !/[IO01]/.test(t)).join(''), bad };
};
// returns {codes:[{idx,more,bits,str,fixed}], err, errCode}
J.codeParse = (txt) => {
  const tk = J.codeTokens(txt); const raw = tk.raw;
  if (!raw) return { codes: [], err: tk.bad ? 'chars' : 'empty' };
  const n = Math.floor(raw.length / J.CODE_LEN); const out = []; let err = '', errCode = null;
  const ok = (x, ctx) => sumOf(x.slice(0, -3), ctx) === toBits(x.slice(-3)).reduce((v, q) => v * 2 + q, 0);
  const LOOK = { S: '5', 5: 'S', Z: '2', 2: 'Z', B: '8', 8: 'B', G: '6', 6: 'G' };
  const strs = []; for (let k = 0; k < n; k++) strs.push(raw.slice(k * J.CODE_LEN, (k + 1) * J.CODE_LEN));
  const head = (x) => { const b = toBits(x.slice(0, 1)); return { idx: (b[0] << 3) | (b[1] << 2) | (b[2] << 1) | b[3], more: b[4] }; };
  // the first code (order 0) carries the trip number that ties the rest together
  const fix = (x, ctx) => { if (ok(x, ctx)) return { str: x, fixed: '' }; const pos = []; for (let i = 0; i < x.length; i++) if (LOOK[x[i]]) pos.push(i); const hits = []; const lim = Math.min(pos.length, 8); for (let m = 1; m < (1 << lim); m++) { const z = x.split(''); for (let j = 0; j < lim; j++) if (m & (1 << j)) z[pos[j]] = LOOK[z[pos[j]]]; const y = z.join(''); if (ok(y, ctx)) hits.push(y); } return hits.length === 1 ? { str: hits[0], fixed: x } : null; };
  let first = null; for (const x of strs) { const f = fix(x, 'J'); if (f && head(f.str).idx === 0) { first = f; break; } }
  if (!first) return { codes: [], err: strs.length ? 'sum' : 'short', errCode: 0 };
  const unmask = (b, idx, c) => { const mk = maskBits(idx, c); return b.map((x, i) => x ^ (mk[i] || 0)); };
  const fraw = toBits(first.str.slice(0, -3)).slice(5); const s16 = seedOf(unmask(fraw, 0, 'J')); const m0 = mask0(s16); const fb = fraw.map((x, i) => x ^ (m0[i] || 0)); const R0 = J.bitR(fb); const seed = R0.r(16); const ch = R0.r(10); const ctx = J.chunkCtx(seed, ch);
  strs.forEach((x, k) => {
    if (x === first.str || x === first.fixed) { out.push({ idx: 0, more: head(first.str).more, bits: fb, str: first.str, fixed: first.fixed }); return; }
    const f = fix(x, ctx); if (!f) { if (!err) { err = 'sum'; errCode = k; } return; }
    const h = head(f.str); out.push({ idx: h.idx, more: h.more, bits: unmask(toBits(f.str.slice(0, -3)).slice(5), h.idx, ctx), str: f.str, fixed: f.fixed });
  });
  if (raw.length % J.CODE_LEN && !err) { err = 'short'; errCode = n; }
  out.sort((a, b) => a.idx - b.idx);
  // keep only an unbroken run 0,1,2,... (a missing or broken code stops there)
  const run = []; for (let k = 0; k < out.length; k++) { if (out[k].idx !== k) { if (!err) { err = out.some((o) => o.idx === k) ? 'dup' : 'missing'; errCode = k; } break; } run.push(out[k]); }
  if (tk.bad && !err) err = 'chars';
  return { codes: run, err, errCode, seed, ch };
};

/* ---------- state ---------- */
const KEY = 'jetset-v1';
J.newState = (settings) => ({
  v: 1, name: '', seed: (Math.random() * 65536) >>> 0, settings: settings || J.defaultSettings(),
  started: false, viewed: [], survey: {}, fund: null, card: null, scratched: false,
  trip: null, travel: null, fw: null, lodging: null, acts: {}, food: null, optional: [],
  checks: {}, closes: {}, steps: {}, smart: { compared: [], fw: 0 }, badges: [], closedDays: [],
  custom: { letters: 'amber', buddy: null, suitcase: null, cover: 'navy', emblem: 'plane', foil: 'gold', bg: 'board', pass: 'classic' },
  passport: { stickers: [], snap: true }, seen: {}, finalDone: false
});
J.pctTxt = (x) => { const v = Math.round(x * 10000) / 100; return (v % 1 ? String(v) : v.toFixed(0)) + '%'; };
J.sameCents = (a, b) => Math.round(a * 100) === Math.round(b * 100);
J.sameStep = (v, a) => { const d = (String(a).split('.')[1] || '').length; return d > 2 ? Math.abs(v - a) < 0.5 * Math.pow(10, -d) + 1e-12 : J.sameCents(v, a); };
J.sameTenth = (v, ans) => Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 && Math.round(v * 10) === Math.round(ans * 10);
J.clsHash = (cls) => J.hash('cls:' + String(cls || 'JETSET').toUpperCase()) % 1024;
J.isAbroad = (t) => t.tags.distance === 'overseas' || ['cruise-bahamas', 'cruise-western', 'cruise-eastern', 'cruise-med'].includes(t.id);
J.isDefaultClass = (st) => !st || (st.ch != null ? st.ch === J.clsHash('JETSET') : (!st.cls || st.cls === 'JETSET'));
J.load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { /* storage blocked */ } return null; };
J.save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore */ } };
J.clear = () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } };

/* backup codes: JS1- + base64(json) + checksum */
J.backup = (s) => {
  const json = JSON.stringify(s);
  const b = btoa(unescape(encodeURIComponent(json)));
  const chk = (J.hash(b) % 1679616).toString(36).toUpperCase().padStart(4, '0');
  return 'JS1-' + chk + '-' + b;
};
// JS2: deflate + base64url, about half as long as JS1
const b64u = (bytes) => { let b = ''; bytes.forEach((x) => { b += String.fromCharCode(x); }); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
J.canZip = typeof CompressionStream !== 'undefined';
J.backupAsync = async (s) => {
  if (!J.canZip) return J.backup(s);
  const z = await pipe(new TextEncoder().encode(JSON.stringify(s)), new CompressionStream('deflate-raw'));
  const b = b64u(z); const chk = (J.hash(b) % 1679616).toString(36).toUpperCase().padStart(4, '0');
  return 'JS2-' + chk + '-' + b;
};
J.restoreAsync = async (code) => {
  const c = String(code || '').replace(/\s+/g, '');
  if (c.startsWith('JS1-')) return J.restore(c);
  const m = /^JS2-([0-9A-Z]{4})-([A-Za-z0-9_-]+)$/.exec(c);
  if (!m || !J.canZip) return null;
  if ((J.hash(m[2]) % 1679616).toString(36).toUpperCase().padStart(4, '0') !== m[1]) return null;
  try { const out = await pipe(unb64u(m[2]), new DecompressionStream('deflate-raw')); const s = JSON.parse(new TextDecoder().decode(out)); return s && s.v === 1 ? s : null; } catch (e) { return null; }
};
J.restore = (code) => {
  const m = /^JS1-([0-9A-Z]{4})-([A-Za-z0-9+/=]+)$/.exec(String(code || '').replace(/\s+/g, ''));
  if (!m) return null;
  if ((J.hash(m[2]) % 1679616).toString(36).toUpperCase().padStart(4, '0') !== m[1]) return null;
  try { const s = JSON.parse(decodeURIComponent(escape(atob(m[2])))); return s && s.v === 1 ? s : null; } catch (e) { return null; }
};

/* ---------- day plans ---------- */
J.STEP_NAMES = { survey: 'Travel survey', scratch: 'Scratch-off fund', pick: 'Pick your trip', travel: 'Getting there', lodging: 'Where to stay', acts: 'Things to do', food: 'Food plan', checkout: 'Checkout' };
J.STEP_XP = { survey: 50, scratch: 25, pick: 50, travel: 50, lodging: 50, acts: 50, food: 50, checkout: 75 };
J.plan = (days) => ({
  2: [['survey', 'scratch', 'pick', 'travel', 'lodging'], ['acts', 'food', 'checkout']],
  3: [['survey', 'scratch', 'pick', 'travel'], ['lodging', 'acts'], ['food', 'checkout']],
  5: [['survey', 'scratch', 'pick'], ['travel'], ['lodging'], ['acts'], ['food', 'checkout']]
}[5]);
J.STEP_CHECKS = { travel: [1, 2], lodging: [3], acts: [4], food: [5], checkout: [6] };
J.dayOf = (s, step) => J.plan(s.settings.days).findIndex((d) => d.includes(step));
J.currentDay = (s) => { const p = J.plan(s.settings.days); for (let i = 0; i < p.length; i++) if (!s.closedDays.includes(i)) return i; return p.length - 1; };
J.stepDone = (s, step) => !!s.steps[step];
J.nextStep = (s) => { const p = J.plan(s.settings.days); for (const d of p) for (const st of d) if (!s.steps[st]) return st; return null; };
J.stepOpen = (s, step) => {
  const p = J.plan(s.settings.days); const order = p.flat(); const i = order.indexOf(step);
  if (i < 0) return false;
  for (let k = 0; k < i; k++) if (!s.steps[order[k]]) return false;
  const d = J.dayOf(s, step);
  for (let k = 0; k < d; k++) if (!s.closedDays.includes(k)) return false;
  return true;
};
J.dayHasSpending = (s, d) => J.plan(s.settings.days)[d].some((st) => ['travel', 'lodging', 'acts', 'food', 'checkout'].includes(st));
J.closeoutDays = (s) => J.plan(s.settings.days).map((_, i) => i).filter((i) => J.dayHasSpending(s, i));
J.closeXpMax = (s) => Math.round(120 / J.closeoutDays(s).length);

/* ---------- XP ---------- */
J.checkXp = (tries) => [60, 45, 30][tries] || 20;
J.closeXp = (s, tries) => Math.round(J.closeXpMax(s) * ([1, 0.75, 0.5][tries] || 0.33));
J.xp = (s) => {
  let steps = 0; for (const k in s.steps) if (s.steps[k]) steps += J.STEP_XP[k] || 0;
  let checks = 0; for (const k in s.checks) if (s.checks[k] && s.checks[k].done) checks += s.checks[k].xp;
  let closes = 0; for (const k in s.closes) if (s.closes[k] && s.closes[k].done) closes += s.closes[k].xp;
  let smart = 0;
  if (s.smart.compared && s.smart.compared.length >= 2) smart += 20;
  if (s.fw && s.fw.booked) { let f = (s.fw.final <= (s.fw.start || 0) + 1e-9) ? 30 : 0; f += 30 * ['early', 'lucky', 'freeze'].filter((b) => s.badges.includes(b)).length; smart += Math.min(60, f); }
  if (s.smart.actsPlanned) smart += 20;
  if (s.smart.allTiers) smart += 20;
  return { steps, checks, closes, smart, total: steps + checks + closes + smart };
};
J.statusBar = (xp) => { const st = J.status(xp); const nx = J.nextStatus(xp); const lo = st ? st.at : 0; if (!nx) return { name: st.name, pct: 100, text: xp + ' XP · top status' }; return { name: st ? st.name : 'New Flyer', pct: Math.max(0, Math.min(100, Math.round((xp - lo) / (nx.at - lo) * 100))), text: xp + ' XP · ' + nx.name.replace(' Flyer', '') + ' at ' + nx.at.toLocaleString() }; };
J.LEVELS = [0, 150, 350, 600, 900];
J.level = (xp) => { let l = 1; J.LEVELS.forEach((t, i) => { if (xp >= t) l = i + 1; }); return l; };
J.levelBar = (xp) => {
  const l = J.level(xp);
  if (l >= 5) return { lvl: 5, pct: Math.min(100, Math.round((xp - 900) / 100 * 100)), text: xp + ' XP · top level' + (xp < 975 ? ' · Platinum at 975' : '') };
  const lo = J.LEVELS[l - 1], hi = J.LEVELS[l];
  return { lvl: l, pct: Math.round((xp - lo) / (hi - lo) * 100), text: xp + ' XP · LVL ' + (l + 1) + ' at ' + hi.toLocaleString() };
};
J.STATUS = [
  { k: 'platinum', name: 'Platinum Flyer', at: 975, c: '#E6E1F5', ink: '#4B3F8C' },
  { k: 'gold', name: 'Gold Flyer', at: 900, c: '#FFB000', ink: '#A35A00' },
  { k: 'silver', name: 'Silver Flyer', at: 750, c: '#BFC4CC', ink: '#5C626B' },
  { k: 'bronze', name: 'Bronze Flyer', at: 600, c: '#C27C3E', ink: '#8A5320' }
];
J.status = (xp) => J.STATUS.find((t) => xp >= t.at) || null;
J.nextStatus = (xp) => J.STATUS.slice().reverse().find((t) => xp < t.at) || null;

/* ---------- survey + fund ---------- */
J.SURVEY = [
  { k: 'view', q: 'Pick the view you most want out your window.', o: [['beach', 'Ocean and sand'], ['mountains', 'Mountains and trails'], ['city', 'City skyline'], ['wildlife', 'Wild animals and nature']] },
  { k: 'day', q: 'Your perfect vacation day is…', o: [['relax', 'Relaxing by the water'], ['explore', 'Exploring new places'], ['adrenaline', 'Zip lines, rafting, big thrills'], ['history', 'Museums and history']] },
  { k: 'distance', q: 'How far do you want to go?', o: [['road', 'A road trip'], ['us', 'Somewhere in the U.S.'], ['overseas', 'Another country']] },
  { k: 'tryit', q: 'What do you most want to try?', o: [['food', 'New food'], ['landmarks', 'Famous landmarks'], ['outdoors', 'Outdoor adventure'], ['nightlife', 'Shows and nightlife']] },
  { k: 'weather', q: 'What weather sounds best?', o: [['hot', 'Hot'], ['mild', 'Mild'], ['cool', 'Cool']] },
  { k: 'habit', q: 'When you get money, you usually…', o: [['save', 'Save most of it', 900], ['some', 'Save some, spend some', 450], ['spend', 'Spend it pretty fast', -300]] },
  { k: 'stay', q: 'Where would you rather sleep on a trip?', o: [['motel', 'Simple and cheap', 300], ['hotel', 'A nice hotel', 0], ['resort', 'A fancy resort', -300]] },
  { k: 'eat', q: 'Your trip meals are mostly…', o: [['quick', 'Quick and cheap', 250], ['mix', 'A mix', 0], ['fancy', 'Sit-down and fancy', -250]] },
  { k: 'book', q: 'When do you plan things?', o: [['early', 'Way ahead of time', 400], ['last', 'Last minute', -200]] },
  { k: 'souv', q: 'Souvenirs?', o: [['none', 'No thanks', 300], ['few', 'A few', 0], ['lots', 'A whole suitcase', -300]] }
];
J.WEIGHTS = { view: 25, day: 20, distance: 20, tryit: 20, weather: 15 };
J.match = (s, t) => {
  const a = s.survey; let m = 0;
  const view = t.tags.view === 'desert' ? 'mountains' : t.tags.view;
  if (a.view === view) m += 25;
  if (a.day === t.tags.day) m += 20;
  if (a.distance === t.tags.distance) m += 20; else if ((a.distance === 'road' || a.distance === 'us') && t.tags.distance === 'overseas') m -= 15; else if ((a.distance === 'road' && t.tags.distance === 'us') || (a.distance === 'us' && t.tags.distance === 'road')) m += 10;
  if (a.tryit === t.tags.tryit) m += 20;
  if (a.weather === t.tags.weather) m += 15; else if (a.weather === 'mild' || t.tags.weather === 'mild') m += 7;
  return m;
};
J.rankTrips = (s) => TRIPS.map((t) => ({ t, m: Math.max(0, J.match(s, t)) })).sort((x, y) => y.m - x.m || x.t.minCost - y.t.minCost);
J.fit = (s, t) => { const f = s.fund || 0; if (f < t.minCost) return 'locked'; if (f >= (t.range[0] + t.range[1]) / 2) return 'comfortable'; return 'stretch'; };
J.makeFund = (s) => {
  if (s.settings.fixed) return { fund: 5000, card: 'fixed' };
  let base = 6500;
  J.SURVEY.slice(5).forEach((q) => { const o = q.o.find((x) => x[0] === s.survey[q.k]); if (o) base += o[2]; });
  const r = J.rng(s.seed ^ 0x51ed);
  const roll = r(); let fund, card;
  if (roll < 0.02) { card = 'jackpot'; fund = 19000 + Math.round(r() * 20) * 50; }
  else if (roll < 0.10) { card = 'bonus'; fund = base * 1.15; }
  else { card = 'standard'; fund = base * (0.9 + r() * 0.2); }
  fund = Math.max(5000, Math.round(fund / 50) * 50);
  const top = J.rankTrips({ ...s, fund }).slice(0, 10).map((x) => x.t.minCost).sort((a, b) => a - b);
  const need = Math.ceil(top[2] * 1.1 / 50) * 50;
  if (fund < need) fund = need;
  return { fund, card };
};

/* ---------- money engine ---------- */
J.trip = (s) => s.trip ? J.byId(s.trip) : null;
J.isFly = (s) => { const t = J.trip(s); if (!t || !s.travel) return false; const o = t.travel.find((x) => x.id === s.travel.opt); return o && o.mode === 'Fly'; };
J.opt = (s) => { const t = J.trip(s); return t && s.travel ? t.travel.find((x) => x.id === s.travel.opt) : null; };
// unit price used by fare watch: per-person fare (fly/bus) or price per gallon (drive)
J.watchBase = (s) => { const o = J.opt(s); if (!o) return 0; if (o.mode === 'Fly') return o.fares[s.travel.fare || 0].fare; if (o.mode === 'Drive') return 3.32; return o.pp; };
J.watchFinal = (s) => (s.fw && s.fw.final != null) ? s.fw.final : J.watchBase(s);
J.travelLines = (s, unit) => {
  const o = J.opt(s); if (!o) return [];
  const u = unit != null ? unit : J.watchFinal(s);
  const lines = [];
  if (o.mode === 'Fly') {
    const f = o.fares[s.travel.fare || 0];
    lines.push(['Tickets', J.money(u, { whole: true }) + ' × 2 travelers', r2(u * 2)]);
    if (f.bag) lines.push(['Checked bags', '$' + f.bag + ' × 2 travelers × 2 ways', f.bag * 4]);
    if (f.seat) lines.push(['Seat picks', '$' + f.seat + ' × 2 travelers × 2 ways', f.seat * 4]);
    lines.push(['Airport parking (CMH)', '$10 × 8 days (leave Day 1, home Day 8)', 80]);
  } else if (o.mode === 'Drive') {
    const gal = o.miles / 30;
    lines.push(['Gas', o.miles.toLocaleString() + ' mi ÷ 30 mpg × $' + u.toFixed(2), r2(gal * u)]);
  } else {
    lines.push(['Bus tickets', '$' + u + ' × 2 travelers', r2(u * 2)]);
  }
  o.extra.forEach((e) => lines.push([e[0], e[1], e[2]]));
  return lines;
};
J.travelTotal = (s) => r2(J.travelLines(s).reduce((a, l) => a + l[2], 0));
J.lodge = (s) => { const t = J.trip(s); return t && s.lodging ? t.lodging.find((l) => l.id === s.lodging) : null; };
J.lodgingOptions = (s) => {
  const t = J.trip(s); if (!t) return [];
  if (!s.settings.simple) return t.lodging;
  const sorted = [...t.lodging].sort((a, b) => a.usd - b.usd);
  return [sorted[0], sorted[Math.floor(sorted.length / 2)], sorted[sorted.length - 1]];
};
J.pickedActs = (s) => { const t = J.trip(s); if (!t) return []; return t.acts.filter((a) => s.acts[a.id]); };
J.actsTotal = (s) => r2(J.pickedActs(s).reduce((a, x) => a + x.usd, 0));
J.MIN_ACTS = 3;
/* ---------- restaurants + meals ---------- */
J.MEALS = ['Breakfast', 'Lunch', 'Dinner'];
const niceLocal = (v, t) => {
  if (t.cur === 'USD' || !t.whole) return Math.max(1, Math.round(v * 2) / 2);
  const step = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.max(step, Math.round(v / step) * step);
};
J.restos = (s) => {
  const t = J.trip(s); if (!t) return [];
  const names = (window.RESTOS && window.RESTOS[t.id]) || [];
  const tr = {}; t.food.tiers.forEach((x) => { tr[x.k] = x.local; });
  const q = tr.quick, c = tr.casual, f = tr.fancy;
  const spec = t.cruise
    ? [['bfast', 0, 0, [0]], ['bfast', 0, 0, [0]], ['quick', 0, 0, [1, 2]], ['quick', 0, 0, [1, 2]], ['quick', q, 0, [1, 2]], ['sit', 0, 0, [1, 2]], ['sit', 0, 0, [1, 2]], ['sit', q * 2, 1, [1, 2]], ['fancy', f * 0.9, 1, [2]], ['fancy', f * 1.2, 1, [2]]]
    : [['bfast', q * 0.75, 0, [0]], ['bfast', q * 1.15, 1, [0]], ['quick', q * 0.85, 0, [0, 1, 2]], ['quick', q, 0, [1, 2]], ['quick', q * 1.2, 0, [1, 2]], ['sit', c * 0.85, 1, [1, 2]], ['sit', c, 1, [1, 2]], ['sit', c * 1.2, 1, [1, 2]], ['fancy', f * 0.9, 1, [2]], ['fancy', f * 1.15, 1, [2]]];
  const list = spec.map((x, i) => { const local = x[1] ? niceLocal(x[1], t) : 0; return { i, name: names[i] || ('Restaurant ' + (i + 1)), kind: x[0], local, usd: t.cur === 'USD' ? local : r2(local * t.fx), tip: !!(x[2] && local && t.food.tip > 0), meals: x[3], free: !local }; });
  const l = J.lodge(s);
  if (l && l.allInc) list.push({ i: 10, name: 'At your all-inclusive', kind: 'inc', local: 0, usd: 0, tip: false, meals: [0, 1, 2], free: true });
  if (l && !t.cruise && J.hasKitchen(l)) { const local = niceLocal(q * 0.5, t); list.push({ i: 11, name: 'Cook at your rental (groceries)', kind: 'cook', local, usd: t.cur === 'USD' ? local : r2(local * t.fx), tip: false, meals: [0, 1, 2], free: false }); }
  if (t.cur !== 'USD') list.forEach((r) => { r.native = r.local; r.local = r.usd; }); // menus are in dollars; Check 5 converts the day's bill at the end
  return list;
};
J.foodCur = (t) => t.cur === 'USD' ? t : { cur: 'USD', sym: '$', whole: false, fx: 1, food: t.food };
J.KIND_LABEL = { bfast: 'Breakfast spot', quick: 'Quick bite', sit: 'Sit-down', fancy: 'Fancy', inc: 'Included', cook: 'Kitchen' };
J.hasKitchen = (l) => l.kind === 'Rental' || /kitchen/i.test(l.tradeoff + ' ' + l.fees);
J.roundLocal = (v, t) => t.whole && t.cur !== 'USD' ? Math.round(Number(v.toFixed(6))) : r2(v);
// one day of meals, in the trip's currency. sub = 3 meals x 2 travelers
J.dayFood = (s, d) => {
  const t = J.trip(s); const R = J.restos(s); const slots = (s.food && s.food.slots) || [];
  let sub = 0, sit = 0;
  for (let m = 0; m < 3; m++) { const v = slots[d * 3 + m]; if (v === '' || v == null) continue; const r = J.restoAt(R, v); if (!r) continue; sub += r.local * 2; if (r.tip) sit += r.local * 2; }
  sub = r2(sub); sit = r2(sit);
  const tax = r2(sub * t.food.tax); const tip = r2(sit * t.food.tip);
  const total = r2(sub + tax + tip);
  return { sub, sit, tax, tip, total, usd: total, nat: t.cur === 'USD' ? total : Number((total / t.fx).toFixed(t.whole ? 0 : 2)) };
};
J.restoAt = (R, v) => (v === '' || v == null) ? null : R.find((r) => r.i === Number(v)) || null;
J.dayFilled = (s, d) => [0, 1, 2].every((m) => { const v = s.food && s.food.slots[d * 3 + m]; return v !== '' && v != null; });
J.foodTotal = (s) => {
  if (!s.food) return 0;
  const t = J.trip(s); let loc = 0; for (let d = 0; d < 7; d++) if (J.dayFilled(s, d)) loc += J.dayFood(s, d).total;
  return r2(r2(loc) + (s.food.snack || 0) * 14);
};
J.minFoodUsd = (s) => { const t = J.trip(s); const R = J.restos(s); if (!t || !R.length) return 0; let day = 0; for (let m = 0; m < 3; m++) day += Math.min(...R.filter((r) => r.meals.includes(m)).map((r) => r.usd)); return r2(day * 2 * 7 * (1 + t.food.tax)); };
J.foodDayOk = (s, d) => !!(s.food && s.food.ok && s.food.ok[d]);
J.foodAllOk = (s) => [0, 1, 2, 3, 4, 5, 6].every((d) => J.foodDayOk(s, d));
J.required = (s) => {
  const t = J.trip(s); if (!t) return [];
  const fly = J.isFly(s);
  return t.must.filter((m) => m.flag !== 'optional' && m.usd > 0 && !(m.flag === 'fly' && !fly) && !(m.flag === 'drive' && fly));
};
J.requiredTotal = (s) => r2(J.required(s).reduce((a, m) => a + m.usd, 0));
J.optionalItems = (s) => { const t = J.trip(s); return t ? t.must.filter((m) => m.flag === 'optional') : []; };
J.optionalTotal = (s) => r2(J.optionalItems(s).filter((m) => s.optional.includes(m.id)).reduce((a, m) => a + m.usd, 0));
J.freezeFee = (s) => (s.fw && s.fw.frozen) ? (J.opt(s).mode === 'Drive' ? 10 : 50) : 0;
// ledger by step
J.ledger = (s) => {
  const L = [];
  if (s.steps.travel) {
    const o = J.opt(s);
    L.push({ step: 'travel', item: o.mode === 'Fly' ? 'Flights + airport costs' : (o.mode === 'Drive' ? 'Gas + driving costs' : 'Bus tickets'), note: o.detail, amt: J.travelTotal(s) });
    if (J.freezeFee(s)) L.push({ step: 'travel', item: 'Price freeze', note: 'held your price for a week', amt: J.freezeFee(s) });
  }
  if (s.steps.lodging) { const l = J.lodge(s); L.push({ step: 'lodging', item: l.name, note: J.trip(s).cruise ? 'cruise fare, 2 travelers' : '7 nights, all fees', amt: l.usd }); }
  if (s.steps.acts) J.pickedActs(s).forEach((a) => L.push({ step: 'acts', item: a.name, note: a.qty ? (a.qlabel === '× 1' ? a.unit : a.qlabel.replace('× ', '')) : 'free', amt: a.usd }));
  if (s.steps.food) {
    L.push({ step: 'food', item: '21-meal food plan', note: 'tax and tips included' + (J.trip(s).cur !== 'USD' ? ', in dollars' : ''), amt: r2(J.foodTotal(s) - (s.food.snack || 0) * 14) });
    if (s.food.snack) L.push({ step: 'food', item: 'Snack & treat fund', note: '$' + s.food.snack + ' × 2 travelers × 7 days', amt: s.food.snack * 14 });
  }
  if (s.steps.checkout) {
    L.push({ step: 'checkout', item: 'Required costs', note: J.required(s).map((m) => m.name).join(', '), amt: J.requiredTotal(s) });
    J.optionalItems(s).filter((m) => s.optional.includes(m.id)).forEach((m) => L.push({ step: 'checkout', item: m.name.replace(' (optional)', ''), note: 'optional add-on', amt: m.usd }));
    if (s.souv) L.push({ step: 'checkout', item: 'Souvenir fund', note: '$' + s.souv + ' × 2 travelers', amt: s.souv * 2 });
  }
  return L;
};
J.spent = (s) => r2(J.ledger(s).reduce((a, l) => a + l.amt, 0));
// pending (chosen but not booked) amounts so the header shows a live balance
J.pending = (s) => {
  let p = 0; const t = J.trip(s); if (!t) return 0;
  if (!s.steps.travel && s.travel) p += J.travelTotal(s) + J.freezeFee(s);
  if (!s.steps.lodging && s.lodging) p += J.lodge(s).usd;
  if (!s.steps.acts) p += J.actsTotal(s);
  if (!s.steps.food && s.food) p += J.foodTotal(s);
  if (!s.steps.checkout && s.steps.food) p += J.requiredTotal(s) + J.optionalTotal(s) + (s.souv || 0) * 2;
  return r2(p);
};
J.balance = (s) => r2((s.fund || 0) - J.spent(s));
J.dayLines = (s, d) => { const steps = J.plan(s.settings.days)[d]; return J.ledger(s).filter((l) => steps.includes(l.step)); };
J.startBalance = (s, d) => { const steps = J.plan(s.settings.days).slice(0, d).flat(); return r2((s.fund || 0) - J.ledger(s).filter((l) => steps.includes(l.step)).reduce((a, l) => a + l.amt, 0)); };
J.endBalance = (s, d) => r2(J.startBalance(s, d) - J.dayLines(s, d).reduce((a, l) => a + l.amt, 0));
J.lastClosed = (s) => { const c = s.closedDays.filter((d) => J.dayHasSpending(s, d)); return c.length ? Math.max(...c) : -1; };
J.shownBalance = (s) => { if (s.finalDone) return J.balance(s); const d = J.lastClosed(s); return d < 0 ? (s.fund || 0) : J.endBalance(s, d); };
J.unreconciled = (s) => J.r2(J.balance(s)) !== J.r2(J.shownBalance(s));
J.aboutSeed = 1;
J.aboutStep = (a) => a < 1000 ? 10 : (a < 10000 ? 50 : Math.pow(10, Math.floor(Math.log10(a)) - 1));
J.about = (v, salt) => {
  const a = Math.abs(v); if (!a) return 0; const step = J.aboutStep(a);
  let r = Math.round(v / step) * step;
  if (Math.abs(r - v) < 0.005) r += step; // never shows the exact total; rounds up so a plan never comes up short
  return r;
};
J.aboutDown = (v) => { const step = J.aboutStep(Math.abs(v) || 1); let r = Math.floor(v / step) * step; if (Math.abs(r - v) < 0.005) r -= step; return r; };
// food check day: the day with the most TIP meals (then the biggest bill) so nobody can pick the easy one
J.tipMeals = (s, d) => { const R = J.restos(s); let n = 0; for (let m = 0; m < 3; m++) { const r = J.restoAt(R, s.food.slots[d * 3 + m]); if (r && r.tip) n++; } return n; };
J.foodCheckDay = (s) => { let best = 0, bn = -1, bv = -1; for (let d = 0; d < 7; d++) { const n = J.tipMeals(s, d); const v = J.dayFood(s, d).total; if (n > bn || (n === bn && v > bv)) { bn = n; bv = v; best = d; } } return best; };
J.confNo = (s) => { const h = J.hash(s.name + ':' + s.trip + ':' + s.seed); let o = ''; for (let i = 0; i < 6; i++) o += B32[(h >>> (i * 5)) & 31]; return o; };
J.pctShow = (x) => Number(x).toFixed(1) + '%';
J.pctSpent = (s) => Math.round(J.spent(s) / s.fund * 1000) / 10;

/* ---------- badges ---------- */
J.BADGES = [
  { k: 'early', name: 'Early Bird', d: 'Booked before prices rose', e: '🐦' },
  { k: 'lucky', name: 'Lucky Break', d: 'Waited and the price dropped', e: '🍀' },
  { k: 'freeze', name: 'Freeze Pro', d: 'Froze a price that went up', e: '🧊' },
  { k: 'explorer', name: 'Explorer', d: 'Looked at 10 trips', e: '🧭' },
  { k: 'globe', name: 'Globetrotter', d: 'Booked a trip overseas', e: '🌍' },
  { k: 'road', name: 'Road Warrior', d: 'Drove to your trip', e: '🚗' },
  { k: 'first3', name: 'Sharp Eye', d: '3 math checks on the first try', e: '🎯' },
  { k: 'perfect', name: 'Sharp Shooter', d: 'All 6 checks on the first try', e: '🏹' },
  { k: 'foodie', name: 'Foodie', d: 'Used all 3 meal types', e: '🍜' },
  { k: 'planner', name: 'Planner', d: 'Gave every activity a day', e: '🗓️' },
  { k: 'saver', name: 'Money Left', d: 'Finished with money to spare', e: '💰' },
  { k: 'closer', name: 'Closer', d: 'Every receipt right the first time', e: '🧾' }
];
J.award = (s, k) => { if (!s.badges.includes(k)) { s.badges.push(k); return true; } return false; };

/* ---------- unlocks ---------- */
// spread across the big checks: steps at the start, then each math check, each day receipt, the final, levels and status
J.UNLOCKS = [
  { k: 'buddy', at: { step: 'survey' }, t: '4 travel buddies' },
  { k: 'letters1', at: { step: 'scratch' }, t: 'Green board letters' },
  { k: 'tripset', at: { step: 'pick' }, t: 'Trip badge sticker, Visa stamp + your trip emblem' },
  { k: 'stk1', at: { check: 1 }, t: 'Trip sticker 1 + 3 suitcases' },
  { k: 'stk2', at: { check: 2 }, t: 'Trip sticker 2 + boarding-pass styles + Departed stamp' },
  { k: 'cover', at: { receipts: 1 }, t: 'Maroon, forest and sky covers + silver foil' },
  { k: 'stk3', at: { check: 3 }, t: 'Trip sticker 3 + Sunset and Palms backgrounds' },
  { k: 'stk4', at: { check: 4 }, t: 'Trip sticker 4 + Admit 2 stamp + 6 classic emblems' },
  { k: 'cover2', at: { receipts: 2 }, t: 'Black cover + rose gold foil' },
  { k: 'stk5', at: { check: 5 }, t: 'Trip sticker 5 + every trip emblem' },
  { k: 'copper', at: { check: 6 }, t: 'Copper foil + Bon Voyage stamp' },
  { k: 'arrived', at: { final: true }, t: 'Arrived stamp + printable postcard' },
  { k: 'white', at: { xp: 150 }, t: '150 XP · chalk board letters' },
  { k: 'bg2', at: { xp: 350 }, t: '350 XP · night-sky background + bonus sticker' },
  { k: 'blue', at: { xp: 600 }, t: 'Bronze status · blue board letters + 2 more buddies' },
  { k: 'rare', at: { xp: 750 }, t: 'Silver status · holographic suitcase + animated flaps' },
  { k: 'goldpass', at: { status: 'gold' }, t: 'Gold status · gold-edged pass + gold cover' },
  { k: 'plat', at: { status: 'platinum' }, t: 'Platinum status · platinum foil + star emblem' }
];
J.unlocked = (s, k) => {
  const u = J.UNLOCKS.find((x) => x.k === k); if (!u) return false;
  const a = u.at;
  if (a.step) return !!s.steps[a.step];
  if (a.check) return !!(s.checks[a.check] && s.checks[a.check].done);
  if (a.receipts) return s.closedDays.length >= a.receipts;
  if (a.final) return !!s.finalDone;
  const xp = J.xp(s).total;
  if (a.xp) return xp >= a.xp;
  if (a.status) { const st = J.status(xp); if (!st || !s.finalDone) return false; return a.status === 'gold' ? st.at >= 900 : st.at >= 975; }
  return false;
};
// emblem for each kind of trip
J.TRIP_EMBLEM = { smokies: 'tent', chicago: 'skyline', dc: 'columns', myrtle: 'shell', nashville: 'roadtrip', niagara: 'roadtrip', obx: 'lighthouse', dells: 'roadtrip', nyc: 'skyline', boston: 'skyline', orlando: 'balloon', dallas: 'roadtrip', nola: 'skyline', maine: 'lighthouse', la: 'palm', sf: 'skyline', vegas: 'cactus', maui: 'volcano', miami: 'palm', seattle: 'skyline',
  london: 'castle', paris: 'castle', rome: 'columns', positano: 'shell', barcelona: 'castle', ireland: 'castle', greece: 'columns', amsterdam: 'castle', swiss: 'snowflake', munich: 'castle', iceland: 'volcano', lisbon: 'castle', seville: 'castle',
  cancun: 'pyramid', costarica: 'volcano', puertorico: 'palm', bahamas: 'shell', jamaica: 'palm', machupicchu: 'pyramid', rio: 'palm', galapagos: 'shell',
  tokyo: 'pagoda', seoul: 'pagoda', bali: 'pagoda', thailand: 'pagoda', sydney: 'shell', newzealand: 'mountain', vietnam: 'pagoda',
  yellowstone: 'tent', grandcanyon: 'cactus', yosemite: 'tent', zion: 'cactus', glacier: 'snowflake', moab: 'cactus', denali: 'snowflake', rockies: 'mountain', tetons: 'mountain', kenya: 'safari',
  'cruise-bahamas': 'ship', 'cruise-western': 'ship', 'cruise-eastern': 'ship', 'cruise-alaska': 'ship', 'cruise-med': 'ship' };
J.EMB_CLASSIC = ['compass', 'globe', 'mountain', 'anchor', 'sun', 'wave'];
J.EMB_MORE = ['wreath', 'balloon', 'lighthouse', 'palm'];
J.EMB_TRIP = ['roadtrip', 'skyline', 'columns', 'castle', 'pagoda', 'pyramid', 'ship', 'tent', 'safari', 'cactus', 'snowflake', 'shell', 'volcano'];
J.emblemOk = (s, e) => {
  if (e === 'plane') return true;
  if (e === 'star') return J.unlocked(s, 'plat');
  if (s.trip && J.TRIP_EMBLEM[s.trip] === e && J.unlocked(s, 'tripset')) return true;
  if (J.EMB_CLASSIC.includes(e)) return J.unlocked(s, 'stk4');
  if (J.EMB_MORE.includes(e) || J.EMB_TRIP.includes(e)) return J.unlocked(s, 'stk5');
  return false;
};
J.coverOk = (s, c) => ({ navy: true, maroon: J.unlocked(s, 'cover'), forest: J.unlocked(s, 'cover'), sky: J.unlocked(s, 'cover'), black: J.unlocked(s, 'cover2'), gold: J.unlocked(s, 'goldpass') })[c];
J.foilOk = (s, f) => ({ gold: true, silver: J.unlocked(s, 'cover'), rose: J.unlocked(s, 'cover2'), copper: J.unlocked(s, 'copper'), platinum: J.unlocked(s, 'plat') })[f];
})();

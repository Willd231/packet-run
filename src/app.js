/* ---------- Constants ---------- */
const LEVELS = ['Tier 1 Helpdesk','Tier 2 Support','Desktop Technician','Junior SysAdmin','Network Technician','Systems Administrator','Network Administrator','SOC Analyst','Security Analyst','Network Engineer','Security Engineer','Senior Engineer','Solutions Architect'];
const SCORE_V = 2;   // v2 scoring: mastery starts at 0 and only rises on sure + correct + Claude grade >= 2/3
const MAX_FREEZE = 3;
const GOAL = 20, ROUND = 10, L = 'ABCDEF', BANK_V = 2;
const PINS = ['#f6efe4,#ff9f43','#ff9f43','#f6efe4,#3ecf6e','#3d7bff','#f6efe4,#3d7bff','#3ecf6e','#f6efe4,#9b6a43','#9b6a43']; // T568B
const QUESTS = [
  {k: 'ans', l: 'Answer 20 questions', goal: 20, xp: 40},
  {k: 'rm', l: 'Win 2 rematches', goal: 2, xp: 40},
  {k: 'blitz', l: 'Score 8+ in a Blitz round', goal: 1, xp: 60}
];

/* ---------- Helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pct = m => Math.round(m * 100);
const ans = q => Array.isArray(q.a) ? q.a : [q.a];
const need = q => ans(q).length;
const NUMW = ['zero','one','two','three'];
const rightIdx = (c, q) => ans(q).map(a => c.order.indexOf(a)).sort((x, y) => x - y);
const letters = arr => arr.map(i => L[i]).join(', ');

/* ---------- State: S.g = global (XP, streaks, quests, mode), S.ex[id] = one exam's progress ---------- */
const LS = 'packet-run-v4', LS_OLD = 'netplus-packet-run-v1';
const E = () => EXAMS[S.g.cur];
const X = () => S.ex[S.g.cur];
function snapDom(x, id) { const o = {}; for (const k in EXAMS[id].domains) o[k] = x.dom[k].m; return o; }
function readyOf(id, x) { const ex = EXAMS[id]; let v = 0; for (const k in ex.domains) v += ex.domains[k].w * x.dom[k].m; return v; }
function scoreOf(id, x) { const sc = EXAMS[id].scale; const v = sc.min + (sc.max - sc.min) * readyOf(id, x); return sc.unit ? Math.round(v) : Math.round(v / 5) * 5; }
function freshG() { return {v: 4, updatedAt: 0, xp: 0, streak: 0, best: 0, day: '', today: 0, dayStreak: 0, quests: {day: '', prog: {}, done: {}}, mode: 'deep', sound: true, cur: null, freezes: 1, rewards: []}; }
function freshX(id) {
  const ex = EXAMS[id], dom = {}, top = {};
  for (const k in ex.domains) dom[k] = {m: 0, n: 0};
  for (const k in ex.topics) top[k] = {m: 0, n: 0};
  const x = {id, bankV: BANK_V, scoreV: SCORE_V, updatedAt: 0, total: 0, correct: 0, pace: 1, cal: {sure: 0, right: 0}, dom, top, seen: {}, queue: [], hist: [], gen: [], phase: 'q', current: null};
  x.round = {no: 1, items: [], startDom: snapDom(x, id), startReady: scoreOf(id, x), startPace: 1, coach: ''};
  return x;
}
function normX(id, s) {
  const f = freshX(id);
  if (!s || typeof s !== 'object') return f;
  const o = Object.assign(f, s, {id});
  const ex = EXAMS[id];
  for (const k in ex.domains) if (!o.dom[k] || typeof o.dom[k].m !== 'number') o.dom[k] = {m: 0, n: 0};
  for (const k in ex.topics) if (!o.top[k] || typeof o.top[k].m !== 'number') o.top[k] = {m: 0, n: 0};
  for (const k of ['queue', 'hist', 'gen']) if (!Array.isArray(o[k])) o[k] = [];
  if (!o.seen || typeof o.seen !== 'object') o.seen = {};
  if (!o.round || !Array.isArray(o.round.items)) o.round = f.round;
  if (typeof o.pace !== 'number') o.pace = 1;
  if (id === 'netplus' && o.bankV !== BANK_V) {
    o.gen = o.gen.filter(g => g.sv === BANK_V); o.queue = []; o.current = null;
    if (o.phase !== 'debrief') o.phase = 'q';
  }
  o.bankV = BANK_V;
  if (s.scoreV !== SCORE_V) {
    // Reset requested Nov 3, 2026: every score back to zero, earned only under the strict rule from here on.
    // Seen questions, rematches, misconceptions and Claude-written questions are kept so nothing repeats.
    for (const k in o.dom) o.dom[k] = {m: 0, n: 0};
    for (const k in o.top) o.top[k] = {m: 0, n: 0};
    o.total = 0; o.correct = 0; o.pace = 1; o.cal = {sure: 0, right: 0};
    o.round = {no: 1, items: [], startDom: snapDom(o, id), startReady: scoreOf(id, o), startPace: 1, coach: ''};
    if (o.phase === 'debrief') o.phase = 'q';
    if (o.current?.done) o.current = null;
    o.scoreV = SCORE_V;
  }
  if (!o.cal || typeof o.cal !== 'object') o.cal = {sure: 0, right: 0};
  if (o.current && !Array.isArray(o.current.sel)) o.current = null;
  o.queue = o.queue.filter(r => r && (r.src || r.id)).map(r => r.src ? r : {src: r.id, due: r.due, t: (ex.bank.find(b => b.id === r.id) || {}).t, fam: ex.famById[r.id] || null});
  return o;
}
function normG(s) { const f = freshG(); if (!s || typeof s !== 'object') return f; const o = Object.assign(f, s, {v: 4}); if (!o.quests || typeof o.quests !== 'object') o.quests = f.quests; if (o.cur && !EXAMS[o.cur]) o.cur = null; if (!Array.isArray(o.rewards)) o.rewards = []; if (typeof o.freezes !== 'number') o.freezes = 1; return o; }
// v3 (Net+ only) stored everything at the top level: split it into global + the Net+ exam.
function fromV3(s) {
  const g = normG({xp: s.xp, streak: s.streak, best: s.best, day: s.day, today: s.today, dayStreak: s.dayStreak, updatedAt: s.updatedAt, cur: null});
  const {xp, streak, best, day, today, dayStreak, v, ...rest} = s;
  return {g, x: normX('netplus', rest)};
}
function normAll(raw) {
  const S0 = {g: freshG(), ex: {}};
  if (raw && raw.g) { S0.g = normG(raw.g); for (const id of EXAM_ORDER) S0.ex[id] = normX(id, raw.ex?.[id]); }
  else { for (const id of EXAM_ORDER) S0.ex[id] = freshX(id); }
  return S0;
}
function loadLocal() {
  try {
    const r = localStorage.getItem(LS); if (r) return normAll(JSON.parse(r));
    const old = localStorage.getItem(LS_OLD);
    if (old) { const m = fromV3(JSON.parse(old)); const S0 = normAll(null); S0.g = m.g; S0.ex.netplus = m.x; return S0; }
  } catch {}
  return null;
}
let S = loadLocal() || normAll(null);

let dbRef = null, examsCol = null, writing = Promise.resolve(), saveTimer = 0;
const dirty = new Set();
function saveLocal() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch {} }
function save() {
  const now = Date.now();
  S.g.updatedAt = now; if (S.g.cur) { X().updatedAt = now; dirty.add(S.g.cur); }
  saveLocal();
  if (!dbRef) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const g = JSON.parse(JSON.stringify(S.g)), xs = [...dirty].map(id => [id, JSON.parse(JSON.stringify(S.ex[id]))]);
    dirty.clear();
    writing = writing.then(async () => { await dbRef.set(g); for (const [id, body] of xs) await examsCol.doc(id).set(body); }).catch(() => {});
  }, 900);
}

let QMAP = {};
function rebuild() {
  QMAP = {}; if (!S.g.cur) return;
  for (const q of E().bank) QMAP[q.id] = q;
  for (const q of X().gen) QMAP[q.id] = q;
  if (X().current?.inst) QMAP[X().current.inst.id] = X().current.inst;
}
rebuild();
const Q = id => QMAP[id];

/* ---------- Generators bound to the current exam ---------- */
const famFor = q => q.param || E().famById[q.id] || null;
const famPick = t => E().fams[t] ? pickOne(E().fams[t]) : null;
function instFam(fam) {
  if (!fam || !GEN[fam]) return null;
  for (let i = 0; i < 12; i++) { const q = GEN[fam](); if (q) return Object.assign(q, E().famMeta[fam] || {}); }
  return null;
}

/* ---------- AI (Claude via sample) ---------- */
let sample = null, ai = 'pending';
let genBusy = false, genMsg = '';
const varPending = new Set(), grading = new Set();
const HARD = ['not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed'];
function aiErr(e) {
  const code = e && e.code;
  if (code === 'needs_code') { ai = 'code'; renderRail(); return 'Enter your access code in the side panel to turn on Claude grading.'; }
  if (HARD.includes(code)) { ai = 'off'; renderRail(); return 'Claude grading is off for this page, so use the self-check below.'; }
  if (code === 'rate_limited') return 'Usage limit reached for now. Use the self-check, or try again later.';
  if (code === 'session_expired') return 'Sign in again to use Claude grading.';
  if (code === 'cancelled') return '';
  return "Couldn't reach Claude just now.";
}

/* ---------- Self-hosted mode ----------
   Outside claude.ai there's no window.claude runtime. Claude calls go to this site's own
   /api/claude function (your Anthropic API key), and progress lives in this browser with export/import. */
const HOSTED = !(window.claude && typeof window.claude.use === 'function');
const getCode = () => { try { return localStorage.getItem('pr-access') || ''; } catch { return ''; } };
function tolerantJson(t) {
  const tryP = s => { try { return JSON.parse(s); } catch { return undefined; } };
  let v = tryP(t.trim()); if (v !== undefined) return v;
  const f = t.match(/```(?:json)?\s*([\s\S]*?)```/); if (f && (v = tryP(f[1].trim())) !== undefined) return v;
  const a = t.search(/[\[{]/), b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  return a >= 0 && b > a ? tryP(t.slice(a, b + 1)) : undefined;
}
function makeApiSample() {
  const call = async (input, opts = {}) => {
    let r;
    try {
      r = await fetch('api/claude', {method: 'POST', signal: opts.signal, headers: {'content-type': 'application/json', 'x-access-code': getCode()},
        body: JSON.stringify({input, tier: opts.modelTier || 'default'})});
    } catch (err) { throw {code: err?.name === 'AbortError' ? 'cancelled' : 'upstream_error', message: String(err)}; }
    if (r.status === 401) throw {code: 'needs_code', message: 'access code required'};
    if (r.status === 429) throw {code: 'rate_limited', message: 'rate limited'};
    if (!r.ok) throw {code: 'upstream_error', message: 'HTTP ' + r.status};
    const {text} = await r.json();
    if (!text) throw {code: 'empty_completion', message: 'empty'};
    opts.onText?.({text, delta: text});
    return {text, truncated: false};
  };
  const s = (input, opts) => call(input, opts);
  s.json = async (input, opts) => {
    const {text} = await call(typeof input === 'string' ? input + '\n\nReply with only valid JSON, no other text.' : input, opts);
    const v = tolerantJson(text); if (v === undefined) throw {code: 'invalid_json', message: 'unparseable', text}; return v;
  };
  return s;
}
function exportProgress() {
  const blob = new Blob([JSON.stringify(S, null, 1)], {type: 'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `packet-run-progress-${dayKey()}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function importProgress(file) {
  const rd = new FileReader();
  rd.onload = () => {
    const raw = tolerantJson(String(rd.result || ''));
    if (!raw || !raw.g || !raw.ex) { toast("That file isn't a Packet Run progress export."); return; }
    stopTimers(); S = normAll(raw); rebuild(); save(); render(); toast('Progress imported');
  };
  rd.readAsText(file);
}

/* ---------- Sound ---------- */
let actx = null;
function sfx(kind) {
  if (!S.g.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = {ok: [[660, .07], [880, .1]], bad: [[220, .16], [180, .18]], tick: [[1200, .03]], quest: [[523, .08], [659, .08], [784, .08], [1047, .16]], level: [[392, .1], [523, .1], [659, .1], [784, .2]]}[kind] || [];
    let t = actx.currentTime;
    for (const [f, d] of notes) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(kind === 'tick' ? .05 : .12, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + .02); t += d * .9;
    }
  } catch {}
}
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}

/* ---------- Progress logic ---------- */
function levelInfo(xp) {
  let lv = 1, nd = 120, base = 0;
  while (xp >= base + nd) { base += nd; lv++; nd = 120 + 45 * (lv - 1); }
  return {lv, into: xp - base, need: nd, title: LEVELS[Math.min(lv - 1, LEVELS.length - 1)]};
}
function addXp(n) {
  const before = levelInfo(S.g.xp).lv; S.g.xp += n;
  const now = levelInfo(S.g.xp).lv;
  if (now > before) {
    sfx('level');
    const got = Math.min(MAX_FREEZE - S.g.freezes, now - before); S.g.freezes += Math.max(0, got);
    toast(`Promoted: ${levelInfo(S.g.xp).title}${got > 0 ? ' · +1 streak freeze' : ''}`);
    for (const r of S.g.rewards) if (!r.unlocked && r.lv <= now) { r.unlocked = true; setTimeout(() => { sfx('quest'); toast(`Reward unlocked: ${r.text}`); }, 1500); }
  }
}
const comboMult = () => S.g.streak >= 6 ? 2 : S.g.streak >= 3 ? 1.5 : 1;
function nudge(o, target, a) { o.m = clamp(o.m + a * (target - o.m), 0, 1); o.n = (o.n || 0) + 1; }
function weakTopics(n = 2) { const x = X(); return Object.keys(E().topics).sort((a, b) => x.top[a].m - x.top[b].m).slice(0, n); }
const lastHist = () => X().hist[X().hist.length - 1];
function rollDay() {
  const d = dayKey(); const g = S.g;
  if (g.quests.day !== d) g.quests = {day: d, prog: {}, done: {}};
  if (g.day === d) return;
  // Missed days are covered by streak freezes (earned on promotion) before the streak resets.
  let missed = 0;
  if (g.day) { const a = new Date(g.day + 'T12:00:00'), b = new Date(d + 'T12:00:00'); missed = Math.max(0, Math.round((b - a) / 864e5) - 1); }
  if (!g.day) g.dayStreak = 1;
  else if (missed === 0) g.dayStreak = (g.dayStreak || 0) + 1;
  else if (missed <= (g.freezes || 0)) { g.freezes -= missed; g.dayStreak = (g.dayStreak || 0) + 1; setTimeout(() => toast(`Streak saved: used ${missed} freeze${missed > 1 ? 's' : ''}`), 400); }
  else g.dayStreak = 1;
  g.day = d; g.today = 0;
}
function questBump(k, n = 1) {
  rollDay();
  const q = S.g.quests, def = QUESTS.find(d => d.k === k); if (!def || q.done[k]) return;
  q.prog[k] = Math.min(def.goal, (q.prog[k] || 0) + n);
  if (q.prog[k] >= def.goal) { q.done[k] = true; addXp(def.xp); sfx('quest'); toast(`Quest complete: ${def.l} +${def.xp} XP`); }
}
function paceFor(q) { const e = E(); return (e.domains[q.d]?.pace || e.pace); }
function limitFor(q) { return Math.max(6, Math.round(paceFor(q) * X().pace * (need(q) > 1 ? 1.3 : 1))); }

function pickNext() {
  const x = X(), N = x.total, lastT = lastHist()?.t;
  for (let i = 0; i < x.queue.length; i++) {
    const r = x.queue[i]; if (r.due > N) continue;
    const v = x.gen.find(g => g.src === r.src && !x.seen[g.id]);
    if (v) { x.queue.splice(i, 1); return {id: v.id, kind: 'rematch'}; }
    if (varPending.has(r.src) && (r.waits || 0) < 3) { r.waits = (r.waits || 0) + 1; r.due = N + 1; continue; }
    x.queue.splice(i, 1); i--;
    const inst = instFam(r.fam || famPick(r.t));
    if (inst) return {inst, kind: 'rematch'};
    const sib = Object.values(QMAP).filter(q => q.t === r.t && !x.seen[q.id] && q.id !== r.src && !q.variant);
    if (sib.length) return {id: pickOne(sib).id, kind: 'rematch'};
  }
  const e = E();
  let best = null, bs = -1e9;
  for (const q of Object.values(QMAP)) {
    if (x.seen[q.id] || q.param || q.variant || !e.domains[q.d]) continue;
    const tm = x.top[q.t]?.m ?? .5, dm = x.dom[q.d]?.m ?? .5;
    let s = (1 - tm) * 2 + (1 - dm) * 1.2 + e.domains[q.d].w * 2 + Math.random() * .7;
    if (q.t === lastT) s -= .6;
    if (s > bs) { bs = s; best = q; }
  }
  if (best && e.fams[best.t] && Math.random() < .35) { const inst = instFam(famPick(best.t)); if (inst) return {inst, kind: 'new'}; }
  if (!best) {
    const t = weakTopics(Object.keys(e.topics).length).find(t => e.fams[t]);
    const inst = t && instFam(famPick(t));
    if (inst) return {inst, kind: 'new'};
    // Nothing unseen and nothing to generate: least-recently-seen as a last resort.
    const old = Object.values(QMAP).filter(q => !q.param).sort((a, b) => (x.seen[a.id]?.at ?? 0) - (x.seen[b.id]?.at ?? 0));
    return {id: old[0].id, kind: 'new'};
  }
  return {id: best.id, kind: 'new'};
}
function maybeGenerate() {
  if (ai !== 'on' || genBusy) return;
  const weak = weakTopics(3).filter(t => t !== 'tr');
  const pool = Object.values(QMAP).filter(q => !X().seen[q.id] && !q.variant && !q.param);
  // Keep the unseen pool stocked so a small starter bank never forces a repeat.
  if (pool.filter(q => weak.includes(q.t)).length < 3 || pool.length < 10) generate(weak.slice(0, 2), 5);
}

let tick = 0, autoNext = 0;
function stopTimers() { clearInterval(tick); tick = 0; clearTimeout(autoNext); autoNext = 0; }
function startQuestion() {
  stopTimers();
  const pk = pickNext();
  if (pk.inst) QMAP[pk.inst.id] = pk.inst;
  const id = pk.inst ? pk.inst.id : pk.id, q = Q(id);
  X().current = {id, inst: pk.inst || null, order: shuffle([...q.o.keys()]), sel: [], why: '', done: false, grade: null, kind: pk.kind, xp: 0,
    mode: S.g.mode, limit: limitFor(q), started: Date.now()};
  X().phase = 'q';
  save(); render();
  maybeGenerate();
}

let liveItem = null;
function submit(skipWhy, timedOut, conf) {
  const x = X(), c = x.current; if (!c || c.done) return;
  const q = Q(c.id);
  if (!timedOut && c.sel.length !== need(q)) return;
  stopTimers();
  const blitz = c.mode === 'blitz';
  const why = blitz || skipWhy ? '' : ($('#why')?.value || '').trim();
  c.why = why; c.timedOut = !!timedOut;
  c.conf = blitz ? 'blitz' : (skipWhy ? 'unsure' : (conf || 'unsure'));
  c.secs = Math.min(c.limit || 999, Math.round((Date.now() - c.started) / 100) / 10);
  c.ok = !timedOut && [...c.sel].sort((a, b) => a - b).join() === rightIdx(c, q).join();
  c.done = true;
  rollDay();
  x.total++; S.g.today++;
  if (c.ok) { x.correct++; S.g.streak++; S.g.best = Math.max(S.g.best, S.g.streak); } else S.g.streak = 0;
  let gained = c.ok ? Math.round(10 * comboMult()) : 0;
  if (why) gained += 2;
  if (blitz && c.ok) { const left = clamp(1 - c.secs / c.limit, 0, 1); c.speed = Math.round(8 * left); gained += c.speed; x.pace = left > .35 ? Math.max(.5, x.pace * .96) : x.pace; }
  if (blitz && !c.ok) x.pace = Math.min(1.25, x.pace * 1.06);
  c.xp = gained; addXp(gained);
  if (!x.top[q.t]) x.top[q.t] = {m: 0, n: 0};
  if (c.conf === 'sure') { x.cal.sure++; if (c.ok) x.cal.right++; }
  // Mastery never rises here. Misses lower it, and a confident miss lowers it more.
  if (!c.ok) {
    const hard = c.conf === 'sure';
    const d0 = x.dom[q.d].m, t0 = x.top[q.t].m;
    nudge(x.dom[q.d], 0, hard ? .18 : .1); nudge(x.top[q.t], 0, hard ? .3 : .2);
    c.mdelta = {dom: x.dom[q.d].m - d0, top: x.top[q.t].m - t0};
  }
  if (!q.param) { const prev = x.seen[q.id]; x.seen[q.id] = {n: (prev?.n || 0) + 1, at: x.total, ok: c.ok}; }
  if (!c.ok) queueRematch(q, c, 4);
  const item = {id: q.id, ok: c.ok, s: null, d: q.d, t: q.t, obj: q.obj, qs: q.q.slice(0, 200), rm: c.kind === 'rematch', mode: c.mode, conf: c.conf, secs: c.secs, xp: gained, at: x.total};
  x.round.items.push(item);
  x.hist.push(item); if (x.hist.length > 200) x.hist.splice(0, x.hist.length - 200);
  liveItem = item;
  questBump('ans');
  if (c.ok && c.kind === 'rematch') questBump('rm');
  sfx(c.ok ? 'ok' : 'bad');
  save(); render();
  if (c.ok) setTimeout(() => burst(document.querySelector('.opt.right')), 30);
  if (why && ai === 'on') grade(c, item);
  if (blitz && c.ok) autoNext = setTimeout(goNext, 1300);
}
function goNext() { stopTimers(); const x = X(); if (x.round.items.length >= ROUND) openDebrief(); else startQuestion(); }

function queueRematch(q, c, delay) {
  const x = X(), root = q.src || q.id;
  if (x.queue.some(r => r.src === root)) return;
  const fam = famFor(q);
  x.queue.push({src: root, t: q.t, fam, due: x.total + delay});
  if (!fam) makeVariant(q, c);
}

function applyGrade(c, item, g) {
  const q = Q(c.id), x = X();
  c.grade = g;
  if (item) { item.s = g.score; if (g.mis) item.mis = g.mis; }
  let bonus = Math.round(g.score * 5 * (c.ok ? 1 : .4));
  const earned = q && c.ok && c.conf === 'sure' && !g.self && g.score >= 2 && c.mode !== 'blitz';
  if (earned) {
    const d0 = x.dom[q.d].m, t0 = x.top[q.t].m;
    nudge(x.dom[q.d], 1, .12); nudge(x.top[q.t], 1, .25);
    c.mdelta = {dom: x.dom[q.d].m - d0, top: x.top[q.t].m - t0};
    bonus += 5; if (item) item.earned = true;
  }
  c.xp += bonus; addXp(bonus); if (item) item.xp = (item.xp || 0) + bonus;
  if (c.ok && g.score <= 1 && q) {
    if (item) item.luck = true;
    queueRematch(q, c, 6);
  }
  save(); renderHud(); renderRail();
  if (X().current === c) paintCoach(true);
}

const examLine = () => `${E().vendor} ${E().name} (${E().code})`;
async function grade(c, item) {
  const q = Q(c.id); if (!q || !sample) return;
  grading.add(c.id); c.gradeErr = ''; paintCoach();
  const opts = c.order.map((orig, i) => `${L[i]}. ${q.o[orig]}`).join('\n');
  const prompt = `You grade a ${examLine()} candidate's REASONING, not just their pick. The goal is real understanding that transfers to unfamiliar exam items.

QUESTION (${E().style === 'afoqt' ? 'subtest' : 'objective'} ${q.obj}):
${q.q}
${q.x ? 'EXHIBIT:\n' + q.x + '\n' : ''}OPTIONS:
${opts}

CORRECT ANSWER: ${letters(rightIdx(c, q))}
STUDENT PICKED: ${letters([...c.sel].sort())} (${c.ok ? 'correct' : 'incorrect'}), self-rated confidence: ${c.conf === 'sure' ? 'sure' : 'not sure'}
STUDENT'S WRITTEN REASONING: """${c.why.slice(0, 1500)}"""
REFERENCE EXPLANATION: ${q.e}

Score the reasoning 0-3:
3 = names the correct mechanism or method and would transfer to a new item
2 = mostly right, a minor gap or imprecision
1 = vague, a guess, or the right answer for the wrong reason
0 = wrong mechanism or a clear misconception

Reply with only JSON: {"score":0,"feedback":"2-3 short sentences in second person that respond to what they actually wrote. If their logic was off, name the exact misconception and give the correct mental model in plain words. No praise filler.","misconception":"a 2-5 word tag, or empty string"}`;
  try {
    const r = await sample.json(prompt, {modelTier: 'quick'});
    const score = Math.round(Number(r && r.score));
    if (!Number.isFinite(score)) throw {code: 'invalid_json'};
    grading.delete(c.id);
    applyGrade(c, item, {score: clamp(score, 0, 3), fb: String(r.feedback || '').slice(0, 900), mis: String(r.misconception || '').slice(0, 60)});
  } catch (e) { grading.delete(c.id); c.gradeErr = aiErr(e) || ''; paintCoach(); }
}

function styleRules() {
  const e = E(), topics = Object.keys(e.topics).filter(t => t !== 'tr').join(', ');
  const doms = Object.entries(e.domains).map(([k, d]) => `${k} ${d.n}`).join('; ');
  if (e.style === 'afoqt') return `Match the AFOQT Form T item formats exactly, by subtest:
- VA (verbal analogies): "WORD is to WORD as WORD is to" with five single-word options, or "WORD is to WORD as" with five "x is to y" pairs.
- WK (word knowledge): "WORD most nearly means" with five single-word or short options; include sound-alike traps.
- AR (arithmetic reasoning): short word problems (rates, percents, ratios, averages, work, fuel) with numeric options.
- MK (math knowledge): algebra, exponents, geometry, factoring with numeric or expression options.
- RC (reading comprehension): put an original 90-150 word passage in "x", then ask what is stated, implied or the main idea.
- SJ (situational judgment): realistic junior-officer leadership scenarios; ask for the MOST effective response, keyed to Air Force leadership values.
- PS (physical science): high-school physics, chemistry, earth science. AI (aviation information): aircraft controls, aerodynamics, airfield and flight basics.
- Every item has EXACTLY five options and one correct index in "a". Options are parallel and similar in length. No "all of the above".
- "e" explains the method in 1-3 sentences; "w" has one short phrase per option ("" for the correct one).
- Domain numbers: ${doms}. "obj" is the subtest code (VA, AR, WK, MK, RC, SJ, PS, AI). Topic key "t" must be one of: ${topics}.`;
  const vendorStyle = e.style === 'cisco'
    ? `- Cisco style: concise stems that often begin "Refer to the exhibit." with IOS CLI output, configs or topology described in text; ask "What is the cause?", "Which command...?", "Which configuration...?".`
    : `- CompTIA style: third-person stems ("A network technician...", "An administrator...", "A security analyst..."), ending with "Which of the following is the MOST likely cause?", "...should the analyst do FIRST/NEXT?", "...BEST...".`;
  return `Match the real ${e.name} ${e.code} exam:
${vendorStyle}
- Options are SHORT, parallel phrases of similar length. Never put the explanation inside an option.
- All distractors come from the same concept family and are what a half-understanding would pick. No joke or obviously irrelevant options.
- No giveaways: the stem must not repeat a key word from the correct option, and the answer must require reasoning from symptoms or an exhibit. Include one realistic red-herring detail.
- At least half include an exhibit in "x": realistic command output, logs, configs, scan results or tables (plain text with newlines). Otherwise "x" is "".
- At most one question per batch may be a "Choose two." item: end the stem with "(Choose two.)", give 5 options, and set "a" to an array of two indices. All others have 4 options and a single index in "a".
- Vary which index is correct. "e" explains the mechanism in 2-3 sentences. "w" has one sentence per option on why it's wrong ("" for correct ones).
- Domain numbers: ${doms}. "obj" is the exam objective (like "4.2"). Topic key "t" must be one of: ${topics}.`;
}

function validGen(o) {
  const e = E();
  if (!o || typeof o !== 'object') return null;
  const d = Number(o.d); if (!e.domains[d]) return null;
  if (typeof o.q !== 'string' || o.q.length < 12) return null;
  if (!Array.isArray(o.o) || o.o.some(s => typeof s !== 'string' || !s.trim())) return null;
  const multi = Array.isArray(o.a);
  if (e.style === 'afoqt' ? (multi || o.o.length !== 5) : o.o.length !== (multi ? 5 : 4)) return null;
  const aa = (multi ? o.a : [o.a]).map(Number);
  if (aa.some(v => !Number.isInteger(v) || v < 0 || v >= o.o.length) || new Set(aa).size !== aa.length || (multi && aa.length !== 2)) return null;
  const lens = o.o.map(s => s.length), maxWrong = Math.max(...lens.filter((_, i) => !aa.includes(i)));
  if (aa.some(i => lens[i] > maxWrong * 1.35 + 6)) return null;
  const t = e.topics[o.t] ? o.t : Object.keys(e.topics)[0];
  const w = Array.isArray(o.w) ? o.w.slice(0, o.o.length).map(s => String(s || '')) : [];
  while (w.length < o.o.length) w.push('');
  for (const i of aa) w[i] = '';
  return {id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d, obj: String(o.obj || (d + '.x')).slice(0, 8), t,
    q: o.q.slice(0, 900), x: typeof o.x === 'string' ? o.x.slice(0, 1600) : '', o: o.o.map(s => s.slice(0, 300)), a: multi ? aa : aa[0], e: String(o.e || '').slice(0, 900), w, gen: true, sv: BANK_V};
}

async function makeVariant(q, c) {
  const root = q.src || q.id, examId = S.g.cur;
  if (ai !== 'on' || !sample || varPending.has(root)) return;
  varPending.add(root); renderRail();
  const picked = c.sel.map(i => q.o[c.order[i]]).join(' + ') || '(ran out of time)';
  const right = ans(q).map(i => q.o[i]).join(' + ');
  const prompt = `Write a REMATCH for a ${examLine()} question that a candidate just ${c.ok ? 'answered correctly by guessing' : 'missed'}. They have seen the original and its answer, so the rematch must force them to work the concept through again instead of recognizing it.

ORIGINAL QUESTION (${q.obj}):
${q.q}
${q.x ? 'ORIGINAL EXHIBIT:\n' + q.x + '\n' : ''}ORIGINAL OPTIONS: ${q.o.join(' | ')}
ORIGINAL CORRECT ANSWER: ${right}
EXPLANATION: ${q.e}
THEY PICKED: ${picked}
THEIR REASONING: ${c.why || '(none written)'}${c.grade?.mis ? '\nLOGGED MISCONCEPTION: ' + c.grade.mis : ''}

Write ONE new question on the same concept and the same misconception:
- New scenario: different names, numbers, addresses, wording, and a freshly written exhibit or passage if the original had one.
- Change the facts so the reasoning has to be redone. Prefer a version where the same rule applied to the new facts makes a DIFFERENT option correct, and where the answer they picked (or its equivalent) is a tempting wrong choice.
- Do not copy any sentence or option text from the original.
${styleRules()}
Reply with only one JSON object shaped exactly like:
{"d":${q.d},"obj":"${q.obj}","t":"${q.t}","q":"...","x":"","o":[${E().style === 'afoqt' ? '"...","...","...","...","..."' : '"...","...","...","..."'}],"a":1,"e":"...","w":[...]}`;
  try {
    const v = validGen(await sample.json(prompt, {cache: false}));
    if (v && v.q !== q.q && S.g.cur === examId) { Object.assign(v, {src: root, variant: true, t: q.t, d: q.d, obj: q.obj}); X().gen.push(v); rebuild(); save(); }
  } catch (e) { aiErr(e); }
  finally { varPending.delete(root); renderRail(); }
}

async function generate(topics, n) {
  if (ai !== 'on' || genBusy || !sample || !topics.length) return;
  const examId = S.g.cur, e = E();
  genBusy = true; genMsg = `Writing ${n} fresh ${e.name} questions on ${topics.map(t => e.topics[t].l).join(' & ')}…`; renderRail();
  const mis = X().hist.filter(h => h.mis).slice(-8).map(h => h.mis).join('; ') || 'none recorded yet';
  const avoid = Object.values(QMAP).filter(q => topics.includes(q.t)).map(q => '- ' + q.q.slice(0, 90)).slice(-25).join('\n');
  const prompt = `Write ${n} original ${examLine()} practice questions that read exactly like the real exam, for a candidate who is weak in: ${topics.map(t => e.topics[t].l + ' (topic key "' + t + '")').join(', ')}.
Their recent misconceptions: ${mis}.

${styleRules()}
Don't repeat these existing stems:
${avoid}

Reply with only a JSON array of ${n} objects shaped exactly like:
{"d":1,"obj":"...","t":"${topics[0]}","q":"...","x":"","o":[...],"a":0,"e":"...","w":[...]}`;
  try {
    const arr = await sample.json(prompt, {cache: false});
    if (S.g.cur !== examId) return;
    const good = (Array.isArray(arr) ? arr : []).map(validGen).filter(Boolean);
    if (good.length) {
      const x = X(); x.gen.push(...good);
      if (x.gen.length > 80) x.gen = x.gen.filter(g => !x.seen[g.id]).concat(x.gen.filter(g => x.seen[g.id]).slice(-20)).slice(-80);
      rebuild(); save(); genMsg = `+${good.length} fresh ${e.name} questions added`;
    } else genMsg = "Claude's batch didn't pass validation. The bank still has plenty.";
  } catch (err) { genMsg = aiErr(err) || ''; }
  finally { genBusy = false; renderRail(); }
}

/* ---------- Effects ---------- */
function burst(el) {
  if (!el || reduced) return;
  const r = el.getBoundingClientRect(), cx = r.left + 30, cy = r.top + r.height / 2;
  const cols = ['--d1','--d2','--d3','--d4','--d5','--ok','--luck'];
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('i'); s.className = 'spark';
    const ang = Math.random() * Math.PI * 2, dist = 50 + Math.random() * 80;
    s.style.left = cx + 'px'; s.style.top = cy + 'px'; s.style.background = `var(${cols[i % cols.length]})`;
    s.style.setProperty('--x', Math.cos(ang) * dist + 'px'); s.style.setProperty('--y', Math.sin(ang) * dist + 'px');
    document.body.appendChild(s); setTimeout(() => s.remove(), 800);
  }
}

/* ---------- Render: HUD ---------- */
const flame = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13 2s1 3.5-1.5 6.5C9.8 10.6 8 12 8 15a4 4 0 0 0 8 0c0-1.6-.7-2.7-1.4-3.6.3 1.6-.4 2.6-1.1 2.6-1 0-1.3-1.2-.7-2.6C13.9 9 16.5 7 13 2Zm-1 20a7 7 0 0 1-7-7c0-3.4 1.9-5.6 3.6-7.2C10.2 6.3 11.4 5 11 2c3.9 2 8 6.3 8 13a7 7 0 0 1-7 7Z"/></svg>';
const bolt = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg>';
const spk = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4Z"/>${on ? '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="m16 9 6 6m0-6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg>`;
function renderHud() {
  const li = levelInfo(S.g.xp), m = comboMult();
  const pins = PINS.map(p => p.includes(',') ? `<i style="background:repeating-linear-gradient(0deg,${p.split(',')[1]} 0 3px,${p.split(',')[0]} 3px 5px)"></i>` : `<i style="background:${p}"></i>`).join('');
  const today = S.g.day === dayKey() ? S.g.today : 0;
  const e = S.g.cur ? E() : null;
  $('#hud').innerHTML = `
    <button class="brand" id="home" title="Choose an exam"><span class="pins" aria-hidden="true">${pins}</span>Packet Run${e ? ` <small style="color:var(--${e.accent})">${esc(e.name)}</small>` : ' <small>Mission select</small>'}</button>
    <div class="lvl">
      <div class="lvl-top"><span>LV ${li.lv} · <b>${esc(li.title)}</b></span><span>${li.into} / ${li.need} XP</span></div>
      <div class="xpbar"><i style="width:${(li.into / li.need * 100).toFixed(1)}%"></i></div>
    </div>
    <div class="chips">
      <div class="seg" role="group" aria-label="Study mode">
        <button class="${S.g.mode === 'deep' ? 'on' : ''}" data-mode="deep" title="Explain your reasoning; Claude grades it">Deep</button>
        <button class="${S.g.mode === 'blitz' ? 'on' : ''}" data-mode="blitz" title="Timed at exam pace; tighter as you improve">Blitz</button>
      </div>
      <span class="chip ${m >= 2 ? 'fire' : m > 1 ? 'hot' : ''}" title="Correct answers in a row">${bolt}${S.g.streak}${m > 1 ? ' · ×' + m : ''}</span>
      <span class="chip" title="Daily goal: ${GOAL} questions"><span class="ring" style="--p:${Math.min(100, today / GOAL * 100)}"></span>${today}/${GOAL}</span>
      <span class="chip" title="Days in a row with at least one answer">${flame}${S.g.dayStreak || 0}d</span>
      <button class="chip icon" id="snd" aria-label="${S.g.sound ? 'Mute sound' : 'Turn sound on'}" title="Sound">${spk(S.g.sound)}</button>
    </div>`;
}

/* ---------- Render: Rail ---------- */
function gauge(id, x) {
  const ex = EXAMS[id], sc = ex.scale, score = scoreOf(id, x);
  const P = s => { const t = clamp((s - sc.min) / (sc.max - sc.min), 0, 1), a = Math.PI * (1 - t); return [110 + 90 * Math.cos(a), 110 - 90 * Math.sin(a), a]; };
  const [px, py] = P(score);
  let tickHtml = '';
  if (sc.pass) {
    const [, , pa] = P(sc.pass);
    const t1 = [110 + 76 * Math.cos(pa), 110 - 76 * Math.sin(pa)], t2 = [110 + 104 * Math.cos(pa), 110 - 104 * Math.sin(pa)], lb = [110 + 60 * Math.cos(pa), 110 - 60 * Math.sin(pa) + 4];
    tickHtml = `<line x1="${t1[0].toFixed(1)}" y1="${t1[1].toFixed(1)}" x2="${t2[0].toFixed(1)}" y2="${t2[1].toFixed(1)}" style="stroke:var(--fg);stroke-width:2.5"/><text x="${lb[0].toFixed(1)}" y="${lb[1].toFixed(1)}" text-anchor="middle" style="fill:var(--mute);font:600 11px var(--display)">${sc.pass}</text>`;
  }
  const col = sc.pass ? (score >= sc.pass ? 'var(--ok)' : score >= sc.pass - 70 ? 'var(--luck)' : 'var(--d4)') : 'var(--d3)';
  return `<svg class="gauge" viewBox="0 0 220 130" role="img" aria-label="Estimated ${ex.name} score ${score}${sc.unit || ''}">
    <defs><linearGradient id="gg-${id}" x1="0" x2="1"><stop offset="0" style="stop-color:var(--d5)"/><stop offset="1" style="stop-color:${col}"/></linearGradient></defs>
    <path d="M20 110 A90 90 0 0 1 200 110" style="fill:none;stroke:var(--panel2);stroke-width:14;stroke-linecap:round"/>
    <path d="M20 110 A90 90 0 0 1 ${px.toFixed(1)} ${py.toFixed(1)}" style="fill:none;stroke:url(#gg-${id});stroke-width:14;stroke-linecap:round"/>
    ${tickHtml}
    <text x="110" y="100" text-anchor="middle" style="fill:var(--fg);font:700 38px var(--display)">${score}${sc.unit || ''}</text>
    <text x="110" y="122" text-anchor="middle" style="fill:var(--dim);font:600 11px var(--display);letter-spacing:.1em">${sc.unit ? 'EST. ACCURACY' : `/ ${sc.max} EST.`}</text>
  </svg>`;
}
function rewardsHtml() {
  const li = levelInfo(S.g.xp), next = LEVELS[Math.min(li.lv, LEVELS.length - 1)];
  const rs = [...S.g.rewards].sort((a, b) => a.lv - b.lv);
  const fz = Array.from({length: MAX_FREEZE}, (_, i) => `<i class="${i < S.g.freezes ? 'on' : ''}" aria-hidden="true">❄</i>`).join('');
  return `<div class="panel rewards"><h3><span>Rank & rewards</span><span>LV ${li.lv}</span></h3>
    <div class="rank"><b>${esc(li.title)}</b><span>${li.need - li.into} XP to ${esc(next)}</span></div>
    <div class="freeze" title="Each covers one missed day so your streak survives. Earn one per promotion, max ${MAX_FREEZE}.">${fz}<span>${S.g.freezes} streak freeze${S.g.freezes === 1 ? '' : 's'}</span></div>
    ${rs.length ? `<ul class="rlist">${rs.map(r => `<li class="${r.lv <= li.lv ? 'got' : ''}"><span class="rlv">LV ${r.lv}</span><span class="rtx">${esc(r.text)}</span><button class="rx" data-delreward="${esc(r.id)}" aria-label="Remove reward">×</button></li>`).join('')}</ul>` : '<p class="hint">Set a real reward for hitting a level, like gear, a meal out or a game. It unlocks when you get promoted.</p>'}
    <form class="radd" id="radd"><input id="rlv" type="number" min="${li.lv + 1}" max="99" value="${li.lv + 2}" aria-label="Level"><input id="rtext" type="text" maxlength="60" placeholder="My reward…" aria-label="Reward"><button class="btn small" type="submit">Add</button></form>
  </div>`;
}
function questsHtml() {
  rollDay();
  const q = S.g.quests;
  return `<div class="panel quests"><h3><span>Daily quests</span><span>${QUESTS.filter(d => q.done[d.k]).length}/${QUESTS.length}</span></h3>
    ${QUESTS.map(d => { const p = q.prog[d.k] || 0, done = q.done[d.k]; return `<div class="quest ${done ? 'done' : ''}"><div class="lab"><span>${esc(d.l)}</span><b>${done ? 'Done' : `+${d.xp} XP`}</b></div><div class="bar"><i style="width:${Math.round(p / d.goal * 100)}%"></i></div></div>`; }).join('')}
  </div>`;
}
function renderRail() {
  const rail = $('#rail');
  if (!S.g.cur) { rail.innerHTML = rewardsHtml() + questsHtml() + sysHtml(); return; }
  const id = S.g.cur, e = E(), x = X();
  const cables = Object.keys(e.domains).map(k => `
    <div class="cable">
      <div class="lab"><b style="color:var(--d${k})">${e.style === 'afoqt' ? '' : k + '.0 '}${esc(e.domains[k].s)}</b><span>${pct(x.dom[k].m)}% · ${Math.round(e.domains[k].w * 100)}%</span></div>
      <div class="bar"><i style="width:${pct(x.dom[k].m)}%;background:linear-gradient(90deg,color-mix(in srgb,var(--d${k}) 55%,transparent),var(--d${k}))"></i></div>
    </div>`).join('');
  const comps = e.composites ? `<div class="comps">${Object.entries(e.composites).map(([n, ds]) => `<span>${n} <b>${pct(ds.reduce((a, k) => a + x.dom[k].m, 0) / ds.length)}%</b></span>`).join('')}</div>` : '';
  const items = x.round.items, nowIdx = (x.phase === 'q' && x.current && !x.current.done) ? items.length : -1;
  const pips = Array.from({length: ROUND}, (_, i) => { const it = items[i]; const cls = it ? (it.ok ? (it.luck ? 'luck' : 'ok') : 'bad') : (i === nowIdx ? 'now' : ''); return `<span class="pip ${cls}"></span>`; }).join('');
  const focus = weakTopics(3).map(t => `<span>${esc(e.topics[t].l)}</span>`).join('');
  const passTxt = e.scale.pass ? `pass ${e.scale.pass}` : 'accuracy';
  const sureRate = x.cal.sure ? `${pct(x.cal.right / x.cal.sure)}% right when sure (${x.cal.right}/${x.cal.sure})` : 'No "I\'m sure" answers yet';
  rail.innerHTML = `
    <div class="panel">
      <h3><span>Readiness</span><span>${passTxt}</span></h3>
      ${gauge(id, x)}${comps}
      <div class="cap">${esc(e.note || e.scale.passNote || 'Starts at zero. Rises only on sure, correct answers with a Claude reasoning grade of 2/3+.')}</div>
      <div class="cal">Calibration: ${esc(sureRate)}</div>
    </div>
    <div class="panel">
      <h3><span>${e.style === 'afoqt' ? 'Subtests' : 'Domains'}</span><span>mastery · weight</span></h3>
      <div class="cables" style="${e.scale.pass ? `--tick:${((e.scale.pass - e.scale.min) / (e.scale.max - e.scale.min) * 100).toFixed(1)}%` : '--tickop:0'}">${cables}</div>
    </div>
    <div class="panel">
      <h3><span>Round ${x.round.no}</span><span>${items.length}/${ROUND}</span></h3>
      <div class="pips">${pips}</div>
      <div class="legend"><span><i style="background:var(--ok)"></i>solid</span><span><i style="background:var(--luck)"></i>lucky guess</span><span><i style="background:var(--bad)"></i>missed</span></div>
      <div class="focus" title="Weakest topics right now; questions are weighted toward these">${focus}</div>
      <div class="pace">Blitz pace <b>×${x.pace.toFixed(2)}</b> · ${e.style === 'afoqt' ? 'of each subtest\'s real time per item' : `${Math.round(e.pace * x.pace)}s per item (exam pace ${e.pace}s)`}</div>
    </div>
    ${rewardsHtml()}
    ${questsHtml()}
    ${sysHtml()}`;
}
function sysHtml() {
  const x = S.g.cur ? X() : null;
  const aiTxt = ai === 'on' ? 'Claude grades your reasoning' : ai === 'pending' ? 'Connecting to Claude…' : ai === 'code' ? 'Claude grading needs your access code'
    : HOSTED ? 'Claude grading is off: set ANTHROPIC_API_KEY on your host (see README)' : 'Self-check mode (Claude grading unavailable here)';
  return `<div class="panel sys">
      <div><span class="dot ${ai === 'on' ? 'on' : ai === 'pending' ? 'wait' : ''}"></span>${esc(aiTxt)}</div>
      ${genMsg ? `<div><span class="dot ${genBusy ? 'wait' : 'on'}"></span>${esc(genMsg)}</div>` : ''}
      ${x ? `<div><span class="dot ${x.queue.length ? 'wait' : ''}"></span>${x.queue.length} rematch${x.queue.length === 1 ? '' : 'es'} queued${varPending.size ? ` · Claude is writing ${varPending.size}` : ''}</div>
      <div>${x.total} answered · ${x.total ? pct(x.correct / x.total) : 0}% correct · best streak ${S.g.best}</div>` : ''}
      ${ai === 'code' ? '<form class="radd acode" id="acode"><input id="acodein" type="password" placeholder="Access code" aria-label="Access code" autocomplete="current-password"><button class="btn small" type="submit">Unlock</button></form>' : ''}
      ${HOSTED ? '<div class="row"><button class="btn ghost small" id="exportp">Export progress</button><label class="btn ghost small" for="importp">Import progress</label><input type="file" id="importp" accept="application/json,.json" hidden></div>' : ''}
      <div class="keys"><span><kbd>1</kbd>–<kbd>5</kbd> pick</span><span><kbd>Ctrl</kbd>+<kbd>Enter</kbd> submit</span><span><kbd>Enter</kbd> next</span><span><kbd>Esc</kbd> exams</span></div>
    </div>`;
}

/* ---------- Render: Stage ---------- */
function setDomainColor(d) { $('#stage').style.setProperty('--dc', `var(--d${d})`); }
function metaHtml(q, c) {
  const e = E();
  return `<div class="meta">
    <span class="tag">${e.style === 'afoqt' ? '' : 'Obj '}${esc(q.obj)}</span><span>${esc(e.domains[q.d]?.s || '')}</span>${e.style === 'afoqt' ? '' : `<span>· ${esc(e.topics[q.t]?.l || q.t)}</span>`}
    ${need(q) > 1 ? `<span class="badge multi">Choose ${NUMW[need(q)]}</span>` : ''}${c.kind === 'rematch' ? '<span class="badge rev" title="Same concept as a question you missed or guessed, with new facts">Rematch</span>' : ''}${q.param ? '<span class="badge gen" title="Generated with new numbers every time">Fresh numbers</span>' : (q.gen && !q.variant ? '<span class="badge gen">Fresh from Claude</span>' : '')}
    ${c.mode === 'blitz' ? '<span class="badge blitz">Blitz</span>' : ''}
    <span class="sp"></span><span>Q ${Math.min(X().round.items.length + (c.done ? 0 : 1), ROUND)}/${ROUND}</span>
  </div>`;
}
function questionHtml(q) { return `<p class="qtext">${fmt(q.q)}</p>${q.x ? `<div class="exwrap"><pre class="ex">${esc(q.x)}</pre></div>` : ''}`; }

function render() { renderHud(); renderRail(); renderStage(); }
function renderStage() {
  if (!S.g.cur) return renderHome();
  const x = X();
  if (x.phase === 'debrief') return renderDebrief();
  if (!x.current || !Q(x.current.id)) { startQuestion(); return; }
  const c = x.current, q = Q(c.id), stage = $('#stage');
  setDomainColor(q.d);
  if (!c.done) {
    const multi = need(q) > 1, ready = c.sel.length === need(q), blitz = c.mode === 'blitz';
    const opts = c.order.map((orig, i) => `
      <button class="opt ${c.sel.includes(i) ? 'sel' : ''}" data-i="${i}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${c.sel.includes(i)}" id="opt-${i}">
        <span class="key">${L[i]}</span><span class="txt">${fmt(q.o[orig])}</span></button>`).join('');
    stage.innerHTML = `<div class="in">
      ${blitz ? `<div class="timer" id="timer"><i id="timerbar"></i><span id="timertxt">${c.limit}s</span></div>` : ''}
      ${metaHtml(q, c)}${questionHtml(q)}
      <div class="opts" role="${multi ? 'group' : 'radiogroup'}" aria-label="Answer choices">${opts}</div>
      ${blitz ? `<div class="row blitzrow"><span class="hint">${multi ? 'Pick two; it locks in automatically.' : 'Pick an answer; it locks in instantly.'} Faster correct answers earn up to +8 XP and tighten your pace.</span></div>` : `
      <div class="why">
        <label for="why">Why? <b>Explain the mechanism</b> like you're writing ticket notes</label>
        <textarea id="why" placeholder="Name the clue in the stem or exhibit and the rule it points to…">${esc(c.why || '')}</textarea>
        <div class="row">
          <button class="btn" id="sure" ${ready ? '' : 'disabled'}>I'm sure</button>
          <button class="btn alt" id="unsure" ${ready ? '' : 'disabled'}>Not sure</button>
          <button class="btn ghost" id="skip" ${ready ? '' : 'disabled'}>Skip the why</button>
          <span class="hint">Mastery only rises when you're sure, you're right, and Claude grades your why 2/3 or better. A confident miss costs more than an honest "not sure".</span>
        </div>
      </div>`}</div>`;
    if (blitz) runTimer(c);
    return;
  }
  const RI = rightIdx(c, q), RL = letters(RI), blitz = c.mode === 'blitz';
  const opts = c.order.map((orig, i) => {
    const cls = RI.includes(i) ? 'right' : (c.sel.includes(i) ? 'wrong' : 'fade');
    return `<button class="opt ${cls}" disabled><span class="key">${L[i]}</span><span class="txt">${fmt(q.o[orig])}</span></button>`;
  }).join('');
  const wrongs = c.order.map((orig, i) => RI.includes(i) ? '' : `<li><span class="k ${c.sel.includes(i) ? 'bad' : ''}">${L[i]}</span><span>${fmt(q.w?.[orig] || '')}</span></li>`).join('');
  const vtxt = c.ok ? (blitz ? `Correct in ${c.secs}s` : 'Correct') : c.timedOut ? `Time's up. ${RI.length > 1 ? 'They are' : "It's"} ${RL}.` : `Not quite. ${RI.length > 1 ? 'They are' : "It's"} ${RL}.`;
  const compact = blitz && c.ok;
  stage.innerHTML = `<div class="in">
    ${metaHtml(q, c)}${questionHtml(q)}
    <div class="opts">${opts}</div>
    <div class="verdict ${c.ok ? 'ok' : 'bad'}" id="verdict">${vtxt}<span class="xp" id="xpline">+${c.xp} XP${c.speed ? ` · ${c.speed} speed` : ''}${c.ok && comboMult() > 1 ? ' · ×' + comboMult() : ''}</span></div>
    <div class="mline" id="mline">${masteryLine(c, q)}</div>
    ${c.why ? `<div class="yours">${esc(c.why)}</div>` : ''}
    ${compact ? `<details class="block quick"><summary>Why ${RL} is right</summary><p>${fmt(q.e)}</p></details>` : `
    <div class="fb">
      ${blitz ? '' : '<div class="block coach" id="coach"></div>'}
      <div class="block"><h4>Why ${RL} ${RI.length > 1 ? 'are' : 'is'} right</h4><p>${fmt(q.e)}</p></div>
      <div class="block"><h4>Why the others fail</h4><ul class="wlist">${wrongs}</ul></div>
      ${ai === 'on' ? `<div class="block ask"><h4>Still fuzzy? Ask about this one</h4>
        <div class="row"><input id="askq" type="text" placeholder="Ask a follow-up about this question…" autocomplete="off"><button class="btn small" id="askbtn">Ask</button></div>
        <div class="askout" id="askout"></div></div>` : ''}
    </div>`}
    <div class="next-row"><button class="btn" id="next">${x.round.items.length >= ROUND ? 'Round debrief' : 'Next question'}</button><span class="hint"><kbd>Enter</kbd>${compact ? ' · auto-advancing' : ''}</span></div>
  </div>`;
  if (!blitz) paintCoach();
  if (!c._floated && c.xp > 0 && !reduced) {
    c._floated = true;
    const f = document.createElement('span'); f.className = 'float'; f.textContent = '+' + c.xp + ' XP';
    $('#verdict')?.appendChild(f); setTimeout(() => f.remove(), 1200);
  }
}
function runTimer(c) {
  stopTimers();
  let lastSec = -1;
  const upd = () => {
    if (X()?.current !== c || c.done) { stopTimers(); return; }
    const left = c.limit - (Date.now() - c.started) / 1000;
    const bar = $('#timerbar'), txt = $('#timertxt');
    if (bar) { bar.style.width = clamp(left / c.limit * 100, 0, 100) + '%'; bar.className = left < c.limit * .25 ? 'low' : ''; }
    if (txt) txt.textContent = Math.max(0, Math.ceil(left)) + 's';
    const s = Math.ceil(left); if (s <= 3 && s > 0 && s !== lastSec) { lastSec = s; sfx('tick'); }
    if (left <= 0) submit(true, true);
  };
  upd(); tick = setInterval(upd, 100);
}

const GL = ['Misconception', 'Lucky guess / vague', 'Partial', 'Solid'];
// Plain-language account of what this answer did to mastery, so nothing moves silently.
function masteryLine(c, q) {
  const e = E(), tl = esc(e.topics[q.t]?.l || q.t), dl = esc(e.domains[q.d]?.s || '');
  const pp = v => `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}%`;
  if (c.mdelta) {
    const parts = [[c.mdelta.top, tl], [c.mdelta.dom, dl]].filter(([v]) => Math.round(Math.abs(v) * 100) >= 1);
    if (!parts.length) return c.mdelta.top > 0 ? '<b class="up">Mastery earned</b> (under 1% this time)' : `<b class="down">${c.conf === 'sure' ? 'Overconfident miss' : 'Miss'}</b> Nothing to lose yet; this topic is already at 0%.`;
    const s = parts.map(([v, l]) => `${pp(v)} ${l}`).join(' · ');
    if (c.mdelta.top > 0) return `<b class="up">Mastery earned</b> ${s}`;
    return `<b class="down">${c.conf === 'sure' ? 'Overconfident miss' : 'Miss'}</b> ${s}${c.conf === 'sure' ? ' (marking "not sure" would have cost less)' : ''}`;
  }
  if (!c.ok) return '<b class="down">Miss</b> No mastery to lose here yet.';
  if (c.mode === 'blitz') return '<b>No mastery change.</b> Blitz builds speed; mastery only rises in Deep mode.';
  if (c.conf !== 'sure') return `<b>No mastery change.</b> Correct, but you marked it not sure${c.why ? '' : ' and skipped the why'}.`;
  if (!c.why) return '<b>No mastery change.</b> Correct, but there was no reasoning to grade.';
  if (c.grade?.self) return '<b>No mastery change.</b> Self-checks don\'t count; only a Claude grade of 2/3+ does.';
  if (c.grade && c.grade.score < 2) return `<b>No mastery change.</b> Reasoning scored ${c.grade.score}/3; you need 2. It comes back as a rematch.`;
  if (grading.has(c.id)) return '<b>Mastery pending</b> Waiting for Claude to grade your reasoning (needs 2/3).';
  if (ai !== 'on') return '<b>No mastery change.</b> Mastery rises only with a Claude grade of 2/3+, which isn\'t available on this page right now.';
  return '<b>Mastery pending</b> Grade your reasoning with Claude to earn it.';
}
function paintCoach(justGraded) {
  const el = $('#coach'), c = X()?.current;
  if (!el || !c || !c.done) return;
  if (justGraded) { const xl = $('#xpline'); if (xl) xl.textContent = '+' + c.xp + ' XP'; }
  const ml = $('#mline'); if (ml) ml.innerHTML = masteryLine(c, Q(c.id));
  if (!c.why) { el.innerHTML = `<h4>Your reasoning</h4><p>You skipped the why, so there's no reasoning bonus. Writing it out is what makes this stick on unfamiliar items.</p>`; return; }
  if (c.grade) {
    const g = c.grade, label = (c.ok && g.score <= 1) ? 'Lucky guess' : GL[g.score];
    const dots = [0,1,2].map(i => `<i class="${i < g.score ? 'on' : ''}"></i>`).join('');
    el.innerHTML = `<h4>Reasoning grade <span class="dots">${dots}</span><span class="grade-label gl${g.score}">${esc(label)}</span>${g.self ? '<span>(self-check, no mastery)</span>' : ''}</h4>
      ${g.fb ? `<p>${fmt(g.fb)}</p>` : ''}${g.mis ? `<p class="hint" style="margin-top:6px">Misconception logged: ${esc(g.mis)}</p>` : ''}
      ${c.ok && g.score <= 1 ? '<p class="hint" style="margin-top:6px">Lucky guesses come back as a rematch: same concept, new facts.</p>' : ''}`;
    return;
  }
  if (grading.has(c.id)) { el.innerHTML = `<h4>Reasoning grade</h4><div class="thinking">Claude is reading your reasoning…</div>`; return; }
  el.innerHTML = `<h4>Check your reasoning</h4>
    <p>${c.gradeErr ? esc(c.gradeErr) + ' ' : ''}Compare what you wrote with the explanation below. Did you have the method right?</p>
    <div class="row" style="margin-top:10px">
      ${ai === 'on' ? '<button class="btn small" data-grade="ai">Grade with Claude</button>' : ''}
      <button class="btn ghost small" data-self="3">Nailed it</button>
      <button class="btn ghost small" data-self="2">Partly</button>
      <button class="btn ghost small" data-self="${c.ok ? 1 : 0}">${c.ok ? 'Guessed' : 'Had it wrong'}</button>
    </div>`;
}

let askCtl = null;
async function ask() {
  const inp = $('#askq'), out = $('#askout'); if (!inp || !out || !sample) return;
  const v = inp.value.trim(); if (!v) return;
  const c = X().current, q = Q(c.id);
  askCtl?.abort(); askCtl = new AbortController();
  out.textContent = 'Thinking…';
  const opts = c.order.map((orig, i) => `${L[i]}. ${q.o[orig]}`).join('\n');
  const prompt = `You're a sharp ${E().name} tutor. A candidate just answered this ${examLine()} practice question and has a follow-up. Answer in under 140 words, plain text, concrete, tied to this item. If useful, end with a one-line rule of thumb.

QUESTION: ${q.q}
${q.x ? 'EXHIBIT:\n' + q.x + '\n' : ''}OPTIONS:
${opts}
CORRECT: ${letters(rightIdx(c, q))}. EXPLANATION: ${q.e}
THEY PICKED: ${letters([...c.sel].sort()) || '(timed out)'}. THEIR REASONING: ${c.why || '(none)'}

FOLLOW-UP: ${v.slice(0, 800)}`;
  try { await sample(prompt, {cache: false, signal: askCtl.signal, onText: ({text}) => { out.textContent = text; }}); }
  catch (e) { const m = aiErr(e); out.textContent = (e.text || '') + (m ? (e.text ? '\n\n' : '') + m : ''); }
}

/* ---------- Mission select ---------- */
function renderHome() {
  stopTimers();
  $('#stage').style.setProperty('--dc', 'var(--d5)');
  const cards = EXAM_ORDER.map(id => {
    const e = EXAMS[id], x = S.ex[id], sc = scoreOf(id, x), r = readyOf(id, x);
    const passPos = e.scale.pass ? (e.scale.pass - e.scale.min) / (e.scale.max - e.scale.min) * 100 : null;
    return `<button class="ecard" data-exam="${id}" style="--ac:var(--${e.accent})">
      <span class="ecode">${esc(e.vendor)} · ${esc(e.code)}</span>
      <span class="ename">${esc(e.name)}</span>
      <span class="ebar"><i style="width:${pct(r)}%"></i>${passPos != null ? `<b style="left:${passPos.toFixed(1)}%"></b>` : ''}</span>
      <span class="estat"><b>${sc}${e.scale.unit || ''}</b>${e.scale.pass ? ` / pass ${e.scale.pass}` : ' est. accuracy'} · ${x.total} answered${x.total ? ` · ${pct(x.correct / x.total)}%` : ''}</span>
    </button>`;
  }).join('');
  $('#stage').innerHTML = `<div class="in">
    <div class="meta"><span class="tag">Mission select</span><span>Pick an exam. Progress, rematches and pace are tracked per exam; XP and streaks are shared.</span></div>
    <div class="egrid">${cards}</div>
    <div class="modes">
      <button class="mode ${S.g.mode === 'deep' ? 'on' : ''}" data-mode="deep"><b>Deep</b><span>The only mode that raises mastery: answer, write why, mark "I'm sure", and earn a Claude grade of 2/3+.</span></button>
      <button class="mode ${S.g.mode === 'blitz' ? 'on' : ''}" data-mode="blitz"><b>Blitz</b><span>Timed at real exam pace for speed and XP. Misses still lower mastery, but Blitz can't raise it.</span></button>
    </div>
  </div>`;
}
function openExam(id) {
  stopTimers();
  S.g.cur = id; rebuild(); save(); render(); maybeGenerate();
}
function goHome() { stopTimers(); S.g.cur = null; QMAP = {}; save(); render(); }

/* ---------- Debrief ---------- */
function openDebrief() { stopTimers(); X().phase = 'debrief'; save(); render(); runCoach(); if (ai === 'on' && !genBusy) generate(weakTopics(3).filter(t => t !== 'tr').slice(0, 2), 5); }
let coachCtl = null;
async function runCoach() {
  const x = X();
  if (ai !== 'on' || !sample || x.round.coach) return;
  const out = $('#coachOut'); if (!out) return;
  coachCtl?.abort(); coachCtl = new AbortController();
  out.innerHTML = '<div class="thinking">Claude is reviewing your round…</div>';
  const lines = x.round.items.map((it, i) => {
    const q = Q(it.id) || {obj: it.obj || '', t: it.t, q: it.qs || ''};
    return `${i + 1}. [${q.obj} ${E().topics[q.t]?.l || q.t}] ${it.mode === 'blitz' ? `BLITZ ${it.secs}s ` : it.conf === 'sure' ? 'SURE ' : 'NOT-SURE '}${it.rm ? 'REMATCH ' : ''}${it.ok ? (it.luck ? 'CORRECT BUT LUCKY' : 'CORRECT') : 'WRONG'}${it.s != null ? ' (reasoning ' + it.s + '/3)' : ''}${it.mis ? ' misconception: ' + it.mis : ''}\n   Q: ${String(q.q).slice(0, 200)}`;
  }).join('\n');
  const weak = weakTopics(2).map(t => E().topics[t].l).join(' and ');
  const examId = S.g.cur;
  const prompt = `You're a blunt, encouraging ${examLine()} coach for a helpdesk tech who procrastinates and wants to pass fast. Here is their last round of 10:

${lines}

Mastery now: ${Object.keys(E().domains).map(k => E().domains[k].s + ' ' + pct(x.dom[k].m) + '%').join(', ')}.

Write a debrief under 150 words, plain text, no headings or markdown symbols except "- " bullets:
1) The pattern behind the misses, slow answers or lucky guesses, citing specific questions by number.
2) Two or three checklist rules to apply on unfamiliar items on those topics.
3) One line saying the next round leans on ${weak}.
Second person. No filler.`;
  try {
    const {text} = await sample(prompt, {signal: coachCtl.signal, onText: ({text}) => { const o = $('#coachOut'); if (o) o.textContent = text; }});
    if (S.g.cur === examId) { x.round.coach = text; save(); }
  } catch (e) { const o = $('#coachOut'); const m = aiErr(e); if (o) o.textContent = (e.text || '') + (m ? (e.text ? '\n\n' : '') + m : ''); }
}
function renderDebrief() {
  const id = S.g.cur, e = E(), x = X(), items = x.round.items;
  const ok = items.filter(i => i.ok).length, luck = items.filter(i => i.luck).length;
  const graded = items.filter(i => i.s != null), avg = graded.length ? (graded.reduce((a, i) => a + i.s, 0) / graded.length).toFixed(1) : '–';
  const bl = items.filter(i => i.mode === 'blitz' && i.secs != null), avgT = bl.length ? (bl.reduce((a, i) => a + i.secs, 0) / bl.length).toFixed(1) + 's' : '–';
  const xp = items.reduce((a, i) => a + (i.xp || 0), 0);
  const r0 = x.round.startReady, r1 = scoreOf(id, x), dr = r1 - r0;
  if (bl.length >= ROUND && ok >= 8 && !x.round.blitzCounted) { x.round.blitzCounted = true; questBump('blitz'); save(); }
  const touched = [...new Set(items.map(i => i.d))].filter(k => e.domains[k]).sort();
  const deltas = touched.map(k => { const a = pct(x.round.startDom[k] ?? x.dom[k].m), b = pct(x.dom[k].m), d = b - a;
    return `<div class="delta"><span class="nm" style="color:var(--d${k})">${esc(e.domains[k].s)}</span><span class="v ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${a}% → ${b}% (${d >= 0 ? '+' : ''}${d})</span></div>`; }).join('');
  $('#stage').style.setProperty('--dc', ok >= 8 ? 'var(--ok)' : ok >= 6 ? 'var(--d1)' : 'var(--d4)');
  const head = ok >= 9 ? 'Clean round.' : ok >= 7 ? 'Solid round.' : ok >= 5 ? 'Getting there.' : 'Rough one. This is where the gains are.';
  const paceD = x.pace - (x.round.startPace ?? 1);
  $('#stage').innerHTML = `<div class="in">
    <div class="meta"><span class="tag">Round ${x.round.no} debrief</span><span>${esc(head)}</span></div>
    <div class="big">${ok}/${ROUND}<small>correct</small></div>
    <div class="stats">
      <div class="stat"><b>${avg}</b><span>avg reasoning /3</span></div>
      <div class="stat"><b>${avgT}</b><span>avg blitz time</span></div>
      <div class="stat"><b style="color:var(--luck)">${luck}</b><span>lucky guesses</span></div>
      <div class="stat"><b>+${xp}</b><span>XP this round</span></div>
      <div class="stat"><b class="${dr > 0 ? 'up' : dr < 0 ? 'down' : ''}">${r1}${e.scale.unit || ''}</b><span>readiness (${dr >= 0 ? '+' : ''}${dr})</span></div>
      <div class="stat"><b class="${paceD < 0 ? 'up' : paceD > 0 ? 'down' : ''}">×${x.pace.toFixed(2)}</b><span>blitz pace</span></div>
      <div class="stat"><b>${items.filter(i => i.earned).length}</b><span>mastery earned</span></div>
      <div class="stat"><b class="${items.some(i => i.conf === 'sure' && !i.ok) ? 'down' : ''}">${items.filter(i => i.conf === 'sure' && i.ok).length}/${items.filter(i => i.conf === 'sure').length}</b><span>right when sure</span></div>
    </div>
    <div class="fb">
      <div class="block"><h4>Movement</h4><div class="deltas">${deltas || '<p>No change.</p>'}</div></div>
      <div class="block coach"><h4>Coach</h4><div class="coachtext" id="coachOut">${x.round.coach ? esc(x.round.coach) : (ai === 'on' ? '' : 'Claude coaching is unavailable here. Next round still adapts: it leans on ' + esc(weakTopics(2).map(t => e.topics[t].l).join(' and ')) + ', and every miss comes back as a rematch with new facts.')}</div></div>
    </div>
    <div class="next-row"><button class="btn" id="newround">Start round ${x.round.no + 1}</button><button class="btn ghost" id="home2">Switch exam</button><span class="hint">Next focus: ${esc(weakTopics(2).map(t => e.topics[t].l).join(', '))}</span></div>
  </div>`;
}
function newRound() {
  const id = S.g.cur, x = X();
  x.round = {no: x.round.no + 1, items: [], startDom: snapDom(x, id), startReady: scoreOf(id, x), startPace: x.pace, coach: ''};
  x.current = null; coachCtl?.abort();
  startQuestion();
}

/* ---------- Events ---------- */
function pick(i) {
  const x = X(), c = x?.current; if (!c || c.done || x.phase !== 'q') return;
  const q = Q(c.id), n = need(q);
  if (i >= q.o.length) return;
  if (n === 1) c.sel = [i];
  else if (c.sel.includes(i)) c.sel = c.sel.filter(v => v !== i);
  else { c.sel.push(i); if (c.sel.length > n) c.sel.shift(); }
  document.querySelectorAll('.opt').forEach(b => { const on = c.sel.includes(Number(b.dataset.i)); b.classList.toggle('sel', on); b.setAttribute('aria-checked', on); });
  const ok = c.sel.length === n;
  if (c.mode === 'blitz') { if (ok) submit(true); return; }
  for (const b of ['#sure', '#unsure', '#skip']) { const el = $(b); if (el) el.disabled = !ok; }
  saveLocal();
  if (ok) $('#why')?.focus();
}
function setMode(m) {
  if (S.g.mode === m) return;
  S.g.mode = m;
  const c = S.g.cur && X().current;
  if (c && !c.done) { c.mode = m; c.started = Date.now(); c.limit = limitFor(Q(c.id)); if (m === 'deep') stopTimers(); }
  save(); render();
}
document.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) { if (autoNext && e.target.closest('#stage')) { clearTimeout(autoNext); autoNext = 0; const h = document.querySelector('.next-row .hint'); if (h) h.innerHTML = '<kbd>Enter</kbd> · paused'; } return; }
  if (t.id === 'home' || t.id === 'home2') return goHome();
  if (t.id === 'exportp') return exportProgress();
  if (t.dataset.delreward) { S.g.rewards = S.g.rewards.filter(r => r.id !== t.dataset.delreward); save(); renderRail(); return; }
  if (t.dataset.exam) return openExam(t.dataset.exam);
  if (t.dataset.mode) return setMode(t.dataset.mode);
  if (t.id === 'snd') { S.g.sound = !S.g.sound; saveLocal(); renderHud(); if (S.g.sound) sfx('ok'); return; }
  if (t.classList.contains('opt') && t.dataset.i != null) return pick(Number(t.dataset.i));
  if (t.id === 'sure') return submit(false, false, 'sure');
  if (t.id === 'unsure') return submit(false, false, 'unsure');
  if (t.id === 'skip') return submit(true);
  if (t.id === 'next') return goNext();
  if (t.id === 'newround') return newRound();
  if (t.id === 'askbtn') return ask();
  const c = X()?.current;
  if (t.dataset.grade === 'ai' && c) return grade(c, liveItem && liveItem.id === c.id ? liveItem : X().round.items.find(i => i.id === c.id && i.s == null));
  if (t.dataset.self != null && c) {
    const item = liveItem && liveItem.id === c.id ? liveItem : X().round.items.find(i => i.id === c.id && i.s == null);
    return applyGrade(c, item, {score: Number(t.dataset.self), fb: '', mis: '', self: true});
  }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'acode') {
    e.preventDefault();
    try { localStorage.setItem('pr-access', $('#acodein').value.trim()); } catch {}
    ai = 'on'; renderRail(); toast('Access code saved'); return;
  }
  if (e.target.id !== 'radd') return;
  e.preventDefault();
  const lv = Math.round(Number($('#rlv').value)), text = $('#rtext').value.trim();
  if (!text || !(lv > levelInfo(S.g.xp).lv)) { $('#rtext').focus(); return; }
  S.g.rewards.push({id: Date.now().toString(36), lv, text: text.slice(0, 60), unlocked: false});
  save(); renderRail();
});
document.addEventListener('toggle', e => { if (e.target.matches?.('details.quick') && autoNext) { clearTimeout(autoNext); autoNext = 0; } }, true);
let whyTimer = 0;
document.addEventListener('change', e => { if (e.target.id === 'importp' && e.target.files?.[0]) importProgress(e.target.files[0]); });
document.addEventListener('input', e => {
  if (e.target.id === 'why' && X()?.current) { X().current.why = e.target.value; clearTimeout(whyTimer); whyTimer = setTimeout(saveLocal, 400); }
});
document.addEventListener('keydown', e => {
  const tag = e.target.tagName;
  if (e.target.id === 'why' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); return submit(false, false, e.shiftKey ? 'unsure' : 'sure'); }
  if (e.target.id === 'askq' && e.key === 'Enter') { e.preventDefault(); return ask(); }
  if (tag === 'TEXTAREA' || tag === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape' && S.g.cur) { e.preventDefault(); return goHome(); }
  if (!S.g.cur) { const n = '1234567'.indexOf(e.key); if (n >= 0 && EXAM_ORDER[n]) { e.preventDefault(); openExam(EXAM_ORDER[n]); } return; }
  const x = X();
  if (x.phase === 'q' && x.current && !x.current.done) {
    const k = e.key.toLowerCase(), idx = '123456'.indexOf(k) >= 0 ? '123456'.indexOf(k) : 'abcdef'.indexOf(k);
    if (idx >= 0) { e.preventDefault(); pick(idx); }
  } else if (x.phase === 'q' && x.current?.done && (e.key === 'Enter' || e.key.toLowerCase() === 'n')) {
    if (tag === 'BUTTON' && e.key === 'Enter') return;
    e.preventDefault(); goNext();
  } else if (x.phase === 'debrief' && e.key === 'Enter') {
    if (tag === 'BUTTON') return;
    e.preventDefault(); newRound();
  }
});
document.addEventListener('visibilitychange', () => {
  // Pause the Blitz clock while the tab is hidden, so switching away doesn't burn the timer.
  const c = S.g.cur && X().current; if (!c || c.done || c.mode !== 'blitz') return;
  if (document.hidden) { c._hiddenAt = Date.now(); stopTimers(); }
  else if (c._hiddenAt) { c.started += Date.now() - c._hiddenAt; c._hiddenAt = 0; runTimer(c); }
});

/* ---------- Boot ---------- */
rollDay();
render();
(async () => {
  const C = window.claude;
  if (HOSTED) {
    try {
      const r = await fetch('api/claude', {headers: {accept: 'application/json'}});
      const j = r.ok ? await r.json() : null;
      if (j?.configured) { sample = makeApiSample(); ai = j.needsCode && !getCode() ? 'code' : 'on'; }
      else ai = 'off';
    } catch { ai = 'off'; }
    renderRail();
    if (ai === 'on' && S.g.cur && X().phase === 'debrief' && !X().round.coach) runCoach();
    return;
  }
  C.use('sample').then(s => {
    sample = s; ai = s ? 'on' : 'off'; renderRail();
    if (S.g.cur && X().current?.done && X().current.mode !== 'blitz') paintCoach();
    if (ai === 'on' && S.g.cur && X().phase === 'debrief' && !X().round.coach) runCoach();
  }).catch(() => { ai = 'off'; renderRail(); });
  try {
    const db = await C.use('db');
    if (!db) return;
    const ref = db.doc('progress/state'), col = db.collection('exams');
    const [snap, exSnap] = await Promise.all([ref.get(), col.get()]);
    dbRef = ref; examsCol = col;
    let changed = false;
    if (snap.exists) {
      const remote = JSON.parse(JSON.stringify(snap.data()));
      if (remote.v === 4) { if ((remote.updatedAt || 0) > (S.g.updatedAt || 0)) { const cur = S.g.cur; S.g = normG(remote); if (!remote.cur) S.g.cur = cur; changed = true; } }
      else if (remote.dom) {
        // A v3 (Net+ only) save in the store: migrate it if it's newer than what this browser has.
        const m = fromV3(remote);
        if ((m.x.updatedAt || 0) > (S.ex.netplus.updatedAt || 0)) { S.ex.netplus = m.x; changed = true; }
        if ((m.g.updatedAt || 0) > (S.g.updatedAt || 0)) { S.g = Object.assign(S.g, {xp: m.g.xp, streak: m.g.streak, best: m.g.best, day: m.g.day, today: m.g.today, dayStreak: m.g.dayStreak}); changed = true; }
        dirty.add('netplus');
      }
    }
    for (const d of exSnap.docs) {
      if (!EXAMS[d.id]) continue;
      const remote = JSON.parse(JSON.stringify(d.data()));
      if ((remote.updatedAt || 0) > (S.ex[d.id].updatedAt || 0)) { S.ex[d.id] = normX(d.id, remote); changed = true; }
      else if ((S.ex[d.id].updatedAt || 0) > (remote.updatedAt || 0)) dirty.add(d.id);
    }
    for (const id of EXAM_ORDER) if (S.ex[id].updatedAt && !exSnap.docs.some(d => d.id === id)) dirty.add(id);
    if (changed) { rebuild(); saveLocal(); render(); }
    if (dirty.size || !snap.exists || snap.data()?.v !== 4) save();
  } catch {}
})();

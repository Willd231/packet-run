// What happens in a study session, as plain functions over the progress state. No React here: the
// screens call these inside update(), so every rule lives in one testable place.
//
// A question:  {id, d, obj, t, q, x?, p?, o: [options], a: index | [indices], e, w: [why-wrong],
//               variant?, src?, param?}
//   x = monospace exhibit (configs, tables), p = prose passage, param = made by a generator,
//   variant + src = a pre-written rematch of question `src`.
import {GEN, pickOne, shuffle} from '../featured/gens.js';
import {HIST_MAX, RATES, ROUND, freshRound, nudge} from './progress.js';
import {markPracticed} from './streak.js';

export const answers = q => (Array.isArray(q.a) ? q.a : [q.a]);
export const need = q => answers(q).length;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- deck: a topic's questions, indexed ---------- */

export function makeDeck(topic, questions) {
  const byId = new Map(), vars = new Map(), weights = {}, paces = {};
  for (const s of topic.sections) { weights[s.key] = s.weight; paces[s.key] = s.pace; }
  for (const q of questions) {
    byId.set(q.id, q);
    if (q.variant && q.src) (vars.get(q.src) || vars.set(q.src, []).get(q.src)).push(q);
  }
  return {
    topic, byId, vars, weights,
    regular: questions.filter(q => !q.variant && !q.param && String(q.d) in weights),
    gen: topic.gen || null,
    paceFor: q => paces[q.d] || topic.examMode?.pace || 60
  };
}

export const questionOf = (deck, c) => (c ? c.inst || deck.byId.get(c.id) || null : null);

/* ---------- fresh-numbers generators ---------- */

const famFor = (deck, q) => q.param || deck.gen?.famById?.[q.id] || null;
const famPick = (deck, t) => { const f = deck.gen?.fams?.[t]; return f ? pickOne(f) : null; };

function instFam(deck, fam) {
  if (!fam || !GEN[fam]) return null;
  const n = deck.gen.nOpts;
  for (let i = 0; i < 12; i++) {
    const q = GEN[fam]();
    if (!q) continue;   // some generators occasionally can't build 4 distinct options; just roll again
    if (n && q.o.length > n && q.a === 0) { q.o = q.o.slice(0, n); q.w = q.w.slice(0, n); }
    return Object.assign(q, deck.gen.famMeta?.[fam] || {});   // re-home the item in this exam's domains
  }
  return null;
}

/* ---------- picking the next question ---------- */

// 1. A rematch that has come due: a pre-written variant, else fresh numbers, else a sibling on the topic.
// 2. Otherwise the unseen question that scores highest: weak subtopics, weak sections and heavily
//    weighted sections float up, with a little randomness so it never feels mechanical.
export function pickNext(deck, x) {
  const lastT = x.hist.at(-1)?.t;
  for (let i = 0; i < x.queue.length; i++) {
    const r = x.queue[i];
    if (r.due > x.total) continue;
    x.queue.splice(i--, 1);
    r.t ||= deck.byId.get(r.src)?.t;
    const v = (deck.vars.get(r.src) || []).filter(g => !x.seen[g.id]);
    if (v.length) return {id: pickOne(v).id, kind: 'rematch'};
    const inst = instFam(deck, r.fam || famPick(deck, r.t));
    if (inst) return {inst, kind: 'rematch'};
    const sib = deck.regular.filter(q => q.t === r.t && !x.seen[q.id] && q.id !== r.src);
    if (sib.length) return {id: pickOne(sib).id, kind: 'rematch'};
  }

  let best = null, bestScore = -Infinity;
  for (const q of deck.regular) {
    if (x.seen[q.id]) continue;
    const tm = x.top[q.t]?.m ?? .5, dm = x.dom[q.d]?.m ?? .5;
    let s = (1 - tm) * 2 + (1 - dm) * 1.2 + deck.weights[q.d] * 2 + Math.random() * .7;
    if (q.t === lastT) s -= .6;
    if (s > bestScore) { bestScore = s; best = q; }
  }
  if (best && deck.gen?.fams?.[best.t] && Math.random() < .35) {
    const inst = instFam(deck, famPick(deck, best.t));
    if (inst) return {inst, kind: 'new'};
  }
  if (best) return {id: best.id, kind: 'new'};

  // Everything's been seen: generate on the weakest subtopic that can, else replay the stalest question.
  const weakFirst = [...deck.topic.subtopics].sort((a, b) => (x.top[a.key]?.m ?? 0) - (x.top[b.key]?.m ?? 0));
  for (const t of weakFirst) {
    if (!deck.gen?.fams?.[t.key]) continue;
    const inst = instFam(deck, famPick(deck, t.key));
    if (inst) return {inst, kind: 'new'};
  }
  const stalest = [...deck.regular].sort((a, b) => (x.seen[a.id]?.at ?? 0) - (x.seen[b.id]?.at ?? 0))[0];
  return stalest ? {id: stalest.id, kind: 'new'} : null;
}

export function limitFor(deck, x, q) {
  return Math.max(6, Math.round(deck.paceFor(q) * x.pace * (need(q) > 1 ? 1.3 : 1)));
}

// Returns false when the topic has nothing to ask (so update() can skip saving).
export function startQuestion(deck, x, mode) {
  const pk = pickNext(deck, x);
  if (!pk) { x.current = null; return false; }
  const q = pk.inst || deck.byId.get(pk.id);
  x.current = {
    id: q.id, inst: pk.inst || null, order: shuffle([...q.o.keys()]), sel: [], why: '',
    done: false, kind: pk.kind, mode, limit: limitFor(deck, x, q), started: Date.now()
  };
  x.phase = 'q';
  return true;
}

/* ---------- answering ---------- */

// sel holds display positions; with one answer a click replaces, with two it toggles (oldest drops off).
export function toggleOption(deck, x, pos) {
  const c = x.current, q = questionOf(deck, c);
  if (!c || c.done || !q || pos >= q.o.length) return false;
  const n = need(q);
  if (n === 1) c.sel = [pos];
  else if (c.sel.includes(pos)) c.sel = c.sel.filter(v => v !== pos);
  else { c.sel.push(pos); if (c.sel.length > n) c.sel.shift(); }
  return true;
}

function move(x, q, target, rate) {
  x.dom[q.d] ||= {m: 0, n: 0};
  x.top[q.t] ||= {m: 0, n: 0};
  const d0 = x.dom[q.d].m, t0 = x.top[q.t].m;
  nudge(x.dom[q.d], target, rate.dom);
  nudge(x.top[q.t], target, rate.top);
  return {dom: x.dom[q.d].m - d0, top: x.top[q.t].m - t0};
}

function queueRematch(deck, x, q, delay) {
  const root = q.src || q.id;
  if (x.queue.some(r => r.src === root)) return;
  x.queue.push({src: root, t: q.t, fam: famFor(deck, q), due: x.total + delay});
}

// The round item and its copy in hist share `at`; after a save/load they're separate objects.
function eachItem(x, at, fn) {
  for (const list of [x.round.items, x.hist]) { const it = list.find(i => i.at === at); if (it) fn(it); }
}

// s is the whole store state (the streak lives in s.g). Returns false if the answer wasn't accepted.
export function submit(s, deck, topicId, {conf = 'unsure', why = '', timedOut = false, now = Date.now()} = {}) {
  const x = s.t[topicId], c = x?.current, q = questionOf(deck, c);
  if (!c || c.done || !q) return false;
  if (!timedOut && c.sel.length !== need(q)) return false;

  c.why = c.mode === 'timed' ? '' : why.trim().slice(0, 2000);
  c.conf = c.mode === 'timed' ? 'timed' : conf;
  c.timedOut = timedOut;
  c.secs = Math.min(c.limit, Math.round((now - c.started) / 100) / 10);
  const picked = c.sel.map(p => c.order[p]).sort((a, b) => a - b).join();
  c.ok = !timedOut && picked === [...answers(q)].sort((a, b) => a - b).join();
  c.done = true;

  markPracticed(s.g);
  x.lastAt = now;
  x.total++;
  if (c.ok) x.correct++;
  if (c.conf === 'sure') { x.cal.sure++; if (c.ok) x.cal.right++; }
  if (c.mode === 'timed') {
    const left = clamp(1 - c.secs / c.limit, 0, 1);
    if (c.ok && left > .35) x.pace = Math.max(.5, x.pace * .96);   // quick and right: tighten the clock
    if (!c.ok) x.pace = Math.min(1.25, x.pace * 1.06);              // missed: give a little more time
  }

  // Answering alone never raises mastery. A miss lowers it, a confident miss lowers it more.
  if (!c.ok) {
    c.mdelta = move(x, q, 0, c.conf === 'sure' ? RATES.sureMiss : RATES.miss);
    queueRematch(deck, x, q, 4);
  }
  if (!q.param) x.seen[q.id] = {n: (x.seen[q.id]?.n || 0) + 1, at: x.total, ok: c.ok};

  c.at = x.total;
  const item = {id: q.id, ok: c.ok, d: q.d, t: q.t, q: q.q.slice(0, 200), rm: c.kind === 'rematch',
    mode: c.mode, conf: c.conf, secs: c.secs, at: x.total};
  x.round.items.push(item);
  x.hist.push({...item});
  if (x.hist.length > HIST_MAX) x.hist.splice(0, x.hist.length - HIST_MAX);
  return true;
}

// Can this answer still earn mastery? Reflect mode, right, sure, and with a written why.
export const canEarn = c => !!c && c.done && c.mode === 'deep' && c.ok && c.conf === 'sure' && !!c.why;

// Score the reasoning 0–3, by the learner (source 'self') or, from phase 4, by AI (source 'ai').
//   3 nailed it · 2 partly · 1 guessed / vague · 0 had it wrong
// source 'ai' earns at twice the self-check rate; `note` is the grader's feedback, kept for display.
export function checkReasoning(deck, x, score, source = 'self', note = '') {
  const c = x.current, q = questionOf(deck, c);
  if (!c || !c.done || !q || c.check || c.mode !== 'deep' || !c.why) return false;
  score = clamp(Math.round(score), 0, 3);
  c.check = note ? {score, source, note: String(note).slice(0, 600)} : {score, source};
  eachItem(x, c.at, it => { it.check = score; });
  if (canEarn(c) && score >= 2) {
    c.mdelta = move(x, q, 1, RATES[source] || RATES.self);
    eachItem(x, c.at, it => { it.earned = true; });
  }
  if (c.ok && score <= 1) {   // right for the wrong reason: bring the concept back soon
    eachItem(x, c.at, it => { it.luck = true; });
    queueRematch(deck, x, q, 6);
  }
  return true;
}

export function advance(topic, deck, x, mode) {
  if (x.round.items.length >= ROUND) { x.phase = 'debrief'; x.current = null; return true; }
  return startQuestion(deck, x, mode) || (x.current = null, true);
}

export function newRound(topic, deck, x, mode) {
  x.round = freshRound(topic, x, x.round.no + 1);
  x.phase = 'q';
  x.current = null;
  startQuestion(deck, x, mode);
}

/* ---------- plain-language account of what an answer did to mastery ---------- */

export function masteryNote(c, q, topic) {
  const sec = topic.sections.find(s => String(s.key) === String(q.d))?.short || '';
  const sub = topic.subtopics.find(t => t.key === q.t)?.label || q.t;
  const pp = v => `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}%`;
  if (c.mdelta) {
    const parts = [[c.mdelta.top, sub], [c.mdelta.dom, sec]].filter(([v]) => Math.abs(Math.round(v * 100)) >= 1);
    const moved = parts.map(([v, l]) => `${pp(v)} ${l}`).join(' · ');
    if (c.mdelta.top > 0) return {tone: 'up', head: 'Mastery earned', text: moved || 'under 1% this time'};
    const head = c.conf === 'sure' ? 'Confident miss' : 'Miss';
    return {tone: 'down', head, text: moved ? moved + (c.conf === 'sure' ? '. Marking "not sure" would have cost less.' : '') : 'Nothing to lose yet; this is already at 0%.'};
  }
  if (!c.ok) return {tone: 'down', head: 'Miss', text: 'No mastery to lose here yet.'};
  if (c.mode === 'timed') return {tone: 'flat', head: 'No change', text: 'Timed practice builds pace. Mastery rises in Reflect mode.'};
  if (c.conf !== 'sure') return {tone: 'flat', head: 'No change', text: `Right, but you marked it not sure${c.why ? '' : ' and skipped the why'}.`};
  if (!c.why) return {tone: 'flat', head: 'No change', text: 'Right, but there was no reasoning to check.'};
  if (c.check && c.check.score < 2) return {tone: 'flat', head: 'No change', text: 'Your reasoning was off, so this comes back as a rematch.'};
  return {tone: 'pending', head: 'Mastery waiting', text: 'Read the explanation, then check your reasoning below.'};
}

// One topic's progress, and the maths on it.
//
//   {v: 1, total, correct, cal: {sure, right}, pace,
//    dom: {sectionKey: {m, n}},  top: {subtopicKey: {m, n}},   // m = mastery 0..1, n = times moved
//    seen: {questionId: {n, at, ok}},
//    queue: [{src, t, fam, due}],        // rematches, due after `due` total answers
//    hist: [item] (last 200), phase: 'q' | 'debrief', current: question-in-progress | null,
//    round: {no, items: [item], startDom, startScore, startPace}}
import {dayKey} from './streak.js';

export const ROUND = 10;
export const HIST_MAX = 200;

// How far one answer moves mastery toward its target (0 on a miss, 1 when earned).
// Self-checks earn at half the rate of an AI grade: honest, but nobody's checking your homework.
export const RATES = {
  miss: {dom: .10, top: .20},
  sureMiss: {dom: .18, top: .30},   // a confident miss costs more than an honest "not sure"
  self: {dom: .06, top: .125},
  ai: {dom: .12, top: .25}
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const cell = v => (isObj(v) && typeof v.m === 'number' ? {m: clamp(v.m, 0, 1), n: Number(v.n) || 0} : {m: 0, n: 0});

const snapDom = (topic, x) => Object.fromEntries(topic.sections.map(s => [s.key, x.dom[s.key]?.m ?? 0]));

export function freshRound(topic, x, no) {
  return {no, items: [], startDom: snapDom(topic, x), startScore: scaledScore(topic, x), startPace: x.pace, started: dayKey()};
}

export function freshProgress(topic) {
  const x = {v: 1, total: 0, correct: 0, cal: {sure: 0, right: 0}, pace: 1, dom: {}, top: {}, seen: {}, queue: [], hist: [], phase: 'q', current: null};
  for (const s of topic.sections) x.dom[s.key] = {m: 0, n: 0};
  for (const t of topic.subtopics) x.top[t.key] = {m: 0, n: 0};
  x.round = freshRound(topic, x, 1);
  return x;
}

// Repair anything missing or malformed (old saves, hand-edited imports, a topic that gained a section).
export function normProgress(topic, raw) {
  if (!isObj(raw) || raw.v !== 1) return freshProgress(topic);
  const x = {...freshProgress(topic), ...raw};
  x.dom = {}; x.top = {};
  for (const s of topic.sections) x.dom[s.key] = cell(raw.dom?.[s.key]);
  for (const t of topic.subtopics) x.top[t.key] = cell(raw.top?.[t.key]);
  for (const k of ['total', 'correct']) x[k] = Math.max(0, Number(raw[k]) || 0);
  x.pace = clamp(Number(raw.pace) || 1, .5, 1.25);
  if (!isObj(x.cal)) x.cal = {sure: 0, right: 0};
  if (!isObj(x.seen)) x.seen = {};
  for (const k of ['queue', 'hist']) if (!Array.isArray(x[k])) x[k] = [];
  if (!isObj(x.round) || !Array.isArray(x.round.items)) x.round = freshRound(topic, x, 1);
  if (!['q', 'debrief'].includes(x.phase)) x.phase = 'q';
  if (x.current && (!isObj(x.current) || !Array.isArray(x.current.sel) || !Array.isArray(x.current.order))) x.current = null;
  return x;
}

export function nudge(o, target, rate) {
  o.m = clamp(o.m + rate * (target - o.m), 0, 1);
  o.n = (o.n || 0) + 1;
}

// 0..1, each section weighted by its exam weight.
export function readiness(topic, x) {
  let sum = 0, w = 0;
  for (const s of topic.sections) { sum += s.weight * (x.dom[s.key]?.m ?? 0); w += s.weight; }
  return w ? sum / w : 0;
}

// The number shown to the learner: the exam's own scale when it has one (Net+ 100–900), else a %.
export function scaledScore(topic, x) {
  const sc = topic.examMode?.scale, r = readiness(topic, x);
  if (!sc) return Math.round(r * 100);
  const v = sc.min + (sc.max - sc.min) * r;
  return sc.unit ? Math.round(v) : Math.round(v / 5) * 5;   // CompTIA-style scores move in steps of 5
}

export function compositeScores(topic, x) {
  const comp = topic.examMode?.composites;
  if (!comp) return [];
  return Object.entries(comp).map(([name, keys]) => ({
    name, value: Math.round(100 * keys.reduce((a, k) => a + (x.dom[k]?.m ?? 0), 0) / keys.length)
  }));
}

export const weakSubtopics = (topic, x, n = 2) =>
  [...topic.subtopics].sort((a, b) => (x.top[a.key]?.m ?? 0) - (x.top[b.key]?.m ?? 0)).slice(0, n);

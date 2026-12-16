// The progress store: one object, saved to localStorage, readable from any component.
//
//   {v: 1,
//    g: {mode: 'deep' | 'timed', sound, streak: {day, count, best}, today: {day, n}},
//    t: {topicId: progress}}            // progress shape lives in progress.js
//
// Writes go through update(fn): fn mutates a fresh copy, then every subscriber re-renders. Copying
// on write (instead of mutating in place) is what lets React notice the change: a new object means
// "something changed", the same object means "skip". Phase 3 adds syncing this to the account.
import {useSyncExternalStore} from 'react';

const KEY = 'sg-progress-v1';

export const freshGlobal = () => ({mode: 'deep', sound: false, streak: {day: '', count: 0, best: 0}, today: {day: '', n: 0}});

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && raw.v === 1) {
      const g = {...freshGlobal(), ...raw.g};
      if (!['deep', 'timed'].includes(g.mode)) g.mode = 'deep';
      return {v: 1, g, t: raw.t && typeof raw.t === 'object' ? raw.t : {}};
    }
  } catch {}
  return {v: 1, g: freshGlobal(), t: {}};
}

let state = load();
const listeners = new Set();
const notify = () => listeners.forEach(l => l());

export const getState = () => state;

// fn may return false to say "nothing changed": no save, no re-render.
export function update(fn) {
  const next = structuredClone(state);
  if (fn(next) === false) return;
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  notify();
}

export function replaceAll(raw) {
  const prev = state;
  try { localStorage.setItem(KEY, JSON.stringify(raw)); state = load(); }
  catch { state = prev; return false; }
  notify();
  return true;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Another tab answered a question: pick up its copy so this tab never overwrites it with stale data.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => { if (e.key === KEY) { state = load(); notify(); } });
}

// The selector must return something already in the state (or a primitive), not a new object,
// or React sees a "change" on every render and loops.
export const useStore = selector => useSyncExternalStore(subscribe, () => selector(state));

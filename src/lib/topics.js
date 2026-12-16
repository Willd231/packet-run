// The topic model the whole app speaks. Featured exams get mapped into it here; user-made topics
// (phase 3+) will come from the API in the same shape, so pages never care where a topic came from.
//
//   {id, kind: 'featured' | 'user', title, subtitle, category, blurb,
//    sections: [{key, name, short, weight, pace?}],   // exam domains, or a user topic's chapters
//    subtopics: [{key, label}],
//    examMode: {scale, pace, composites, note} | null,
//    gen: {fams, famById, famMeta, nOpts} | null}  // fresh-numbers generators (featured only)
import {useEffect, useState} from 'react';
import {EXAMS, EXAM_ORDER} from '../featured/catalog.js';

const CATEGORY = {comptia: 'IT certification', cisco: 'IT certification', afoqt: 'Military aptitude', asvab: 'Military aptitude'};

const BLURB = {
  netplus: 'How networks are built, run, secured and fixed, from cabling and subnetting to troubleshooting.',
  secplus: 'The core of security work: threats, controls, architecture, operations and governance.',
  ccna: "Cisco's associate routing and switching exam: addressing, switching, routing, services and automation.",
  cysa: 'Security analyst work: reading logs, managing vulnerabilities and responding to incidents.',
  server: 'Server hardware, administration, security, disaster recovery and troubleshooting.',
  linux: 'Linux administration: systems, services, users, security, scripting and troubleshooting.',
  securityx: 'The advanced CompTIA security exam: governance, architecture, engineering and operations.',
  afoqt: 'The Air Force officer qualifying test: verbal, quantitative, situational judgment and aviation subtests.',
  asvab: 'The military entrance aptitude battery. The AFQT comes from arithmetic, math, word and paragraph subtests.'
};

function fromExam(id) {
  const e = EXAMS[id];
  return {
    id,
    kind: 'featured',
    title: e.name,
    subtitle: `${e.vendor} · ${e.code}`,
    category: CATEGORY[e.style] || 'Featured',
    blurb: BLURB[id] || '',
    sections: Object.entries(e.domains).map(([key, d]) => ({key, name: d.n, short: d.s, weight: d.w, pace: d.pace})),
    subtopics: Object.entries(e.topics).map(([key, t]) => ({key, label: t.l})),
    examMode: {scale: e.scale, pace: e.pace, composites: e.composites || null, note: e.note || e.scale.passNote || null},
    gen: {fams: e.fams, famById: e.famById, famMeta: e.famMeta, nOpts: e.nOpts || null}
  };
}

export const FEATURED = EXAM_ORDER.map(fromExam);
export const getTopic = id => FEATURED.find(t => t.id === id) || null;

/* ---------- question banks ---------- */

// One fetch per page load, shared by every component that asks.
let manifestPromise = null;
export function loadManifest() {
  manifestPromise ??= fetch('/questions-manifest.json')
    .then(r => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  return manifestPromise;
}

export function useManifest() {
  const [manifest, setManifest] = useState(null);
  useEffect(() => {
    let live = true;
    loadManifest().then(m => live && setManifest(m));
    return () => { live = false; };
  }, []);
  return manifest;
}

const banks = new Map();
export function loadBank(id) {
  if (!banks.has(id)) {
    banks.set(id, loadManifest().then(async m => {
      if (!m[id]) return [];   // e.g. SecurityX has a catalog entry but no bank yet
      const r = await fetch(`/questions/${id}.json?v=${m[id].hash}`);
      if (!r.ok) throw new Error(`Couldn't load questions for ${id} (HTTP ${r.status})`);
      const data = await r.json();
      return Array.isArray(data) ? data : data.questions;
    }).catch(err => { banks.delete(id); throw err; }));  // let a later visit retry
  }
  return banks.get(id);
}

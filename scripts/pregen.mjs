#!/usr/bin/env node
// ScoreGud: pre-generate practice questions and rematch variants into questions/<exam>.json.
//
// The page no longer writes questions live. Run this offline instead. It sends every request in one
// Message Batch (half the price of live calls), forces the reply into a JSON schema, validates and
// de-duplicates each item, and merges the survivors into the bank files. Then rebuild: `cd src && python3 build.py`.
//
//   npm install                                     once, installs @anthropic-ai/sdk
//   node scripts/pregen.mjs                         plan only: what would be generated, and a rough cost
//   node scripts/pregen.mjs --yes                   submit, wait, merge
//   node scripts/pregen.mjs --exam ccna,cysa --per-topic 30 --variants 3 --yes
//   node scripts/pregen.mjs --resume                pick up a batch that was submitted but not merged
//   node scripts/pregen.mjs --results-file f.jsonl  merge a saved results file again (uses the saved plan)
//   node scripts/pregen.mjs validate                check every bank file without calling the API
//
// Options
//   --exam <ids|all>   exams to fill (default all)
//   --total <n>        target number of regular questions per exam; slots go to the thinnest topics first,
//                      with ~15% headroom for items that fail validation
//   --per-topic <n>    target number of regular questions per topic (default 25 when --total isn't given)
//   --variants <n>     target number of rematch variants per hand-written question (default 2;
//                      questions with a fresh-numbers generator are skipped, the generator already covers them)
//   --model <id>       default claude-opus-5-5
//   --effort <level>   low | medium | high | xhigh | max (default high)
//
// Credentials: ANTHROPIC_API_KEY in the environment or in a .env file in the project folder (gitignored),
// or an `ant auth login` profile.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Minimal .env support: KEY=value lines, no overriding of variables that are already set.
try {
  for (const line of fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
} catch {}
const QDIR = path.join(ROOT, 'public', 'questions');
const STATE = path.join(ROOT, 'scripts', '.pregen-state.json');
const PER_REQUEST = 5;          // questions per request: big enough to amortize the prompt, small enough to stay sharp
const SKIP_TOPICS = new Set(['tr']); // AFOQT table reading is fully covered by its generator
const PRICES = {               // $ per million tokens, standard rates; batches bill at half
  'claude-opus-5-5': [4, 20], 'claude-sonnet-5-5': [2, 10], 'claude-haiku-5-5': [0.1, 0.5], 'claude-fable-5-1': [10, 50]
};

/* ---------- args ---------- */
const argv = process.argv.slice(2);
const flag = n => argv.includes('--' + n);
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const CMD = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'run';
const MODEL = opt('model', 'claude-opus-5-5');
const EFFORT = opt('effort', 'high');
const TOTAL = opt('total') ? Number(opt('total')) : 0;
const PER_TOPIC = Number(opt('per-topic', TOTAL ? 0 : 25));
const HEADROOM = 1.15;
const VARIANTS = Number(opt('variants', 2));

/* ---------- exam catalog: reuse the browser sources as-is ---------- */
function loadCatalog() {
  const code = ['gens-net.js', 'gens-extra.js', 'exams.js'].map(f => fs.readFileSync(path.join(ROOT, 'legacy', 'src', f), 'utf8')).join('\n'); // TODO phase 2: import the ES-module catalog
  const ctx = {Math, Date, Number, String, Array, Object, Set, Map, JSON};
  ctx.shuffle = a => a;
  return vm.runInNewContext(code + '\n;({EXAMS, EXAM_ORDER})', ctx);
}
const {EXAMS, EXAM_ORDER} = loadCatalog();
const examIds = (() => {
  const v = opt('exam', 'all');
  const ids = v === 'all' ? [...EXAM_ORDER] : v.split(',').map(s => s.trim()).filter(Boolean);
  for (const id of ids) if (!EXAMS[id]) die(`Unknown exam "${id}". Use one of: ${EXAM_ORDER.join(', ')}`);
  return ids;
})();

/* ---------- bank files ---------- */
const bankPath = id => path.join(QDIR, id + '.json');
function readBank(id) {
  if (!fs.existsSync(bankPath(id))) return [];
  const data = JSON.parse(fs.readFileSync(bankPath(id), 'utf8'));
  return Array.isArray(data) ? data : data.questions;
}
function writeBank(id, qs) {
  // One question per line keeps git diffs readable.
  const body = '{"exam":' + JSON.stringify(id) + ',"questions":[\n' + qs.map(q => JSON.stringify(q)).join(',\n') + '\n]}\n';
  const tmp = bankPath(id) + '.tmp';
  fs.mkdirSync(QDIR, {recursive: true});
  fs.writeFileSync(tmp, body);
  fs.renameSync(tmp, bankPath(id));
}
const isRegular = q => !q.variant && !q.param;

/* ---------- prompts ---------- */
function styleRules(e) {
  const topics = Object.keys(e.topics).filter(t => !SKIP_TOPICS.has(t)).join(', ');
  const doms = Object.entries(e.domains).map(([k, d]) => `${k} ${d.n}`).join('; ');
  if (e.style === 'afoqt') return `Match the AFOQT Form T item formats exactly, by subtest:
- VA (verbal analogies): "WORD is to WORD as WORD is to" with five single-word options, or "WORD is to WORD as" with five "x is to y" pairs.
- WK (word knowledge): "WORD most nearly means" with five single-word or short options; include sound-alike traps.
- AR (arithmetic reasoning): short word problems (rates, percents, ratios, averages, work, fuel) with numeric options.
- MK (math knowledge): algebra, exponents, geometry, factoring with numeric or expression options.
- RC (reading comprehension): put an original 90-150 word passage in "x", then ask what is stated, implied or the main idea.
- SJ (situational judgment): realistic junior-officer leadership scenarios; ask for the MOST effective response, keyed to Air Force leadership values.
- PS (physical science): high-school physics, chemistry, earth science. AI (aviation information): aircraft controls, aerodynamics, airfield and flight basics.
- Every item has EXACTLY five options and exactly one correct index in "a" (an array with one number). Options are parallel and similar in length. No "all of the above".
- "e" explains the method in 1-3 sentences; "w" has one short phrase per option, "" for the correct one.
- Domain numbers: ${doms}. "obj" is the subtest code (VA, AR, WK, MK, RC, SJ, PS, AI). Topic key "t" is one of: ${topics}.
- Work every AR and MK item out yourself before writing it, and make sure exactly one option is correct.`;
  if (e.style === 'asvab') return `Match the CAT-ASVAB item formats, by subtest:
- GS (general science): life, earth and space, and physical science at a high-school level.
- AR (arithmetic reasoning): short everyday word problems (rates, percents, ratios, averages, work, money, distance) with numeric options.
- WK (word knowledge): "WORD most nearly means" or a short sentence using the word, with single-word options; include near-synonym traps.
- PC (paragraph comprehension): an original 60-120 word passage in "x", then ask what is stated, implied, the main idea, or the meaning of a word in context.
- MK (mathematics knowledge): algebra, exponents, roots, fractions, geometry and basic probability with numeric or expression options.
- EI (electronics information): Ohm's law, series and parallel circuits, power, components (resistors, capacitors, diodes, transistors), AC/DC, wiring and safety.
- AI (auto information): engine, fuel, ignition, cooling, brakes, transmission, steering and diagnosis from symptoms.
- SI (shop information): hand and power tools, fasteners, measuring, wood and metal work, and shop processes.
- MC (mechanical comprehension): levers, pulleys, gears, inclined planes, springs, fluids and pressure. Describe any setup precisely in "x" in words or with simple text diagrams, since there are no pictures.
- Every item has EXACTLY four options and exactly one correct index in "a" (an array with one number). Options are parallel and similar in length. No "all of the above".
- "e" explains the method or fact in 1-3 sentences; "w" has one short phrase per option, "" for the correct one.
- Domain numbers: ${doms}. "obj" is the subtest code (GS, AR, WK, PC, MK, EI, AI, SI, MC). Topic key "t" is one of: ${topics}.
- Work every numeric item out yourself before writing it, and make sure exactly one option is correct.`;
  const vendorStyle = e.style === 'cisco'
    ? `- Cisco style: concise stems that often begin "Refer to the exhibit." with IOS CLI output, configs or topology described in text; ask "What is the cause?", "Which command...?", "Which configuration...?".`
    : `- CompTIA style: third-person stems ("A network technician...", "An administrator...", "A security analyst..."), ending with "Which of the following is the MOST likely cause?", "...should the analyst do FIRST/NEXT?", "...BEST...".`;
  return `Match the real ${e.name} ${e.code} exam:
${vendorStyle}
- Options are SHORT, parallel phrases of similar length. Never put the explanation inside an option. The correct option must not be noticeably longer than the others.
- All distractors come from the same concept family and are what a half-understanding would pick. No joke or obviously irrelevant options.
- No giveaways: the stem must not repeat a key word from the correct option, and the answer must require reasoning from symptoms or an exhibit. Include one realistic red-herring detail.
- At least half include an exhibit in "x": realistic command output, logs, configs, scan results or tables (plain text with newlines). Otherwise "x" is "".
- Use backticks around commands, filenames and literal values in "q", "o", "e" and "w".
- At most one item per reply may be a "Choose two." item: end the stem with "(Choose two.)", give 5 options, and set "a" to the two correct indices. Every other item has exactly 4 options and "a" holds exactly one index.
- Vary which index is correct. "e" explains the mechanism in 2-3 sentences. "w" has one sentence per option on why it's wrong, "" for correct ones.
- Domain numbers: ${doms}. "obj" is the exam objective (like "4.2") and its first number is the domain "d". Topic key "t" is one of: ${topics}.
- Everything must be technically accurate for the current exam version. Exactly the keyed option(s) must be defensible as correct.`;
}
const systemFor = e => `You write original practice questions for the ${e.vendor} ${e.name} (${e.code}) exam. They are used in an adaptive trainer where a candidate must explain their reasoning, so every item must test understanding rather than recall of wording.

${styleRules(e)}`;

// Different angles per request so parallel requests in one batch don't converge on the same items.
const ANGLES = [
  'troubleshooting from symptoms and an exhibit',
  'choosing the BEST option among several plausible ones for a stated requirement',
  'what to do FIRST or NEXT in a realistic workflow',
  'distinguishing two closely related concepts that candidates often confuse',
  'reading configuration, command output or logs and predicting the result',
  'an edge case where the common rule of thumb gives the wrong answer'
];
const AFOQT_ANGLES = ['easier items', 'medium-difficulty items', 'harder items that punish a common shortcut', 'items with tempting near-miss options'];

function newRequestPrompt(e, topic, k, n, avoid) {
  const angles = e.style === 'afoqt' || e.style === 'asvab' ? AFOQT_ANGLES : ANGLES;
  return `Write ${n} new ${e.name} practice questions on ${e.topics[topic].l} (topic key "${topic}").
Angle for this set: ${angles[k % angles.length]}. Spread them across different sub-concepts and different exam objectives within the topic.

The bank already has these stems on this topic. Don't duplicate them or test the same fact the same way:
${avoid.length ? avoid.map(s => '- ' + s).join('\n') : '(none yet)'}

Reply as {"questions": [...]}, with exactly ${n} items.`;
}

function variantPrompt(e, q, n, existing) {
  const ans = Array.isArray(q.a) ? q.a : [q.a];
  return `Write ${n} REMATCH version${n > 1 ? 's' : ''} of this ${e.name} question. A rematch is served to a candidate who just missed the original or guessed it right. They have seen the original and its answer, so a rematch must make them work the concept through again instead of recognizing it.

ORIGINAL QUESTION (objective ${q.obj}, topic "${q.t}"):
${q.q}
${q.x ? 'ORIGINAL EXHIBIT:\n' + q.x + '\n' : ''}ORIGINAL OPTIONS: ${q.o.join(' | ')}
ORIGINAL CORRECT ANSWER: ${ans.map(i => q.o[i]).join(' + ')}
EXPLANATION: ${q.e}
${existing.length ? '\nREMATCHES THAT ALREADY EXIST (write different ones):\n' + existing.map(s => '- ' + s).join('\n') + '\n' : ''}
Each rematch:
- Tests the same concept and the same likely misconception, in a new scenario: different names, numbers, addresses, wording, and a freshly written exhibit or passage if the original had one.
- Changes the facts so the reasoning has to be redone. Prefer versions where the same rule applied to the new facts makes a DIFFERENT option correct, and where the original's correct answer (or its equivalent) is now a tempting wrong choice.
- Copies no sentence or option text from the original${n > 1 ? ', and the rematches differ from each other' : ''}.
- Keeps d=${q.d}, obj="${q.obj}", t="${q.t}"${ans.length > 1 ? ', and is a "(Choose two.)" item like the original' : ''}.

Reply as {"questions": [...]}, with exactly ${n} items.`;
}

function schemaFor(e) {
  const topics = Object.keys(e.topics).filter(t => !SKIP_TOPICS.has(t));
  return {
    type: 'object', additionalProperties: false, required: ['questions'],
    properties: {
      questions: {
        type: 'array',
        items: {
          type: 'object', additionalProperties: false,
          required: ['d', 'obj', 't', 'q', 'x', 'o', 'a', 'e', 'w'],
          properties: {
            d: {type: 'integer', enum: Object.keys(e.domains).map(Number), description: 'Domain number'},
            obj: {type: 'string', description: e.style === 'afoqt' || e.style === 'asvab' ? 'Subtest code' : 'Exam objective, like "4.2"'},
            t: {type: 'string', enum: topics},
            q: {type: 'string', description: 'Question stem'},
            x: {type: 'string', description: 'Exhibit or passage as plain text with newlines, or ""'},
            o: {type: 'array', items: {type: 'string'}, description: 'Answer options'},
            a: {type: 'array', items: {type: 'integer'}, description: 'Zero-based index of each correct option'},
            e: {type: 'string', description: 'Explanation of the correct answer'},
            w: {type: 'array', items: {type: 'string'}, description: 'Per option: why it is wrong, "" for correct ones'}
          }
        }
      }
    }
  };
}

/* ---------- validation + de-duplication ---------- */
// Same rules the page used for live-written questions, plus objective/domain consistency.
function validate(e, o) {
  const why = msg => ({ok: false, why: msg});
  if (!o || typeof o !== 'object') return why('not an object');
  let d = Number(o.d);
  const obj = String(o.obj || '').trim().slice(0, 8);
  if (e.style !== 'afoqt' && e.style !== 'asvab') { const m = obj.match(/^(\d+)\.\d+$/); if (m && e.domains[m[1]]) d = Number(m[1]); }
  if (!e.domains[d]) return why('bad domain');
  if (!e.topics[o.t] || SKIP_TOPICS.has(o.t)) return why('bad topic');
  if (typeof o.q !== 'string' || o.q.trim().length < 12) return why('short stem');
  if (!Array.isArray(o.o) || o.o.some(s => typeof s !== 'string' || !s.trim())) return why('bad options');
  if (new Set(o.o.map(s => s.trim().toLowerCase())).size !== o.o.length) return why('duplicate options');
  const aa = (Array.isArray(o.a) ? o.a : [o.a]).map(Number);
  const multi = aa.length > 1;
  const fixed = {afoqt: 5, asvab: 4}[e.style];
  if (fixed ? (multi || o.o.length !== fixed) : o.o.length !== (multi ? 5 : 4)) return why(`wrong option count (${o.o.length}, ${aa.length} correct)`);
  if (aa.some(v => !Number.isInteger(v) || v < 0 || v >= o.o.length) || new Set(aa).size !== aa.length || aa.length > 2 || !aa.length) return why('bad answer index');
  if (multi && !/choose two/i.test(o.q)) return why('multi-answer without "(Choose two.)"');
  const lens = o.o.map(s => s.length), maxWrong = Math.max(...lens.filter((_, i) => !aa.includes(i)));
  if (aa.some(i => lens[i] > maxWrong * 1.35 + 6)) return why('correct option is a length giveaway');
  if (typeof o.e !== 'string' || o.e.trim().length < 20) return why('missing explanation');
  const w = (Array.isArray(o.w) ? o.w : []).slice(0, o.o.length).map(s => String(s || ''));
  while (w.length < o.o.length) w.push('');
  for (const i of aa) w[i] = '';
  return {ok: true, q: {d, obj: obj || d + '.x', t: o.t, q: o.q.trim().slice(0, 900), x: typeof o.x === 'string' ? o.x.replace(/\s+$/, '').slice(0, 1600) : '',
    o: o.o.map(s => s.trim().slice(0, 300)), a: multi ? aa : aa[0], e: o.e.trim().slice(0, 900), w}};
}

const words = s => String(s).toLowerCase().replace(/`/g, '').match(/[a-z0-9.:/]+/g) || [];
function shingles(s) { const w = words(s), out = new Set(); for (let i = 0; i + 2 < w.length; i++) out.add(w[i] + ' ' + w[i + 1] + ' ' + w[i + 2]); return out; }
function jaccard(a, b) { if (!a.size || !b.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n); }
class Dedupe {
  constructor(qs) { this.items = qs.map(q => ({sh: shingles(q.q + ' ' + (q.x || '')), opts: q.o.map(s => s.toLowerCase()).sort().join('|')})); }
  isDup(q) {
    const sh = shingles(q.q + ' ' + (q.x || '')), opts = q.o.map(s => s.toLowerCase()).sort().join('|');
    return this.items.some(it => it.opts === opts || jaccard(it.sh, sh) > 0.5);
  }
  add(q) { this.items.push({sh: shingles(q.q + ' ' + (q.x || '')), opts: q.o.map(s => s.toLowerCase()).sort().join('|')}); }
}
const stableId = (prefix, exam, q) => prefix + '-' + crypto.createHash('sha1').update(exam + '\n' + q.q + '\n' + q.x).digest('hex').slice(0, 10);

/* ---------- plan ---------- */
function plan() {
  const requests = [], meta = {};
  let i = 0;
  for (const id of examIds) {
    const e = EXAMS[id], bank = readBank(id), system = systemFor(e), schema = schemaFor(e);
    const push = (m, prompt, n) => {
      const custom_id = 'r' + (i++);
      meta[custom_id] = {...m, exam: id, n};
      requests.push({custom_id, params: {
        model: MODEL, max_tokens: 16000,
        system: [{type: 'text', text: system, cache_control: {type: 'ephemeral'}}],
        output_config: {effort: EFFORT, format: {type: 'json_schema', schema}},
        messages: [{role: 'user', content: prompt}]
      }});
    };
    const topics = Object.keys(e.topics).filter(t => !SKIP_TOPICS.has(t));
    const have = Object.fromEntries(topics.map(t => [t, bank.filter(q => isRegular(q) && q.t === t)]));
    const want = Object.fromEntries(topics.map(t => [t, Math.max(0, PER_TOPIC - have[t].length)]));
    if (TOTAL) {
      const goal = Math.ceil(TOTAL * HEADROOM), count = t => have[t].length + want[t];
      let sum = topics.reduce((s, t) => s + count(t), 0);
      while (sum < goal) { const t = topics.reduce((a, b) => count(b) < count(a) ? b : a); want[t]++; sum++; }
    }
    for (const t of topics) {
      const avoid = have[t].map(q => q.q.replace(/\s+/g, ' ').slice(0, 110)).slice(-40);
      for (let need = want[t], k = 0; need > 0; need -= PER_REQUEST, k++)
        push({kind: 'new', topic: t}, newRequestPrompt(e, t, k, Math.min(PER_REQUEST, need), avoid), Math.min(PER_REQUEST, need));
    }
    if (VARIANTS > 0) for (const q of bank) {
      if (!isRegular(q) || e.famById[q.id]) continue;
      const existing = bank.filter(v => v.variant && v.src === q.id);
      const need = VARIANTS - existing.length;
      if (need > 0) push({kind: 'variant', src: q.id}, variantPrompt(e, q, need, existing.map(v => v.q.slice(0, 110))), need);
    }
  }
  return {requests, meta};
}

function describe({requests, meta}) {
  const by = {};
  for (const m of Object.values(meta)) { const b = by[m.exam] ||= {new: 0, variant: 0, req: 0}; b[m.kind] += m.n; b.req++; }
  console.log(`Model ${MODEL}, effort ${EFFORT}, target ${TOTAL ? TOTAL + ' per exam' + (PER_TOPIC ? ` and ${PER_TOPIC} per topic` : '') : PER_TOPIC + ' per topic'}, ${VARIANTS} rematch variant(s) per hand-written question`);
  for (const [id, b] of Object.entries(by)) console.log(`  ${EXAMS[id].name.padEnd(10)} ${String(b.req).padStart(4)} requests  ${String(b.new).padStart(4)} new  ${String(b.variant).padStart(4)} variants`);
  const p = PRICES[MODEL];
  if (p && requests.length) {
    // Rough: ~2.5k input tokens per request, ~1.6k output tokens per item including thinking. Batch = half price.
    const items = Object.values(meta).reduce((s, m) => s + m.n, 0);
    const cost = (requests.length * 2500 * p[0] + items * 1600 * p[1]) / 1e6 / 2;
    console.log(`  ${requests.length} requests, ${items} items. Rough cost: $${cost.toFixed(2)} (batch pricing; real usage is printed after the run)`);
  }
}

/* ---------- merge ---------- */
function merge(results, meta) {
  const banks = {}, dd = {}, stats = {};
  const bankFor = id => { if (!banks[id]) { banks[id] = readBank(id); dd[id] = new Dedupe(banks[id]); } return banks[id]; };
  const usage = {in: 0, out: 0, cacheR: 0, cacheW: 0};
  for (const r of results) {
    const m = meta[r.custom_id]; if (!m) continue;
    const st = stats[m.exam] ||= {added: 0, variants: 0, rejected: 0, failed: 0, reasons: {}};
    if (r.result?.type !== 'succeeded') { st.failed++; continue; }
    const msg = r.result.message, u = msg.usage || {};
    usage.in += u.input_tokens || 0; usage.out += u.output_tokens || 0;
    usage.cacheR += u.cache_read_input_tokens || 0; usage.cacheW += u.cache_creation_input_tokens || 0;
    if (msg.stop_reason !== 'end_turn') { st.failed++; st.reasons['stop: ' + msg.stop_reason] = (st.reasons['stop: ' + msg.stop_reason] || 0) + 1; continue; }
    let items;
    try { items = JSON.parse(msg.content.filter(b => b.type === 'text').map(b => b.text).join('')).questions; } catch { st.failed++; continue; }
    const e = EXAMS[m.exam], bank = bankFor(m.exam), byId = new Map(bank.map(q => [q.id, q]));
    const src = m.kind === 'variant' ? byId.get(m.src) : null;
    if (m.kind === 'variant' && !src) { st.failed++; continue; }
    for (const raw of Array.isArray(items) ? items : []) {
      if (src) Object.assign(raw, {d: src.d, obj: src.obj, t: src.t});
      const v = validate(e, raw);
      const reject = reason => { st.rejected++; st.reasons[reason] = (st.reasons[reason] || 0) + 1; };
      if (!v.ok) { reject(v.why); continue; }
      const q = v.q;
      if (src && q.q === src.q) { reject('copied the original'); continue; }
      if (src && need(q) !== need(src)) { reject('variant changed answer count'); continue; }
      if (dd[m.exam].isDup(q)) { reject('duplicate'); continue; }
      q.id = stableId(src ? 'pv' : 'pg', m.exam, q);
      if (byId.has(q.id)) { reject('duplicate'); continue; }
      if (src) Object.assign(q, {src: src.id, variant: true});
      bank.push(q); byId.set(q.id, q); dd[m.exam].add(q);
      src ? st.variants++ : st.added++;
    }
  }
  for (const [id, qs] of Object.entries(banks)) writeBank(id, qs);
  console.log('\nMerged:');
  for (const [id, s] of Object.entries(stats)) {
    console.log(`  ${EXAMS[id].name.padEnd(10)} +${s.added} questions, +${s.variants} variants, ${s.rejected} rejected, ${s.failed} failed requests`);
    const rs = Object.entries(s.reasons).sort((a, b) => b[1] - a[1]);
    if (rs.length) console.log('             ' + rs.map(([k, n]) => `${k} ×${n}`).join(', '));
  }
  const p = PRICES[MODEL];
  if (p) {
    const cost = ((usage.in + usage.cacheW * 1.25 + usage.cacheR * 0.1) * p[0] + usage.out * p[1]) / 1e6 / 2;
    console.log(`Usage: ${usage.in.toLocaleString()} in, ${usage.out.toLocaleString()} out, ${usage.cacheR.toLocaleString()} cache-read. About $${cost.toFixed(2)} at batch pricing.`);
  }
  console.log('Next: cd src && python3 build.py');
}
const need = q => Array.isArray(q.a) ? q.a.length : 1;

/* ---------- batch run ---------- */
async function client() {
  let Anthropic;
  try { ({default: Anthropic} = await import('@anthropic-ai/sdk')); }
  catch { die('Missing @anthropic-ai/sdk. Run `npm install` in the project folder first.'); }
  return new Anthropic();
}

async function waitAndMerge(api, state) {
  console.log(`Batch ${state.batchId}: waiting (most finish within an hour; Ctrl+C is safe, rerun with --resume)`);
  for (;;) {
    const b = await api.messages.batches.retrieve(state.batchId);
    const c = b.request_counts;
    process.stdout.write(`\r  ${b.processing_status}: ${c.succeeded} done, ${c.errored} errored, ${c.processing} processing   `);
    if (b.processing_status === 'ended') break;
    await new Promise(r => setTimeout(r, 30_000));
  }
  console.log();
  const results = [], file = path.join(ROOT, 'scripts', `.pregen-results-${state.batchId}.jsonl`);
  for await (const r of await api.messages.batches.results(state.batchId)) results.push(r);
  fs.writeFileSync(file, results.map(r => JSON.stringify(r)).join('\n') + '\n');
  console.log(`Saved raw results to ${path.relative(ROOT, file)}`);
  merge(results, state.meta);
  fs.rmSync(STATE, {force: true});
}

async function run() {
  if (flag('results-file')) {
    const file = opt('results-file');
    if (!fs.existsSync(STATE)) die('No saved plan (scripts/.pregen-state.json) to match the results against.');
    const results = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
    merge(results, JSON.parse(fs.readFileSync(STATE, 'utf8')).meta);
    return fs.rmSync(STATE, {force: true});
  }
  if (fs.existsSync(STATE)) {
    if (!flag('resume')) die('A submitted batch has not been merged yet. Rerun with --resume, or delete scripts/.pregen-state.json to discard it.');
    return waitAndMerge(await client(), JSON.parse(fs.readFileSync(STATE, 'utf8')));
  }
  if (flag('resume')) die('Nothing to resume.');
  const p = plan();
  describe(p);
  if (!p.requests.length) return console.log('Every bank already meets the target. Raise --per-topic or --variants for more.');
  if (!flag('yes')) return console.log('\nPlan only. Add --yes to submit the batch.');
  const api = await client();
  const b = await api.messages.batches.create({requests: p.requests});
  const state = {batchId: b.id, model: MODEL, createdAt: new Date().toISOString(), meta: p.meta};
  fs.writeFileSync(STATE, JSON.stringify(state));
  await waitAndMerge(api, state);
}

function validateAll() {
  let bad = 0;
  for (const id of examIds) {
    const e = EXAMS[id], qs = readBank(id), ids = new Set();
    for (const q of qs) {
      const probs = [];
      if (!q.id) probs.push('no id'); else if (ids.has(q.id)) probs.push('duplicate id'); else ids.add(q.id);
      if (q.variant && !qs.some(s => s.id === q.src)) probs.push('variant of missing ' + q.src);
      const v = validate(e, q);
      if (!v.ok) probs.push(v.why);
      if (probs.length) { bad++; console.log(`  ${id} ${q.id}: ${probs.join('; ')}`); }
    }
    const vars = qs.filter(q => q.variant).length;
    console.log(`${EXAMS[id].name}: ${qs.length - vars} questions, ${vars} rematch variants`);
  }
  // The hand-written starter items are allowed to break the length rule; only flag them, don't fail.
  if (bad) console.log(`${bad} item(s) flagged.`);
}

function die(msg) { console.error(msg); process.exit(1); }

if (CMD === 'validate') validateAll();
else if (CMD === 'run') run().catch(err => die(err?.message || String(err)));
else die(`Unknown command "${CMD}". Use "validate", or no command to generate.`);

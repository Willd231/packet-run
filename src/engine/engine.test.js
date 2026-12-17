// Engine rules, tested without a browser:  npm test
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {getTopic} from '../lib/topics.js';
import {freshGlobal} from './store.js';
import {freshProgress, normProgress, scaledScore, ROUND} from './progress.js';
import {makeDeck, startQuestion, toggleOption, submit, checkReasoning, advance, newRound, questionOf, answers, masteryNote} from './session.js';
import {markPracticed, streakNow} from './streak.js';

const bank = id => JSON.parse(fs.readFileSync(new URL(`../../public/questions/${id}.json`, import.meta.url))).questions;

function setup(id) {
  const topic = getTopic(id), deck = makeDeck(topic, bank(id));
  const s = {v: 1, g: freshGlobal(), t: {[id]: freshProgress(topic)}};
  return {topic, deck, s, x: s.t[id]};
}
// Select the right (or a wrong) answer by display position.
function choose(deck, x, right) {
  const c = x.current, q = questionOf(deck, c), want = answers(q);
  const positions = right ? want.map(a => c.order.indexOf(a)) : [c.order.findIndex(i => !want.includes(i))];
  if (!right && want.length > 1) positions.push(c.order.findIndex((i, p) => !want.includes(i) && p !== positions[0]));
  for (const p of positions) toggleOption(deck, x, p);
}

test('ASVAB bank loads in the new schema and every subtest has questions', () => {
  const {deck, topic} = setup('asvab');
  assert.equal(deck.regular.length, 1000);
  for (const s of topic.sections) assert.ok(deck.regular.some(q => String(q.d) === s.key), `no questions for ${s.name}`);
});

test('a right, unsure answer never raises mastery', () => {
  const {deck, s, x, topic} = setup('linux');
  startQuestion(deck, x, 'deep');
  choose(deck, x, true);
  assert.ok(submit(s, deck, 'linux', {conf: 'unsure', why: 'because'}));
  assert.equal(x.current.ok, true);
  assert.equal(scaledScore(topic, x), 100);   // Linux+ scale starts at 100
  assert.equal(checkReasoning(deck, x, 3), true);
  assert.equal(scaledScore(topic, x), 100);
});

test('right + sure + why + honest self-check earns mastery at the self rate', () => {
  const {deck, s, x} = setup('linux');
  startQuestion(deck, x, 'deep');
  choose(deck, x, true);
  submit(s, deck, 'linux', {conf: 'sure', why: 'daemon-reload re-reads unit files'});
  const q = questionOf(deck, x.current);
  checkReasoning(deck, x, 2);
  assert.ok(Math.abs(x.top[q.t].m - .125) < 1e-9, 'subtopic moves 12.5% toward 1');
  assert.ok(Math.abs(x.dom[q.d].m - .06) < 1e-9, 'section moves 6% toward 1');
  assert.equal(masteryNote(x.current, q, getTopic('linux')).tone, 'up');
  assert.equal(checkReasoning(deck, x, 3), false, 'a second check is refused');
});

test('an AI grade earns at twice the self-check rate', () => {
  const {deck, s, x} = setup('linux');
  startQuestion(deck, x, 'deep');
  choose(deck, x, true);
  submit(s, deck, 'linux', {conf: 'sure', why: 'x'});
  const q = questionOf(deck, x.current);
  checkReasoning(deck, x, 3, 'ai', 'You named the mechanism.');
  assert.ok(Math.abs(x.top[q.t].m - .25) < 1e-9);
  assert.deepEqual(x.current.check, {score: 3, source: 'ai', note: 'You named the mechanism.'}, 'the grader feedback is kept for display');
});

test('a confident miss costs more than an unsure one, and queues a rematch', () => {
  const a = setup('netplus'), b = setup('netplus');
  for (const [{deck, s, x}, conf] of [[a, 'sure'], [b, 'unsure']]) {
    for (const k in x.top) x.top[k].m = .5;
    for (const k in x.dom) x.dom[k].m = .5;
    startQuestion(deck, x, 'deep');
    choose(deck, x, false);
    submit(s, deck, 'netplus', {conf, why: 'guess'});
  }
  const lost = ({x}) => -x.current.mdelta.top;
  assert.ok(lost(a) > lost(b));
  assert.equal(a.x.queue.length, 1);
});

test('right for the wrong reason brings the concept back as a rematch', () => {
  const {deck, s, x} = setup('secplus');
  startQuestion(deck, x, 'deep');
  choose(deck, x, true);
  submit(s, deck, 'secplus', {conf: 'sure', why: 'no idea'});
  checkReasoning(deck, x, 1);
  assert.equal(x.queue.length, 1);
  assert.equal(x.round.items[0].luck, true);
  assert.equal(x.hist[0].luck, true, 'history copy is updated too');
});

test('timed mode: no reasoning, no mastery gain, pace tightens on quick right answers', () => {
  const {deck, s, x} = setup('netplus');
  startQuestion(deck, x, 'timed');
  choose(deck, x, true);
  submit(s, deck, 'netplus', {now: x.current.started + 1000});
  assert.equal(x.current.conf, 'timed');
  assert.ok(x.pace < 1);
  assert.equal(checkReasoning(deck, x, 3), false);
});

test('a full round ends in a debrief, and the next round starts clean', () => {
  const {topic, deck, s, x} = setup('afoqt');
  startQuestion(deck, x, 'deep');
  for (let i = 0; i < ROUND; i++) {
    assert.ok(x.current, `question ${i + 1} exists`);
    choose(deck, x, i % 2 === 0);
    assert.ok(submit(s, deck, 'afoqt', {conf: 'unsure'}));
    advance(topic, deck, x, 'deep');
  }
  assert.equal(x.phase, 'debrief');
  assert.equal(x.round.items.length, ROUND);
  newRound(topic, deck, x, 'deep');
  assert.equal(x.round.no, 2);
  assert.equal(x.phase, 'q');
  assert.ok(x.current);
});

test('a topic that has run out of unseen questions still serves one', () => {
  const {deck, s, x} = setup('server');   // 8 questions, no generators for most subtopics
  for (let i = 0; i < 20; i++) {
    assert.ok(startQuestion(deck, x, 'deep'));
    choose(deck, x, true);
    submit(s, deck, 'server', {conf: 'unsure'});
  }
});

test('a topic with no bank and no generators has nothing to ask', () => {
  const topic = getTopic('securityx');
  const deck = makeDeck(topic, []), x = freshProgress(topic);
  assert.equal(startQuestion(deck, x, 'deep'), false);
  assert.equal(x.current, null);
});

test('normProgress repairs junk and keeps good data', () => {
  const topic = getTopic('ccna');
  assert.deepEqual(Object.keys(normProgress(topic, 'garbage').dom), topic.sections.map(s => s.key));
  const kept = normProgress(topic, {...freshProgress(topic), total: 7, dom: {1: {m: .4, n: 3}}});
  assert.equal(kept.total, 7);
  assert.equal(kept.dom[1].m, .4);
  assert.equal(kept.dom[2].m, 0);
});

test('classic streak: consecutive days grow it, a gap resets it', () => {
  const g = freshGlobal();
  markPracticed(g, '2026-12-14');
  markPracticed(g, '2026-12-14');
  markPracticed(g, '2026-12-15');
  assert.equal(g.streak.count, 2);
  assert.equal(streakNow(g, '2026-12-16'), 2, 'alive until today ends');
  assert.equal(streakNow(g, '2026-12-17'), 0, 'broken after a missed day');
  markPracticed(g, '2026-12-17');
  assert.equal(g.streak.count, 1);
  assert.equal(g.streak.best, 2);
});

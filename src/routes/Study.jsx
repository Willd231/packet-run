import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Link, useParams} from 'react-router';
import {getTopic, loadBank} from '../lib/topics.js';
import {getState, update, useStore} from '../engine/store.js';
import {ROUND, normProgress} from '../engine/progress.js';
import {advance, checkReasoning, limitFor, makeDeck, newRound, questionOf, startQuestion, submit, toggleOption, need} from '../engine/session.js';
import {chime} from '../engine/sound.js';
import QuestionView from '../study/QuestionView.jsx';
import Feedback from '../study/Feedback.jsx';
import Debrief from '../study/Debrief.jsx';
import NotFound from './NotFound.jsx';
import Enso from '../components/Enso.jsx';

export default function Study() {
  const {id} = useParams();
  const topic = getTopic(id);
  const [bank, setBank] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!topic) return;
    let live = true;
    setBank(null); setError(null);
    loadBank(id).then(b => live && setBank(b), e => live && setError(e));
    return () => { live = false; };
  }, [id, topic, attempt]);

  if (!topic) return <NotFound what="topic" />;
  if (error) return (
    <section className="still">
      <Enso size={56} />
      <h1>Couldn't load the questions</h1>
      <p className="subtle">Check your connection, then try again.</p>
      <button type="button" className="btn btn-ghost" onClick={() => setAttempt(a => a + 1)}>Try again</button>
    </section>
  );
  if (!bank) return <p className="loading" role="status"><Enso size={28} className="spin" /> Gathering questions…</p>;
  return <Session key={id} topic={topic} bank={bank} />;
}

function Session({topic, bank}) {
  const id = topic.id;
  const deck = useMemo(() => makeDeck(topic, bank), [topic, bank]);
  const x = useStore(s => s.t[id]);
  const mode = useStore(s => s.g.mode);
  const [ready, setReady] = useState(false);

  // Repair/upgrade this topic's saved progress once, before anything reads it.
  useEffect(() => {
    update(s => { s.t[id] = normProgress(topic, s.t[id]); });
    setReady(true);
  }, [id, topic]);

  // Make sure there's a question on screen (first visit, after a round ends, or if the bank changed).
  const q = questionOf(deck, x?.current);
  useEffect(() => {
    if (!ready) return;
    update(s => {
      const y = s.t[id];
      if (y.phase === 'debrief' || (y.current && questionOf(deck, y.current))) return false;
      return startQuestion(deck, y, s.g.mode);
    });
  }, [ready, deck, id, x?.current, x?.phase]);

  // Every action is one update() call; the chime plays only when an answer has just been locked in.
  const act = useCallback(fn => {
    const wasDone = getState().t[id]?.current?.done;
    update(fn);
    const c = getState().t[id]?.current;
    if (getState().g.sound && c?.done && !wasDone) chime(c.ok ? 'ok' : 'miss');
  }, [id]);

  const pick = pos => act(s => {
    const y = s.t[id];
    if (!toggleOption(deck, y, pos)) return false;
    const c = y.current;
    if (c.mode === 'timed' && c.sel.length === need(questionOf(deck, c))) submit(s, deck, id);
  });
  const answer = (conf, why) => act(s => submit(s, deck, id, {conf, why}));
  const timeUp = () => act(s => submit(s, deck, id, {timedOut: true}));
  const resume = away => update(s => { const c = s.t[id].current; if (!c || c.done) return false; c.started += away; });
  const check = score => update(s => checkReasoning(deck, s.t[id], score, 'self'));
  const next = () => update(s => advance(topic, deck, s.t[id], s.g.mode));
  const nextRound = () => update(s => newRound(topic, deck, s.t[id], s.g.mode));
  const setMode = m => update(s => {
    if (s.g.mode === m) return false;
    s.g.mode = m;
    const y = s.t[id], c = y.current;
    if (c && !c.done) { c.mode = m; c.started = Date.now(); c.limit = limitFor(deck, y, questionOf(deck, c)); }
  });

  // Keyboard: 1–6 or A–F to choose, Enter / N for the next question or round.
  const keys = useRef();
  keys.current = e => {
    if (!x || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (x.phase === 'debrief') { if (k === 'enter' && tag !== 'BUTTON') { e.preventDefault(); nextRound(); } return; }
    const c = x.current;
    if (!c) return;
    if (!c.done) {
      const i = '123456'.includes(k) ? '123456'.indexOf(k) : 'abcdef'.indexOf(k);
      if (k.length === 1 && i >= 0) { e.preventDefault(); pick(i); }
    } else if ((k === 'enter' && tag !== 'BUTTON') || k === 'n') { e.preventDefault(); next(); }
  };
  useEffect(() => {
    const h = e => keys.current(e);
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  // A new question starts at the top, even if the last explanation left you scrolled down.
  const top = useRef(null);
  const questionKey = x?.current && !x.current.done ? `${x.total}-${x.current.id}` : null;
  useEffect(() => {
    const el = top.current;
    if (questionKey && el && el.getBoundingClientRect().top < 0) {
      el.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    }
  }, [questionKey]);

  if (!ready || !x) return null;
  const c = x.current;
  const qNo = Math.min(x.round.items.length + (c && !c.done ? 1 : 0), ROUND);

  return (
    <div className="study">
      <header className="studybar" ref={top}>
        <Link to={`/topic/${id}`} className="quiet-link">← {topic.title}</Link>
        {x.phase !== 'debrief' && <span className="progress-dots" role="img" aria-label={`Question ${qNo} of ${ROUND}`}>
          {Array.from({length: ROUND}, (_, i) => {
            const it = x.round.items[i];
            return <i key={i} className={it ? (it.ok ? 'ok' : 'miss') : i === qNo - 1 ? 'now' : ''} />;
          })}
        </span>}
        <div className="seg" role="group" aria-label="Mode">
          <button type="button" aria-pressed={mode === 'deep'} onClick={() => setMode('deep')} title="Untimed. Explain your reasoning; this is where mastery grows.">Reflect</button>
          <button type="button" aria-pressed={mode === 'timed'} onClick={() => setMode('timed')} title="Real exam pace. Builds speed; misses still count.">Timed</button>
        </div>
      </header>

      {x.phase === 'debrief' ? (
        <Debrief topic={topic} x={x} onNewRound={nextRound} />
      ) : !q ? (
        <section className="still">
          <Enso size={56} />
          <h1>No questions here yet</h1>
          <p className="subtle">{topic.title} doesn't have a question bank yet. Check back soon.</p>
          <Link to="/library" className="btn btn-ghost">Back to the library</Link>
        </section>
      ) : c.done ? (
        <Feedback key={`${c.id}-${c.at}`} topic={topic} q={q} c={c} isLast={x.round.items.length >= ROUND} onCheck={check} onNext={next} />
      ) : (
        <QuestionView key={`${x.total}-${c.id}`} q={q} c={c} onPick={pick} onAnswer={answer} onTimeUp={timeUp} onResume={resume} />
      )}
    </div>
  );
}

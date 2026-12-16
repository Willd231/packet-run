import {useMemo, useState} from 'react';
import {Link, useParams} from 'react-router';
import {getTopic, useManifest} from '../lib/topics.js';
import {update, useStore} from '../engine/store.js';
import {compositeScores, freshProgress, normProgress, readiness, scaledScore} from '../engine/progress.js';
import NotFound from './NotFound.jsx';

const pct = v => `${Math.round(v * 100)}%`;

export default function Topic() {
  const {id} = useParams();
  const topic = getTopic(id);
  const manifest = useManifest();
  const saved = useStore(s => s.t[id]);
  const mode = useStore(s => s.g.mode);
  const x = useMemo(() => (topic ? normProgress(topic, saved) : null), [topic, saved]);
  const [confirmReset, setConfirmReset] = useState(false);
  if (!topic) return <NotFound what="topic" />;

  const info = manifest?.[topic.id];
  const ex = topic.examMode, sc = ex?.scale;
  const started = x.total > 0;
  const midRound = started && x.phase === 'q' && x.round.items.length > 0;
  const score = scaledScore(topic, x);
  const passAt = sc?.pass != null ? (sc.pass - sc.min) / (sc.max - sc.min) : null;
  const composites = compositeScores(topic, x);

  const setMode = m => update(s => { if (s.g.mode === m) return false; s.g.mode = m; });
  const reset = () => {
    if (!confirmReset) return setConfirmReset(true);
    update(s => { s.t[id] = freshProgress(topic); });
    setConfirmReset(false);
  };

  return (
    <article className="topic">
      <Link to="/library" className="quiet-link">← Library</Link>
      <header className="page-head">
        <span className="eyebrow">{topic.category}</span>
        <h1>{topic.title}</h1>
        <p className="subtle">{topic.subtitle}</p>
        <p className="lede">{topic.blurb}</p>
      </header>

      <section className="panel begin" aria-labelledby="begin-h">
        <h2 id="begin-h" className="sr-only">Practice</h2>
        {started && (
          <div className="scoreline">
            <div>
              <span className="eyebrow">{sc && !sc.unit ? 'Estimated score' : 'Readiness'}</span>
              <span className="score">{score}{sc?.unit ?? (sc ? '' : '%')}</span>
              {sc?.pass != null && <span className="subtle small"> · passing {sc.pass}</span>}
            </div>
            <div className="subtle small">{x.total} answered · {Math.round(100 * x.correct / x.total)}% right
              {x.cal.sure > 0 && ` · right ${Math.round(100 * x.cal.right / x.cal.sure)}% of the time when sure`}</div>
            <span className="meter" aria-hidden="true">
              <span style={{inlineSize: pct(readiness(topic, x))}} />
              {passAt != null && <b style={{insetInlineStart: pct(passAt)}} />}
            </span>
          </div>
        )}

        <fieldset className="modes">
          <legend className="sr-only">Mode</legend>
          <label className="choice">
            <input type="radio" name="mode" checked={mode === 'deep'} onChange={() => setMode('deep')} />
            <span><strong>Reflect</strong><span className="subtle small">Untimed. Explain why you chose; this is where mastery grows.</span></span>
          </label>
          <label className="choice">
            <input type="radio" name="mode" checked={mode === 'timed'} onChange={() => setMode('timed')} />
            <span><strong>Timed</strong><span className="subtle small">Real exam pace{ex?.pace ? `, about ${ex.pace}s a question` : ''}. Builds speed; misses still count.</span></span>
          </label>
        </fieldset>

        <div className="actions">
          {info?.count || topic.gen ? (
            <Link to={`/topic/${topic.id}/study`} className="btn btn-primary">
              {midRound ? `Continue round ${x.round.no}` : started ? 'Practice' : 'Begin practice'}
            </Link>
          ) : (
            <button type="button" className="btn btn-primary" disabled>No questions yet</button>
          )}
          <span className="subtle small">
            {!manifest ? 'Counting questions…' : info ? `${info.count.toLocaleString()} questions` + (info.variants ? ` · ${info.variants.toLocaleString()} rematch variants` : '') : ''}
          </span>
        </div>
      </section>

      <section aria-labelledby="sections-h" className="panel">
        <h2 id="sections-h">{ex?.composites ? 'Subtests' : 'Domains'}</h2>
        <ol className="weights">
          {topic.sections.map(s => (
            <li key={s.key}>
              <span className="w-name">{s.name} <span className="subtle small">· {pct(s.weight)} of the exam</span></span>
              <span className="w-bar" aria-hidden="true"><span style={{inlineSize: pct(x.dom[s.key]?.m ?? 0)}} /></span>
              <span className="w-val" aria-label={`mastery ${pct(x.dom[s.key]?.m ?? 0)}`}>{pct(x.dom[s.key]?.m ?? 0)}</span>
            </li>
          ))}
        </ol>
        {composites.length > 0 && started && (
          <p className="subtle small">{composites.map(c => `${c.name} estimate ${c.value}%`).join(' · ')}</p>
        )}
        {!started && <p className="subtle small">Bars show your mastery. They start empty and fill as you earn it.</p>}
      </section>

      <section aria-labelledby="sub-h" className="panel">
        <h2 id="sub-h">What it covers</h2>
        <ul className="tags">{topic.subtopics.map(s => <li key={s.key}>{s.label}</li>)}</ul>
      </section>

      {ex && (
        <section aria-labelledby="exam-h" className="panel">
          <h2 id="exam-h">About the exam</h2>
          <dl className="facts">
            <div><dt>Score scale</dt><dd>{sc.unit ? `${sc.min}–${sc.max}${sc.unit}` : `${sc.min}–${sc.max}`}</dd></div>
            {sc.pass != null && <div><dt>Passing</dt><dd>{sc.pass}</dd></div>}
            <div><dt>Pace</dt><dd>about {ex.pace}s per question</dd></div>
          </dl>
          {ex.note && <p className="subtle small">{ex.note}</p>}
        </section>
      )}

      {started && (
        <div className="actions">
          <button type="button" className={`btn ${confirmReset ? 'btn-danger' : 'btn-quiet'}`} onClick={reset} onBlur={() => setConfirmReset(false)}>
            {confirmReset ? `Erase all ${topic.title} progress?` : 'Reset progress'}
          </button>
        </div>
      )}
    </article>
  );
}

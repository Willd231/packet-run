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
  if (!topic) return <NotFound />;

  const info = manifest?.[topic.id];
  const ex = topic.examMode, sc = ex?.scale;
  const started = x.total > 0;
  const midRound = started && x.phase === 'q' && x.round.items.length > 0;
  const passAt = sc?.pass != null ? (sc.pass - sc.min) / (sc.max - sc.min) : null;
  const composites = compositeScores(topic, x);
  const canStudy = !!(info?.count || topic.gen);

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
        <h1>{topic.title}</h1>
        <p className="subtle">{topic.subtitle}{info ? ` · ${info.count.toLocaleString()} questions` : ''}</p>
      </header>

      <section className="panel" aria-label="Practice">
        {started && (
          <div className="scoreline">
            <span className="score">{scaledScore(topic, x)}{sc?.unit ?? (sc ? '' : '%')}</span>
            <span className="subtle small">
              {sc && !sc.unit ? 'estimated score' : 'readiness'}{sc?.pass != null ? ` (pass ${sc.pass})` : ''} · {x.total} answered · {Math.round(100 * x.correct / x.total)}% correct
            </span>
            <span className="meter" aria-hidden="true">
              <span style={{inlineSize: pct(readiness(topic, x))}} />
              {passAt != null && <b style={{insetInlineStart: pct(passAt)}} />}
            </span>
          </div>
        )}

        <div className="tabs" role="group" aria-label="Mode">
          <button type="button" className="tab" aria-pressed={mode === 'deep'} onClick={() => setMode('deep')}>Reflect</button>
          <button type="button" className="tab" aria-pressed={mode === 'timed'} onClick={() => setMode('timed')}>Timed</button>
        </div>
        <p className="subtle small">
          {mode === 'deep'
            ? 'Untimed. You explain each answer, and that’s how mastery goes up.'
            : `About ${ex?.pace ?? 60}s per question. Wrong answers still count against you.`}
        </p>

        <div>
          {canStudy
            ? <Link to={`/topic/${topic.id}/study`} className="btn btn-primary">{midRound ? `Continue round ${x.round.no}` : 'Start'}</Link>
            : <span className="subtle">No questions yet.</span>}
        </div>
      </section>

      <section aria-labelledby="sections-h" className="panel">
        <h2 id="sections-h">{ex?.composites ? 'Subtests' : 'Domains'}</h2>
        <ol className="weights">
          {topic.sections.map(s => (
            <li key={s.key}>
              <span className="w-name">{s.name} <span className="subtle small">{pct(s.weight)}</span></span>
              <span className="w-bar" aria-hidden="true"><span style={{inlineSize: pct(x.dom[s.key]?.m ?? 0)}} /></span>
              <span className="w-val" aria-label={`mastery ${pct(x.dom[s.key]?.m ?? 0)}`}>{pct(x.dom[s.key]?.m ?? 0)}</span>
            </li>
          ))}
        </ol>
        {composites.length > 0 && started && (
          <p className="subtle small">{composites.map(c => `${c.name}: ${c.value}%`).join(' · ')}</p>
        )}
      </section>

      <section aria-labelledby="sub-h" className="panel">
        <h2 id="sub-h">Topics covered</h2>
        <p className="subtle">{topic.subtopics.map(s => s.label).join(', ')}.</p>
      </section>

      {ex && (
        <section aria-labelledby="exam-h" className="panel">
          <h2 id="exam-h">Exam</h2>
          <dl className="facts">
            <div><dt>Scale</dt><dd>{sc.min}–{sc.max}{sc.unit || ''}</dd></div>
            {sc.pass != null && <div><dt>Pass</dt><dd>{sc.pass}</dd></div>}
            <div><dt>Pace</dt><dd>{ex.pace}s / question</dd></div>
          </dl>
          {ex.note && <p className="subtle small">{ex.note}</p>}
        </section>
      )}

      {started && (
        <div>
          <button type="button" className={`linkbtn ${confirmReset ? 'down' : ''}`} onClick={reset} onBlur={() => setConfirmReset(false)}>
            {confirmReset ? `Click again to erase all ${topic.title} progress` : 'Reset progress'}
          </button>
        </div>
      )}
    </article>
  );
}

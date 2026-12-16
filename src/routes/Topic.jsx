import {Link, useParams} from 'react-router';
import {getTopic, useManifest} from '../lib/topics.js';
import NotFound from './NotFound.jsx';

const pct = w => `${Math.round(w * 100)}%`;

export default function Topic() {
  const {id} = useParams();
  const topic = getTopic(id);
  const manifest = useManifest();
  if (!topic) return <NotFound what="topic" />;

  const info = manifest?.[topic.id];
  const ex = topic.examMode;

  return (
    <article className="topic">
      <Link to="/library" className="quiet-link">← Library</Link>
      <header className="page-head">
        <span className="eyebrow">{topic.category}</span>
        <h1>{topic.title}</h1>
        <p className="subtle">{topic.subtitle}</p>
        <p className="lede">{topic.blurb}</p>
      </header>

      <div className="actions">
        <button type="button" className="btn btn-primary" disabled title="Practice arrives in the next update">Begin practice</button>
        <span className="subtle small">
          {!manifest ? 'Counting questions…' : info ? `${info.count.toLocaleString()} questions` + (info.variants ? ` · ${info.variants.toLocaleString()} rematch variants` : '') : 'No questions yet'}
        </span>
      </div>

      <section aria-labelledby="sections-h" className="panel">
        <h2 id="sections-h">{ex?.composites ? 'Subtests' : 'Domains'}</h2>
        <ol className="weights">
          {topic.sections.map(s => (
            <li key={s.key}>
              <span className="w-name">{s.name}</span>
              <span className="w-bar" aria-hidden="true"><span style={{inlineSize: pct(s.weight / Math.max(...topic.sections.map(x => x.weight)))}} /></span>
              <span className="w-val">{pct(s.weight)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="sub-h" className="panel">
        <h2 id="sub-h">What it covers</h2>
        <ul className="tags">{topic.subtopics.map(s => <li key={s.key}>{s.label}</li>)}</ul>
      </section>

      {ex && (
        <section aria-labelledby="exam-h" className="panel">
          <h2 id="exam-h">Exam mode</h2>
          <dl className="facts">
            <div><dt>Score scale</dt><dd>{ex.scale.unit ? `${ex.scale.min}–${ex.scale.max}${ex.scale.unit}` : `${ex.scale.min}–${ex.scale.max}`}</dd></div>
            {ex.scale.pass != null && <div><dt>Passing</dt><dd>{ex.scale.pass}</dd></div>}
            <div><dt>Pace</dt><dd>about {ex.pace}s per question</dd></div>
          </dl>
          {ex.note && <p className="subtle small">{ex.note}</p>}
        </section>
      )}
    </article>
  );
}

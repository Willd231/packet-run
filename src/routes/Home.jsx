import {Link} from 'react-router';
import {FEATURED, getTopic, useManifest} from '../lib/topics.js';
import {useStore} from '../engine/store.js';
import {normProgress, scaledScore} from '../engine/progress.js';
import TopicCard from '../components/TopicCard.jsx';
import Enso from '../components/Enso.jsx';

export default function Home() {
  const manifest = useManifest();
  const all = useStore(s => s.t);
  const recent = Object.entries(all)
    .filter(([id, x]) => getTopic(id) && x?.total > 0)
    .sort(([, a], [, b]) => (b.lastAt || 0) - (a.lastAt || 0))
    .slice(0, 3)
    .map(([id, raw]) => { const topic = getTopic(id); return {topic, x: normProgress(topic, raw)}; });

  return (
    <>
      <section className="hero">
        <Enso size={88} className="hero-enso" />
        <h1>Study, quietly.</h1>
        <p className="lede">
          Pick a topic, answer a few questions, and explain why. scoregood keeps track of what's settling in
          and what needs another pass.
        </p>
        <div className="actions">
          <Link to="/library" className="btn btn-primary">Browse the library</Link>
          <span className="btn btn-ghost" aria-disabled="true" title="Coming in a later update">Make your own topic</span>
        </div>
      </section>

      {recent.length > 0 && (
        <section aria-labelledby="recent-h">
          <div className="section-head"><h2 id="recent-h">Pick up where you left off</h2></div>
          <ul className="recent">
            {recent.map(({topic, x}) => {
              const sc = topic.examMode?.scale;
              return (
                <li key={topic.id}>
                  <Link to={`/topic/${topic.id}/study`} className="card recent-card">
                    <span><strong>{topic.title}</strong><span className="subtle small"> · round {x.round.no}</span></span>
                    <span className="subtle small">{scaledScore(topic, x)}{sc?.unit ?? (sc ? '' : '%')} {sc && !sc.unit ? 'est. score' : 'readiness'} · {x.total} answered</span>
                    <span className="go" aria-hidden="true">→</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="featured-h">
        <div className="section-head">
          <h2 id="featured-h">Featured</h2>
          <Link to="/library" className="quiet-link">All topics →</Link>
        </div>
        <div className="grid">
          {FEATURED.slice(0, 6).map(t => <TopicCard key={t.id} topic={t} count={manifest ? manifest[t.id]?.count ?? 0 : undefined} />)}
        </div>
      </section>
    </>
  );
}

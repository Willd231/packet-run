import {Link} from 'react-router';
import {FEATURED, getTopic, useManifest} from '../lib/topics.js';
import {useStore} from '../engine/store.js';
import {normProgress, scaledScore} from '../engine/progress.js';
import TopicCard from '../components/TopicCard.jsx';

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
      {recent.length > 0 && (
        <section aria-labelledby="recent-h">
          <h2 id="recent-h" className="section-title">Continue</h2>
          <ul className="recent">
            {recent.map(({topic, x}) => {
              const sc = topic.examMode?.scale;
              return (
                <li key={topic.id}>
                  <Link to={`/topic/${topic.id}/study`} className="row-link">
                    <strong>{topic.title}</strong>
                    <span className="subtle small">Round {x.round.no} · {x.total} answered · {scaledScore(topic, x)}{sc?.unit ?? (sc ? '' : '%')}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="featured-h">
        <div className="section-head">
          <h2 id="featured-h" className="section-title">Topics</h2>
          <Link to="/library" className="quiet-link">Library</Link>
        </div>
        <div className="grid">
          {FEATURED.map(t => <TopicCard key={t.id} topic={t} count={manifest ? manifest[t.id]?.count ?? 0 : undefined} />)}
        </div>
      </section>
    </>
  );
}

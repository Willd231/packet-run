import {Link} from 'react-router';
import {FEATURED, useManifest} from '../lib/topics.js';
import TopicCard from '../components/TopicCard.jsx';
import Enso from '../components/Enso.jsx';

export default function Home() {
  const manifest = useManifest();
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

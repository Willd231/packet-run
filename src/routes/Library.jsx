import {useMemo} from 'react';
import {useSearchParams} from 'react-router';
import {FEATURED, useManifest} from '../lib/topics.js';
import TopicCard from '../components/TopicCard.jsx';

const CATEGORIES = ['All', ...new Set(FEATURED.map(t => t.category))];

export default function Library() {
  // Search and filter live in the URL (?q=…&c=…), so a filtered view can be bookmarked or shared.
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const cat = params.get('c') || 'All';
  const manifest = useManifest();

  const update = (key, value, fallback) => setParams(p => {
    if (!value || value === fallback) p.delete(key); else p.set(key, value);
    return p;
  }, {replace: true});

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return FEATURED.filter(t =>
      (cat === 'All' || t.category === cat) &&
      (!needle || [t.title, t.subtitle, t.blurb, ...t.sections.map(s => s.name)].join(' ').toLowerCase().includes(needle)));
  }, [q, cat]);

  return (
    <>
      <header className="page-head">
        <h1>Library</h1>
        <p className="lede">Featured exams today. Topics shared by other people will appear here too.</p>
      </header>

      <div className="filters">
        <label className="search">
          <span className="sr-only">Search topics</span>
          <input type="search" placeholder="Search topics" value={q} onChange={e => update('q', e.target.value, '')} />
        </label>
        <div className="chips" role="group" aria-label="Category">
          {CATEGORIES.map(c => (
            <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => update('c', c, 'All')}>{c}</button>
          ))}
        </div>
      </div>

      {shown.length ? (
        <div className="grid">
          {shown.map(t => <TopicCard key={t.id} topic={t} count={manifest ? manifest[t.id]?.count ?? 0 : undefined} />)}
        </div>
      ) : (
        <p className="empty">Nothing matches “{q}”. Try a broader word.</p>
      )}
    </>
  );
}

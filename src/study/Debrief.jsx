import {Link} from 'react-router';
import {ROUND, scaledScore, weakSubtopics} from '../engine/progress.js';

const pct = v => Math.round(v * 100);

export default function Debrief({topic, x, onNewRound}) {
  const items = x.round.items;
  const ok = items.filter(i => i.ok).length;
  const sure = items.filter(i => i.conf === 'sure');
  const earned = items.filter(i => i.earned).length;
  const luck = items.filter(i => i.luck).length;
  const timed = items.filter(i => i.mode === 'timed');
  const avgSecs = timed.length ? (timed.reduce((a, i) => a + i.secs, 0) / timed.length).toFixed(1) : null;

  const sc = topic.examMode?.scale;
  const before = x.round.startScore ?? scaledScore(topic, x), after = scaledScore(topic, x), diff = after - before;
  const unit = sc?.unit ?? (sc ? '' : '%');

  const touched = [...new Set(items.map(i => String(i.d)))];
  const moves = topic.sections.filter(s => touched.includes(s.key)).map(s => {
    const a = pct(x.round.startDom?.[s.key] ?? 0), b = pct(x.dom[s.key]?.m ?? 0);
    return {s, a, b, d: b - a};
  }).filter(m => m.d !== 0);
  const focus = weakSubtopics(topic, x, 2).map(t => t.label);

  const head = ok >= 9 ? 'A clear round.' : ok >= 7 ? 'A steady round.' : ok >= 5 ? 'Getting there.' : 'A hard one. This is where the learning is.';

  return (
    <article className="debrief">
      <span className="eyebrow">Round {x.round.no}</span>
      <h1>{head}</h1>
      <p className="big"><b>{ok}</b> of {ROUND} correct</p>

      <dl className="stats">
        <div><dt>Right when sure</dt><dd>{sure.length ? `${sure.filter(i => i.ok).length} of ${sure.length}` : '–'}</dd></div>
        <div><dt>Mastery earned</dt><dd>{earned}</dd></div>
        <div><dt>Lucky guesses</dt><dd>{luck}</dd></div>
        {avgSecs && <div><dt>Average time</dt><dd>{avgSecs}s</dd></div>}
        <div>
          <dt>{sc && !sc.unit ? 'Estimated score' : 'Readiness'}</dt>
          <dd>{after}{unit} <small className={diff > 0 ? 'up' : diff < 0 ? 'down' : ''}>({diff >= 0 ? '+' : ''}{diff})</small></dd>
        </div>
      </dl>

      <section className="panel">
        <h2>Movement</h2>
        {moves.length ? (
          <ul className="moves">
            {moves.map(({s, a, b, d}) => (
              <li key={s.key}><span>{s.short}</span><span className={d > 0 ? 'up' : 'down'}>{a}% → {b}%</span></li>
            ))}
          </ul>
        ) : (
          <p className="subtle small">No mastery moved this round. It grows in Reflect mode when you're right, sure, and your reasoning holds up.</p>
        )}
      </section>

      <p className="subtle">
        Next round leans on {focus.join(' and ')}. Anything you missed or guessed comes back as a rematch with new details.
      </p>
      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={onNewRound} autoFocus>Start round {x.round.no + 1}</button>
        <Link to={`/topic/${topic.id}`} className="btn btn-ghost">Back to {topic.title}</Link>
      </div>
    </article>
  );
}

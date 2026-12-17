import {useState} from 'react';
import Rich from '../components/Rich.jsx';
import TimerLine from './TimerLine.jsx';
import {need} from '../engine/session.js';

export const LETTERS = 'ABCDEF';
const COUNT = ['zero', 'one', 'two', 'three'];

export function Stem({q}) {
  return (
    <>
      {q.p && <blockquote className="passage">{q.p}</blockquote>}
      <p className="stem"><Rich text={q.q} /></p>
      {q.x && <pre className="exhibit">{q.x}</pre>}
    </>
  );
}

export default function QuestionView({q, c, onPick, onAnswer, onTimeUp, onResume}) {
  const [why, setWhy] = useState(c.why || '');
  const n = need(q), multi = n > 1, ready = c.sel.length === n, timed = c.mode === 'timed';

  const keyDown = e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && ready) {
      e.preventDefault();
      onAnswer(e.shiftKey ? 'unsure' : 'sure', why);
    }
  };

  return (
    <article className="qcard">
      {timed && <TimerLine started={c.started} limit={c.limit} onTimeUp={onTimeUp} onResume={onResume} />}
      <Stem q={q} />
      {multi && <p className="choose">Choose {COUNT[n]}.</p>}

      <div className="options" role={multi ? 'group' : 'radiogroup'} aria-label="Answer choices">
        {c.order.map((orig, pos) => {
          const on = c.sel.includes(pos);
          return (
            <button key={orig} type="button" className={`option ${on ? 'on' : ''}`}
              role={multi ? 'checkbox' : 'radio'} aria-checked={on} onClick={() => onPick(pos)}>
              <span className="key" aria-hidden="true">{LETTERS[pos]}</span>
              <span><Rich text={q.o[orig]} /></span>
            </button>
          );
        })}
      </div>

      {timed ? (
        <p className="hint">Your answer locks in when you pick.</p>
      ) : (
        <div className="why">
          <label htmlFor="why">Why?</label>
          <textarea id="why" rows={3} value={why} onChange={e => setWhy(e.target.value)} onKeyDown={keyDown} />
          <div className="actions">
            <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => onAnswer('sure', why)}>I'm sure</button>
            <button type="button" className="linkbtn" disabled={!ready} onClick={() => onAnswer('unsure', why)}>Not sure</button>
            <button type="button" className="linkbtn" disabled={!ready} onClick={() => onAnswer('unsure', '')}>Skip</button>
          </div>
          <p className="hint keys">1–{q.o.length} to choose · Ctrl+Enter for I'm sure</p>
        </div>
      )}
    </article>
  );
}

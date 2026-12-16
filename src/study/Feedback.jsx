import {useEffect, useRef, useState} from 'react';
import Rich from '../components/Rich.jsx';
import {Stem, LETTERS} from './QuestionView.jsx';
import {answers, masteryNote} from '../engine/session.js';

const CHECKS = [
  {score: 3, label: 'Nailed it', hint: 'Same mechanism as the explanation'},
  {score: 2, label: 'Partly', hint: 'Right idea, a gap or two'},
  {score: 1, label: 'Guessed', hint: 'Right answer, shaky reason', onlyIfRight: true},
  {score: 0, label: 'Had it wrong', hint: 'Different mechanism', onlyIfWrong: true}
];
const CHECK_LABEL = ['Had it wrong', 'Guessed', 'Partly', 'Nailed it'];

export default function Feedback({topic, q, c, isLast, onCheck, onNext}) {
  const right = answers(q).map(a => c.order.indexOf(a)).sort((a, b) => a - b);
  const rightLetters = right.map(p => LETTERS[p]).join(' and ');
  const plural = right.length > 1;
  const note = masteryNote(c, q, topic);
  const timed = c.mode === 'timed', compact = timed && c.ok;
  const others = c.order.map((orig, pos) => ({orig, pos})).filter(({orig}) => !answers(q).includes(orig) && q.w?.[orig]);

  // Timed + right: move on by itself after a breath, unless the learner touches anything.
  const [auto, setAuto] = useState(compact);
  const nextRef = useRef(onNext);
  nextRef.current = onNext;
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => nextRef.current(), 1600);
    return () => clearTimeout(t);
  }, [auto]);

  const verdict = c.ok ? (timed ? `Correct, in ${c.secs}s` : 'Correct')
    : `${c.timedOut ? "Time's up." : 'Not quite.'} ${plural ? 'They are' : "It's"} ${rightLetters}.`;

  return (
    <article className="qcard done" onPointerDown={() => setAuto(false)} onKeyDown={() => setAuto(false)}>
      <Stem q={q} />
      <div className="options" aria-label="Answer choices">
        {c.order.map((orig, pos) => {
          const isRight = right.includes(pos), picked = c.sel.includes(pos);
          return (
            <div key={orig} className={`option ${isRight ? 'right' : picked ? 'wrong' : 'faded'}`}>
              <span className="key" aria-hidden="true">{LETTERS[pos]}</span>
              <span><Rich text={q.o[orig]} /></span>
              <span className="sr-only">{isRight ? '(correct answer)' : picked ? '(your answer)' : ''}</span>
            </div>
          );
        })}
      </div>

      <div className={`verdict ${c.ok ? 'ok' : 'miss'}`} role="status">
        <strong>{verdict}</strong>
        <span className={`mnote ${note.tone}`}><b>{note.head}.</b> {note.text}</span>
      </div>

      {compact ? (
        <details className="explain">
          <summary>Why {rightLetters} {plural ? 'are' : 'is'} right</summary>
          <p><Rich text={q.e} /></p>
        </details>
      ) : (
        <>
          {c.why && <blockquote className="yours"><span className="eyebrow">Your reasoning</span>{c.why}</blockquote>}

          <section className="explain">
            <h3>Why {rightLetters} {plural ? 'are' : 'is'} right</h3>
            <p><Rich text={q.e} /></p>
          </section>

          {others.length > 0 && (
            <section className="explain">
              <h3>Why the others don't fit</h3>
              <ul className="others">
                {others.map(({orig, pos}) => (
                  <li key={orig} className={c.sel.includes(pos) ? 'picked' : ''}>
                    <span className="key small-key">{LETTERS[pos]}</span><span><Rich text={q.w[orig]} /></span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {c.mode === 'deep' && c.why && !c.check && (
            <section className="selfcheck" aria-labelledby="sc-h">
              <h3 id="sc-h">How close was your reasoning?</h3>
              <p className="subtle small">Compare what you wrote with the explanation. Be honest; it only helps you.</p>
              <div className="actions">
                {CHECKS.filter(o => !(o.onlyIfRight && !c.ok) && !(o.onlyIfWrong && c.ok)).map(o => (
                  <button key={o.score} type="button" className="btn btn-ghost check-btn" onClick={() => onCheck(o.score)}>
                    {o.label}<span>{o.hint}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
          {c.check && <p className="subtle small">You rated your reasoning: {CHECK_LABEL[c.check.score]}.</p>}
          {c.mode === 'deep' && !c.why && <p className="subtle small">You skipped the why. Writing it out is what makes this stick on questions you haven't seen.</p>}
        </>
      )}

      <div className="actions next-row">
        <button type="button" className="btn btn-primary" onClick={onNext}>
          {isLast ? 'Round summary' : 'Next question'}
        </button>
        <span className="hint">{auto ? 'Moving on…' : 'Enter'}</span>
      </div>
    </article>
  );
}

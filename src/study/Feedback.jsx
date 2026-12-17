import {useEffect, useRef, useState} from 'react';
import Rich from '../components/Rich.jsx';
import {Stem, LETTERS} from './QuestionView.jsx';
import {answers, masteryNote} from '../engine/session.js';
import {aiReady, useAi} from '../ai/settings.js';
import {gradeReasoning} from '../ai/tutor.js';
import AskBox from '../ai/AskBox.jsx';

const CHECKS = [
  {score: 3, label: 'Got it'},
  {score: 2, label: 'Partly'},
  {score: 1, label: 'Guessed', onlyIfRight: true},
  {score: 0, label: 'Had it wrong', onlyIfWrong: true}
];
const CHECK_LABEL = ['Had it wrong', 'Guessed', 'Partly', 'Got it'];

export default function Feedback({topic, q, c, isLast, onCheck, onNext}) {
  const right = answers(q).map(a => c.order.indexOf(a)).sort((a, b) => a - b);
  const rightLetters = right.map(p => LETTERS[p]).join(' and ');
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

  // AI grading (only with a connected key). The grade is pinned to this question's `at`.
  const aiCfg = useAi();
  const ai = aiReady(aiCfg) ? aiCfg : null;
  const [grading, setGrading] = useState(false);
  const [gradeErr, setGradeErr] = useState('');
  const grade = async () => {
    setGrading(true); setGradeErr('');
    try {
      const r = await gradeReasoning(ai, topic, q, c);
      onCheck(r.score, 'ai', r.feedback, c.at);
    } catch (err) { setGradeErr(err.message); }
    finally { setGrading(false); }
  };

  const verdict = c.ok ? (timed ? `Correct (${c.secs}s)` : 'Correct')
    : `${c.timedOut ? 'Out of time.' : 'Incorrect.'} The answer is ${rightLetters}.`;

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
          <summary>Explanation</summary>
          <p><Rich text={q.e} /></p>
        </details>
      ) : (
        <>
          {c.why && <blockquote className="yours"><span className="label">You wrote</span>{c.why}</blockquote>}

          <section className="explain">
            <h3>Explanation</h3>
            <p><Rich text={q.e} /></p>
          </section>

          {others.length > 0 && (
            <section className="explain">
              <h3>Other choices</h3>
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
              <h3 id="sc-h">Did your reasoning match the explanation?</h3>
              {ai && (
                <div className="actions">
                  <button type="button" className="btn" onClick={grade} disabled={grading}>{grading ? 'Grading…' : 'Grade with AI'}</button>
                  {gradeErr && <span className="small down" role="alert">{gradeErr}</span>}
                </div>
              )}
              {ai && <p className="subtle small">Or rate it yourself (AI grades count double):</p>}
              <div className="actions">
                {CHECKS.filter(o => !(o.onlyIfRight && !c.ok) && !(o.onlyIfWrong && c.ok)).map(o => (
                  <button key={o.score} type="button" className={ai ? 'linkbtn' : 'btn'} disabled={grading} onClick={() => onCheck(o.score)}>{o.label}</button>
                ))}
              </div>
            </section>
          )}
          {c.check && (
            <div className="graded">
              <p className="small"><span className="subtle">{c.check.source === 'ai' ? 'AI grade' : 'Your rating'}:</span> <strong>{CHECK_LABEL[c.check.score]}</strong></p>
              {c.check.note && <p className="small subtle">{c.check.note}</p>}
            </div>
          )}
          {ai && <AskBox cfg={ai} topic={topic} q={q} c={c} />}
        </>
      )}

      <div className="actions next-row">
        <button type="button" className="btn btn-primary" onClick={onNext}>
          {isLast ? 'Round summary' : 'Next question'}
        </button>
        {auto && <span className="hint">Next question in a moment</span>}
      </div>
    </article>
  );
}

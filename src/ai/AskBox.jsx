import {useEffect, useRef, useState} from 'react';
import Rich from '../components/Rich.jsx';
import {askAbout} from './tutor.js';

// Follow-up questions about the question just answered. The thread lives only in this component,
// so it resets with each new question and nothing is stored.
export default function AskBox({cfg, topic, q, c}) {
  const [thread, setThread] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  // Ignore a reply that arrives after you've moved on to the next question.
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);

  const send = async e => {
    e.preventDefault();
    const ask = text.trim();
    if (!ask || busy) return;
    const history = [...thread, {role: 'user', content: ask}];
    setThread(history); setText(''); setBusy(true); setErr('');
    try {
      const reply = await askAbout(cfg, topic, q, c, history);
      if (live.current) setThread([...history, {role: 'assistant', content: reply}]);
    } catch (error) {
      if (!live.current) return;
      setErr(error.message);
      setThread(thread); setText(ask);   // put the question back so it can be retried
    } finally { if (live.current) setBusy(false); }
  };

  return (
    <details className="explain ask" onToggle={e => { if (e.currentTarget.open) e.currentTarget.querySelector('textarea')?.focus(); }}>
      <summary>Ask about this question</summary>
      {thread.length > 0 && (
        <ol className="thread">
          {thread.map((m, i) => (
            <li key={i} className={m.role}>
              <span className="label">{m.role === 'user' ? 'You' : 'Helper'}</span>
              <div className="msg"><Rich text={m.content} /></div>
            </li>
          ))}
        </ol>
      )}
      <form onSubmit={send} className="ask-form">
        <label className="sr-only" htmlFor="ask">Your question</label>
        <textarea id="ask" rows={2} value={text} onChange={e => setText(e.target.value)} disabled={busy}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(e); }} />
        <div className="actions">
          <button type="submit" className="btn" disabled={busy || !text.trim()}>{busy ? 'Thinking…' : 'Ask'}</button>
          {err && <span className="small down" role="alert">{err}</span>}
        </div>
      </form>
    </details>
  );
}

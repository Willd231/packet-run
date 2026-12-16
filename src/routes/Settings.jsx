import {useRef, useState} from 'react';
import {useTheme} from '../lib/theme.js';
import {getState, replaceAll, update, useStore} from '../engine/store.js';
import {chime} from '../engine/sound.js';
import {dayKey} from '../engine/streak.js';

const THEMES = [
  {value: 'system', label: 'Follow my system', hint: 'Paper by day, stone by night'},
  {value: 'paper', label: 'Paper', hint: 'Warm washi and sumi ink'},
  {value: 'stone', label: 'Stone', hint: 'Dark slate and sand'}
];

export default function Settings() {
  const {pref, setPref} = useTheme();
  const sound = useStore(s => s.g.sound);
  const file = useRef(null);
  const [msg, setMsg] = useState('');

  const setSound = on => { update(s => { s.g.sound = on; }); if (on) chime('ok'); };

  const download = () => {
    const blob = new Blob([JSON.stringify(getState(), null, 1)], {type: 'application/json'});
    const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(blob), download: `scoregood-progress-${dayKey()}.json`});
    document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  const restore = async e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const raw = JSON.parse(await f.text());
      if (raw?.v !== 1 || typeof raw.t !== 'object') throw new Error('shape');
      setMsg(replaceAll(raw) ? 'Progress restored.' : "Couldn't save that file in this browser.");
    } catch { setMsg("That file isn't a scoregood progress backup."); }
  };

  return (
    <>
      <header className="page-head">
        <h1>Settings</h1>
      </header>

      <section className="panel" aria-labelledby="look-h">
        <h2 id="look-h">Appearance</h2>
        <fieldset className="choices">
          <legend className="sr-only">Theme</legend>
          {THEMES.map(t => (
            <label key={t.value} className="choice">
              <input type="radio" name="theme" value={t.value} checked={pref === t.value} onChange={() => setPref(t.value)} />
              <span><strong>{t.label}</strong><span className="subtle small">{t.hint}</span></span>
            </label>
          ))}
        </fieldset>
      </section>

      <section className="panel" aria-labelledby="sound-h">
        <h2 id="sound-h">Sound</h2>
        <label className="choice">
          <input type="checkbox" checked={sound} onChange={e => setSound(e.target.checked)} />
          <span><strong>Soft chimes</strong><span className="subtle small">A quiet bowl tone when you answer. Off by default.</span></span>
        </label>
      </section>

      <section className="panel" aria-labelledby="data-h">
        <h2 id="data-h">Your progress</h2>
        <p className="subtle">Progress is saved in this browser for now. Accounts that sync across devices are coming. Until then, keep a backup.</p>
        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={download}>Download a backup</button>
          <button type="button" className="btn btn-ghost" onClick={() => file.current.click()}>Restore from a backup</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={restore} />
        </div>
        {msg && <p className="small" role="status">{msg}</p>}
      </section>

      <section className="panel" aria-labelledby="ai-h">
        <h2 id="ai-h">AI helper</h2>
        <p className="subtle">
          Coming soon: connect your own Anthropic, OpenAI or Gemini key to get explanations, reasoning grades,
          generated questions and a study coach. Your key will stay in this browser and never touch our server.
        </p>
      </section>
    </>
  );
}

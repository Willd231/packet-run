import {useState} from 'react';
import {PROVIDERS, listModels} from './providers.js';
import {aiReady, forgetAi, saveAi, useAi} from './settings.js';

// Settings panel: pick a provider, paste a key, save. Saving lists the provider's models, which is
// a free call that also proves the key works before we keep it.
export default function AiSettings() {
  const saved = useAi();
  const [draft, setDraft] = useState(() => ({provider: 'anthropic', key: '', baseUrl: '', model: '', remember: true, ...saved}));
  const [models, setModels] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const p = PROVIDERS[draft.provider];
  const set = patch => { setDraft(d => ({...d, ...patch})); setMsg(null); };

  const save = async e => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const list = await listModels(draft);
      setModels(list);
      let model = draft.model.trim();
      if (!model) model = list.find(m => m.id === p.defaultModel)?.id || list[0]?.id || '';
      if (!model) throw new Error('No models came back. Type a model name.');
      if (list.length && !list.some(m => m.id === model)) throw new Error(`“${model}” isn’t in this account’s model list.`);
      const cfg = {...draft, key: draft.key.trim(), baseUrl: draft.baseUrl.trim(), model};
      saveAi(cfg);
      setDraft(cfg);
      setMsg({ok: true, text: `Connected. Using ${model}.`});
    } catch (err) {
      setMsg({ok: false, text: err.message});
    } finally { setBusy(false); }
  };

  const forget = () => {
    forgetAi();
    setDraft(d => ({...d, key: '', model: ''}));
    setModels([]);
    setMsg({ok: true, text: 'Key removed from this browser.'});
  };

  return (
    <form className="ai-form" onSubmit={save}>
      <p className="subtle small">
        Connect your own AI account to have your reasoning graded and to ask follow-up questions. The key is
        stored in this browser only and is sent straight to the provider, never to scoregood’s server.
        Usage is billed to your account with them.
      </p>

      <label className="field">
        <span>Provider</span>
        <select name="provider" value={draft.provider} onChange={e => { set({provider: e.target.value, model: ''}); setModels([]); }}>
          {Object.entries(PROVIDERS).map(([id, v]) => <option key={id} value={id}>{v.label}</option>)}
        </select>
      </label>

      {p.needsBase && (
        <label className="field">
          <span>Base URL</span>
          <input name="baseUrl" type="url" required value={draft.baseUrl} onChange={e => set({baseUrl: e.target.value})}
            placeholder="https://openrouter.ai/api/v1  or  http://localhost:11434/v1" spellCheck={false} />
        </label>
      )}

      <label className="field">
        <span>API key {p.keyUrl && <a href={p.keyUrl} target="_blank" rel="noreferrer noopener" className="quiet-link">Get a key</a>}</span>
        <input name="apiKey" type="password" value={draft.key} onChange={e => set({key: e.target.value})} placeholder={p.keyHint}
          required={!p.needsBase} autoComplete="off" spellCheck={false} />
      </label>

      <label className="field">
        <span>Model</span>
        <input name="model" list="ai-models" value={draft.model} onChange={e => set({model: e.target.value})}
          placeholder={p.defaultModel ? `${p.defaultModel} (default)` : 'Filled in after you save'} spellCheck={false} />
        <datalist id="ai-models">{models.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</datalist>
      </label>

      <label className="check">
        <input type="checkbox" checked={draft.remember} onChange={e => set({remember: e.target.checked})} />
        Remember on this device
      </label>

      <div className="row-actions">
        <button type="submit" className="btn" disabled={busy}>{busy ? 'Checking…' : aiReady(saved) ? 'Save changes' : 'Save and connect'}</button>
        {saved && <button type="button" className="linkbtn" onClick={forget}>Forget key</button>}
      </div>
      {msg && <p className={`small ${msg.ok ? 'up' : 'down'}`} role="status">{msg.text}</p>}
      {!msg && aiReady(saved) && <p className="small subtle">Connected to {PROVIDERS[saved.provider].label} · {saved.model}</p>}
    </form>
  );
}

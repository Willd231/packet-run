import {useTheme} from '../lib/theme.js';

const THEMES = [
  {value: 'system', label: 'Follow my system', hint: 'Paper by day, stone by night'},
  {value: 'paper', label: 'Paper', hint: 'Warm washi and sumi ink'},
  {value: 'stone', label: 'Stone', hint: 'Dark slate and sand'}
];

export default function Settings() {
  const {pref, setPref} = useTheme();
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

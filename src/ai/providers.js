// One small interface over four providers, all called straight from the browser with the user's key.
//
//   listModels(cfg)                          -> [{id, label}]   also proves the key works
//   complete(cfg, {system, messages})        -> text            messages: [{role:'user'|'assistant', content}]
//
// Claude goes through Anthropic's official SDK (loaded only when first used, so it costs nothing
// for people who never connect a key). The others are plain fetch calls to their REST APIs.

export class AiError extends Error {}

export const PROVIDERS = {
  anthropic: {label: 'Anthropic (Claude)', keyHint: 'sk-ant-…', keyUrl: 'https://console.anthropic.com/settings/keys', defaultModel: 'claude-opus-5-5'},
  openai: {label: 'OpenAI', keyHint: 'sk-…', keyUrl: 'https://platform.openai.com/api-keys'},
  gemini: {label: 'Google Gemini', keyHint: 'AIza…', keyUrl: 'https://aistudio.google.com/apikey'},
  compat: {label: 'OpenAI-compatible (OpenRouter, Ollama, LM Studio…)', keyHint: 'optional for local servers', needsBase: true}
};

const MAX_TOKENS = 16000;

export function listModels(cfg) {
  return guard(cfg, {anthropic: anthropicModels, openai: openaiModels, compat: openaiModels, gemini: geminiModels});
}
export function complete(cfg, req) {
  return guard(cfg, {anthropic: anthropicComplete, openai: openaiComplete, compat: openaiComplete, gemini: geminiComplete}, req);
}

async function guard(cfg, table, req) {
  const fn = table[cfg?.provider];
  if (!fn) throw new AiError('Pick a provider in Settings first.');
  try { return await fn(cfg, req); }
  catch (err) {
    if (err instanceof AiError) throw err;
    console.error(err);
    throw new AiError(err?.name === 'TypeError'
      ? `Couldn't reach ${PROVIDERS[cfg.provider].label}. Check your connection${cfg.provider === 'compat' ? ' and the base URL (the server must allow this site via CORS)' : ''}.`
      : err?.message || 'The request failed.');
  }
}

/* ---------- Anthropic (official SDK) ---------- */
// Models that accept server-side refusal fallbacks: if the model declines, the API retries on a
// suitable model inside the same call instead of returning nothing.
const FALLBACK_MODELS = new Set(['claude-fable-5-2', 'claude-fable-5-1', 'claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5']);

let sdk = null;
async function anthropic(cfg) {
  sdk ||= import('@anthropic-ai/sdk').then(m => m.default);
  const Anthropic = await sdk;
  // dangerouslyAllowBrowser: the key is the user's own and stays in their browser, which is the
  // whole point of BYO. The SDK adds the header Anthropic requires for browser calls.
  return {Anthropic, client: new Anthropic({apiKey: cfg.key, dangerouslyAllowBrowser: true, maxRetries: 1})};
}

function anthropicError(Anthropic, err) {
  if (err instanceof Anthropic.AuthenticationError) return new AiError('Anthropic rejected that API key.');
  if (err instanceof Anthropic.PermissionDeniedError) return new AiError("That key isn't allowed to use this model.");
  if (err instanceof Anthropic.NotFoundError) return new AiError('Anthropic doesn’t recognise that model. Pick one from the list.');
  if (err instanceof Anthropic.RateLimitError) return new AiError('Rate limited by Anthropic. Wait a moment and try again.');
  if (err instanceof Anthropic.APIConnectionError) return new AiError("Couldn't reach Anthropic. Check your connection.");
  if (err instanceof Anthropic.APIError) return new AiError(`Anthropic error ${err.status ?? ''}: ${err.message}`.trim());
  return err;
}

async function anthropicModels(cfg) {
  const {Anthropic, client} = await anthropic(cfg);
  try {
    const out = [];
    for await (const m of client.models.list({limit: 100})) out.push({id: m.id, label: m.display_name || m.id});
    return out;
  } catch (err) { throw anthropicError(Anthropic, err); }
}

async function anthropicComplete(cfg, {system, messages}) {
  const {Anthropic, client} = await anthropic(cfg);
  const params = {model: cfg.model, max_tokens: MAX_TOKENS, system, messages};
  let res;
  try {
    res = FALLBACK_MODELS.has(cfg.model)
      ? await client.beta.messages.create({...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default'})
      : await client.messages.create(params);
  } catch (err) { throw anthropicError(Anthropic, err); }
  if (res.stop_reason === 'refusal') throw new AiError('The model declined to answer this one.');
  const text = res.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
  if (!text) throw new AiError(res.stop_reason === 'max_tokens' ? 'The answer was cut off. Try again.' : 'The model returned an empty answer.');
  return text;
}

/* ---------- OpenAI and OpenAI-compatible ---------- */
const openaiBase = cfg => cfg.provider === 'compat' ? String(cfg.baseUrl || '').trim().replace(/\/+$/, '') : 'https://api.openai.com/v1';
const openaiHeaders = cfg => ({'content-type': 'application/json', ...(cfg.key ? {authorization: `Bearer ${cfg.key}`} : {})});

async function openaiModels(cfg) {
  const json = await http(cfg, `${openaiBase(cfg)}/models`, {headers: openaiHeaders(cfg)});
  return (json.data || []).map(m => ({id: m.id, label: m.id})).sort((a, b) => a.id.localeCompare(b.id));
}

async function openaiComplete(cfg, {system, messages}) {
  const body = {model: cfg.model, messages: [{role: 'system', content: system}, ...messages]};
  // OpenAI's newer models take max_completion_tokens; most compatible servers still read max_tokens.
  body[cfg.provider === 'openai' ? 'max_completion_tokens' : 'max_tokens'] = MAX_TOKENS;
  const json = await http(cfg, `${openaiBase(cfg)}/chat/completions`, {method: 'POST', headers: openaiHeaders(cfg), body: JSON.stringify(body)});
  const choice = json.choices?.[0];
  const text = typeof choice?.message?.content === 'string' ? choice.message.content.trim() : '';
  if (choice?.message?.refusal) throw new AiError('The model declined to answer this one.');
  if (!text) throw new AiError(choice?.finish_reason === 'length' ? 'The answer was cut off. Try again.' : 'The model returned an empty answer.');
  return text;
}

/* ---------- Google Gemini ---------- */
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
const geminiHeaders = cfg => ({'content-type': 'application/json', 'x-goog-api-key': cfg.key});

async function geminiModels(cfg) {
  const json = await http(cfg, `${GEMINI}/models?pageSize=200`, {headers: geminiHeaders(cfg)});
  return (json.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => ({id: m.name.replace(/^models\//, ''), label: m.displayName || m.name}));
}

async function geminiComplete(cfg, {system, messages}) {
  const body = {
    systemInstruction: {parts: [{text: system}]},
    contents: messages.map(m => ({role: m.role === 'assistant' ? 'model' : 'user', parts: [{text: m.content}]})),
    generationConfig: {maxOutputTokens: MAX_TOKENS}
  };
  const json = await http(cfg, `${GEMINI}/models/${encodeURIComponent(cfg.model)}:generateContent`, {method: 'POST', headers: geminiHeaders(cfg), body: JSON.stringify(body)});
  if (json.promptFeedback?.blockReason) throw new AiError('The model declined to answer this one.');
  const text = (json.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
  if (!text) throw new AiError('The model returned an empty answer.');
  return text;
}

/* ---------- shared fetch ---------- */
async function http(cfg, url, init) {
  const r = await fetch(url, init);
  const json = await r.json().catch(() => ({}));
  if (r.ok) return json;
  const name = PROVIDERS[cfg.provider].label;
  const detail = json?.error?.message || json?.message || '';
  if (r.status === 401 || r.status === 403) throw new AiError(`${name} rejected that API key.${detail ? ` (${detail})` : ''}`);
  if (r.status === 404) throw new AiError(`${name} doesn’t recognise that model or URL.`);
  if (r.status === 429) throw new AiError(`Rate limited by ${name}. Wait a moment and try again.`);
  throw new AiError(`${name} error ${r.status}${detail ? `: ${detail}` : ''}`);
}

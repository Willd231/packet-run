// Packet Run: server-side Claude proxy for self-hosting (Vercel Node.js function).
// Keeps your Anthropic API key on the server. The page calls POST /api/claude.
//
// Environment variables (set them in Vercel > Project > Settings > Environment Variables):
//   ANTHROPIC_API_KEY  required. Create one at https://console.anthropic.com (pay-as-you-go).
//   GOOGLE_CLIENT_ID + SESSION_SECRET + ALLOWED_EMAILS   recommended: only those signed-in Google accounts
//                      can use Claude (see api/_session.js). When sign-in is on, ACCESS_CODE is ignored.
//   ACCESS_CODE        fallback when sign-in isn't configured. Without either, anyone who finds your URL
//                      could spend your API credit.
//   MODEL_QUICK        optional, default claude-haiku-5-5   (reasoning grades)
//   MODEL_DEFAULT      optional, default claude-sonnet-5-5  (round coaching, follow-up questions)
// Questions and rematches are pre-generated offline (scripts/pregen.mjs), so nothing here writes them.

const A = require('./_session');

const MODELS = {
  quick: process.env.MODEL_QUICK || 'claude-haiku-5-5',
  default: process.env.MODEL_DEFAULT || 'claude-sonnet-5-5',
  complex: process.env.MODEL_DEFAULT || 'claude-sonnet-5-5'
};

module.exports = async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  const code = process.env.ACCESS_CODE || '';
  res.setHeader('Cache-Control', 'no-store');

  const login = A.loginConfigured();

  if (req.method === 'GET') return res.status(200).json({configured: Boolean(key), login, needsCode: !login && Boolean(code)});
  if (req.method !== 'POST') return res.status(405).json({error: 'Use POST'});
  if (!key) return res.status(503).json({error: 'ANTHROPIC_API_KEY is not set'});
  if (!A.sameOrigin(req)) return res.status(403).json({error: 'Cross-site request refused'});
  if (login) {
    const s = A.readSession(req);
    if (!s) return res.status(401).json({error: 'Sign in required', code: 'needs_login'});
    if (!A.isAllowed(s.email)) return res.status(403).json({error: 'This account is not allowed to use Claude here', code: 'not_allowed'});
  } else if (code && req.headers['x-access-code'] !== code) return res.status(401).json({error: 'Wrong or missing access code', code: 'needs_code'});

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const input = body && body.input;
  const messages = typeof input === 'string'
    ? [{role: 'user', content: input}]
    : Array.isArray(input) ? input.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim()) : [];
  if (!messages.length || messages[0].role !== 'user' || JSON.stringify(messages).length > 200000) {
    return res.status(400).json({error: 'Bad input'});
  }

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json'},
      body: JSON.stringify({model: MODELS[body.tier] || MODELS.default, max_tokens: 4096, messages})
    });
    if (r.status === 429) return res.status(429).json({error: 'Rate limited'});
    if (!r.ok) return res.status(502).json({error: `Anthropic API returned ${r.status}`, detail: (await r.text()).slice(0, 500)});
    const j = await r.json();
    const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    return res.status(200).json({text});
  } catch (err) {
    return res.status(502).json({error: 'Could not reach the Anthropic API'});
  }
};

// Packet Run: private, per-account progress sync for signed-in users.
//   GET /api/progress  -> {g, ex: {examId: state}}   (whatever this account has saved)
//   PUT /api/progress  {g?, ex?: {examId: state}}    (saves the parts that changed)
//
// Storage is Upstash Redis over its REST API (Vercel > Storage / Marketplace > Upstash for Redis sets
// KV_REST_API_URL + KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).
// Each account is one hash, keyed by the Google account ID; nobody can read or write another's.

const A = require('./_session');

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const MAX_BYTES = 600_000;   // whole request; a full save with 200 history items per exam is far below this
const EXAM_ID = /^[a-z0-9]{1,24}$/;

async function redis(cmd) {
  const r = await fetch(URL_, {method: 'POST', headers: {authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json'}, body: JSON.stringify(cmd)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || 'storage HTTP ' + r.status);
  return j.result;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(503).json({error: 'Progress sync storage is not configured'});
  const s = A.readSession(req);
  if (!s) return res.status(401).json({error: 'Sign in required'});
  const key = 'pr:user:' + s.sub;

  try {
    if (req.method === 'GET') {
      const flat = (await redis(['HGETALL', key])) || [];
      const out = {g: null, ex: {}};
      for (let i = 0; i + 1 < flat.length; i += 2) {
        let v; try { v = JSON.parse(flat[i + 1]); } catch { continue; }
        if (flat[i] === 'g') out.g = v;
        else if (flat[i].startsWith('ex:')) out.ex[flat[i].slice(3)] = v;
      }
      return res.status(200).json(out);
    }

    if (req.method === 'PUT') {
      if (!A.sameOrigin(req)) return res.status(403).json({error: 'Cross-site request refused'});
      const body = A.readJson(req);
      if (!body || JSON.stringify(body).length > MAX_BYTES) return res.status(400).json({error: 'Bad or oversized progress'});
      const fields = [];
      if (body.g && typeof body.g === 'object') fields.push('g', JSON.stringify(body.g));
      for (const [id, v] of Object.entries(body.ex && typeof body.ex === 'object' ? body.ex : {})) {
        if (!EXAM_ID.test(id) || !v || typeof v !== 'object') return res.status(400).json({error: 'Bad exam id'});
        fields.push('ex:' + id, JSON.stringify(v));
      }
      if (fields.length) await redis(['HSET', key, ...fields]);
      return res.status(200).json({ok: true});
    }

    if (req.method === 'DELETE') {
      if (!A.sameOrigin(req)) return res.status(403).json({error: 'Cross-site request refused'});
      await redis(['DEL', key]);
      return res.status(200).json({ok: true});
    }

    return res.status(405).json({error: 'Use GET, PUT or DELETE'});
  } catch (err) {
    return res.status(502).json({error: 'Progress storage error'});
  }
};

// Packet Run: Google sign-in.
//   GET    /api/auth   -> {enabled, clientId, nonce, user}   (sets a one-time nonce cookie when signed out)
//   POST   /api/auth   {credential}  Google ID token -> verifies it and sets the session cookie
//   DELETE /api/auth   signs out
// See api/_session.js for the environment variables and the security model.

const A = require('./_session');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!A.loginConfigured()) {
    if (req.method === 'GET') return res.status(200).json({enabled: false});
    return res.status(503).json({error: 'Sign-in is not configured (GOOGLE_CLIENT_ID and SESSION_SECRET)'});
  }

  if (req.method === 'GET') {
    const s = A.readSession(req);
    if (s) return res.status(200).json({enabled: true, clientId: A.clientId(), user: A.publicUser(s)});
    const nonce = A.newNonce();
    res.setHeader('Set-Cookie', A.nonceCookie(nonce));
    return res.status(200).json({enabled: true, clientId: A.clientId(), nonce, user: null});
  }

  if (!A.sameOrigin(req)) return res.status(403).json({error: 'Cross-site request refused'});

  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', [A.clearSessionCookie(), A.clearNonceCookie()]);
    return res.status(200).json({ok: true});
  }

  if (req.method === 'POST') {
    const body = A.readJson(req);
    const nonce = A.readNonce(req);
    try {
      const user = await A.verifyGoogleIdToken(body && body.credential, nonce);
      res.setHeader('Set-Cookie', [A.sessionCookie(user), A.clearNonceCookie()]);
      return res.status(200).json({user: {email: user.email, name: user.name, picture: user.picture, allowed: A.isAllowed(user.email)}});
    } catch (err) {
      res.setHeader('Set-Cookie', A.clearNonceCookie());
      return res.status(401).json({error: 'Sign-in failed: ' + (err && err.message || 'invalid token')});
    }
  }

  return res.status(405).json({error: 'Use GET, POST or DELETE'});
};

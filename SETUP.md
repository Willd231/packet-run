# Setup

## Google sign-in

Anyone with a Google account can sign in, or continue without an account. For now progress is kept in the
browser either way; syncing it to the signed-in account comes with the Neon database (phase 3).

## AI helper (bring your own key)

There is no server-side AI key. Each user pastes their own key under **Settings → AI helper** (Anthropic,
OpenAI, Google Gemini, or any OpenAI-compatible server). The key is stored in their browser only and sent
straight to that provider; the scoregood server never receives it. A strict Content-Security-Policy in
`vercel.json` limits which scripts can run on the page, since a key in the browser is only as safe as the
page's scripts. Test the CSP locally with `npm run build && npm run preview`, which serves the same headers.

### 1. Create a Google OAuth client (about 5 minutes)

1. Go to <https://console.cloud.google.com/>, create a project (any name, e.g. "ScoreGud").
2. **Google Auth Platform → Branding:** app name "ScoreGud", your email as support and developer contact.
3. **Audience:** choose **External**. While it's in *Testing*, only the Gmail addresses you add under
   **Test users** can sign in. To let anyone sign in, click **Publish app**. This site only asks for the
   basic `openid email profile` scopes, which don't need Google's verification review.
4. **Clients → Create client → Web application.** Under **Authorized JavaScript origins** add:
   - `https://packet-run-pink.vercel.app` (your production URL)
   - `http://localhost:3000` and `http://localhost` (for `vercel dev`)

   No redirect URIs are needed; sign-in uses Google's popup.
5. Copy the **Client ID** (ends in `.apps.googleusercontent.com`).

### 2. Add progress storage (free tier)

In Vercel: **Project → Storage → Create Database → Upstash for Redis** (from the Marketplace), and connect it to
this project. That adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically. Without it, sign-in still
works but progress stays in the browser.

### 3. Set the environment variables

**Vercel → Project → Settings → Environment Variables:**

| Variable | Value |
|---|---|
| `GOOGLE_CLIENT_ID` | the client ID from step 1 |
| `SESSION_SECRET` | a long random string. Generate one: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
Then redeploy (**Deployments → ⋯ → Redeploy**). `ANTHROPIC_API_KEY`, `ALLOWED_EMAILS` and `ACCESS_CODE` are
no longer used and can be deleted.

### How it's secured

- Google's ID token is verified on the server: RS256 signature against Google's published keys, audience
  (your client ID), issuer, expiry, verified email, and a one-time nonce tied to the browser by cookie.
- The server then issues its own session cookie, signed with `SESSION_SECRET`: `HttpOnly` (page scripts can't
  read it), `Secure`, `SameSite=Lax`, `__Host-` prefixed, valid 30 days. Changing `SESSION_SECRET` signs everyone out.
- Every request that changes state is also refused if it comes from another site's origin.
- Progress is stored under the Google account ID, so one account can never read or write another's.
- Each account's progress is cached in the browser under its own key. Signing out deletes that copy, so the
  next person on a shared computer doesn't see it.

Preview deployments get their own URLs, which aren't in the authorized origins, so sign-in only works on
the production URL and localhost unless you add the preview URL in Google Cloud.

# Packet Run

Gamified, adaptive practice for Network+, Security+, CCNA, CySA+, Server+, Linux+ and the AFOQT.
Everything runs in one page (`index.html`). The only server piece is `api/claude.js`, which lets the page
call Claude with your own Anthropic API key. That's what powers reasoning grades, rematches,
new questions and round coaching.

```
index.html          the whole app (built from src/)
api/claude.js       server function: calls the Anthropic API with your key
vercel.json         gives that function up to 60 s (question batches can take a while)
my-progress.json    your progress exported from the claude.ai version, ready to import
src/                editable sources + build.py (rebuilds index.html)
```

## Deploy to Vercel (recommended)

Vercel's free Hobby plan hosts the page and runs `api/claude.js` without any setup.

1. Put this folder in a GitHub repo (or install the CLI: `npm i -g vercel`).
2. Go to vercel.com → **Add New → Project**, import the repo, and keep the defaults
   (Framework: **Other**, no build command, output directory: the repo root).
   With the CLI, run `vercel` inside this folder instead.
3. In **Project → Settings → Environment Variables**, add:
   - `ANTHROPIC_API_KEY`: create one at console.anthropic.com. This is pay-as-you-go API billing,
     separate from a Claude.ai subscription. Set a monthly spend limit in the console.
   - `ACCESS_CODE`: any passphrase. Without it, anyone who finds your URL can spend your API credit.
4. Redeploy (Deployments → ⋯ → Redeploy) so the variables take effect.
5. Open the site. The side panel asks for your access code once per browser.

The default models are `claude-haiku-5-5` for reasoning grades and `claude-sonnet-5-5` for writing
questions and coaching. Override them with the `MODEL_QUICK` / `MODEL_DEFAULT` variables.

## Bring your progress over

In the side panel, use **Import progress** and pick `my-progress.json`. Progress on the hosted site
lives in that browser's local storage, so **Export progress** regularly to back it up or to move it
to another device. The claude.ai version and the hosted version don't sync with each other.

## Other hosts

- **Netlify / Cloudflare Pages:** the page works anywhere, but `api/claude.js` is written for Vercel.
  You'd need to port it to their function format.
- **GitHub Pages, or opening `index.html` directly:** the page works for practice, but with no server
  function there's no Claude grading. Under the strict scoring rule, mastery can't rise without it.

## Editing questions

Edit the files in `src/` (`bank-*.js` question banks, `gens-*.js` generators, `exams.js` catalog,
`app.js` engine, `style.css`), then run `python3 build.py` from inside `src/` to rebuild `../index.html`.

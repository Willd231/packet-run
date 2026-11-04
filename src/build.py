"""Rebuild ../index.html from the sources in this folder.

    python3 build.py            question banks stay in ../questions/*.json and load per exam (hosted sites)
    python3 build.py --inline   embeds every bank in the page (claude.ai, or opening index.html from disk)

Each bank URL gets a content hash (?v=...), so browsers can cache the JSON and still pick up
regenerated questions right after a rebuild.
"""
import hashlib, json, pathlib, re, sys

src = pathlib.Path(__file__).resolve().parent
root = src.parent
inline = '--inline' in sys.argv[1:]

EXAM_IDS = sorted(f.stem for f in (root / 'questions').glob('*.json'))
banks, ver = {}, {}
for eid in EXAM_IDS:
    raw = (root / 'questions' / f'{eid}.json').read_text(encoding='utf-8')
    data = json.loads(raw)  # fail the build on a broken bank
    qs = data['questions'] if isinstance(data, dict) else data
    if not qs:
        sys.exit(f'questions/{eid}.json has no questions')
    banks[eid] = qs
    ver[eid] = hashlib.sha1(raw.encode('utf-8')).hexdigest()[:10]

catalog = (src / 'exams.js').read_text(encoding='utf-8')
for eid in sorted(set(re.findall(r"^  (\w+): \{$", catalog, re.M)) - set(EXAM_IDS)):
    print(f'warning: {eid} has no questions/{eid}.json yet; run node scripts/pregen.mjs --exam {eid} --yes')

css = (src / 'style.css').read_text(encoding='utf-8')
js = '\n'.join((src / f).read_text(encoding='utf-8') for f in ['gens-net.js', 'gens-extra.js', 'exams.js', 'app.js'])
helpers = ("const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };\n"
           f"const QB_VER = {json.dumps({} if inline else ver)};\n")

def embed(eid):
    # Compact JSON; escape "</" so a question containing "</script>" can't end the tag early.
    body = json.dumps({'exam': eid, 'questions': banks[eid]}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    return f'<script type="application/json" id="qb-{eid}">{body}</script>\n'

inline_banks = ''.join(embed(e) for e in EXAM_IDS) if inline else ''

page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>try{{var t=localStorage.getItem('pr-theme');if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=t==='light'?'light':'dark'}}catch(e){{}}</script>
<style>:root{{color-scheme:dark;background:#110f27}}:root[data-theme=light]{{color-scheme:light;background:#f3f2fa}}body{{margin:0}}*{{box-sizing:border-box}}[hidden]{{display:none!important}}</style>
<title>Packet Run</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Chakra+Petch:wght@500;600;700&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<style>{css}</style>
</head>
<body>
<div class="app">
  <header class="hud" id="hud"></header>
  <main class="grid">
    <section class="stage" id="stage" aria-live="polite"></section>
    <aside class="rail"><div class="panel acct" id="acct" hidden></div><div id="rail" class="railin"></div></aside>
  </main>
</div>
{inline_banks}
<script>
(() => {{
'use strict';
{helpers}{js}
}})();
</script>
</body>
</html>
'''
(root / 'index.html').write_text(page, encoding='utf-8', newline='\n')
total = sum(len(v) for v in banks.values())
print(f"index.html: {len(page.encode('utf-8')):,} bytes, {total} questions {'inlined' if inline else 'in questions/*.json'}")

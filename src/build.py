import pathlib
src=pathlib.Path(".")
css=(src/'style.css').read_text()
js='\n'.join((src/f).read_text() for f in ['bank-netplus.js','bank-others.js','gens-net.js','gens-extra.js','exams.js','app.js'])
helpers="const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };\n"
html=f'''<title>Packet Run</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=Chakra+Petch:wght@500;600;700&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<style>{css}</style>

<div class="app">
  <header class="hud" id="hud"></header>
  <main class="grid">
    <section class="stage" id="stage" aria-live="polite"></section>
    <aside class="rail" id="rail"></aside>
  </main>
</div>

<script>
(() => {{
'use strict';
{helpers}{js}
}})();
</script>
'''
head, body = html.split('\n<div class="app">', 1)
pathlib.Path("../index.html").write_text('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<style>:root{color-scheme:dark}body{margin:0}*{box-sizing:border-box}[hidden]{display:none!important}</style>\n' + head + '\n</head>\n<body>\n<div class="app">' + body + '\n</body>\n</html>\n')
print(len(html))

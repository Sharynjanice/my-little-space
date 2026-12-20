/** Régénère public/privacy.html depuis src/data/privacy.ts (npm run privacy). */
import { writeFileSync } from 'node:fs'
import { PRIVACY, PRIVACY_EN, PRIVACY_UPDATED } from '../src/data/privacy'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const block = (lines: string[]) => {
  let html = ''
  let list = false
  for (const l of lines) {
    const item = l.startsWith('• ')
    if (item && !list) html += '<ul>\n'
    if (!item && list) html += '</ul>\n'
    list = item
    html += item ? `  <li>${esc(l.slice(2))}</li>\n` : `<p>${esc(l)}</p>\n`
  }
  return html + (list ? '</ul>\n' : '')
}
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>My Little Space — Politique de confidentialité</title>
<style>
  body{margin:0;background:#f3ead8;color:#4a3424;font:18px/1.65 Georgia,'EB Garamond',serif}
  main{max-width:720px;margin:0 auto;padding:40px 22px 64px}
  h1{font-size:34px;line-height:1.15;margin:0 0 6px} h2{font-size:23px;margin:34px 0 6px;color:#8e4a33}
  .meta{color:#6b5240;font-size:16px} hr{border:0;border-top:1px dashed #a8957a;margin:40px 0}
  nav ol{padding-left:22px;font-size:16px} a{color:#7a3f2b} a:focus-visible{outline:3px solid #7a3f2b;outline-offset:2px}
  ul{padding-left:22px} li{margin:4px 0}
  .skip{position:absolute;left:-999px} .skip:focus{left:12px;top:12px;background:#fff;padding:8px}
</style>
</head>
<body>
<a class="skip" href="#contenu">Aller au contenu</a>
<main id="contenu">
<h1>Politique de confidentialité</h1>
<p class="meta">Application « My Little Space » · dernière mise à jour : ${PRIVACY_UPDATED}</p>
<nav aria-label="Sommaire"><ol>
${PRIVACY.map((s) => `  <li><a href="#${slug(s.title)}">${esc(s.title)}</a></li>`).join('\n')}
  <li><a href="#english">Privacy policy (English summary)</a></li>
</ol></nav>
${PRIVACY.map((s) => `<section aria-labelledby="${slug(s.title)}">\n<h2 id="${slug(s.title)}">${esc(s.title)}</h2>\n${block(s.body)}</section>`).join('\n')}
<hr />
<section lang="en" aria-labelledby="english">
<h2 id="english">Privacy policy (English summary)</h2>
${PRIVACY_EN.map((p) => `<p>${esc(p)}</p>`).join('\n')}
</section>
</main>
</body>
</html>
`
writeFileSync('public/privacy.html', html)
console.log('public/privacy.html régénérée')

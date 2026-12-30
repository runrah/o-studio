// Bundles entry.js and puts it in app.src.html in place of /*BUNDLE*/. Writes
//   dist/index.html  the whole app in one file
//   dist/about/      the film on the About page
//   dist/lib/        the readers for PDF and TIFF, loaded only when such a file is opened
//   dist/site/       the website: the same app, with a web app manifest, icons, a link to the source and the licences
import { build } from 'esbuild'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { licencesPage } from './tools/licences_page.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))
// Where the website says its source code is. The licence (AGPL) asks for this link: a changed copy must point to its own source.
const SOURCE = process.env.SOURCE_URL || 'https://github.com/runrah/o-studio'
const SITE = 'https://o-studio.app/'

const out = await build({
  absWorkingDir: root,
  entryPoints: ['entry.js'],
  bundle: true,
  minify: true,
  write: false,
  metafile: true,
  platform: 'browser',
  define: { global: 'window' },
  alias: { fs: './emptyfs.js' },
  logLevel: 'warning',
})
const bundle = out.outputFiles[0].text.replaceAll('</script', '<\\/script')
const src = readFileSync(root + 'app.src.html', 'utf8')
const once = (text, from, to) => {
  if (text.split(from).length !== 2) throw new Error('app.src.html must contain this exactly once: ' + from)
  return text.replace(from, () => to)
}
const base = once(once(src, '/*BUNDLE*/', bundle), "const AB_BUILT=''", `const AB_BUILT='${new Date().toISOString().slice(0, 10)}'`) // the day, for "How to cite"
const attr = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// the links to the source and the licences, on the front page and on the About page. New tabs: a page inside another page may not go elsewhere itself
const links = licences => {
  const a = (to, t) => `<a href="${attr(to)}" target="_blank" rel="noopener" style="color:inherit">${t}</a>`
  return once(once(base, '<!--HOME-LINKS-->', `<p>Free and ${a(SOURCE, 'open source')} · ${a(licences, 'licences')}</p>`), '<!--ABOUT-LINKS-->', ` ${a(SOURCE, 'Source code')} · ${a(licences, 'All licences')}`)
}
const app = links(SITE + 'licences.html') // the single page has no licences.html beside it
mkdirSync(root + 'dist', { recursive: true })
writeFileSync(root + 'dist/index.html', app)
console.log('dist/index.html written')
cpSync(root + 'site/about', root + 'dist/about', { recursive: true }) // the film on the About page

// ---- lib/: pdf.js (the build for older browsers too) and UTIF, next to the page ----
rmSync(root + 'dist/lib', { recursive: true, force: true })
mkdirSync(root + 'dist/lib/wasm', { recursive: true })
const PDFJS = root + 'node_modules/pdfjs-dist/'
for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) cpSync(PDFJS + 'legacy/build/' + f, root + 'dist/lib/' + f)
for (const f of ['jbig2.wasm', 'openjpeg.wasm', 'qcms_bg.wasm']) cpSync(PDFJS + 'wasm/' + f, root + 'dist/lib/wasm/' + f)
cpSync(PDFJS + 'standard_fonts', root + 'dist/lib/fonts', { recursive: true })
const utif = await build({ absWorkingDir: root, stdin: { contents: "import U from 'utif2'; export default U", resolveDir: root }, bundle: true, minify: true, format: 'esm', platform: 'browser', metafile: true, outfile: 'dist/lib/utif.mjs', logLevel: 'warning' })

// ---- website ----
let page = once(links('licences.html'), '<title>O-Studio</title>', `<title>O-Studio</title>
<meta name="description" content="Free orienteering course setting and route choice analysis for Condes, OCAD and OpenOrienteering Mapper files. Runs in your browser.">
<meta name="theme-color" content="#0f3d33">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="O-Studio">
<meta property="og:title" content="O-Studio">
<meta property="og:description" content="Draw maps, set courses, compare routes. Free orienteering program that runs in your browser.">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${SITE}share.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The name O-Studio, with the O as a control ring and the S as a route">
<meta name="twitter:card" content="summary_large_image">`)
page = once(page, '<script type="application/json" id="claude-artifacts-manifest">{"permissions":["full-access"]}</script>\n', '')
rmSync(root + 'dist/site', { recursive: true, force: true })
cpSync(root + 'site', root + 'dist/site', { recursive: true })
cpSync(root + 'dist/lib', root + 'dist/site/lib', { recursive: true })
writeFileSync(root + 'dist/site/index.html', page)

// The licence of O-Studio and of every package that ended up in the bundle
const pkgs = new Set(['node_modules/pdfjs-dist'])
for (const f of [out, utif].flatMap(b => Object.values(b.metafile.outputs).flatMap(o => Object.keys(o.inputs)))) {
  const m = /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(f)
  if (m) pkgs.add(m[1])
}
const parts = [`O-Studio
Source code: ${SOURCE}
Licence: GNU Affero General Public License, version 3 or later (full text at the end).

Control descriptions follow the International Specification for Control Descriptions 2024,
(c) International Orienteering Federation, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Names are partly shortened.
https://orienteering.sport/iof/rules/control-descriptions/

The drawings of the symbols come from Purple Pen (https://purplepen.golde.org/), through the npm package
svg-control-descriptions, under this licence:

${readFileSync(root + 'third-party/purple-pen.md', 'utf8').trim()}

${readFileSync(root + 'third-party/mapper-symbols.md', 'utf8').trim()}

O-Studio contains the packages below.`]
for (const dir of [...pkgs].sort()) {
  const p = JSON.parse(readFileSync(root + dir + '/package.json', 'utf8'))
  const file = readdirSync(root + dir).find(n => /^licen[cs]e/i.test(n))
  const lic = typeof p.license === 'string' ? p.license : JSON.stringify(p.license || p.licenses || 'unknown')
  const text = lic.startsWith('AGPL') ? 'Full text at the end.' : file ? readFileSync(root + dir + '/' + file, 'utf8').trim() : '(no licence file in the package)'
  let more = ''
  if (p.name === 'pdfjs-dist') // the parts of pdf.js that come from others
    for (const [d, re] of [['wasm', /^LICENSE_(JBIG2|OPENJPEG|QCMS|PDFJS_JBIG2|PDFJS_OPENJPEG|PDFJS_QCMS)$/], ['standard_fonts', /^LICENSE/]])
      for (const n of readdirSync(PDFJS + d).filter(n => re.test(n))) more += `\n\n---- ${d}/${n} ----\n\n` + readFileSync(PDFJS + d + '/' + n, 'utf8').trim()
  parts.push(`${p.name} ${p.version}\nLicence: ${lic}\n\n${text}${more}`)
}
parts.push(readFileSync(root + 'LICENSE', 'utf8').trim())
writeFileSync(root + 'dist/site/licences.txt', parts.join('\n\n' + '='.repeat(80) + '\n\n') + '\n')
licencesPage(root + 'dist/site/licences.txt') // the short page people see
if (!existsSync(root + 'dist/site/manifest.webmanifest')) throw new Error('site/manifest.webmanifest is missing')
console.log(`dist/site written (${pkgs.size} packages in licences.txt and licences.html)`)

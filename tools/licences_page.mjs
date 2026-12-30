// Makes the short licences page (licences.html) out of the complete text (licences.txt) beside it: a line for each thing
// O-Studio uses, with its full licence folded away under it. Nothing is left out: a text that does not fit anywhere else
// gets a line of its own.
//   node tools/licences_page.mjs <licences.txt> [generator]
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// name: [what it does in O-Studio, who made it, licence]
const APP = {
  'ocad2geojson': ['Reads OCAD maps', 'Per Liedman', 'AGPL 3 or later'],
  'pdfjs-dist': ['Opens PDF files (pdf.js), with its fonts and picture readers', 'Mozilla and others', 'Apache 2.0 and others'],
  'utif2': ['Opens TIFF pictures', 'Photopea', 'MIT'],
  'polygon-clipping': ['Cuts and joins areas', 'Mike Fogel, Alexander Milevski', 'MIT'],
}
const GEN = {
  'Pyodide': ['Runs Python in the browser', 'The Pyodide contributors', 'MPL 2.0'],
  'CPython': ['The Python language', 'Python Software Foundation', 'PSF licence'],
  'ONNX Runtime Web': ['Runs trained models', 'Microsoft', 'MIT'],
  'laz-perf': ['Unpacks laser data', 'Hobu, Rapidlasso', 'Apache 2.0'],
  'numpy': ['Calculates with large tables (NumPy)', 'NumPy developers and others', 'BSD and others'],
  'scipy': ['Scientific calculations (SciPy)', 'SciPy developers', 'BSD'],
  'opencv_python': ['Works on pictures (OpenCV)', 'The OpenCV team, Olli-Pekka Heinisuo and others', 'Apache 2.0, MIT and others'],
  'scikit_image': ['Works on pictures', 'The scikit-image team and others', 'BSD and others'],
  'pillow': ['Reads and writes pictures', 'Secret Labs, Fredrik Lundh, Jeffrey A. Clark and others', 'MIT-CMU'],
  'lazy_loader': ['Loads parts of Python when needed', 'Scientific Python project', 'BSD'],
  'packaging': ['Compares version numbers', 'Donald Stufft and others', 'Apache 2.0 or BSD'],
  'networkx': ['Works on networks', 'NetworkX developers', 'BSD'],
}
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const linked = s => esc(s).replace(/https?:\/\/[^\s<>()]*[^\s<>().,;:'"]/g, u => u.includes('&') ? u : `<a href="${u}" target="_blank" rel="noopener">${u}</a>`)
const words = s => s.toLowerCase().replace(/\W+/g, ' ').trim()
const pre = s => `<pre>${linked(s.trim())}</pre>`
const row = (name, what, by, body) => `<details><summary><b>${esc(name)}</b><span>${esc(what)}</span><small>${esc(by)}</small></summary>\n${body}\n</details>\n`
const inner = (name, body) => `<details class="in"><summary>${esc(name)}</summary>${pre(body)}</details>\n`

const isNotice = l => /^\s*copyright (\(c\)|©|\d)/i.test(l)
const isTitle = l => /^\s*\(?(the )?mit license( \(mit\))?\)?\s*$/i.test(l)
/** The copyright lines of a plain MIT licence and the text below them; null when there is anything else in it. */
function mit(text, plain) {
  const l = text.split('\n'), notice = l.filter(isNotice).map(s => s.trim())
  const rest = l.filter(s => !isNotice(s) && !isTitle(s)).join('\n').trim()
  return notice.length && (!plain || words(rest) === words(plain)) ? { notice, rest } : null
}

function page(title, intro, body) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
:root{--bg:#f4f3ef;--ink:#1d1d1b;--mut:#6b6a65;--acc:#7a2a8c;--card:#fff;--line:#d9d7d0;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#171716;--ink:#ecebe6;--mut:#a5a39b;--acc:#e39be5;--card:#242422;--line:#3a3935}}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{max-width:680px;margin:0 auto;padding:20px 16px 48px}
h1{font-size:26px;line-height:1.2;margin:0 0 8px}h2{font-size:19px;line-height:1.25;margin:26px 0 8px}p{margin:0 0 10px}
a{color:var(--acc);overflow-wrap:anywhere}
details{background:var(--card);border:1px solid var(--line);border-radius:10px;margin:0 0 6px}
summary{cursor:pointer;padding:9px 12px;overflow-wrap:anywhere}summary b{margin-right:8px}summary small{display:block;color:var(--mut);font-size:14px}
details>:not(summary){margin:0 12px 10px}.in{border-radius:8px}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
ul{padding:0 0 0 18px;font-size:14px}
</style></head><body><main>
<h1>${title}</h1>
${intro}
${body}</main></body></html>
`
}

export function licencesPage(txt, generator) {
  const parts = readFileSync(txt, 'utf8').split('\n\n' + '='.repeat(80) + '\n\n').map(s => s.trim())
  const whole = '<p>Tap a line to read its full licence. Everything is also in <a href="licences.txt">one long text</a>.</p>'
  let html
  if (generator) {
    const at = parts[0].indexOf('\n\nPyodide:\n\n')
    if (at < 0) throw new Error('browser/licences.md of AutOmap no longer has a part "Pyodide:"')
    const groups = new Map(), version = {}
    const add = (k, name, text) => groups.set(k, [...(groups.get(k) || []), [name, text]])
    for (const p of [parts[0].slice(at + 2), ...parts.slice(1)]) {
      if (p.endsWith('Full text in browser/licences.md.')) continue // it is here already, under its own heading
      const cut = p.indexOf('\n'), head = p.slice(0, cut), text = p.slice(cut).trim(), m = /^(\S+) (\S+) \((?:licenses\/)?(.*)\)$/.exec(head)
      if (m) add(m[1], m[3], text), version[m[1]] = 'version ' + m[2]
      else add(head.replace(/:$/, ''), 'Licence', text)
    }
    const rows = [...groups].map(([k, t]) => {
      const [what, by, lic] = GEN[k] || ['', '', 'see the text']
      return row(k.replace('_', '-'), what, [by, lic, version[k]].filter(Boolean).join(' · '), t.length > 1 ? t.map(([n, x]) => inner(n, x)).join('') : pre(t[0][1]))
    })
    html = page('Licences of the map generator', `<p>This part of O-Studio makes maps from laser data. It contains <a href="https://github.com/runrah/automap" target="_blank" rel="noopener">AutOmap</a>, under the same licence as O-Studio, and the free software below.</p>\n<p><a href="../licences.html">Licences of the rest of O-Studio</a></p>\n${whole}`,
      rows.join('') + row('Versions and source code', '', 'Where each part comes from', pre(parts[0].slice(0, at))))
  } else {
    const [own, ...rest] = parts, agpl = rest.pop()
    const cut = own.indexOf('Purple Pen License'), cut2 = own.indexOf('# IOF map symbol sets'), end = own.lastIndexOf('O-Studio contains the packages below.')
    if (cut < 0 || cut2 < cut || end < cut2 || !agpl.startsWith('GNU AFFERO')) throw new Error('licences.txt is not put together as this page expects')
    const pk = rest.map(p => {
      const [, name, version, lic, text] = /^(\S+) (\S+)\nLicence: (.*)\n\n([^]*)$/.exec(p)
      return { name, version, lic, text }
    })
    const plain = mit(pk.find(p => p.name === 'base64-js').text).rest
    const big = [], small = []
    for (const p of pk) {
      const known = APP[p.name], m = mit(p.text, plain), none = p.text.startsWith('(no licence file')
      if (known) {
        const [first, ...more] = p.text.split(/\n\n(?=---- .* ----\n)/)
        const text = p.lic.startsWith('AGPL') ? '<p>The same licence as O-Studio: see the full text under O-Studio, at the top.</p>'
          : more.length ? inner('pdf.js', first) + more.map(s => { const c = s.indexOf('\n'); return inner(s.slice(5, c - 5), s.slice(c)) }).join('') : pre(p.text)
        big.push([Object.keys(APP).indexOf(p.name), row(p.name, known[0], known[1] + ' · ' + known[2] + ' · version ' + p.version, text)])
      } else small.push({ ...p, m, none })
    }
    const same = small.filter(p => p.m || (p.none && p.lic === 'MIT')), other = small.filter(p => !same.includes(p))
    const who = p => p.m ? p.m.notice.join('; ') : p.name === 'bezier-js' ? 'by Pomax' : 'no name given in the package'
    html = page('Licences', `<p>O-Studio is free and open source, under the GNU AGPL, version 3 or later. It is built with the free software below. Thanks to everyone who made it.</p>\n${whole}`,
      row('O-Studio', 'This app', 'GNU AGPL 3 or later', pre(own.slice(0, own.indexOf('\n\n'))) + pre(agpl)) +
      '<h2>Maps and symbols</h2>\n' +
      row('Control descriptions', 'The standard from 2024', 'International Orienteering Federation · CC BY 4.0', pre(own.slice(own.indexOf('\n\n'), own.indexOf('The drawings of the symbols')))) +
      row('Purple Pen', 'Drawings of the control descriptions', 'Peter Golde · BSD', '<p>Through the npm package svg-control-descriptions.</p>' + pre(own.slice(cut, cut2))) +
      row('OpenOrienteering Mapper', 'Map symbols', 'Thomas Schöps, Kai Pastor and others · GPL 3 or later', pre(own.slice(cut2, end))) +
      '<h2>Files and calculations</h2>\n' + big.sort((a, b) => a[0] - b[0]).map(b => b[1]).join('') +
      row(`${small.length} small packages`, 'Small helpers inside the parts above', 'Many people · MIT and BSD',
        `<p>These ${same.length} have the same licence, MIT:</p><ul>${same.map(p => `<li>${esc(p.name)} ${esc(p.version)}${/zlib/i.test(p.lic) ? ' (also Zlib)' : ''}: ${linked(who(p))}</li>`).join('')}</ul>` + inner('The MIT licence', plain) +
        (other.length ? '<p>These have their own text:</p>' + other.map(p => inner(`${p.name} ${p.version} (${p.lic})`, p.text)).join('') : '')) +
      '<h2>Maps from laser data</h2>\n<p>The part that makes maps from laser data has <a href="gen/licences.html">its own list</a>.</p>\n')
  }
  writeFileSync(txt.replace(/\.txt$/, '.html'), html)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) licencesPage(process.argv[2], process.argv[3] === 'generator')

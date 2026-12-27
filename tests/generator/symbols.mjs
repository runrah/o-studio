// Generated maps use the same ISOM 2017-2 symbols as New map. Run after `npm run build` and `npm run generator`:
//   node tests/generator/symbols.mjs <file.laz> [older generated map .ocd or .zip]
import { createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = fileURLToPath(new URL('../../dist/site', import.meta.url))
const [laz, older] = process.argv.slice(2)
if (!laz) { console.error('usage: node tests/generator/symbols.mjs <file.laz> [older generated map]'); process.exit(2) }
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json' }
const server = createServer((q, r) => {
  const p = join(root, decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html'))
  if (!existsSync(p)) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' })
  createReadStream(p).pipe(r)
}).listen(0)
let failed = false
const ok = (name, good, more = '') => { failed ||= !good; console.log(good ? 'ok  ' : 'FAIL', name, more) }
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 800 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route(/overpass/, r => r.abort())
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  // number, kind, name and colours of all symbols the open map has itself. An .ocd has no text symbols from the set, and one line more: the lower edge of paved areas
  const symbols = () => page.evaluate(() => window.__mt.MD.syms.filter(s => (!s.lib || s.own) && s.t !== 4 && s.key !== '501.502').map(s => `${s.key.replace(/^is\w+:/, '')} ${s.t} ${s.name}`).sort())
  await page.evaluate(() => window.__nw.open())
  await page.click('#nw_ok')
  await page.waitForFunction(() => window.__mt.MD?.iof)
  await page.waitForTimeout(1500)
  const fresh = await symbols()
  const colours = () => page.evaluate(() => [...new Set(window.__mt.MD.cols.map(c => String(c.rgb || c.c).replace(/\s/g, '')))].filter(c => c.startsWith('rgb')).sort())
  const inks = await colours()
  if (older) {
    await page.setInputFiles('input[type=file]', older)
    await page.waitForFunction(() => window.__mt.MD?.by['410.2']?.t === 2, null, { timeout: 30000 })
    await page.waitForTimeout(1500)
    await page.evaluate(() => { const n = (x, y) => ({ x, y }), l = (s, y) => ({ s, t: 2, p: [{ z: false, n: [n(0, y), n(900, y)] }] })
      window.__mt.setFW([l('410.2', 0), l('508.2', 100), l('105.100', 200), { s: '521.3', t: 1, x: 0, y: 300 }].map((o, i) => ({ ...o, id: i + 1 }))) })
  }
  await page.evaluate(() => window.__gen.open())
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#gnSide button:has-text("Choose files")')])
  await chooser.setFiles(laz)
  await page.waitForFunction(() => window.__gen.s.look && !window.__gen.s.busy, null, { timeout: 120000 })
  await page.click('#gnGo')
  await page.waitForFunction(() => !window.__gen.s.busy, null, { timeout: 600000 })
  const log = await page.evaluate(() => (window.__gen.s.log || []).join('\n'))
  ok('no symbol was missing', !/not in the symbol set/.test(log))
  await page.click('#gnSide button:has-text("Open the map")')
  await page.waitForFunction(() => window.__mt.MD?.kind === 'ocd' && window.__mt.MD.by['410.4']?.t === 2, null, { timeout: 30000 })
  await page.waitForTimeout(1500)
  const made = await symbols()
  ok('same symbols as New map', JSON.stringify(made) === JSON.stringify(fresh), `${made.length} and ${fresh.length}`)
  if (JSON.stringify(made) !== JSON.stringify(fresh)) console.log(made.filter(s => !fresh.includes(s)).slice(0, 12), fresh.filter(s => !made.includes(s)).slice(0, 12))
  const now = await colours()
  ok('same colours as New map', now.length > 5 && now.every(c => inks.includes(c)), now.filter(c => !inks.includes(c)).join(' ') || `${now.length}`)
  if (older) ok('fieldwork from an older map has the new numbers', await page.evaluate(() => window.__mt.FW.objs.map(o => o.s).join()) === '410.4,508.3,105,521.1', await page.evaluate(() => window.__mt.FW.objs.map(o => o.s).join()))
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT })
  ok('no errors on the page', !errors.length, errors.join(' | '))
} finally { await browser.close(); server.close() }
process.exit(failed ? 1 : 0)

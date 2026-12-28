// The trained models on the website: used normally, on a slow connection, and when the neural network cannot be loaded.
// Run after `npm run build` and `npm run generator`:   node tests/generator/net.mjs <file.laz>
import { createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = fileURLToPath(new URL('../../dist/site', import.meta.url))
const [laz] = process.argv.slice(2)
if (!laz) { console.error('usage: node tests/generator/net.mjs <file.laz>'); process.exit(2) }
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
const make = async (name, before, check) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 800 } }), errors = [], said = new Set()
  page.on('pageerror', e => errors.push(e.message))
  await page.route(/overpass/, r => r.abort())
  await before(page)
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  await page.evaluate(() => window.__nw.open())
  await page.click('#nw_g')
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#gnSide button:has-text("Choose files")')])
  await chooser.setFiles(laz)
  await page.waitForFunction(() => window.__gen.s.look && !window.__gen.s.busy, null, { timeout: 120000 })
  await page.click('#gnGo')
  while (await page.evaluate(() => !!window.__gen.s.busy)) { said.add(await page.evaluate(() => window.__gen.s.what)); await page.waitForTimeout(300) }
  const s = await page.evaluate(() => ({ err: window.__gen.s.err, n: window.__gen.s.res?.n, sec: window.__gen.s.res?.sec, log: window.__gen.s.log.join('\n'), side: document.querySelector('#gnSide').innerText }))
  ok(name + ': map made', !s.err && s.n > 0 && !errors.length, `${s.n} objects, ${s.sec} s ${s.err} ${errors.join(' | ')}`)
  check(s, said)
  await page.close()
}
const without = /neural network could not be used this time/
try {
  await Promise.all([
    make('normal', async () => {}, s => ok('normal: the network decides the land cover', /land cover from the neural network/.test(s.log) && !without.test(s.side))),
    make('no network', p => p.context().route(/network\.json/, r => r.abort()), s => ok('no network: the trees do it, and the window says so', /trained trees are used instead/.test(s.log) && without.test(s.side))),
    make('slow', p => p.context().route(/network\.json/, async r => { await new Promise(a => setTimeout(a, 20000)); await r.continue() }), (s, said) => ok('slow: says what it waits for, and still uses the network', said.has('Loading the neural network') && /land cover from the neural network/.test(s.log))),
  ])
} finally { await browser.close(); server.close() }
process.exit(failed ? 1 : 0)

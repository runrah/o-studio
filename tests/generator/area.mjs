// Generates a marked area on an open map and checks that only that area is added. Run after `npm run build` and `npm run generator`:
//   node tests/generator/area.mjs <map with a position> <file.laz that covers its middle> [phone]
import { createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = process.env.SITE || fileURLToPath(new URL('../../dist/site', import.meta.url))
const [map, laz, size] = process.argv.slice(2), phone = size === 'phone'
if (!map || !laz) { console.error('usage: node tests/generator/area.mjs <map> <file.laz> [phone]'); process.exit(2) }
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
  const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 800 }, hasTouch: phone, isMobile: phone })
  const errors = [], bar = () => page.textContent('#mbar')
  page.on('pageerror', e => errors.push(e.message))
  await page.route(/overpass/, r => r.abort())              // the test sends nothing to other servers
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  await page.setInputFiles('#file', map)
  await page.waitForFunction(() => window.__mt.MD, null, { timeout: 30000 })
  await page.waitForTimeout(1500)
  await page.evaluate(() => { document.querySelector('#modal').classList.remove('on'); window.__mt.setMode('m') })
  await page.waitForTimeout(400)
  // clipping against the box 0,0 - 1000,1000
  const clip = await page.evaluate(() => {
    const line = (t, z, ...P) => ({ s: '101', t, p: [{ z, n: P.map(([x, y]) => ({ x, y })) }] })
    const cut = o => window.__gen.clip(o, [0, 0, 1000, 1000]).map(q => q.p[0].n.map(v => Math.round(v.x) + ',' + Math.round(v.y)).join(' ')).join(' | ')
    return [cut(line(2, false, [-500, 200], [500, 200], [1500, 200], [1500, 800], [500, 800])), cut(line(2, true, [500, 500], [500, 1500], [700, 1500], [700, 500])),
      cut(line(3, true, [500, 500], [1500, 500], [1500, 1500], [500, 1500])), cut(line(2, false, [2000, 0], [2000, 10]))]
  })
  ok('a line that leaves and comes back', clip[0] === '0,200 500,200 1000,200 | 1000,800 500,800', clip[0])
  ok('a ring that starts inside', clip[1] === '700,1000 700,500 500,500 500,1000', clip[1])
  ok('an area', clip[2] === '500,500 1000,500 1000,1000 500,1000', clip[2])
  ok('something outside', clip[3] === '')
  // an emptied map, so that everything found is new
  await page.evaluate(() => { const m = window.__mt; m.sel = [...Array(m.MD.n).keys()].filter(i => m.MD.obj(i)).map(i => 'b' + i) })
  await page.keyboard.press('Delete')
  const before = await page.evaluate(() => JSON.stringify([window.__mt.FW.objs, window.__mt.FW.hid]))
  await page.evaluate(() => document.querySelector('#mGen').click())
  await page.waitForTimeout(300)
  const w = phone ? 390 : 800, h = phone ? 844 : 800
  const drag = async (x0, y0, x1, y1) => {
    if (phone) {
      const c = await page.context().newCDPSession(page), t = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
      await t('touchStart', x0, y0); await t('touchMove', (x0 + x1) / 2, (y0 + y1) / 2); await t('touchMove', x1, y1); await t('touchEnd')
    } else { await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2); await page.mouse.move(x1, y1); await page.mouse.up() }
    await page.waitForTimeout(200)
  }
  await drag(w / 2, h / 3, w / 2 + 3, h / 3 + 9)
  await drag(w / 2 - 50, h / 3 - 50, w / 2 + 70, h / 3 + 70)
  ok('asks for a laser file', (await bar()).includes('Choose a laser file'), await bar())
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#mbtn button:has-text("laser file")')])
  await chooser.setFiles(laz)
  await page.waitForSelector('#mbtn button:text-is("Generate")', { timeout: 30000 })
  const start = async () => { await page.click('#mbtn button:text-is("Generate")'); await page.waitForTimeout(1500) }
  await start()
  await page.click('#gnMiniX')
  await page.waitForFunction(() => !window.__gen.q.run, null, { timeout: 5000 })
  ok('Stop adds nothing and keeps the box', await page.evaluate(() => window.__mt.FW.objs.length === 0 && !!window.__gen.q.a))
  await page.evaluate(() => document.querySelector('#mGen').click())
  await page.waitForTimeout(300)
  await start()
  const box = await page.evaluate(() => window.__gen.q.run.a)
  await page.waitForFunction(() => !window.__gen.q.run, null, { timeout: 300000 })
  await page.waitForTimeout(500)      // the objects are read and added just after the run ends
  const got = await page.evaluate(() => window.__mt.FW.objs.map(o => window.__mt.flat(o).bb))
  ok('objects added', got.length > 0, got.length)
  ok('nothing outside the box', got.every(b => b[0] >= box[0] - 1 && b[1] >= box[1] - 1 && b[2] <= box[2] + 1 && b[3] <= box[3] + 1))
  await page.evaluate(() => window.__mt.undo())
  ok('one Undo takes it all away', await page.evaluate(() => JSON.stringify([window.__mt.FW.objs, window.__mt.FW.hid])) === before)
  ok('no errors on the page', !errors.length, errors.join(' | '))
} finally { await browser.close(); server.close() }
process.exit(failed ? 1 : 0)

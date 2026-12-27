// The places that ask for files link to Laz2omap (laser data) and MapMagic (all other data), in a new tab. Run after `npm run build` and `npm run generator`:
//   node tests/generator/links.mjs <map> [phone]
import { createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = process.env.SITE || fileURLToPath(new URL('../../dist/site', import.meta.url))
const [map, size] = process.argv.slice(2), phone = size === 'phone'
if (!map) { console.error('usage: node tests/generator/links.mjs <map> [phone]'); process.exit(2) }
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
  const w = phone ? 390 : 800, h = phone ? 844 : 800
  const drag = async (x0, y0, x1, y1) => {
    if (phone) {
      const c = await page.context().newCDPSession(page), t = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
      await t('touchStart', x0, y0); await t('touchMove', (x0 + x1) / 2, (y0 + y1) / 2); await t('touchMove', x1, y1); await t('touchEnd')
    } else { await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2); await page.mouse.move(x1, y1); await page.mouse.up() }
    await page.waitForTimeout(200)
  }
  const link = async (sel, at) => page.evaluate(([sel, at]) => [...document.querySelectorAll(sel)].some(a => a.href === at && a.target === '_blank' && a.rel === 'noopener' && a.offsetWidth > 0), [sel, at])
  const laz = 'https://github.com/laz2omap/laz2omap', mm = 'https://mapmagic.dk/', shot = async n => process.env.SHOTS && page.screenshot({ path: process.env.SHOTS + '/' + n + (phone ? '-phone' : '') + '.png' })
  await page.evaluate(() => document.querySelector('#mGen').click())
  await drag(w / 2 - 50, h / 2 - 50, w / 2 + 50, h / 2 + 50)
  await page.waitForTimeout(300)
  ok('marked area: Laz2omap', await link('#mbtn a', laz)); await shot('area')
  await page.click('#mbtn button:text-is("Cancel")')
  await page.evaluate(() => window.__gen.open()); await page.waitForSelector('#gnSide a', { timeout: 60000 })
  ok('Generate: both', await link('#gnSide a', laz) && await link('#gnSide a', mm)); await shot('generate')
  await page.click('#gnX')
  if (phone) await page.evaluate(() => { if (!document.querySelector('#sheet').classList.contains('open')) document.querySelector('#grab,#sheet header,#handle')?.click() })
  await page.evaluate(() => [...document.querySelectorAll('#tabs .chip')].find(b => b.textContent.startsWith('Background')).click())
  await page.waitForTimeout(400)
  ok('Background: MapMagic', await page.evaluate(mm => [...document.querySelectorAll('#list a')].some(a => a.href === mm && a.target === '_blank'), mm)); await shot('background')
  await page.click(phone ? '#rail button:has-text("Menu")' : '#mbar0, button:text-is("Help")')
  await page.waitForTimeout(200); if (phone) await page.click('button:has-text("Help"):visible')
  await page.click(':text("Where to find map data"):visible')
  ok('Help: both', await link('#mbox a', laz) && await link('#mbox a', mm)); await shot('help')
  await page.click('#dt_ok')
  ok('no errors on the page', !errors.length, errors.join(' | '))
} finally { await browser.close(); server.close() }
process.exit(failed ? 1 : 0)

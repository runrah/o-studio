// What is generated for a marked area is not the user's own drawing: no blue marking until it is corrected. Also saving, opening again
// and a newer generated map. Run after `npm run build` and `npm run generator`:
//   node tests/generator/own.mjs <generated map .zip> <file.laz>
import { createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = process.env.SITE || fileURLToPath(new URL('../../dist/site', import.meta.url))
const [map, laz] = process.argv.slice(2), phone = false
if (!map || !laz) { console.error('usage: node tests/generator/own.mjs <generated map .zip> <file.laz>'); process.exit(2) }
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
  const m = f => page.evaluate(f)
  const blue = () => m(() => document.querySelectorAll('#stage [stroke="#00a3ff"], #stage [fill="#00a3ff"]').length)
  const press = t => page.evaluate(t => [...document.querySelectorAll('#mbtn button')].find(b => b.textContent === t).click(), t)
  const layers = async () => { await page.click('#tabs .chip:has-text("Layers")'); return page.textContent('#list') }
  const generate = async first => {
    await m(() => { const m = window.__mt; m.sel = [...Array(m.MD.n).keys()].filter(i => m.MD.obj(i) && !m.FW.hid.some(h => h.i === i)).map(i => 'b' + i) })
    if (await m(() => window.__mt.sel.length)) await page.keyboard.press('Delete')
    await m(() => document.querySelector('#mGen').click())
    await drag(w / 2 - 60, h / 2 - 60, w / 2 + 60, h / 2 + 60)
    if (first) {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#mbtn button:has-text("laser file")')])
      await chooser.setFiles(laz)
    }
    await page.click('#mbtn button:text-is("Generate")', { timeout: 60000 })
    await page.waitForTimeout(500)
    await page.waitForFunction(() => !window.__gen.q.run, null, { timeout: 300000 })
    await page.waitForTimeout(300)
  }
  await generate(true)
  const n = await m(() => window.__mt.FW.objs.length)
  ok('objects added, none marked', n > 5 && await blue() === 0, n)
  let t = await layers()
  ok('counted as generated, not as new', t.includes('0 new · 0 corrected') && t.includes(n + ' generated'), t.slice(0, 160))
  ok('some have a certainty', await m(() => window.__mt.unc().length) > 0, await page.textContent('#tabs'))
  // correct one, delete one, draw one
  const id = await m(() => window.__mt.FW.objs.find(o => o.t === 2).id)
  await page.evaluate(id => { window.__mt.sel = ['f' + id] }, id)
  ok('says that it is generated', /generated/.test(await bar()), await bar())
  await press('Direction')
  await m(() => { window.__mt.sel = [] })
  ok('a corrected object is marked', await blue() > 0, await blue())
  t = await layers(); ok('and counted', t.includes('0 new · 1 corrected'), t.slice(0, 60))
  await m(() => window.__mt.undo()); await page.waitForTimeout(100)
  ok('Undo takes the marking away', await blue() === 0)
  await page.evaluate(id => { window.__mt.sel = ['f' + id] }, id); await press('Direction')
  const gone = await m(() => window.__mt.FW.objs.filter(o => o.g).pop().id)
  await page.evaluate(id => { window.__mt.sel = ['f' + id] }, gone); await page.keyboard.press('Delete')
  await m(() => { window.__mt.sel = ['f' + window.__mt.FW.objs.find(o => o.g && o.t === 2).id] }); await press('Copy')
  t = await layers()
  ok('new, corrected, deleted', /1 new · 1 corrected/.test(t), t.slice(0, 70))
  // hidden layers
  await page.click('#list label:has-text("Fieldwork") input')
  ok('hiding fieldwork leaves the generated ones', await m(() => [...document.querySelectorAll('#mapwrap svg [g]')].some(e => getComputedStyle(e).display !== 'none') && [...document.querySelectorAll('#mapwrap svg [f]')].every(e => getComputedStyle(e).display === 'none')))
  await page.click('#list label:has-text("Fieldwork") input')
  // open again on this device, then as a saved file
  const bytes = await m(() => { const b = window.__mt.out(); let s = ''; for (let i = 0; i < b.length; i += 30000) s += String.fromCharCode.apply(null, b.subarray(i, i + 30000)); return btoa(s) })
  const kinds = () => m(() => { const L = window.__mt.FW.objs; return [L.filter(o => o.g).length, L.filter(o => o.g === 0).length, L.filter(o => o.g === undefined).length].join() })
  const was = await kinds(), ext = await m(() => window.__mt.kindOf())
  ok('one corrected and one drawn', was === [n - 2, 1, 1].join(), was)
  await m(() => window.__mt.flush())
  const load = async f => { await page.setInputFiles('#file', f); await page.waitForTimeout(3000); await m(() => { document.querySelector('#modal').classList.remove('on'); window.__mt.setMode('m') }); await page.waitForTimeout(300) }
  const orig = map
  await load(orig)
  ok('the same after opening again', await kinds() === was, await kinds())
  const file = { name: 'saved elsewhere.' + ext, mimeType: 'application/octet-stream', buffer: Buffer.from(bytes, 'base64') }
  await load(file)
  ok('in the saved file only the own ones are fieldwork', await kinds() === '0,0,2' && await m(() => window.__mt.FW.hid.every(h => h.own)), await kinds() + ' of ' + await m(() => window.__mt.MD.n))
  // a newer generated map takes the place of what was generated; the own ones come along
  await load(orig)
  await page.click('#tabs .chip:has-text("Layers")')
  const [c2] = await Promise.all([page.waitForEvent('filechooser'), page.click('#list button:has-text("Open a newer map")')])
  await c2.setFiles(map); await page.waitForTimeout(3000)
  ok('a newer map replaces the generated ones', await kinds() === '0,1,1', await kinds())
  // marked as own by an earlier RouteLab
  await m(() => { const M = window.__mt; M.setFW(M.FW.objs.map(({ g, ...o }) => o)); M.setMode('m'); M.sel = M.FW.objs.map(o => 'f' + o.id) })
  await layers(); await page.click('#list button:has-text("generated, not mine")')
  ok('the marking can be taken off', await blue() === 0 && await kinds() === '2,0,0', await kinds())
  ok('no errors on the page', !errors.length, errors.join(' | '))
} finally { await browser.close(); server.close() }
process.exit(failed ? 1 : 0)

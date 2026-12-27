// Writes AutOmap's symbol sets from the ISOM 2017-2 set of RouteLab, as "New map" and "Save .ocd" make them.
// Run after `npm run build`, whenever the set in app.src.html changes: node tools/make_automap_symbols.mjs
import { writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const at = p => fileURLToPath(new URL('../' + p, import.meta.url))
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] })
try {
  const page = await browser.newPage()
  await page.goto(pathToFileURL(at('dist/index.html')).href)
  for (const scale of ['10000', '15000']) {
    await page.evaluate(() => window.__nw.open())
    await page.click('#nw [data-k="isom"]')
    await page.selectOption('#nw_s', scale)
    await page.click('#nw_ok')
    await page.waitForFunction(s => window.__mt.MD?.iof?.spec === 'isom' && window.__nw.scale() === +s, scale)
    const bytes = await page.evaluate(async () => [...(await window.__nw.ocd()).b])
    writeFileSync(at(`automap/automap/data/isom2017-2_${scale}.ocd`), Buffer.from(bytes))
    console.log('1:' + scale, bytes.length, 'bytes')
  }
} finally { await browser.close() }

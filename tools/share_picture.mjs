// Makes site/share.png, the picture that Messenger, Facebook and others show beside a link to the website. They take no SVG.
// The name is taken from the top of the start page, so make the picture again if that changes.
// Usage: node tools/share_picture.mjs   (needs playwright-core, a Chromium and the Inter font; CHROME= says where Chromium is)
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const { chromium } = createRequire(import.meta.url)('playwright-core')
const root = fileURLToPath(new URL('..', import.meta.url))
const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] })
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
await p.goto('file://' + root + 'dist/index.html')
const scene = await p.evaluate(() => { const s = document.querySelector('#hdA [data-i=scene]'); s.removeAttribute('transform'); return s.outerHTML })
await p.setContent(`<body style="margin:0;background:#0f3d33"><svg width="1200" height="630" style="display:block"><g transform="translate(600 278) scale(1.06)">${scene}</g>
<text x="600" y="468" text-anchor="middle" font-family="Inter" font-size="44" fill="#cfe5da">Draw maps, set courses, compare routes</text></svg>`)
await p.screenshot({ path: root + 'site/share.png' })
await b.close()
console.log('site/share.png written')

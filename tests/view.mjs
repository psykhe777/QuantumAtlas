import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--disable-lcd-text', '--font-render-hinting=none'],
})
const page = await b.newPage({
  viewport: { width: +process.argv[3] || 1440, height: +process.argv[4] || 930 },
})
page.on('pageerror', console.error)
await page.goto(pathToFileURL(resolve('QuantumAtlas.html')).href + '#' + (process.argv[2] || 5))
if (process.argv[5]) await page.click('[data-v="' + process.argv[5] + '"]')
await page.waitForTimeout(500)
await page.screenshot({ path: 'test-out/preview.png' })
await b.close()

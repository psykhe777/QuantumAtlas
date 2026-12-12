import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-lcd-text', '--font-render-hinting=none'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 930 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.stack))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
await page.goto(process.env.ATLAS_URL || pathToFileURL(resolve('QuantumAtlas.html')).href)
await page.waitForTimeout(350)
const ids = await page.locator('nav button').evaluateAll((el) => el.map((e) => e.dataset.id))
for (const id of ids) {
  await page.click('[data-id="' + id + '"]')
  await page.waitForTimeout(220)
  await page.waitForSelector('#busy', { state: 'hidden' })
  const values = await page.locator('#values').innerText()
  assert.ok(values && !/NaN|Infinity/.test(values))
  console.log('PASS', id)
  await page.screenshot({ path: 'screenshots/lab-' + id + '.png' })
  await page.click('#step')
  for (const v of await page.locator('[data-v]').all()) {
    await v.click()
    await page.waitForTimeout(90)
  }
  await page.click('.tabs button:nth-child(2)')
  assert.equal(await page.locator('.katex-error').count(), 0)
  assert.ok((await page.locator('.katex-display').count()) >= 3)
  await page.click('.tabs button:nth-child(3)')
  assert.ok((await page.locator('pre').first().textContent()).length > 40)
}
console.log(errors)
await browser.close()
assert.equal(errors.length, 0)

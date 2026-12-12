import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { writeFileSync, readFileSync } from 'node:fs'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--disable-lcd-text', '--font-render-hinting=none'],
})
const page = await b.newPage({ viewport: { width: 1366, height: 850 }, acceptDownloads: true })
const errors = [],
  lines = []
const ok = (msg) => {
  console.log(msg)
  lines.push('- ' + msg)
}
const click = (sel) => page.click(sel)
const wait = (ms = 120) => page.waitForTimeout(ms)
const nav = (id) => click('[data-id="' + id + '"]')
const slide = async (sel, v) => {
  await page.locator(sel).evaluate((el, v) => {
    el.value = String(v)
    el.dispatchEvent(new Event('input'))
  }, v)
  await wait()
}
const select = (k, v) => page.selectOption('[data-k="' + k + '"]', String(v))
const shot = async (name) => {
  await wait(250)
  await page.screenshot({ path: 'screenshots/' + name + '.png' })
}
const download = async (sel) => {
  const [d] = await Promise.all([page.waitForEvent('download'), click(sel)])
  const data = readFileSync(await d.path())
  assert(data.length > 120)
  return data
}
page.on('pageerror', (e) => errors.push(e.stack))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
await page.goto(process.env.ATLAS_URL || pathToFileURL(resolve('QuantumAtlas.html')).href)
await wait(300)
assert.equal(await page.locator('h1').innerText(), '氢原子电子云')
await click('[data-v="1"]')
await shot('isosurface')
await click('[data-v="2"]')
await slide('[data-k="cut"]', 0)
await shot('section')
await click('[data-v="0"]')
const drag = async (fx, fy, tx, ty) => {
  const { x, y, width: w, height: h } = await page.locator('#field').boundingBox()
  await page.mouse.move(x + w * fx, y + h * fy)
  await page.mouse.down()
  await page.mouse.move(x + w * tx, y + h * ty, { steps: 10 })
  await page.mouse.up()
}
await drag(0.5, 0.5, 0.68, 0.72)
await page.mouse.wheel(0, -180)
await wait()
const view = JSON.parse((await download('#save')).toString())
assert.notEqual(view.yaw, 0.6)
assert(view.zoom > 1)
await click('#fit')
await click('#expand')
await page.keyboard.press('Escape')
ok('三维等值面、截面、拖动旋转、滚轮缩放与视角存档')
await nav(1)
await select('N', 1)
await slide('#seek', 201)
await page.waitForSelector('#busy', { state: 'hidden' })
assert.equal(await page.inputValue('#seek'), '201')
assert((await page.textContent('#values')).includes('0.1563'))
await click('[data-v="1"]')
await slide('#seek', 20)
await click('#step')
await wait()
assert.equal(await page.inputValue('#seek'), '21')
ok('256² 网格后台计算、回拖、远场切换与单步')
await nav(2)
await click('#reset')
await click('#play')
await wait(420)
await click('#play')
assert(+(await page.inputValue('#seek')) > 1)
await click('.tabs button:nth-child(2)')
await page.fill('[data-math="V"]', '3.7')
assert.equal(await page.inputValue('[data-k="V"]'), '3.7')
await page.locator('article').scrollIntoViewIfNeeded()
await shot('formula')
await click('#export')
const csv = (await download('#data')).toString()
assert.equal(csv.split('\r\n').length, 1025)
for (const id of ['#snap', '#plot']) {
  await click('#export')
  const png = await download(id)
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
}
ok('播放、暂停、复位、数学变量回写、1024 行数据与两种 PNG 导出')
await nav(3)
await select('kind', 3)
await wait()
const text = await page.innerText('#values')
await drag(0.17, 0.83, 0.78, 0.84)
await wait()
assert.notEqual(await page.innerText('#values'), text)
ok('鼠标绘制势场后能级发生变化')
await nav(11)
await click('#clear')
await page.locator('#gates button').first().dragTo(page.locator('#wires button').first())
await wait()
assert.equal(await page.locator('#wires .target').count(), 1)
const json = await download('#save')
await click('#clear')
await page.setInputFiles('#file', { name: 'atlas.json', mimeType: 'application/json', buffer: json })
await page.waitForSelector('#wires .target')
assert.equal(await page.locator('#wires .target').count(), 1)
await select('preset', 3)
await wait()
assert.equal(await page.locator('#wires .target').count(), 12)
await click('#reset')
await click('#step')
await wait()
assert.equal(await page.inputValue('#seek'), '1')
ok('量子门原生拖放、清空、JSON 重新加载、Grover 电路与逐列执行')
for (const width of [1024, 390]) {
  await page.setViewportSize({ width, height: 844 })
  for (const id of [5, 9, 11, 1, 2, 3, 4, 6, 7, 8, 10]) {
    if (width < 980) await click('#menu')
    await nav(id)
    await wait()
    if (id === 5 && width < 980) await shot('mobile')
    assert(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      'overflow at ' + width + ' lab ' + id,
    )
  }
  ok(width + ' px 宽度下 11 项实验无页面横向溢出')
}
console.log(errors)
assert.deepEqual(errors, [])
ok('交互过程没有 JavaScript 异常或控制台错误')
writeFileSync(
  'docs/BROWSER.md',
  '# 浏览器核验\n\n' +
    (await b.version()) +
    ' · Playwright / Chrome · Windows。命令 `npm run ui`。\n\n' +
    lines.join('\n') +
    '\n',
)
await b.close()

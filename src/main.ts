import { core } from './theory'
import { requestSlit } from './propagate'
import { prepare, snapshot, switchPreset } from './editor'
import katex from 'katex'
import { labs, initial } from './labs'
import { icon } from './icons'
import { Params, Lab, Result, chart, fmt, Scene } from './lab'
import { arr, clamp } from './engine'
declare const SOURCES: Record<string, string>
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T
const all = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(sel))
const btn = (id: string, name: string, glyph: string, hide = true) =>
  '<button id="' +
  id +
  '" title="' +
  name +
  '" aria-label="' +
  name +
  '">' +
  icon(glyph) +
  (hide ? '' : '<span>' + name + '</span>') +
  '</button>'
const titles: Record<number, string> = { 1: '波动力学', 5: '原子与测量', 7: '量子信息', 11: '量子算法' }
const pad = (n: number) => String(n).padStart(2, '0')
document.body.innerHTML = `<aside><div class="brand"><svg width="36" height="36" viewBox="-20 -20 40 40" fill="none" stroke="currentColor" stroke-width="1.9"><ellipse rx="17" ry="8" transform="rotate(-42)"/><ellipse rx="17" ry="8" transform="rotate(42)"/><circle r="3" fill="currentColor"/><path d="M8 9l8 8"/></svg>Quantum <b>Atlas</b></div><nav>${labs.map((l, i) => (titles[l.id] || !i ? '<h5>' + (titles[l.id] || '波动力学') + '</h5>' : '') + '<button data-id="' + l.id + '">' + icon(l.id) + l.title + '<small>' + pad(l.id) + '</small></button>').join('')}</nav>
 <button id="help">${icon('book')}使用指南 <small>?</small></button><footer><i></i> 本地计算 <small>v1.0.0</small></footer></aside>
 <main><header>${btn('menu', '实验目录', 'menu')}<div id="heading"></div><div class="tools">${btn('save', '保存', 'save', false)}${btn('load', '加载', 'folder', false)}<input hidden type="file" accept=".json" id="file"><button id="export">${icon('down')}导出${icon('arrow')}</button><div id="exports" hidden><button id="data">实验数据 · CSV</button><button id="snap">实验截图 · PNG</button><button id="plot">图表 · PNG</button></div></div></header>
 <div class="layout"><section class="stage"><div class="viewport"><div class="bar"><div id="views"></div>${btn('fit', '恢复视角', 'focus')}${btn('expand', '放大或还原', 'expand')}</div>
 <div id="extension"></div><div id="busy" hidden>正在求解二维波函数…</div><canvas id="field"></canvas><div id="values"></div>
 <div class="player">${btn('play', '播放 / 暂停', 'play')}${btn('step', '单步', 'next')}${btn('reset', '复位实验', 'reset')}<input id="seek" type="range" min="0" max="600" aria-label="时间轴"><output id="time"></output><select id="speed" aria-label="播放速率"><option>0.25×</option><option>0.5×</option><option selected>1×</option><option>2×</option><option>4×</option></select></div></div>
 <article><div class="tabs"><button>直观观察</button><button>公式与推导</button><button>算法与源码</button></div><div id="note"></div><div id="learn"></div></article></section>
 <section class="side"><div class="params"><h3>${icon('sliders')}实验参数<button id="defaults">恢复默认</button></h3><div id="controls"></div><div id="actions"></div></div>
 <div class="mini"><h3>${icon('graph')}<span id="caption"></span></h3><canvas id="graph"></canvas></div></section></div></main>
 <dialog><button id="close">×</button><h2>Quantum Atlas</h2><p>从左侧选择实验。先调整参数，再用底部播放、单步或拖动时间轴。空格键暂停，方向键微调，Esc 退出大图。复位将时钟归零，恢复默认会重建参数。</p><p>三维图可拖动旋转、滚轮缩放。部分实验的时间轴表示视角、测量次数或电路步骤。保存 / 加载使用本地 JSON 文件。导出菜单提供原始采样、主视图和副图。</p><p>默认使用原子单位 ħ = mₑ = a₀ = 1，能量 Eₕ ≈ 27.2114 eV，时间 t₀ ≈ 24.19 as，长度 a₀ ≈ 52.92 pm。角度输入为度。各实验的边界、模型限制与误差见下方教材。</p><p>双击离线文件即可使用。全部计算在此设备完成。</p></dialog><div id="toast" hidden></div>`
let lab: Lab,
  p: Params,
  f = 0,
  end = 600,
  seed = 1,
  custom: number[],
  yaw = 0,
  pitch = 0,
  zoom = 1,
  playing = false,
  tab = 0,
  result: Result,
  dirty = true
const field = $<HTMLCanvasElement>('#field'),
  graph = $<HTMLCanvasElement>('#graph'),
  seek = $<HTMLInputElement>('#seek')
function fit() {
  yaw = 0.6
  pitch = 0.29
  zoom = 1
  dirty = true
}
function run(v: boolean) {
  playing = v
  carry = 0
  $('#play').innerHTML = icon(v ? 'pause' : 'play')
}
function setup(id: number, obj?: any) {
  lab = labs.find((l) => l.id === id) ?? labs[0]
  run(false)
  fit()
  tab = 0
  p = { view: 0 }
  lab.controls.forEach(([k, , v]) => (p[k] = v))
  end = lab.end ?? 600
  f = lab.start ?? 0
  seed = 1
  custom = arr(256, (i) => ((i - 128) / 128) ** 2)
  if (obj) {
    if (
      obj.app !== 'Atlas1' ||
      id !== lab.id ||
      !Array.isArray(obj.custom) ||
      obj.custom.length !== 256 ||
      !obj.custom.every((v: any) => Number.isFinite(v) && v >= 0 && v <= 1)
    )
      throw Error()
    for (const k of Object.keys(p)) {
      if (!Number.isFinite(obj.p[k])) throw Error()
      p[k] = obj.p[k]
    }
    for (const [k, , , lo, hi, step] of lab.controls) {
      if (Array.isArray(lo)) {
        if (!Number.isInteger(p[k]) || !lo[p[k]]) throw Error()
      } else if (
        p[k] < lo ||
        p[k] > hi! ||
        Math.abs((p[k] - lo) / step! - Math.round((p[k] - lo) / step!)) > 1e-5
      )
        throw Error()
    }
    if (
      ![obj.f, obj.seed, obj.yaw, obj.pitch, obj.zoom].every(Number.isFinite) ||
      !Number.isInteger(p.view) ||
      !lab.views[p.view]
    )
      throw Error()
    custom = obj.custom
    f = clamp(Math.round(obj.f), 0, end)
    seed = obj.seed >>> 0
    yaw = obj.yaw
    pitch = obj.pitch
    zoom = clamp(obj.zoom, 0.35, 4)
  }
  lab.adjust?.(p)
  document.body.classList.remove('open')
  all('nav button').forEach((b) => b.classList.toggle('on', +b.dataset.id! === lab.id))
  $('#heading').innerHTML = '<h1>' + lab.title + '</h1><span>' + lab.en + '</span>'
  $('#fit').hidden = !lab.three
  field.className = lab.three ? 'rotate' : ''
  $('#views').innerHTML = lab.views
    .map((v, i) => '<button data-v="' + i + '">' + v + '</button>')
    .join('')
  all('[data-v]').forEach(
    (b) =>
      (b.onclick = () => {
        p.view = +b.dataset.v!
        controls()
        dirty = true
      }),
  )
  seek.max = String(end)
  $('#extension').replaceChildren()
  if (lab.id === 11) prepare(p, obj?.steps, () => move(end))
  controls()
  lesson()
  dirty = true
  window.scrollTo(0, 0)
}
function controls() {
  all('[data-v]').forEach((b) => b.classList.toggle('on', p.view === +b.dataset.v!))
  $('#controls').innerHTML = lab.controls
    .map(([k, name, , a, b, d]) =>
      Array.isArray(a)
        ? `<label>${name}<select data-k="${k}">${a.map((v, i) => '<option value="' + i + '">' + v + '</option>').join('')}</select></label>`
        : `<label>${name}<output data-o="${k}"></output><input aria-label="${name}" type="range" min="${a}" max="${b}" step="${d}" data-k="${k}"></label>`,
    )
    .join('')
  $('#actions').innerHTML = lab.action ? '<button id="measure">' + lab.action + '</button>' : ''
  if (lab.action)
    $('#measure').onclick = () => {
      seed = (Math.random() * 4294967296) >>> 0
      run(false)
      if (lab.id !== 7) f = end
      dirty = true
    }
  const inputs = all('[data-k]') as HTMLInputElement[]
  inputs.forEach(
    (el) =>
      (el.oninput = () => {
        p[el.dataset.k!] = +el.value
        lab.adjust?.(p)
        if (el.dataset.k === 'preset') switchPreset(p)
        sync()
        dirty = true
      }),
  )
  sync()
}
function track(el: HTMLInputElement) {
  el.style.setProperty(
    '--fill',
    (100 * (+el.value - Number(el.min))) / (Number(el.max) - Number(el.min) || 1) + '%',
  )
}
function sync() {
  lab.controls.forEach(([k, , , a, , , u]) => {
    const el = $<HTMLInputElement>('[data-k="' + k + '"]')
    if (lab.id === 5) {
      if (k === 'l') el.max = String(p.n - 1)
      if (k === 'm') {
        el.max = String(p.l)
        el.min = String(-p.l)
      }
    }
    const disabled = lab.id === 3 && k === 'V' && p.kind === 0
    el.disabled = disabled
    el.parentElement!.classList.toggle('dim', disabled)
    el.value = String(p[k])
    if (!Array.isArray(a)) {
      track(el)
      $('[data-o="' + k + '"]').textContent = fmt(p[k], 5) + (u ? ' ' + u : '')
    }
  })
  if (tab === 1)
    all('[data-math]').forEach((box) => {
      const el = box as HTMLInputElement
      const other = $<HTMLInputElement>('[data-k="' + el.dataset.math + '"]')
      el.disabled = other.disabled
      el.min = other.min
      el.max = other.max
      if (el !== document.activeElement || el.valueAsNumber !== p[el.dataset.math!])
        el.value = String(p[el.dataset.math!])
    })
}
const math = (v: string) =>
  katex.renderToString(v, { throwOnError: false, displayMode: true, strict: false })
function formulaInputs() {
  const live = $('#live')
  if (!live) return
  live.innerHTML = lab.controls
    .filter((v) => !Array.isArray(v[3]))
    .map(
      ([k, name, , a, b, d]) =>
        '<label>' +
        name +
        '<input type="number" min="' +
        a +
        '" max="' +
        b +
        '" step="' +
        d +
        '" data-math="' +
        k +
        '"></label>',
    )
    .join('')
  all('[data-math]').forEach(
    (box) =>
      (box.oninput = () => {
        const n = box as HTMLInputElement
        if (n.value === '' || !n.checkValidity()) return
        const target = $<HTMLInputElement>('[data-k="' + n.dataset.math + '"]')
        target.value = n.value
        target.dispatchEvent(new Event('input'))
      }),
  )
  all('[data-math]').forEach((el) => (el.onblur = () => sync()))
}
function lesson() {
  all('.tabs button').forEach((b, i) => b.classList.toggle('on', i === tab))
  $('#learn').innerHTML =
    tab === 0
      ? '<p>' + lab.observe + '</p>' + math(lab.formula)
      : tab === 1
        ? math(lab.formula) +
          '<div id="live"></div><p>' +
          lab.derive +
          '</p><p>可直接修改上方数值，或拖动对应滑块。采用原子单位，ħ = 1。</p>'
        : '<p>' +
          lab.method +
          '</p>' +
          lab.source
            .map((name) => '<details><summary>' + name + '.ts</summary><pre></pre></details>')
            .join('')
  if (tab === 1) {
    $('#learn').insertAdjacentHTML(
      'beforeend',
      core[lab.id]
        .map(
          ([title, eq, desc]) =>
            '<section class="topic"><h4>' + title + '</h4>' + math(eq) + '<p>' + desc + '</p></section>',
        )
        .join(''),
    )
    formulaInputs()
  }
  if (tab === 2) all('pre').forEach((el, i) => (el.textContent = SOURCES[lab.source[i]]))
  sync()
}
function ctx(el: HTMLCanvasElement) {
  const w = el.clientWidth,
    h = el.clientHeight,
    r = Math.min(devicePixelRatio, 2),
    c = el.getContext('2d')!
  if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) {
    el.width = Math.round(w * r)
    el.height = Math.round(h * r)
  }
  c.setTransform(r, 0, 0, r, 0, 0)
  c.fillStyle = '#0b121e'
  c.fillRect(0, 0, w, h)
  return { c, w, h }
}
let waiting = false
function paint() {
  const values = lab.id === 1 && p.view !== 1 ? requestSlit(p, f, () => (dirty = true)) : undefined
  waiting = values === null
  $('#busy').hidden = !waiting
  $<HTMLButtonElement>('#export').disabled = waiting
  if (values === null) {
    dirty = false
    return
  }
  const s: Scene = { slit: values, ...ctx(field), p, f, custom, yaw, pitch, zoom, seed }
  s.c.save()
  result = lab.draw(s)
  s.c.restore()
  const { metrics, time, graph: g, note } = result
  $('#values').innerHTML = metrics
    .map(([k, v]) => '<div>' + k + '<strong>' + v + '</strong></div>')
    .join('')
  $('#time').textContent = time
  $('#note').textContent = note || ''
  $('#note').hidden = !note
  seek.value = String(f)
  track(seek)
  $('.mini').hidden = !g
  $('#plot').hidden = !g
  if (g) {
    $('#caption').textContent = g.label
    const { c, w, h } = ctx(graph)
    chart(c, w, h, g, 0, true)
  }
  dirty = false
}
let last = 0,
  carry = 0
function frame(now: number) {
  if (playing && !waiting && now - last >= 30) {
    carry +=
      Math.min(100, now - last) *
      (lab.id === 11 ? 0.002 : 0.04) *
      parseFloat($<HTMLSelectElement>('#speed').value)
    f = Math.min(end, f + Math.floor(carry))
    carry %= 1
    last = now
    dirty = true
    if (f === end) run(false)
  }
  if (!playing || waiting) last = now
  if (dirty) paint()
  requestAnimationFrame(frame)
}
new ResizeObserver(() => (dirty = true)).observe(field)
function move(n: number) {
  run(false)
  f = clamp(n, 0, end)
  dirty = true
}
seek.oninput = () => move(+seek.value)
$('#play').onclick = () => {
  if (f === end) f = 0
  run(!playing)
  dirty = true
}
$('#step').onclick = () => move(f === end ? 0 : f + 1)
$('#reset').onclick = () => {
  move(0)
  fit()
  seed = 1
}
$('#defaults').onclick = () => setup(lab.id)
$('#fit').onclick = fit
$('#menu').onclick = () => document.body.classList.toggle('open')
$('#expand').onclick = () => {
  document.body.classList.toggle('big')
  dirty = true
}
$('#help').onclick = () => $<HTMLDialogElement>('dialog').showModal()
$('#close').onclick = () => $<HTMLDialogElement>('dialog').close()
all('nav button').forEach((b) => (b.onclick = () => setup(+b.dataset.id!)))
all('.tabs button').forEach(
  (b, i) =>
    (b.onclick = () => {
      tab = i
      lesson()
    }),
)
document.onkeydown = (e) => {
  if (e.key === 'Escape') document.body.classList.remove('open', 'big')
  if ((e.target as HTMLElement).matches('input,select,button') || $('dialog').hasAttribute('open'))
    return
  if (e.key === ' ') {
    e.preventDefault()
    $('#play').click()
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') move(f + (e.key === 'ArrowLeft' ? -1 : 1))
}
let drag: number[] | null = null
function pointer(e: PointerEvent) {
  const x = e.offsetX,
    y = e.offsetY,
    w = field.clientWidth,
    h = field.clientHeight
  if (lab.three && drag) {
    yaw += (x - drag[0]) * 0.01
    pitch += (y - drag[1]) * 0.01
    dirty = true
  }
  if (lab.id === 3 && p.kind === 3) {
    const top = p.view === 2 ? 51 : h * 0.65 + 51
    const val = (Y: number) => clamp((h - 42 - Y) / (h - 42 - top), 0, 1),
      idx = (X: number) => clamp(Math.round(((X - 54) * 255) / (w - 85)), 0, 255)
    if (!drag && y < top - 8) return
    const a = idx(drag?.[0] ?? x),
      b = idx(x),
      u = val(drag?.[1] ?? y),
      v = val(y)
    for (let j = Math.min(a, b); j <= Math.max(a, b); j++)
      custom[j] = a === b ? v : u + ((v - u) * (j - a)) / (b - a)
    dirty = true
  }
  drag = [x, y]
}
field.onpointerdown = (e) => {
  field.setPointerCapture(e.pointerId)
  pointer(e)
}
field.onpointermove = (e) => {
  if (drag) pointer(e)
}
field.onlostpointercapture = () => (drag = null)
field.onwheel = (e) => {
  if (lab.three) {
    e.preventDefault()
    zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), 0.35, 4)
    dirty = true
  }
}
function download(blob: Blob, ext: string) {
  const a = document.createElement('a')
  a.download = 'Atlas-' + lab.id + '-' + f + ext
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
$('#save').onclick = () =>
  download(
    new Blob([
      JSON.stringify({
        app: 'Atlas1',
        steps: lab.id === 11 ? snapshot() : undefined,
        id: lab.id,
        p,
        custom,
        f,
        seed,
        yaw,
        pitch,
        zoom,
      }),
    ]),
    '.json',
  )
$('#load').onclick = () => $('#file').click()
$<HTMLInputElement>('#file').onchange = async function () {
  const el = $<HTMLInputElement>('#file'),
    file = el.files?.[0]
  if (!file) return
  const id = lab.id,
    backup = {
      app: 'Atlas1',
      p,
      custom,
      f,
      seed,
      yaw,
      pitch,
      zoom,
      steps: lab.id === 11 ? snapshot() : undefined,
    }
  try {
    const obj = JSON.parse(await file.text())
    setup(obj.id, obj)
  } catch {
    setup(id, backup)
    alert('无法读取实验参数，请使用 Quantum Atlas 导出的 JSON。')
  }
  el.value = ''
}
$('#export').onclick = () => ($('#exports').hidden = !$('#exports').hidden)
document.addEventListener('click', (e) => {
  if (!(e.target as HTMLElement).closest('#export')) $('#exports').hidden = true
})
$('#data').onclick = () =>
  download(
    new Blob([
      '\ufeff' +
        (typeof result.rows === 'function' ? result.rows() : result.rows)
          .map((r) => r.join(','))
          .join('\r\n'),
    ]),
    '.csv',
  )
$('#plot').onclick = () => {
  const out = document.createElement('canvas'),
    c = out.getContext('2d')!,
    g = result.graph!
  out.width = 1040
  out.height = 562
  c.fillStyle = '#0b121e'
  c.fillRect(0, 0, out.width, out.height)
  c.fillStyle = 'white'
  c.font = '19px sans-serif'
  c.fillText(lab.title + '  ·  ' + g.label, 32, 37)
  chart(c, out.width, 500, g, 56)
  out.toBlob((b) => download(b!, '-plot.png'))
}
$('#snap').onclick = () => {
  const out = document.createElement('canvas'),
    c = out.getContext('2d')!
  out.width = field.width
  out.height = field.height + 100
  c.fillStyle = '#0b121e'
  c.fillRect(0, 0, out.width, out.height)
  c.drawImage(field, 0, 50)
  c.fillStyle = 'white'
  c.font = '16px sans-serif'
  c.fillText('Quantum Atlas   /   ' + lab.title + '   ·   ' + result.time, 20, 32)
  c.fillText(result.metrics.map((m) => m.join(' ')).join('    '), 20, out.height - 20, out.width - 40)
  out.toBlob((b) => download(b!, '.png'))
}
setup(Number(location.hash.slice(1)) || initial)
requestAnimationFrame(frame)

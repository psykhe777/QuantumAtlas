import { Params, Lab, chart, label, dot, aqua, gold, blue, fmt, stroke, phase } from './lab'
import {
  vec,
  PI,
  arr,
  cos,
  sin,
  abs,
  exp,
  fft,
  normalize,
  density,
  sum,
  random,
  min,
  max,
  Vec,
  atan2,
} from './engine'
function rotate(v: Vec, z: Vec) {
  for (let k = 0; k < v.r.length; k++) {
    const x = v.r[k]
    v.r[k] = x * z.r[k] - v.i[k] * z.i[k]
    v.i[k] = x * z.i[k] + v.i[k] * z.r[k]
  }
}
export function slitSolver(p: Params) {
  const n = p.N ? 256 : 128,
    dx = 40 / n,
    dt = p.dt * p.m,
    lambda = p.wave,
    v = vec(n * n),
    U = vec(n * n),
    K = vec(n * n)
  const mask = new Float64Array(n * n),
    wall = new Uint8Array(n * n)
  const q = (i: number) => ((i < n / 2 ? i : i - n) * 2 * PI) / 40
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        x = (i + 0.5) * dx - 20,
        y = (j + 0.5) * dx - 20,
        a = (2 * PI * x) / lambda,
        g = exp(-((x + 11) ** 2 / 16 + (y * y) / 100))
      v.r[k] = g * cos(a)
      v.i[k] = g * sin(a)
      const block = abs(x + 4) < 0.38 && abs(abs(y) - p.d / 2) > p.a / 2
      wall[k] = +block
      const angle = block ? (-dt * 12) / p.m : 0,
        b = (-dt * (q(i) ** 2 + q(j) ** 2)) / (2 * p.m)
      U.r[k] = cos(angle)
      U.i[k] = sin(angle)
      K.r[k] = cos(b)
      K.i[k] = sin(b)
      mask[k] = exp((-dt * 4 * max(0, (max(abs(x), abs(y)) - 16) / 4) ** 2) / p.m)
    }
  normalize(v)
  const initial = { r: v.r.slice(), i: v.i.slice() }
  let count = 0,
    lost = 0
  const transform = (inv: boolean) => {
    for (let j = 0; j < n; j++) fft(v, inv, n, j * n)
    for (let j = 0; j < n; j++) fft(v, inv, n, j, n)
  }
  return (frame: number) => {
    const target = Math.round((frame * lambda * 0.024) / (2 * PI * p.dt))
    if (count > target) {
      count = 0
      v.r.set(initial.r)
      v.i.set(initial.i)
      lost = 0
    }
    while (count < target) {
      rotate(v, U)
      transform(false)
      rotate(v, K)
      transform(true)
      rotate(v, U)
      for (let j = 0; j < n * n; j++)
        if (mask[j] < 1) {
          lost += (1 - mask[j] ** 2) * (v.r[j] ** 2 + v.i[j] ** 2)
          v.r[j] *= mask[j]
          v.i[j] *= mask[j]
        }
      count++
    }
    return { v, n, dx, t: dt * count, lost, wall }
  }
}
export function far(y: number, p: Params) {
  const r = Math.sqrt(y * y + p.L * p.L),
    u = (PI * y) / (p.wave * r),
    s = u ? sin(p.a * u) / (p.a * u) : 1
  return (s * s * (1 + (1 - p.path) * cos(2 * p.d * u)) * p.L) / r ** 2
}

let heat: HTMLCanvasElement
export const slits: Lab = {
  id: 1,
  title: '双缝干涉',
  en: 'Double Slit',
  views: ['二维传播', '远场计数', '相位场'],
  start: 530,
  controls: [
    ['wave', '波长 λ', 2, 1.6, 3.5, 0.1],
    ['m', '粒子质量 m', 1, 0.5, 2, 0.1],
    ['d', '双缝间距 d', 5, 3.5, 9, 0.25],
    ['a', '单缝宽度 a', 1.75, 1, 3, 0.25],
    ['L', '屏距 L', 10, 5, 17, 0.5],
    ['path', '路径标记强度 D', 0, 0, 1, 0.05],
    ['rate', '计数 / 帧', 1, ['1', '8', '32']],
    ['N', '二维网格', 0, ['128²', '256²']],
    ['dt', '步长 Δt / m', 0.04, 0.02, 0.06, 0.01],
  ],
  draw({ p, c, w, h, f, seed, slit }) {
    if (p.view === 1) {
      const x = arr(201, (j) => (j - 100) * 0.2),
        P = x.map((y) => far(y, p)),
        total = sum(P),
        counts = x.map(() => 0),
        rand = random(seed),
        shots = [1, 8, 32][p.rate] * f
      const events = []
      for (let j = 0; j < shots; j++) {
        let q = rand() * total,
          k = 0
        while (k < 200 && q > P[k]) q -= P[k++]
        counts[k]++
        events.push([x[k], h * (0.64 + 0.3 * rand())])
      }
      const b = chart(c, w, h * 0.58, {
        x,
        lines: [
          [P.map((v) => (shots * v) / total), aqua, '理论计数'],
          [counts, blue, '随机样本'],
        ],
        label: 'y / a₀',
      })
      for (const [x, y] of events) dot(c, b.X(x), y, 1.15, '#7cead9ac')
      label(c, '探测屏  ·  单次事件', b.L, h * 0.605, blue)
      return {
        time: shots + ' 次',
        metrics: [
          ['事件数', String(shots)],
          ['路径重叠', fmt(1 - p.path)],
          ['中央计数', String(counts[100])],
          ['λL / d', fmt((p.wave * p.L) / p.d)],
        ],
        graph: { x, lines: [[P.map((v) => v / total), aqua, 'P', true]], label: '远场条件概率 · y' },
        rows: [['y', 'probability', 'hits'], ...x.map((y, j) => [y, P[j] / total, counts[j]])],
        note: '远场近似与路径退相干模型。纵向散点仅用于分开事件。改变 D 使干涉交叉项乘 1−D。',
      }
    }
    const { v, n, dx, t, lost, wall } = slit!,
      P = density(v),
      peak = max(...P),
      index = Math.floor((16 + p.L) / dx)
    heat ??= document.createElement('canvas')
    if (heat.width !== n) heat.width = heat.height = n
    const u = heat.getContext('2d')!,
      img = u.createImageData(n, n)
    for (let j = 0; j < P.length; j++) {
      const a = (P[j] / peak) ** 0.36,
        rgb = p.view === 2 ? phase(atan2(v.i[j], v.r[j])) : [60 + 180 * a, 220, 255 - 70 * a]
      for (let d = 0; d < 3; d++)
        img.data[4 * j + d] = wall[j] ? [242, 182, 102][d] : [11, 18, 30][d] + a * rgb[d]
      img.data[4 * j + 3] = 255
    }
    u.putImageData(img, 0, 0)
    const size = min(w - 24, h - 44),
      X = (w - size) / 2,
      Y = 29
    c.drawImage(heat, X, Y, size, size)
    const det = X + ((index + 0.5) * size) / n
    stroke(c, det, Y, det, Y + size, gold, 1, [4, 4])
    label(c, '屏', det, 16, gold, 12, 'center')
    label(c, p.view === 2 ? 'arg ψ' : '|ψ|²  ·  相对强度', X, 16, aqua)
    for (const q of [-15, -10, -5, 0, 5, 10, 15]) {
      const u = ((q + 20) * size) / 40
      stroke(c, X + u, Y + size - 6, X + u, Y + size, blue)
      label(c, String(q), X + u, Y + size + 8, undefined, 10, 'center')
      if (X > 32) label(c, String(-q), X - 5, Y + u, undefined, 10, 'right')
    }
    if (X > 45) {
      label(c, 'x / a₀', X + size + 3, Y + size)
      label(c, 'y', X - 12, Y)
    }
    const y = arr(n, (j) => (j + 0.5) * dx - 20),
      D = y.map((_, j) => P[index + (n - 1 - j) * n] / dx ** 2)
    return {
      time: fmt(t, 2) + ' t₀',
      metrics: [
        ['内部概率', fmt(sum(P), 6)],
        ['已吸收', fmt(lost, 6)],
        ['合计', fmt(sum(P) + lost, 7)],
        ['网格 Δx', fmt(dx, 4)],
      ],
      graph: { x: y, lines: [[D, aqua, 'ρ', true]], label: '瞬时屏上密度 · y' },
      rows: () => [
        ['x', 'y', 'Re', 'Im', 'density'],
        ...P.map((v0, j) => [y[j % n], -y[Math.floor(j / n)], v.r[j] / dx, v.i[j] / dx, v0 / (dx * dx)]),
      ],
      note: '二维相干波包，金线为取样屏。D 只作用于远场计数。密度按本帧峰值的 0.36 次幂映射。',
    }
  },
  observe:
    '在二维传播中看两束衍射波相遇，再切到远场计数并复位播放。调整路径标记强度，观察哪些条纹消失。两种视图使用不同模型。',
  formula: String.raw`I(\theta)\propto\operatorname{sinc}^2(\pi a u)[1+(1-D)\cos(2\pi d u)],\quad u=\sin\theta/\lambda`,
  derive:
    '每条均匀缝的远场振幅是孔径的傅里叶变换。两条路径的相位差为 2πdu。对路径标签取迹，交叉项乘标签态的实重叠 1−D。按 dθ/dy 投影到屏幕后归一化抽样。远场条件 L 远大于 (d+a)²/λ，否则只作示意预测。',
  method:
    '二维独立求解：周期 FFT，半势能、全动能、半势能 Strang 分裂，时间二阶。盒宽 40，墙中心 −4、宽 0.76、高 24/m，固定 λ，质量变化按比例缩放物理时间，等帧表示相同的自由传播距离。源中心 −11，x 标准差 2。外围 4 单位加指数吸收并逐格累计损失。粗网格会改变有效缝宽，吸收不完全可回绕。屏上密度不等于累积到达概率。远场可设每帧 1、8 或 32 次独立抽样。',
  source: ['slits', 'engine', 'propagate', 'solver.worker'],
}

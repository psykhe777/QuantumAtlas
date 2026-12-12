import { PI, max, arr, sqrt, cos, sin, exp, density, fft, gaussian, sum, normalize } from './engine'
import { Lab, fmt, chart, aqua, gold, blue, violet, label, stroke, dot } from './lab'

export function hermite(n: number, x: number) {
  let a = 1,
    b = 2 * x
  for (let j = 1; j < n; j++) [a, b] = [b, 2 * x * b - 2 * j * a]
  return n === 0 ? a : b
}
export function moments(x: number[], P: number[]) {
  const mean = sum(P.map((v, j) => v * x[j]))
  const variance = sum(P.map((v, j) => v * (x[j] - mean) ** 2))
  return { mean, variance, sd: sqrt(variance) }
}
export const oscillator: Lab = {
  id: 4,
  title: '量子谐振子',
  en: 'Harmonic Oscillator',
  views: ['相干态', '本征态', 'Hermite'],
  controls: [
    ['n', '激发量子数 n', 3, 0, 8, 1],
    ['omega', '角频率 ω', 1, 0.5, 2, 0.05],
    ['A', '经典振幅 A', 3, 0, 5, 0.1],
  ],
  draw({ c, p, w, h, f }) {
    const { omega: o, n, A } = p,
      t = ((f / 600) * 4 * PI) / o,
      X = A * cos(o * t),
      K = -o * A * sin(o * t),
      x = arr(601, (j) => (j - 300) / 25),
      H = x.map((z) => hermite(n, z * sqrt(o)))
    const co = p.view === 0,
      E = co ? o / 2 + (o * o * A * A) / 2 : o * (n + 0.5),
      V = x.map((z) => (o * z) ** 2 / 2)
    const F = x.map((z, j) => exp((-o * (z - (co ? X : 0)) ** 2) / 2) * (co ? 1 : H[j])),
      N = sqrt(sum(F.map((v) => v * v)) / 25)
    const P = F.map((a) => (a / N) ** 2),
      R = F.map((a, i) => (a / N) * cos(co ? K * (x[i] - X / 2) - (o * t) / 2 : -E * t))
    const hi = max(E * 1.35, 6 * o, 0.63 * (o * A) ** 2)
    const g = chart(c, w, h * 0.55, {
      x,
      lines: [
        [V, gold, 'V(x)'],
        [x.map(() => E), aqua, '⟨H⟩'],
      ],
      label: 'x / a₀',
      hi,
    })
    for (let j = 0; j < hi / o - 0.5; j++)
      stroke(c, g.L, g.Y(o * (j + 0.5)), g.R, g.Y(o * (j + 0.5)), blue + '65', 1, [4, 6])
    const y = g.Y((o * X) ** 2 / 2)
    dot(c, g.X(X), y, 6, gold)
    label(c, '经典', g.X(X) + 10, y - 10, gold)
    chart(
      c,
      w,
      h * 0.45,
      {
        x,
        lines:
          p.view === 2
            ? [[H, blue, 'Hₙ(√ω x)']]
            : [
                [P, aqua, '|ψ|²', true],
                [R, blue, 'Re ψ'],
              ],
        label: 'x / a₀',
      },
      h * 0.55,
    )
    const u = arr(201, (j) => (4 * PI * j) / 200)
    return {
      metrics: [
        ['零点能', fmt(o / 2)],
        ['⟨H⟩', fmt(E)],
        ['⟨x⟩', fmt(co ? X : 0)],
        ['经典 x', fmt(X)],
      ],
      time: fmt(t, 2) + ' t₀',
      rows: [['x', 'V', 'Re', 'density', 'Hn'], ...x.map((z, i) => [z, V[i], R[i], P[i], H[i]])],
      graph: {
        x: u,
        lines: [
          [u.map((v) => A * cos(v)), gold, '经典'],
          [u.map((v) => (co ? A * cos(v) : 0)), aqua, '量子'],
        ],
        label: '⟨x⟩ 与经典位置 · ωt',
      },
      note: '金色点为振幅 A 的经典粒子。相干态的中心与它重合。本征态和 Hermite 视图使用 n，虚线间距为 ω。',
    }
  },
  observe:
    '切换本征态并令 n = 0。即使能量最低，分布也有宽度。切回相干态，概率峰来回移动而宽度保持不变。',
  formula: String.raw`E_n=(n+\tfrac12)\omega,\quad u_n\propto e^{-\xi^2/2}H_n(\xi),\quad \xi=\sqrt\omega x`,
  derive:
    '提取高斯因子后得到 H″−2ξH′+2nH=0。级数必须截断才能归一化，故 n 为非负整数。将基态位移并赋予线性相位得到相干态，其均值按经典运动，方差为 1/(2ω)。',
  method:
    'm=1。H₀=1，H₁=2ξ，递推 Hₙ₊₁=2ξHₙ−2nHₙ₋₁。解析时间相位，区间 ±12、间距 0.04 数值归一化。高阶多项式会放大尾部舍入误差。',
  source: ['gauss'],
}
export function uncertaintyState(kind: number, s: number, k: number, b: number, t: number) {
  const n = 1024,
    dx = 64 / n,
    dp = (2 * PI) / 64,
    x = arr(n, (j) => (j - n / 2) * dx),
    q = arr(n, (j) => (j - n / 2) * dp)
  const v = gaussian(x, 0, s, k, b)
  if (kind === 1)
    x.forEach((z, j) => {
      const g = cos(z * 1.6)
      v.r[j] *= g
      v.i[j] *= g
    })
  if (kind === 2)
    x.forEach((z, j) => {
      v.r[j] *= z
      v.i[j] *= z
    })
  normalize(v)
  fft(v)
  const Q = arr(n, (j) => {
    const i = (j + n / 2) % n,
      a = (-(q[j] ** 2) * t) / 2,
      r = v.r[i],
      u = v.i[i]
    v.r[i] = r * cos(a) - u * sin(a)
    v.i[i] = r * sin(a) + u * cos(a)
    return (r * r + u * u) / n
  })
  fft(v, true)
  const P = density(v)
  return { x, q, P, Q, dx, dp, X: moments(x, P), K: moments(q, Q) }
}
export const uncertainty: Lab = {
  id: 6,
  title: '不确定性原理',
  en: 'Position & Momentum',
  views: ['高斯态', '双动量峰', '奇宇称态'],
  controls: [
    ['s', '初始宽度 σ', 1, 0.4, 2.5, 0.05],
    ['k', '平均动量 p₀', 0.8, -2, 2, 0.1],
    ['b', '二次相位 β', 0, -0.4, 0.4, 0.01],
  ],
  draw({ c, p, w, h, f }) {
    const t = f / 300,
      { x, q, P, Q, dx, dp, X, K } = uncertaintyState(p.view, p.s, p.k, p.b, t)
    for (const [a, g, color, title, l] of [
      [x, P, aqua, '位置概率密度', dx],
      [q, Q, blue, '动量概率密度', dp],
    ] as const) {
      const start = a === x ? 192 : 352,
        stop = a.length - start
      chart(
        c,
        w,
        h * 0.5,
        {
          x: a.slice(start, stop),
          lines: [[g.slice(start, stop).map((z) => z / l), color, title, true]],
          label: a === x ? 'x / a₀' : 'p / (ħ/a₀)',
        },
        a === x ? 0 : h * 0.5,
      )
    }
    const b = arr(101, (i) => (i - 50) / 100)
    return {
      metrics: [
        ['⟨x⟩', fmt(X.mean)],
        ['⟨p⟩', fmt(K.mean)],
        ['Δx · Δp', fmt(X.sd * K.sd, 6)],
        ['下界 ħ/2', '0.5'],
      ],
      time: fmt(t) + ' t₀',
      note:
        'Var(x) = ' +
        fmt(X.variance, 6) +
        '　Var(p) = ' +
        fmt(K.variance, 6) +
        '　Δx = ' +
        fmt(X.sd, 5) +
        '　Δp = ' +
        fmt(K.sd, 5),
      rows: [['x', 'rho_x', 'p', 'rho_p'], ...x.map((z, j) => [z, P[j] / dx, q[j], Q[j] / dp])],
      graph: {
        x: b,
        lines: [[b.map((v) => sqrt(0.25 + 4 * p.s ** 4 * v ** 2)), violet, 'Δx Δp']],
        label: '初态高斯乘积 · β',
      },
    }
  },
  observe:
    '在 t = 0、β = 0 时改变高斯宽度，乘积保持在 1/2。给波包加二次相位，或切换到奇宇称态，再观察两幅图。',
  formula: String.raw`\Delta x\Delta p\ge\tfrac12|\langle[x,p]\rangle|=\tfrac12`,
  derive:
    '对 (x−⟨x⟩)ψ 与 (p−⟨p⟩)ψ 使用柯西不等式，取内积虚部得到对易子。无啁啾的最小高斯满足两向量相差纯虚倍数。加入 βx² 后初始动量方差为 1/(4σ²)+4β²σ²。',
  method:
    '周期区间 [−32,32)，N=1024，FFT 取居中频率，动量系数除以 √N。自由粒子乘 exp(−ip²t/2) 后逆变换。图中仅展示中心区，矩用全网格计算，接近边界时周期回绕会污染普通位置方差。双峰态乘 cos(1.6x)，奇态乘 x（相对载波）。',
  source: ['gauss', 'engine'],
}

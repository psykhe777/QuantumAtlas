import {
  PI,
  max,
  min,
  arr,
  sqrt,
  cos,
  sin,
  atan2,
  exp,
  abs,
  density,
  energy,
  crank,
  eigen,
  hamiltonian,
  gaussian,
  sum,
  transmission,
} from './engine'
import { Lab, Scene, fmt, pct, chart, aqua, gold, blue, label, stroke, Line, ribbon } from './lab'

export function makeTunnel(p: Scene['p']) {
  const n = 512 << p.grid,
    dx = 80 / n,
    x = arr(n, (j) => (j - (n - 1) / 2) * dx),
    dt = p.dt
  const V = x.map((z) => p.V * max(0, min(1, (p.a / 2 - abs(z)) / dx + 0.5)))
  const H = hamiltonian(V, dx, p.mass),
    step = crank(H, dt)
  const init = () => gaussian(x, -13, p.sigma, p.k)
  let state = init(),
    count = 0
  return (f: number) => {
    const target = Math.round((((28 * p.mass) / p.k) * f) / 600 / dt)
    if (target < count) {
      count = 0
      state = init()
    }
    while (count < target) {
      step(state)
      count++
    }
    const { r, i } = state,
      P = density(state).map((x) => x / dx),
      j = x.map((_, k) => (k === n - 1 ? 0 : (r[k] * i[k + 1] - i[k] * r[k + 1]) / (p.mass * dx ** 2)))
    return { x, P, j, r, i, V, t: dt * count, E: energy(state, H), dx }
  }
}
let prev = '',
  tunnel: ReturnType<typeof makeTunnel>
export const barrier: Lab = {
  id: 2,
  title: '量子隧穿',
  en: 'Quantum Tunneling',
  views: ['概率密度', '复波函数', '概率流'],
  start: 245,
  controls: [
    ['V', '势垒高度 V₀', 2.5, 0, 6, 0.1, 'Eₕ'],
    ['a', '势垒宽度 a', 1, 0.2, 4, 0.1, 'a₀'],
    ['k', '初始动量 p₀', 2, 1, 3, 0.05],
    ['sigma', '波包宽度 σ', 2, 1.5, 3, 0.1],
    ['mass', '粒子质量 m', 1, 0.5, 2, 0.1, 'mₑ'],
    ['grid', '空间网格 N', 1, ['512', '1024', '2048']],
    ['dt', '时间步长 Δt', 0.01, 0.005, 0.04, 0.005],
  ],
  draw(s) {
    const { p, f, c, w, h } = s,
      key = JSON.stringify({ ...p, view: 0 })
    if (key !== prev) {
      prev = key
      tunnel = makeTunnel({ ...p })
    }
    const { x, P, j, r, i, V, t, E, dx } = tunnel(f),
      R = Array.from(r, (v) => v / sqrt(dx)),
      I = Array.from(i, (v) => v / sqrt(dx))
    let L = 0,
      T = 0,
      B = 0
    x.forEach((z, k) => {
      if (z < -p.a / 2) L += P[k] * dx
      else if (z > p.a / 2) T += P[k] * dx
      else B += P[k] * dx
    })
    const E0 = p.k ** 2 / (2 * p.mass),
      mono = transmission(E0, p.V, p.a, p.mass)
    let avg = 0,
      weight = 0
    for (let q = -120; q <= 120; q++) {
      const z = q / 24,
        g = exp((-z * z) / 2),
        k = p.k + z / (2 * p.sigma)
      if (k > 0) {
        avg += g * transmission((k * k) / (2 * p.mass), p.V, p.a, p.mass)
        weight += g
      }
    }
    const lines: Line[] =
      p.view === 0
        ? [[P, aqua, '概率密度 |ψ|²', true]]
        : p.view === 1
          ? [
              [R, aqua, 'Re ψ'],
              [I, blue, 'Im ψ'],
            ]
          : [[j, aqua, '概率流 j', true]]
    const b = chart(c, w, h * 0.74, {
      x,
      lines,
      label: 'x / a₀',
      hi: p.view === 0 ? max(0.25, max(...P) * 1.1) : undefined,
    })
    const left = b.X(-p.a / 2),
      right = b.X(p.a / 2)
    if (p.V > 0) {
      c.fillStyle = gold + '2a'
      c.fillRect(left, b.T, right - left, b.B - b.T)
      stroke(c, left, b.T, left, b.B, gold)
      stroke(c, right, b.T, right, b.B, gold)
      label(c, 'V₀ = ' + fmt(p.V), b.X(0), b.T - 14, gold, 12, 'center')
    }
    chart(
      c,
      w,
      h * 0.26,
      { x, lines: [[p.view === 2 ? P : j, blue, p.view === 2 ? '|ψ|²' : 'j(x)']], label: '' },
      h * 0.74,
      true,
    )
    label(c, p.view === 2 ? '|ψ|²' : 'j(x)', 54, h * 0.74 + 2, blue)
    return {
      time: fmt(t) + ' t₀',
      metrics: [
        [f === 600 ? '反射 R ≈' : '左区 Pᴸ', pct(L)],
        ['垒内 Pᴮ', pct(B)],
        [f === 600 ? '透射 T ≈' : '右区 Pᴿ', pct(T)],
        ['总概率', fmt(T + B + L, 8)],
      ],
      note:
        '⟨H⟩ = ' +
        fmt(E, 4) +
        ' Eₕ　平面波 T = ' +
        pct(mono) +
        '　动量谱平均 T ≈ ' +
        pct(avg / weight) +
        '。散射分离后，左、右区概率分别近似 R、T。',
      graph: {
        x: arr(181, (j) => j / 30),
        lines: [[arr(181, (j) => transmission(j / 30, p.V, p.a, p.mass)), gold, 'T(E)', true]],
        label: '透射系数 T(E) · Eₕ',
      },
      rows: [
        ['x', 'V', 'Re', 'Im', 'density', 'current'],
        ...x.map((z, k) => [z, V[k], R[k], I[k], P[k], j[k]]),
      ],
    }
  },
  observe:
    '先将时间拖到起点，再按播放。调宽势垒，比较右侧出射波与下方的定态透射曲线。令 V₀ = 0 可观察自由波包展宽。左区在入射阶段包含尚未到达的波。',
  formula: String.raw`T^{-1}=1+\frac{V_0^2\sinh^2(a\sqrt{2m(V_0-E)})}{4E(V_0-E)}\quad(E<V_0)`,
  derive:
    '在三个区域分别写出平面波或指数解，令两界面的 ψ 和导数连续，取透射与入射流之比。高于势垒时将双曲正弦换成正弦并取能差绝对值。高斯包 Δp = 1/(2σ)，应对 T 按正动量概率加权。j = Im(ψ*∂ₓψ)/m。',
  method:
    '二阶中心差分与 Crank–Nicolson。解 (I+iHΔt/2)ψ′=(I−iHΔt/2)ψ。网格中心按势垒覆盖比例加权，流取右侧半格。封闭硬墙在 ±40 附近，波尾反射和离散色散会影响估计。光滑解全局误差 O(Δt²+Δx²)，跳变附近须加密核查。单步为一个显示帧，内部取最近的整数步。',
  source: ['engine', 'waves'],
}
let cache = '',
  modes: ReturnType<typeof eigen>
export const well: Lab = {
  id: 3,
  title: '量子势阱',
  en: 'Potential Wells',
  views: ['波函数', '概率密度', '能级'],
  controls: [
    ['kind', '势场 V(x)', 0, ['无限深势阱', '有限深势阱', '双势阱', '手绘势场']],
    ['n', '主态序号 n', 2, 1, 6, 1],
    ['mix', '下一能级占比', 0.28, 0, 1, 0.01],
    ['phase', '相对相位 φ', 30, -180, 180, 5, '°'],
    ['V', '势场高度', 3, 0.1, 8, 0.1],
    ['grid', '内部节点 N', 1, ['128', '256', '512']],
  ],
  draw(s) {
    const { p, f, w, h, c, custom } = s,
      n = 128 << p.grid,
      dx = 12 / (n + 1),
      x = arr(n, (j) => (j + 1) * dx - 6)
    const V = x.map(
      (z, j) =>
        p.V *
        [
          0,
          abs(z) > 3 ? 1 : 0,
          ((z / 2.7) ** 2 - 1) ** 2 * 0.32,
          custom[Math.round((j * 255) / (n - 1))],
        ][p.kind],
    )
    const key = JSON.stringify(V)
    if (key !== cache) {
      modes = eigen(hamiltonian(V, dx), 8)
      cache = key
    }
    const a = modes[p.n - 1],
      b = modes[p.n],
      t = f * 0.06
    const component = (fn: (x: number) => number) =>
      a.q.map(
        (v, k) =>
          (sqrt(1 - p.mix) * v * fn(-a.E * t) +
            sqrt(p.mix) * b.q[k] * fn((p.phase * PI) / 180 - b.E * t)) /
          sqrt(dx),
      )
    const R = component(cos),
      I = component(sin),
      P = R.map((z, i) => z * z + I[i] ** 2),
      A = I.map((z, i) => atan2(z, R[i]))
    const range = p.kind === 3 ? p.V : max(modes[7].E * 1.12, p.V),
      levels: Line[] = [[V, gold, p.kind === 0 ? 'V(x) · 硬墙边界' : 'V(x)', true]]
    if (p.view === 2) {
      const q = chart(c, w, h, { x, lines: levels, label: 'x / a₀', hi: range })
      modes.forEach(({ E, q: v }, j) => {
        if (E > range) return
        stroke(c, q.L, q.Y(E), q.R, q.Y(E), j === p.n - 1 ? aqua : blue, 1, [4, 4])
        c.beginPath()
        v.forEach((val, k) =>
          c.lineTo(q.X(x[k]), q.Y(min(range, max(0, E + (range * 0.09 * val) / sqrt(dx))))),
        )
        c.strokeStyle = j === p.n - 1 ? aqua : blue
        c.stroke()
      })
    } else {
      chart(c, w, h * 0.6, {
        x,
        lines:
          p.view === 1
            ? [[P, aqua, '|ψ|²', true]]
            : [
                [R, aqua, 'Re ψ'],
                [I, blue, 'Im ψ'],
              ],
        label: 'x / a₀',
      })
      ribbon(s, A, h * 0.61)
      chart(
        c,
        w,
        h * 0.35,
        { x, lines: levels, hi: p.kind === 3 ? p.V : range, label: 'x / a₀' },
        h * 0.65,
      )
    }
    if (p.kind === 0) {
      const top = p.view === 2 ? 51 : h * 0.65 + 51
      for (const X of [54, w - 31]) {
        stroke(c, X, top, X, h - 42, gold, 2.5)
        label(c, '∞', X, top - 13, gold, 17, 'center')
      }
    }
    return {
      time: fmt(t) + ' t₀',
      metrics: [
        ['Eₙ', fmt(a.E, 5)],
        ['Eₙ₊₁', fmt(b.E, 5)],
        ['⟨H⟩', fmt((1 - p.mix) * a.E + p.mix * b.E, 5)],
        ['总概率', fmt(sum(P) * dx, 8)],
      ],
      note:
        p.kind === 3
          ? '在金色势能图上拖动绘制。能级视图显示高度范围内的态，右图列出前八级。'
          : '相位条从青色 0 到橙色 π。将叠加占比调至 0 可观察单一定态。',
      graph: {
        x: arr(8, (j) => j + 1),
        lines: [[modes.map((m) => m.E), blue, 'Eₙ']],
        label: '离散能级 Eₙ · Eₕ',
      },
      rows: [
        ['x', 'V', 'Re', 'Im', 'density', 'phase'],
        ...x.map((z, i) => [z, V[i], R[i], I[i], P[i], A[i]]),
      ],
    }
  },
  observe:
    '令 n = 1、占比 = 0 查看基态。加入相邻能级后，密度出现拍频。切换手绘势场，用鼠标改变金色曲线。有限阱中 E ≥ V₀ 的离散态是盒中态。',
  formula: String.raw`\psi=\sqrt{1-b}\,u_n e^{-iE_nt}+\sqrt b\,u_{n+1}e^{i\phi-iE_{n+1}t}`,
  derive:
    '中心差分把 −ψ″/2 + Vψ = Eψ 化为实对称三对角特征问题。将正交本征态展开式代入含时方程，得到各自的相位因子。概率的交叉项按能隙振荡。',
  method:
    '固定区间 [−6,6]，两端 ψ=0。Sturm 序列二分定位前八个本征值，移位反迭代与正交化求本征向量。光滑势二阶收敛，陡峭势和近简并能级需检查网格与边界。手绘为 256 点最近邻重采样。',
  source: ['engine', 'waves'],
}

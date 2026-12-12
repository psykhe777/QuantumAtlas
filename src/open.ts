import { Lab, chart, aqua, gold, blue, label, stroke, white, muted, fmt, pct } from './lab'
import { arr, PI, min, sqrt, cos, abs, random, clamp } from './engine'
import {
  Mat,
  State,
  ket,
  pauli,
  axis,
  rad,
  probability,
  tensor,
  z,
  bloch,
  outer,
  trace,
  entropy,
  purity,
  lindblad,
  rk4,
  times,
  real,
  Z,
} from './quantum'
import { camera, arrow } from './space'
import { matrix } from './spin'
export function bell(which: number): State {
  const u = 1 / sqrt(2),
    v = which % 2 ? -u : u
  return (which < 2 ? [u, 0, 0, v] : [0, u, v, 0]).map((x) => z(x))
}
export const operator = (a: number) => pauli(axis(a * rad, 0))
export const corr = (v: State, a: number, b: number) => probability(v, tensor(operator(a), operator(b)))
export const chsh = (e: number[]) => e[0] + e[1] + e[2] - e[3]
export function local(a: number, b: number) {
  const delta = Math.acos(clamp(cos((a - b) * rad), -1, 1))
  return 1 - (2 * delta) / PI
}
export const entangled: Lab = {
  id: 9,
  title: '纠缠与 Bell 不等式',
  en: 'CHSH Experiment',
  views: ['关联比较', '联合概率'],
  start: 240,
  action: '重新抽样 6000 对 / 组',
  controls: [
    ['bell', 'Bell 态', 0, ['Φ⁺', 'Φ⁻', 'Ψ⁺', 'Ψ⁻']],
    ['a', 'Alice · a', 0, -180, 180, 1, '°'],
    ['A', 'Alice · a′', 90, -180, 180, 1, '°'],
    ['b', 'Bob · b', 45, -180, 180, 1, '°'],
    ['B', 'Bob · b′', -45, -180, 180, 1, '°'],
    ['pair', '联合概率组', 0, ['ab', 'ab′', 'a′b', 'a′b′']],
  ],
  draw({ p, c, w, h, seed, f }) {
    const v = bell(p.bell),
      pairs = [
        [p.a, p.b],
        [p.a, p.B],
        [p.A, p.b],
        [p.A, p.B],
      ],
      e = pairs.map(([a, b]) => corr(v, a, b)),
      classic = pairs.map(([a, b]) => local(a, b)),
      N = f * 10
    const counts = e.map((E, k) => {
      const r = random(seed + 131 * k),
        counts = [0, 0, 0, 0]
      for (let j = 0; j < N; j++) {
        const bit = +(r() < 0.5),
          same = r() < (1 + E) / 2
        counts[2 * bit + (same ? bit : 1 - bit)]++
      }
      return counts
    })
    const obs = counts.map(([a, b, c, d]) => (N ? (a - b - c + d) / N : 0)),
      names = p.view ? ['++', '+−', '−+', '−−'] : ['ab', 'ab′', 'a′b', 'a′b′']
    const prob = (E: number) => [1 + E, 1 - E, 1 - E, 1 + E].map((x) => x / 4),
      i = p.pair
    const series = p.view
      ? [prob(e[i]), prob(classic[i]), counts[i].map((x) => (N ? x / N : 0))]
      : [e, classic, obs]
    const base = h * (p.view ? 0.86 : 0.52),
      width = (w - 60) / 4,
      scale = h * (p.view ? 1.42 : 0.35)
    for (const k of [0, 1, 2]) {
      const color = [aqua, gold, blue][k]
      label(c, ['量子预测', '局域模型', '样本'][k], 26 + k * min(104, (w - 32) / 3), 26, color, 13)
      series[k].forEach((x, j) => {
        const u = 30 + (j + 0.5) * width,
          v = u + (k - 1) * width * 0.225
        c.fillStyle = color
        c.fillRect(v - width * 0.09, base, width * 0.18, -x * scale)
        if (k === 0) {
          label(c, names[j], u, h - 29, white, 14, 'center')
          label(c, fmt(x), u, h - 11, aqua, 11, 'center')
        }
      })
    }
    for (const y of p.view ? [0, 0.25, 0.5] : [-1, -0.5, 0, 0.5, 1]) {
      stroke(c, 28, base - scale * y, w - 15, base - scale * y, muted + '55', 1, [3, 4])
      label(c, '' + y, 2, base - scale * y, muted, 10)
    }
    const x = arr(181, (j) => j - 90)
    return {
      time: N + ' 对',
      metrics: [
        ['量子 |S|', fmt(abs(chsh(e)), 4)],
        ['局域 |S|', fmt(abs(chsh(classic)), 4)],
        ['样本 |S|', N ? fmt(abs(chsh(obs)), 4) : '—'],
        ['局域上限', '2'],
      ],
      graph: {
        x,
        lines: [
          [x.map((t) => corr(v, p.a, t)), aqua, '量子'],
          [x.map((t) => local(p.a, t)), gold, '局域'],
        ],
        label: '关联 E(a,b) · b / °',
        lo: -1,
        hi: 1,
      },
      rows: [
        ['a', 'b', 'quantum', 'local', 'N++', 'N+-', 'N-+', 'N--'],
        ...pairs.map((pair, j) => [...pair, e[j], classic[j], ...counts[j]]),
      ],
      note: '四组分别计数。任一方单独测得 + 的概率均为 1/2，改变对方的测量方向无法传递信息。',
    }
  },
  observe:
    '默认四个角度使 Φ⁺ 态达到最大 CHSH 违背。改变一个方向，比较青色量子预测与橙色共享随机方向模型。量子纠缠不能用于超光速通信。',
  formula: String.raw`S=E_{ab}+E_{ab'}+E_{a'b}-E_{a'b'},\qquad |S|_{\rm local}\le 2`,
  derive:
    '若四个结果均预先取 ±1，则 B+B′ 和 B−B′ 恰有一个为零，所以每次组合的绝对值为 2。量子关联 E=⟨σₐ⊗σᵦ⟩，Bell 态的局域约化态是 I/2，于是 P(s,t)=(1+stE)/4。求和消去任一方输出便得到无信号条件。',
  method:
    '各角度在 xz 平面从 z 轴起算。局域例子共享均匀角 λ，各自返回 sign cos(θ−λ)，关联为 1−2δ/π，δ 为最小夹角。通过复矩阵张量积计算量子预测，独立抽取四组样本。有限样本可能超过理论界限。',
  source: ['open', 'quantum'],
}
export function openPath(
  theta: number,
  phi: number,
  omega: number,
  g: number,
  d: number,
  dt: number,
  steps: number,
) {
  const A = times(
      real([
        [0, 1],
        [0, 0],
      ]),
      z(sqrt(g)),
    ),
    B = times(Z, z(sqrt(d / 2))),
    H = times(Z, z(-omega / 2))
  const out = [outer(ket(theta, phi))]
  for (let j = 0; j < steps; j++) out.push(rk4(out[j], dt, (r) => lindblad(r, H, [A, B])))
  return out
}
let key = '',
  history: Mat[] = []
export const deco: Lab = {
  id: 10,
  title: '量子退相干',
  en: 'Open Quantum Systems',
  three: true,
  views: ['Bloch 向量', '纯度与熵'],
  start: 170,
  controls: [
    ['theta', '初态 θ', 110, 0, 180, 1, '°'],
    ['phi', '初态 φ', 30, -180, 180, 1, '°'],
    ['omega', '能隙 ω', 2, 0, 4, 0.1],
    ['g', '振幅阻尼 γ', 0.27, 0, 1.5, 0.01],
    ['d', '相位阻尼 κ', 0.16, 0, 1.5, 0.01],
    ['dt', '步长 Δt', 0.015, 0.005, 0.03, 0.005],
  ],
  draw(s) {
    const { p, c, w, h, f } = s,
      k = JSON.stringify({ ...p, view: 0 })
    if (key !== k) {
      history = openPath(p.theta * rad, p.phi * rad, p.omega, p.g, p.d, p.dt, 600)
      key = k
    }
    const R = history[f],
      x = arr(601, (j) => j * p.dt),
      r = history.map(bloch),
      S = r.map((v) => entropy((1 + Math.hypot(...v)) / 2)),
      P = history.map(purity)
    const g = {
      x,
      lines: [
        [P, aqua, '纯度'],
        [S, gold, '熵 / bit'],
      ] as [number[], string, string][],
      label: '纯度与熵 · t',
      hi: 1.02,
    }
    if (p.view) {
      const b = chart(c, w, h, g)
      stroke(c, b.X(x[f]), b.T, b.X(x[f]), b.B, blue, 1.5)
    } else {
      const C = camera(s, 1, 0, 0)
      C.axes(true)
      C.path(r.slice(0, f + 1), blue, [], 1.8)
      arrow(s, C, r[f], aqua, 'r')
      label(c, '|r| = ' + fmt(Math.hypot(...r[f]), 5), 20, 24, aqua)
    }
    return {
      time: fmt(x[f]) + ' t₀',
      metrics: [
        ['纯度', fmt(P[f], 5)],
        ['熵 / bit', fmt(S[f], 5)],
        ['Tr ρ', fmt(trace(R)[0], 8)],
        ['P(1)', pct(R[1][1][0])],
      ],
      graph: g,
      rows: [
        ['t', 'x', 'y', 'z', 'purity', 'entropy', 'trace'],
        ...x.map((t, j) => [t, ...r[j], P[j], S[j], trace(history[j])[0]]),
      ],
      note: 'ρ = ' + matrix(R) + '　青色为纯度，橙色为熵。',
    }
  },
  observe:
    '单独打开相位阻尼，横向分量衰减而布居不变。加入振幅阻尼后系统趋向 |0⟩，纯度可先降后升。将两个速率都调为零可观察封闭演化。',
  formula: String.raw`\dot\rho=-i[H,\rho]+\sum_j(L_j\rho L_j^\dagger-\tfrac12\{L_j^\dagger L_j,\rho\})`,
  derive:
    'H=−ωZ/2，跳跃算符为 √γ |0⟩⟨1| 和 √(κ/2) Z。因此 ρ₁₁ 按 γ 衰减，非对角元按 γ/2+κ 衰减。此处 |0⟩ 是约定的阻尼目标。用 (1±|r|)/2 两个特征值计算以 2 为底的冯诺依曼熵。',
  method:
    '时间无关 Markov 模型。用经典四阶 Runge–Kutta 直接积分复密度矩阵，固定时间全局误差 O(Δt⁴)。有限步长一般不保证完全正，检查迹和最小特征值，未强制归一化。',
  source: ['open', 'quantum', 'space'],
}

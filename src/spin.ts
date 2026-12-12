import { Lab, Scene, aqua, gold, blue, white, label, dot, fmt, pct } from './lab'
import { cos, sin, tau, atan2, arr, sqrt, random, clamp } from './engine'
import { camera, arrow } from './space'
import {
  C,
  Mat,
  ket,
  pauli,
  rad,
  rotation,
  axis,
  apply,
  product,
  gates,
  outer,
  bloch,
  sq,
  probability,
} from './quantum'
export const cx = ([a, b]: C) => fmt(a, 3) + (b < 0 ? '' : ' + ') + fmt(b, 3) + 'i'
export const matrix = (A: Mat) => A.map((row) => '[ ' + row.map(cx).join(' ,  ') + ' ]').join('   ')
function initial(p: Scene['p']) {
  return ket(p.theta * rad, p.phi * rad)
}
export const blochLab: Lab = {
  id: 8,
  title: 'Bloch 球',
  en: 'Bloch Sphere',
  three: true,
  views: ['量子态', '旋转轨迹'],
  controls: [
    ['theta', '初态 θ', 50, 0, 180, 1, '°'],
    ['phi', '初态 φ', 20, -180, 180, 1, '°'],
    ['gate', '量子门 U', 0, ['I', 'X', 'Y', 'Z', 'H', 'S', 'T']],
    ['beta', '旋转轴极角', 75, 0, 180, 1, '°'],
    ['alpha', '旋转轴方位', 80, -180, 180, 1, '°'],
    ['angle', '总转角 γ', 180, -360, 360, 1, '°'],
  ],
  draw(s) {
    const { p, c, f, h } = s,
      a = axis(p.beta * rad, p.alpha * rad),
      v = initial(p),
      gate = Object.values(gates)[p.gate],
      angle = (f * p.angle) / 600
    const U = (u: number) => product(rotation(a, u * rad), gate),
      psi = (u: number) => apply(U(u), v)
    const state = psi(angle),
      r = bloch(outer(state)),
      B = camera(s, 1, 0, 0)
    B.axes(true)
    if (p.view)
      B.path(
        arr(181).map((_, j) => bloch(outer(psi((p.angle * j) / 180)))),
        aqua + '99',
        [5, 4],
        2,
      )
    B.path([[r[0], r[1], 0], r, [0, 0, r[2]]], blue, [3, 4])
    arrow(s, B, a, gold, 'n')
    arrow(s, B, r, aqua, 'ψ')
    label(c, '|ψ⟩', 20, 24, aqua, 16)
    label(c, 'α  ' + cx(state[0]), 20, 48, white, 13)
    label(c, 'β  ' + cx(state[1]), 20, 69, white, 13)
    label(c, 'r = (' + r.map((v) => fmt(v)).join(', ') + ')', 20, h - 20, blue, 13)
    const x = arr(121, (i) => (i * p.angle) / 120),
      P = x.map((u) => sq(psi(u)[0]))
    return {
      time: fmt(angle, 1) + '°',
      metrics: [
        ['P(0)', pct(sq(state[0]))],
        ['P(1)', pct(sq(state[1]))],
        ['θ', fmt(Math.acos(clamp(r[2], -1, 1)) / rad, 1) + '°'],
        ['φ', Math.hypot(r[0], r[1]) < 1e-8 ? '—' : fmt(atan2(r[1], r[0]) / rad, 1) + '°'],
      ],
      graph: {
        x: p.angle ? x : x.map((_, i) => i / 120),
        lines: [[P, aqua, 'P(0)', true]],
        label: p.angle ? 'P(0) · γ / °' : 'P(0) · 播放进度',
        hi: 1,
      },
      rows: [
        ['angle', 'P0', 'P1', 'r_x', 'r_y', 'r_z'],
        ...x.map((u, j) => [u, P[j], 1 - P[j], ...bloch(outer(psi(u)))]),
      ],
      note: 'Rₙ(γ) U = ' + matrix(U(angle)) + '　先作用所选门，再播放旋转。',
    }
  },
  observe:
    '选取 θ=0 得到 |0⟩。选择 H 门生成等幅叠加，改变橙色旋转轴并播放。青色向量是态，拖动图形只改变相机。',
  formula: String.raw`R_{\bf n}(\gamma)=I\cos(\gamma/2)-i\,({\bf n}\cdot\boldsymbol\sigma)\sin(\gamma/2)`,
  derive:
    '(n·σ)²=I，故指数的偶次与奇次项分别组成余弦和正弦。将 U 作用于 (cos(θ/2), exp(iφ)sin(θ/2))ᵀ 后左乘 R。全局相位不影响 Bloch 向量或测量。',
  method: '直接复矩阵乘法，无积分误差。Bloch 分量为 Tr(ρσⱼ)。极点的方位角没有定义。显示数值会舍入。',
  source: ['quantum', 'spin'],
}
export const spin: Lab = {
  id: 7,
  title: '量子自旋',
  en: 'Stern–Gerlach',
  three: true,
  views: ['自旋进动', '分束测量'],
  action: '重复测量 600 次',
  controls: [
    ['theta', '初态 θ', 25, 0, 180, 1, '°'],
    ['phi', '初态 φ', 0, -180, 180, 1, '°'],
    ['bt', '磁场极角', 90, 0, 180, 1, '°'],
    ['bp', '磁场方位', 40, -180, 180, 1, '°'],
    ['omega', '进动频率 ω', 1, 0, 3, 0.1],
    ['mt', '测量极角', 60, 0, 180, 1, '°'],
    ['mp', '测量方位', -30, -180, 180, 1, '°'],
  ],
  draw(s) {
    const { p, c, w, h, f } = s,
      B = axis(p.bt * rad, p.bp * rad),
      n = axis(p.mt * rad, p.mp * rad)
    const state = (t: number) => apply(rotation(B, p.omega * t), initial(p)),
      prob = (t: number) => clamp((1 + probability(state(t), pauli(n))) / 2, 0, 1)
    const t = (f / 600) * tau,
      P = prob(t),
      r = bloch(outer(state(t))),
      rand = random(s.seed),
      samples = arr(600, () => +(rand() < P)),
      up = samples.reduce((a, b) => a + b, 0)
    if (!p.view) {
      const C = camera(s, 1, 0, 0)
      C.axes(true)
      arrow(s, C, B, gold, 'B')
      arrow(s, C, n, blue, 'n')
      arrow(s, C, r, aqua, 's')
      label(c, 'B 磁场', 22, 23, gold)
      label(c, 'n 测量轴', 22, 47, blue)
      label(c, 's 自旋态', 22, 71, aqua)
    } else {
      const Y = h * 0.5
      for (const a of [-1, 1]) {
        c.beginPath()
        c.moveTo(w * 0.12, Y)
        c.lineTo(w * 0.39, Y)
        c.quadraticCurveTo(w * 0.55, Y, w * 0.84, Y + a * 0.26 * h)
        c.strokeStyle = a < 0 ? aqua : blue
        c.lineWidth = 1.5
        c.stroke()
        label(c, a < 0 ? '+ħ/2' : '−ħ/2', w * 0.74, Y + a * 0.32 * h, white, 16)
      }
      for (const bit of samples) {
        const u = sqrt(-2 * Math.log(rand() || 0.5)),
          v = tau * rand()
        dot(
          c,
          w * 0.85 + u * cos(v) * 10,
          Y + (bit ? -1 : 1) * 0.26 * h + u * sin(v) * 13,
          1.7,
          bit ? aqua : blue,
        )
      }
      label(c, '粒子源', w * 0.06, Y + 25)
      label(c, '∇B', w * 0.4, Y - 30, gold, 18)
      label(c, '探测屏', w * 0.85, Y, white)
    }
    const x = arr(121, (j) => (tau * j) / 120)
    return {
      time: fmt(t, 2) + ' t₀',
      metrics: [
        ['P(+)', pct(P)],
        ['P(−)', pct(1 - P)],
        ['上束 / 600', String(up)],
        ['⟨Sₙ⟩ / ħ', fmt(P - 0.5)],
      ],
      graph: { x, lines: [[x.map(prob), blue, 'P+', true]], label: '上束概率 · t', hi: 1 },
      rows: [['trial', 'S_n', 'P_plus'], ...samples.map((v, j) => [j + 1, v - 0.5, P])],
      note: 'σₙ = ' + matrix(pauli(n)) + '。每帧对同样制备的 600 个粒子独立抽样。',
    }
  },
  observe:
    '调节磁场改变进动方向，再改变蓝色的分析器轴。切换分束测量，比较理论概率和两束粒子数。重复测量在当前时刻重新抽样。',
  formula: String.raw`P_\pm=\langle\psi|\tfrac12(I\pm\mathbf n\cdot\boldsymbol\sigma)|\psi\rangle`,
  derive:
    'Pauli 算符 σₙ 的本征值为 ±1。投影算符之和为 I，故两路概率互补。先在均匀场中以 H=ωσᴮ/2 进动，再由独立梯度场沿 n 测量。',
  method:
    '使用解析 SU(2) 旋转和 Born 规则。随机数种子可重放。轨道分束为示意，屏斑宽度是显示参数，未求解磁场中的空间波包。有限样本频率标准差 √(P(1−P)/600)。',
  source: ['spin', 'quantum'],
}

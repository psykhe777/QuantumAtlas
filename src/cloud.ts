import { Lab, aqua, gold, white, muted, fmt, phase, label, stroke } from './lab'
import { camera, Point } from './space'
import { sample, radius, radial, wave, polar } from './atom'
import { arr, tau, min, max, clamp } from './engine'
const palette = arr(256).map((_, j) => phase((tau * j) / 256))
const color = (a: number) => palette[Math.round((a * 256) / tau) & 255]
let previous = '',
  cloud: Float32Array,
  extent = 1,
  peak = 1
// Intersect the scalar field with edges of a consistent tetrahedral subdivision.
type Face = { p: Point[]; fill: string }
let mesh: Face[] = [],
  meshKey = ''
function surface(n: number, l: number, m: number, level: number, cut: number, paint: boolean) {
  const size = 57,
    dx = (2 * extent) / (size - 1),
    idx = (i: number, j: number, k: number) => i + size * (j + k * size),
    v = new Float64Array(size ** 3),
    faces: Face[] = []
  const coord = (a: number): Point => [
    (a % size) * dx - extent,
    (Math.floor(a / size) % size) * dx - extent,
    Math.floor(a / (size * size)) * dx - extent,
  ]
  for (let a = 0; a < v.length; a++) {
    const p = coord(a)
    v[a] = wave(n, l, m, ...p)[0] - level
  }
  const offsets = [
    0,
    1,
    size,
    size + 1,
    size * size,
    size * size + 1,
    size * size + size,
    size * size + size + 1,
  ]
  const tetra = [
    [0, 1, 3, 7],
    [0, 1, 5, 7],
    [0, 2, 3, 7],
    [0, 2, 6, 7],
    [0, 4, 5, 7],
    [0, 4, 6, 7],
  ]
  function edge(a: number, b: number): Point {
    const p = coord(a),
      q = coord(b),
      u = v[a] / (v[a] - v[b])
    return [p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1]), p[2] + u * (q[2] - p[2])]
  }
  for (let k = 0; k < size - 1; k++)
    for (let j = 0; j < size - 1; j++)
      for (let i = 0; i < size - 1; i++) {
        const base = idx(i, j, k)
        if (offsets.every((x) => v[base + x] < 0) || offsets.every((x) => v[base + x] >= 0)) continue
        for (const t of tetra) {
          const ids = t.map((u) => base + offsets[u]),
            a = ids.filter((u) => v[u] >= 0),
            b = ids.filter((u) => v[u] < 0)
          if (!a.length || !b.length) continue
          const p =
            a.length === 2
              ? [edge(a[0], b[0]), edge(a[0], b[1]), edge(a[1], b[1]), edge(a[1], b[0])]
              : a.flatMap((x) => b.map((y) => edge(x, y)))
          const [x, y, z] = p[0]
          if (y > cut) continue
          const d = dx * 0.1,
            F = (x: number, y: number, z: number) => wave(n, l, m, x, y, z)[0]
          const X = F(x - d, y, z) - F(x + d, y, z),
            Y = F(x, y - d, z) - F(x, y + d, z),
            Z = F(x, y, z - d) - F(x, y, z + d)
          const lum = 0.33 + 0.66 * max(0, (-0.45 * X + 0.3 * Y + 0.84 * Z) / (Math.hypot(X, Y, Z) || 1))
          const rgb = color(paint ? wave(n, l, m, x, y, z)[1] : 0)
          faces.push({ p, fill: 'rgb(' + rgb.map((x) => x * lum) + ')' })
        }
      }
  return faces
}
let off: HTMLCanvasElement
export const hydrogen: Lab = {
  id: 5,
  title: '氢原子电子云',
  en: 'Hydrogen Orbitals',
  three: true,
  views: ['点云', '等值面', '截面'],
  controls: [
    ['n', '主量子数 n', 3, 1, 6, 1],
    ['l', '角量子数 ℓ', 2, 0, 5, 1],
    ['m', '磁量子数 m', 0, -5, 5, 1],
    ['color', '着色方式', 0, ['波函数相位', '单色密度']],
    ['cut', '空间截切 y/R', 1, -1, 1, 0.01],
    ['level', '等值面阈值', 10, 1, 80, 1, '%'],
  ],
  adjust(p) {
    p.l = min(p.n - 1, p.l)
    p.m = clamp(p.m, -p.l, p.l)
  },
  draw(s) {
    off ??= document.createElement('canvas')
    const { p, c, f, w, h } = s,
      { n, l, m } = p,
      tag = [n, l, m].join(),
      x = arr(301, (j) => (radius(n) * j) / 300),
      D = x.map((r) => (r * radial(n, l, r)) ** 2)
    if (tag !== previous) {
      cloud = sample(n, l, m, 145000)
      previous = tag
      const cutoff = max(...D) * 0.13
      extent = max(2, x.findLast((_, j) => D[j] > cutoff) ?? n * n * 2)
      peak =
        max(...x.map((r) => radial(n, l, r) ** 2)) *
        max(...arr(401, (j) => polar(l, m, j / 200 - 1) ** 2))
    }
    const view = camera(s, extent, (tau * f) / 600, -0.28),
      { project } = view,
      cut = p.cut * extent,
      paint = !p.color,
      level = (p.level * peak) / 100
    if (p.view !== 2) view.axes()
    if (p.view === 0) {
      const r = min(2, devicePixelRatio),
        W = Math.round(w * r),
        H = Math.round(h * r)
      if (off.width !== W || off.height !== H) {
        off.width = W
        off.height = H
      }
      const ctx = off.getContext('2d')!,
        img = ctx.createImageData(W, H),
        data = img.data
      for (let j = 0; j < cloud.length; j += 4) {
        if (p.cut < 1 && cloud[j + 1] > cut) continue
        const [u, v, z] = project(cloud[j], cloud[j + 1], cloud[j + 2]),
          X = Math.floor(u * r),
          Y = Math.floor(v * r)
        if (X < 0 || X >= W - 1 || Y < 0 || Y >= H - 1) continue
        const k = 4 * (Y * W + X),
          rgb = color(paint ? cloud[j + 3] : 0),
          lum = clamp(0.72 + (0.38 * z) / extent, 0.35, 1)
        const a = clamp((0.32 + (z / extent) * 0.16) * r * r * (h / 530) ** 1.2 * s.zoom, 0.14, 0.9)
        for (let q = 0; q < 3; q++)
          data[k + q] = data[k + q] * (1 - a) + a * rgb[q] * lum + rgb[q] * 0.15
        data[k + 3] += a * 220
      }
      ctx.putImageData(img, 0, 0)
      c.drawImage(off, 0, 0, w, h)
    } else if (p.view === 1) {
      const key = [tag, cut, level, paint].join()
      if (key !== meshKey) {
        mesh = surface(n, l, m, level, p.cut === 1 ? Infinity : cut, paint)
        meshKey = key
      }
      const faces = mesh
        .map(({ p, fill }) => ({ p: p.map((q) => project(...q)), fill }))
        .sort((a, b) => a.p[0][2] - b.p[0][2])
      for (const face of faces) {
        c.beginPath()
        face.p.forEach(([x, y]) => c.lineTo(x, y))
        c.closePath()
        c.fillStyle = c.strokeStyle = face.fill
        c.lineWidth = 0.75
        c.fill()
        c.stroke()
      }
    } else {
      const size = 300,
        r = min(h, w) * 0.85 * s.zoom
      off.width = off.height = size
      const ctx = off.getContext('2d')!,
        im = ctx.createImageData(size, size)
      for (let j = 0; j < size * size; j++) {
        const [d, a] = wave(
          n,
          l,
          m,
          ((j % size) / size - 0.5) * extent * 2.2,
          p.cut === 1 ? 0 : cut,
          (0.5 - Math.floor(j / size) / size) * extent * 2.2,
        )
        const rgb = color(paint ? a : 0)
        for (let i = 0; i < 3; i++) im.data[j * 4 + i] = rgb[i]
        im.data[4 * j + 3] = 255 * (d / peak) ** 0.38
      }
      ctx.putImageData(im, 0, 0)
      c.drawImage(off, (w - r) / 2, (h - r) / 2, r, r)
      stroke(c, w / 2, 36, w / 2, h - 36, muted + '66', 1, [3, 5])
      stroke(c, 20, h / 2, w - 20, h / 2, muted + '66', 1, [3, 5])
      label(c, 'x', w - 18, h / 2, white)
      label(c, 'z', w / 2 + 10, 36, white)
    }
    const name = n + 'spdfgh'[l] + (m ? '  m = ' + m : l === 2 ? ' z²' : l === 1 ? ' z' : '')
    label(c, name, 24, 33, white, 24)
    label(c, 'E = ' + fmt(-13.605693 / n ** 2, 4) + ' eV', 24, 60, muted, 13)
    if (w > 510)
      label(
        c,
        p.view === 0
          ? '145 000 样本'
          : p.view === 1
            ? 'ρ = ' + level.toExponential(2)
            : 'y = ' + fmt(p.cut === 1 ? 0 : cut) + ' a₀',
        w - 23,
        29,
        muted,
        12,
        'right',
      )
    if (paint) {
      label(c, '相位  arg ψ', 22, h - 55, muted, 12)
      for (let j = 0; j < 120; j++) {
        c.fillStyle = 'rgb(' + color((tau * j) / 120) + ')'
        c.fillRect(22 + j, h - 39, 1.3, 5)
      }
      label(c, '0', 22, h - 19)
      label(c, 'π', 82, h - 19, gold, 12, 'center')
      label(c, '2π', 142, h - 19, muted, 12, 'right')
    }
    if (w > 440)
      label(
        c,
        p.view === 2 ? '滚轮缩放  ·  xz 截面' : '拖动旋转   ·   滚轮缩放',
        w - 22,
        h - 23,
        muted,
        12,
        'right',
        false,
      )
    return {
      metrics: [
        ['能量 / Eₕ', fmt(-0.5 / n ** 2, 5)],
        ['径向节点', String(n - l - 1)],
        ['L² / ħ²', String(l * (l + 1))],
        ['⟨r⟩ / a₀', fmt((3 * n * n - l * (l + 1)) / 2)],
      ],
      time: fmt(f * 0.6, 1) + '°',
      graph: { x, lines: [[D, aqua, 'P(r)', true]], label: '径向概率 r²|R|² · r / a₀' },
      rows: [['r', 'radial', 'r2R2'], ...x.map((r, i) => [r, radial(n, l, r), D[i]])],
    }
  },
  observe:
    '观察 3d 轨道的两瓣和环。颜色表示波函数相位，点的分布来自位置概率。调整 n、ℓ、m，再切换截面寻找节点。播放仅旋转观察视角，定态密度不随时间变化。截切拉到最右时显示完整云或中央截面。',
  formula: String.raw`\psi_{n\ell m}=R_{n\ell}(r)Y_\ell^m(\theta,\phi),\qquad E_n=-\frac{1}{2n^2}`,
  derive:
    '将库仑势 −1/r 的定态方程分离变量。角向正则性给出缔合 Legendre 函数与 exp(imφ)，径向多项式截断得到 r^ℓ exp(−r/n)L⁽²ℓ⁺¹⁾ₙ₋ℓ₋₁(2r/n)。由体积元 r² dr d(cos θ) dφ 得到径向边缘概率。使用复球谐，±m 密度相同，相位绕向相反。',
  method:
    '无限重核、忽略自旋。两张 4096 格累积分布表逆采样半径和 cos θ，方位角均匀。截断尾部使采样有微小偏差。等值面以 57³ 格点、四面体线性插值提取相对峰值的密度面，深度排序近似遮挡。高 n 的内层可能欠采样。截面亮度采用幂律。',
  source: ['atom', 'cloud', 'space'],
}

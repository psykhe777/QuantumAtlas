import { min, max, arr, tau } from './engine'
export type Params = Record<string, number>
export type Control =
  | [string, string, number, number, number, number, string?]
  | [string, string, number, string[]]
export type Ctx = CanvasRenderingContext2D
export type Scene = {
  c: Ctx
  w: number
  h: number
  p: Params
  f: number
  yaw: number
  pitch: number
  zoom: number
  custom: number[]
  seed: number
  slit?: ReturnType<ReturnType<typeof import('./slits').slitSolver>>
}
export type Line = [number[], string, string, boolean?]
export type Graph = { x: number[]; lines: Line[]; label: string; lo?: number; hi?: number }
export type Result = {
  metrics: [string, string][]
  time: string
  graph?: Graph
  rows: (number | string)[][] | (() => (number | string)[][])
  note?: string
}
export type Lab = {
  id: number
  title: string
  en: string
  views: string[]
  controls: Control[]
  start?: number
  end?: number
  three?: boolean
  adjust?: (p: Params) => void
  draw: (s: Scene) => Result
  observe: string
  formula: string
  derive: string
  method: string
  source: string[]
  action?: string
}
export const aqua = '#54e5cd',
  gold = '#ffb764',
  blue = '#70adff',
  violet = '#b59aff',
  pink = '#ff8c9b',
  white = '#e1ecf6',
  muted = '#8295ad',
  line = '#253143'
export const pct = (x: number) => (100 * x).toFixed(2) + '%',
  fmt = (x: number, d = 3) => Number(x.toFixed(d)).toString()
export function label(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  color = muted,
  size = 12,
  align: CanvasTextAlign = 'left',
  mono = true,
) {
  c.fillStyle = color
  c.font = size + 'px ' + (mono ? 'Consolas, monospace' : '"Microsoft YaHei",sans-serif')
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}
export function stroke(
  c: Ctx,
  x: number,
  y: number,
  X: number,
  Y: number,
  color = line,
  width = 1,
  dash: number[] = [],
) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(X, Y)
  c.strokeStyle = color
  c.lineWidth = width
  c.setLineDash(dash)
  c.stroke()
  c.setLineDash([])
}
export function dot(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
export function chart(c: Ctx, w: number, h: number, g: Graph, top = 0, small = false) {
  const { x, lines, label: axis } = g,
    L = small ? 48 : 54,
    R = w - (small ? 15 : 31),
    T = top + (small ? 14 : 51),
    B = top + h - (small ? 26 : 42)
  const lo = g.lo ?? min(0, ...lines.map((l) => min(...l[0]))),
    hi = g.hi ?? max(1e-9, ...lines.map((l) => max(...l[0]))) * 1.08
  const X = (v: number) => L + ((v - x[0]) / (x[x.length - 1] - x[0])) * (R - L),
    Y = (v: number) => B - ((v - lo) / (hi - lo)) * (B - T)
  const discrete = x.length <= 8,
    nx = discrete ? x.length - 1 : small ? 4 : 6,
    ny = small ? 3 : 5
  for (let j = 0; j <= ny; j++) {
    const v = lo + (j * (hi - lo)) / ny,
      y = Y(v)
    stroke(c, L, y, R, y, '#202d3d')
    label(c, absTick(v), L - 7, y, muted, small ? 10 : 11, 'right')
  }
  for (let j = 0; j <= nx; j++) {
    const v = x[0] + (j * (x[x.length - 1] - x[0])) / nx,
      t = X(v)
    stroke(c, t, T, t, B, '#1c2939')
    label(c, fmt(v, 1), t, B + 14, muted, 11, 'center')
  }
  if (lo < 0 && hi > 0) stroke(c, L, Y(0), R, Y(0), '#49586d')
  let at = L
  for (const [a, color, name, fill] of lines) {
    if (!small) {
      dot(c, at, top + 21, 3.5, color)
      label(c, name, at + 10, top + 21, white, 12, 'left', false)
      at += c.measureText(name).width + 30
    }
    c.save()
    if (discrete) {
      a.forEach((v, i) => {
        stroke(c, X(x[i]), Y(0), X(x[i]), Y(v), color + '8b', 2)
        dot(c, X(x[i]), Y(v), 3.2, color)
      })
      c.restore()
      continue
    }
    c.beginPath()
    c.rect(L, T - 1, R - L, B - T + 2)
    c.clip()
    c.beginPath()
    a.forEach((v, i) => c.lineTo(X(x[i]), Y(v)))
    c.strokeStyle = color
    c.lineWidth = small ? 1.6 : 1.9
    c.lineJoin = 'round'
    c.stroke()
    if (fill) {
      c.lineTo(R, Y(0))
      c.lineTo(L, Y(0))
      c.closePath()
      const grad = c.createLinearGradient(0, T, 0, B)
      grad.addColorStop(0, color + '69')
      grad.addColorStop(1, color + '05')
      c.fillStyle = grad
      c.fill()
    }
    c.restore()
  }
  if (!small) label(c, axis, R, top + h - 10, muted, 12, 'right')
  return { X, Y, T, B, L, R }
}
function absTick(n: number) {
  return Math.abs(n) < 1e-9
    ? '0'
    : Math.abs(n) < 0.001
      ? n.toExponential(0)
      : Number(n.toPrecision(2)).toString()
}
export function phase(a: number) {
  const t = (a / tau + 10) % 1,
    cs = [
      [72, 235, 210],
      [103, 156, 255],
      [255, 166, 82],
      [244, 110, 161],
      [72, 235, 210],
    ],
    j = Math.floor(t * 4),
    u = t * 4 - j
  return cs[j].map((v, k) => Math.round(v * (1 - u) + cs[j + 1][k] * u))
}
export function ribbon(s: Scene, a: number[], y: number) {
  const { c, w } = s,
    dx = (w - 85) / a.length
  a.forEach((v, i) => {
    c.fillStyle = 'rgb(' + phase(v) + ')'
    c.fillRect(54 + i * dx, y, dx + 1, 7)
  })
  label(c, 'arg ψ', 47, y + 4, muted, 12, 'right')
}
export const indices = (n: number) => arr(n, (i) => i)

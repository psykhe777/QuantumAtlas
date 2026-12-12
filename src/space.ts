import { Scene, label, stroke, dot, white, muted } from './lab'
import { sin, cos, PI, tau, min, arr } from './engine'
export type Point = [number, number, number]
export function camera(s: Scene, range: number, spin = 0, tilt = -0.22) {
  const { c, w, h, yaw, pitch, zoom } = s,
    a = yaw + spin,
    b = pitch,
    r = (min(w * 0.4, h * 0.405) * zoom) / range,
    cx = w * 0.5,
    cy = h * 0.5
  const sa = sin(a),
    ca = cos(a),
    sb = sin(b),
    cb = cos(b),
    ct = cos(tilt),
    st = sin(tilt)
  const project = (x: number, y: number, z: number): Point => {
    const u = ca * x - sa * y,
      v = sa * x + ca * y,
      q = v * sb - z * cb
    return [cx + r * (ct * u - st * q), cy + r * (st * u + ct * q), v * cb + z * sb]
  }
  function path(points: Point[], color: string, dash: number[] = [], size = 1) {
    c.beginPath()
    for (const p of points) {
      const [x, y] = project(...p)
      c.lineTo(x, y)
    }
    c.setLineDash(dash)
    c.strokeStyle = color
    c.lineWidth = size
    c.stroke()
    c.setLineDash([])
  }
  function axes(sphere = false) {
    const circle = (a: number, axis: number): Point[] =>
      arr(121).map((_, j) => {
        const x = a * cos((j * tau) / 120),
          y = a * sin((j * tau) / 120)
        return axis === 2 ? [x, y, 0] : axis === 1 ? [x, 0, y] : [0, x, y]
      })
    if (sphere) {
      c.strokeStyle = '#46627a'
      c.lineWidth = 1.3
      c.beginPath()
      c.arc(cx, cy, r * range, 0, tau)
      c.stroke()
      for (let j = 0; j < 3; j++) path(circle(range, j), '#46647d', [4, 5])
      for (const z of [-0.5, 0.5])
        path(
          circle(range * 0.866, 2).map(([x, y]) => [x, y, z * range]),
          '#24394f',
        )
    } else {
      for (let k = 1; k <= 4; k++) path(circle(range * k * 0.28, 2), '#253649', [2, 5])
      for (let k = 0; k < 12; k++)
        path(
          [
            [0, 0, 0],
            [range * 1.12 * cos((k * PI) / 6), range * 1.12 * sin((k * PI) / 6), 0],
          ],
          '#1a2a3b',
        )
    }
    for (let i = 0; i < 3; i++) {
      const end = (s: number) => [0, 1, 2].map((j) => (i === j ? s * range : 0)) as Point
      path([end(-1.09), end(1.09)], '#4c647c', [4, 5])
      const [x, y] = project(...end(1.15))
      label(c, sphere ? ['x', 'y', '|0⟩'][i] : 'xyz'[i], x, y, muted, 14, 'center')
      if (sphere && i === 2) {
        const [u, v] = project(...end(-1.15))
        label(c, '|1⟩', u, v, muted, 14, 'center')
      }
    }
  }
  return { project, axes, path, cx, cy, r }
}
export function arrow(s: Scene, P: ReturnType<typeof camera>, v: Point, color: string, name: string) {
  const { c } = s,
    { cx, cy, project } = P,
    [x, y] = project(...v),
    a = Math.atan2(y - cy, x - cx)
  stroke(c, cx, cy, x, y, color, 2.6)
  for (const t of [-0.48, 0.48]) stroke(c, x, y, x - 11 * cos(a + t), y - 11 * sin(a + t), color, 2.5)
  dot(c, cx, cy, 3, white)
  label(c, name, x + 10, y - 10, color, 15)
}

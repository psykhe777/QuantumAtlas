import { cos, sin, sqrt, PI } from './engine'
import type { Point } from './space'
export type C = [number, number]
export type State = C[]
export type Mat = State[]
export const z = (r = 0, i = 0): C => [r, i],
  cis = (a: number) => z(cos(a), sin(a))
export const add = ([a, b]: C, [c, d]: C) => z(a + c, b + d),
  mul = ([a, b]: C, [c, d]: C) => z(a * c - b * d, a * d + b * c)
export const scale = ([a, b]: C, t: number) => z(a * t, b * t),
  conj = ([a, b]: C) => z(a, -b),
  sq = ([a, b]: C) => a * a + b * b
export const dotC = (a: State, b: State) => a.map((v, j) => mul(v, b[j])).reduce(add, z())
export const inner = (a: State, b: State) => dotC(a.map(conj), b)
export const apply = (A: Mat, v: State) => A.map((row) => dotC(row, v))
export const transpose = (A: Mat) => A[0].map((_, j) => A.map((row) => row[j]))
export const adj = (A: Mat) => transpose(A).map((row) => row.map(conj))
export const product = (A: Mat, B: Mat) => {
  const T = transpose(B)
  return A.map((row) => T.map((col) => dotC(row, col)))
}
export const plus = (A: Mat, B: Mat) => A.map((r, i) => r.map((v, j) => add(v, B[i][j])))
export const times = (A: Mat, x: C) => A.map((row) => row.map((v) => mul(v, x)))
export const tensor = (A: Mat, B: Mat) =>
  A.flatMap((row) => B.map((r) => row.flatMap((a) => r.map((b) => mul(a, b)))))
export const outer = (v: State) => v.map((a) => v.map((b) => mul(a, conj(b))))
export const trace = (A: Mat) => A.map((r, i) => r[i]).reduce(add, z())
export const real = (a: number[][]) => a.map((row) => row.map((v) => z(v)))
export const I = real([
    [1, 0],
    [0, 1],
  ]),
  X = real([
    [0, 1],
    [1, 0],
  ]),
  Y = [
    [z(), z(0, -1)],
    [z(0, 1), z()],
  ],
  Z = real([
    [1, 0],
    [0, -1],
  ])
export const H = times(
  real([
    [1, 1],
    [1, -1],
  ]),
  z(1 / sqrt(2)),
)
export const phaseGate = (a: number) => [
  [z(1), z()],
  [z(), cis(a)],
]
export const gates: Record<string, Mat> = { I, X, Y, Z, H, S: phaseGate(PI / 2), T: phaseGate(PI / 4) }
export const rad = PI / 180
export const axis = (theta: number, phi: number): Point => [
  sin(theta) * cos(phi),
  sin(theta) * sin(phi),
  cos(theta),
]
export const ket = (theta: number, phi: number) => [z(cos(theta / 2)), scale(cis(phi), sin(theta / 2))]
export const pauli = ([x, y, u]: Point) => [
  [z(u), z(x, -y)],
  [z(x, y), z(-u)],
]
export const rotation = (v: Point, a: number) =>
  plus(times(I, z(cos(a / 2))), times(pauli(v), z(0, -sin(a / 2))))
export const bloch = (rho: Mat): Point => [
  2 * rho[1][0][0],
  2 * rho[1][0][1],
  rho[0][0][0] - rho[1][1][0],
]
export const purity = (rho: Mat) => trace(product(rho, rho))[0]
export const entropy = (p: number) =>
  p <= 0 || p >= 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p)
export const probability = (v: State, B: Mat) => inner(v, apply(B, v))[0]
export function lindblad(rho: Mat, H: Mat, L: Mat[]) {
  let out = times(plus(product(H, rho), times(product(rho, H), z(-1))), z(0, -1))
  for (const A of L) {
    const D = adj(A),
      B = product(D, A)
    out = plus(
      out,
      plus(product(product(A, rho), D), times(plus(product(B, rho), product(rho, B)), z(-0.5))),
    )
  }
  return out
}
export function rk4(rho: Mat, dt: number, deriv: (r: Mat) => Mat) {
  const shift = (k: Mat, v: number) => plus(rho, times(k, z(v * dt)))
  const a = deriv(rho),
    b = deriv(shift(a, 0.5)),
    c = deriv(shift(b, 0.5)),
    d = deriv(shift(c, 1))
  return shift(plus(plus(a, d), times(plus(b, c), z(2))), 1 / 6)
}

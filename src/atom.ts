import { PI, tau, sin, cos, abs, exp, atan2, sqrt, random, arr, max } from './engine'
export const fac = (n: number): number => (n < 2 ? 1 : n * fac(n - 1))
export function laguerre(k: number, a: number, x: number) {
  let u = 1,
    v = a + 1 - x
  for (let j = 2; j <= k; j++) [u, v] = [v, ((2 * j - 1 + a - x) * v - (j - 1 + a) * u) / j]
  return k === 0 ? u : v
}
export function radial(n: number, l: number, r: number) {
  const z = (2 * r) / n
  return (
    sqrt(((2 / n) ** 3 * fac(n - l - 1)) / (2 * n * fac(n + l))) *
    exp(-z / 2) *
    z ** l *
    laguerre(n - l - 1, 2 * l + 1, z)
  )
}
// Normalized associated Legendre factor including Condon-Shortley phase
export function polar(l: number, m: number, u: number) {
  const a = abs(m)
  let P = 1
  for (let j = 1; j <= a; j++) P *= -(2 * j - 1) * sqrt(max(0, 1 - u * u))
  let Q = P * (2 * a + 1) * u
  for (let j = a + 2; j <= l; j++) [P, Q] = [Q, ((2 * j - 1) * u * Q - (j + a - 1) * P) / (j - a)]
  return (
    (m < 0 ? (-1) ** a : 1) *
    sqrt(((2 * l + 1) * fac(l - a)) / (4 * PI * fac(l + a))) *
    (l === a ? P : Q)
  )
}
export const radius = (n: number) => 2.6 * n * n + 5 * n
export function wave(n: number, l: number, m: number, x: number, y: number, z: number) {
  const r = sqrt(x * x + y * y + z * z),
    a = radial(n, l, r) * polar(l, m, r ? z / r : 0)
  return [a * a, m * atan2(y, x) + (a < 0 ? PI : 0)]
}
function quantile(pdf: (z: number) => number, start: number, end: number) {
  const step = (end - start) / 4096
  let total = 0
  const cdf = arr(4096, (j) => (total += pdf(start + step * (j + 0.5))))
  return (p: number) => {
    let a = 0,
      b = 4095
    while (a < b) {
      const mid = (a + b) >> 1
      if (cdf[mid] < p * total) a = mid + 1
      else b = mid
    }
    return start + step * (a + (p * total - (cdf[a - 1] || 0)) / (cdf[a] - (cdf[a - 1] || 0) || 1))
  }
}
export function sample(n: number, l: number, m: number, count: number) {
  const rand = random(1152),
    R = quantile((r) => (r * radial(n, l, r)) ** 2, 0, radius(n) * 1.4),
    U = quantile((u) => polar(l, m, u) ** 2, -1, 1)
  const cloud = new Float32Array(count * 4)
  for (let j = 0; j < cloud.length; j += 4) {
    const r = R(rand()),
      u = U(rand()),
      t = rand() * tau,
      h = r * sqrt(1 - u * u)
    cloud[j] = h * cos(t)
    cloud[j + 1] = h * sin(t)
    cloud[j + 2] = r * u
    cloud[j + 3] = m * t + (radial(n, l, r) * polar(l, m, u) < 0 ? PI : 0)
  }
  return cloud
}

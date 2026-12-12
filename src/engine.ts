// Atomic units throughout. 1D vectors store samples multiplied by sqrt(dx).
export const { sin, cos, PI, sqrt, exp, abs, atan2, hypot, min, max } = Math,
  tau = PI * 2
export const arr = (n: number, fn = (_i: number) => 0) => Array.from({ length: n }, (_, i) => fn(i))
export const sum = (a: ArrayLike<number>) => Array.from(a).reduce((x, y) => x + y, 0)
export const clamp = (v: number, l: number, h: number) => max(l, min(h, v))
export const norm = (a: number[]) => sqrt(sum(a.map((x) => x * x)))
export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export type Vec = { r: Float64Array; i: Float64Array }
export function vec(n: number): Vec {
  return { r: new Float64Array(n), i: new Float64Array(n) }
}
export const density = ({ r, i }: Vec) => Array.from(r, (x, k) => x * x + i[k] ** 2)
export function normalize(v: Vec) {
  const f = 1 / sqrt(sum(density(v)))
  for (let j = 0; j < v.r.length; j++) {
    v.r[j] *= f
    v.i[j] *= f
  }
  return v
}
// In-place radix-2 transform, allows strided columns and rows.
export function fft({ r, i }: Vec, inv = false, n = r.length, start = 0, stride = 1) {
  if (n < 1 || n & (n - 1)) throw Error('radix 2 required')
  for (let j = 1, k = 0; j < n; j++) {
    let b = n >> 1
    for (; k & b; b >>= 1) k ^= b
    k |= b
    if (k > j) {
      const a = start + j * stride,
        d = start + k * stride
      ;[r[a], r[d]] = [r[d], r[a]]
      ;[i[a], i[d]] = [i[d], i[a]]
    }
  }
  for (let len = 2; len <= n; len *= 2) {
    const a = (inv ? tau : -tau) / len,
      c = cos(a),
      s = sin(a)
    for (let j = 0; j < n; j += len) {
      let u = 1,
        v = 0
      for (let k = 0; k < len / 2; k++) {
        const l = start + (j + k) * stride,
          h = l + (stride * len) / 2,
          x = r[h] * u - i[h] * v,
          y = r[h] * v + i[h] * u
        r[h] = r[l] - x
        i[h] = i[l] - y
        r[l] += x
        i[l] += y
        const w = u * c - v * s
        v = u * s + v * c
        u = w
      }
    }
  }
  if (inv)
    for (let j = start; j < start + n * stride; j += stride) {
      r[j] /= n
      i[j] /= n
    }
}
// Dirichlet endpoints one step beyond first and last unknown
export function hamiltonian(V: number[], dx: number, m = 1) {
  const b = -1 / (2 * m * dx * dx)
  return { b, d: V.map((x) => x - 2 * b) }
}
type H = ReturnType<typeof hamiltonian>
export function energy({ r, i }: Vec, { b, d }: H) {
  let E = 0
  for (let j = 0; j < d.length; j++)
    E += d[j] * (r[j] ** 2 + i[j] ** 2) + (j ? 2 * b * (r[j] * r[j - 1] + i[j] * i[j - 1]) : 0)
  return E
}
// Cayley transform via pre-factored complex Thomas solve, RHS = 2 psi
export function crank({ b, d }: H, dt: number) {
  const n = d.length,
    g = (b * dt) / 2,
    A = vec(n),
    x = vec(n)
  for (let j = 0; j < n; j++) {
    const a = 1 + (j ? g * g * A.r[j - 1] : 0),
      h = (d[j] * dt) / 2 + (j ? g * g * A.i[j - 1] : 0),
      den = a * a + h * h
    A.r[j] = a / den
    A.i[j] = -h / den
  }
  return ({ r, i }: Vec) => {
    for (let j = 0; j < n; j++) {
      const a = 2 * r[j] + (j ? g * x.i[j - 1] : 0),
        h = 2 * i[j] - (j ? g * x.r[j - 1] : 0)
      x.r[j] = A.r[j] * a - A.i[j] * h
      x.i[j] = A.i[j] * a + A.r[j] * h
    }
    for (let j = n - 1; j >= 0; j--) {
      if (j < n - 1) {
        x.r[j] += g * (A.r[j] * x.i[j + 1] + A.i[j] * x.r[j + 1])
        x.i[j] += g * (A.i[j] * x.i[j + 1] - A.r[j] * x.r[j + 1])
      }
      r[j] = x.r[j] - r[j]
      i[j] = x.i[j] - i[j]
    }
  }
}
// Sturm counts give sorted discrete energies; inverse iteration produces real modes
export function eigen({ b, d }: H, count: number) {
  const n = d.length,
    modes: { E: number; q: number[] }[] = [],
    safe = (x: number) => (abs(x) < 1e-13 ? -1e-13 : x)
  for (let k = 0; k < count; k++) {
    let l = min(...d) - 2 * abs(b) - 1,
      h = max(...d) + 2 * abs(b) + 1
    for (let s = 0; s < 55; s++) {
      const E = (l + h) / 2
      let neg = 0,
        t = 0
      for (let j = 0; j < n; j++) {
        t = safe(d[j] - E - (j ? (b * b) / t : 0))
        if (t < 0) neg++
      }
      if (neg > k) h = E
      else l = E
    }
    const E = (l + h) / 2,
      t = arr(n),
      rand = random(k + 13)
    let q = arr(n, () => rand() - 0.5)
    for (let s = 0; s < 4; s++) {
      for (let j = 0; j < n; j++) {
        t[j] = safe(d[j] - E + 1e-9 - (j ? (b * b) / t[j - 1] : 0))
        if (j) q[j] -= (b * q[j - 1]) / t[j - 1]
      }
      for (let j = n - 1; j >= 0; j--) q[j] = (q[j] - (j < n - 1 ? b * q[j + 1] : 0)) / t[j]
      for (const mode of modes) {
        const dot = sum(q.map((x, j) => x * mode.q[j]))
        q = q.map((x, j) => x - dot * mode.q[j])
      }
      const size = norm(q)
      q = q.map((x) => x / size)
    }
    if ((q.find((x) => abs(x) > 1e-6) ?? 0) < 0) q = q.map((x) => -x)
    modes.push({ E, q })
  }
  return modes
}
export function gaussian(x: number[], center: number, sigma: number, p: number, chirp = 0) {
  const v = vec(x.length)
  x.forEach((y, j) => {
    const z = y - center,
      f = exp((-z * z) / (4 * sigma * sigma)),
      a = p * z + chirp * z * z
    v.r[j] = f * cos(a)
    v.i[j] = f * sin(a)
  })
  return normalize(v)
}
export function transmission(E: number, V: number, w: number, m = 1) {
  if (V === 0) return 1
  if (E <= 0) return 0
  const d = abs(E - V),
    a = sqrt(2 * m * d) * w
  return (
    1 /
    (1 + ((V * V) / (4 * E)) * (d < 1e-10 ? 2 * m * w * w : (E < V ? Math.sinh(a) : sin(a)) ** 2 / d))
  )
}

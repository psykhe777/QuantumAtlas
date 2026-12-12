import { State, z, gates, phaseGate, apply, add, mul, sq, conj, entropy } from './quantum'
import { arr, sqrt, PI } from './engine'
export type Gate = { name: string; t: number; c: number }
export const names = ['H', 'X', 'Y', 'Z', 'S', 'T', 'CX', 'CZ', 'CP', 'CS', 'SWAP', 'CCX']
export const basis = (v: number) => arr(8).map((_, j) => z(+(v === j)))
export const bit = (q: number) => 4 >> q
export const binary = (i: number) => i.toString(2).padStart(3, '0')
export function operate(state: State, { name, t, c }: Gate) {
  const a = bit(t),
    b = bit(c)
  if (name === 'SWAP') return state.map((v, i) => (!!(i & a) === !!(i & b) ? v : state[i ^ a ^ b]))
  const mat =
    name === 'CP'
      ? phaseGate(PI / 4)
      : name === 'CS'
        ? phaseGate(PI / 2)
        : gates[name.replace(/^C+/, '')]
  const out = state.slice()
  for (let i = 0; i < 8; i++) {
    if (i & a) continue
    if (name === 'CCX' ? (i | a) !== 7 : name.startsWith('C') && !(i & b)) continue
    const [x, y] = apply(mat, [state[i], state[i | a]])
    out[i] = x
    out[i | a] = y
  }
  return out
}
export function reduced(state: State, q: number) {
  const a = bit(q),
    rho = [
      [z(), z()],
      [z(), z()],
    ]
  for (let k = 0; k < 8; k++)
    if (!(k & a)) {
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
          rho[i][j] = add(rho[i][j], mul(state[k + i * a], conj(state[k + j * a])))
    }
  return rho
}
export function entanglement(state: State, q: number) {
  const r = reduced(state, q)
  return entropy((1 + sqrt((r[0][0][0] - r[1][1][0]) ** 2 + 4 * sq(r[0][1]))) / 2)
}
export function circuit(preset: number) {
  const L: Gate[] = [],
    g = (name: string, t: number, c = 0) => L.push({ name, t, c })
  if (preset === 0) {
    g('H', 0)
    g('CX', 1, 0)
    g('CX', 2, 1)
  }
  if (preset === 1 || preset === 2) {
    g('X', 2)
    g('H', 0)
    g('H', 1)
    g('H', 2)
    if (preset === 1) {
      g('CX', 2, 0)
      g('CX', 2, 1)
    }
    g('H', 0)
    g('H', 1)
  }
  if (preset === 3) {
    g('H', 0)
    g('H', 1)
    g('CZ', 1, 0)
    for (const name of ['H', 'X']) {
      g(name, 0)
      g(name, 1)
    }
    g('CZ', 1, 0)
    for (const name of ['X', 'H']) {
      g(name, 0)
      g(name, 1)
    }
  }
  if (preset === 4) {
    g('H', 0)
    g('CS', 0, 1)
    g('CP', 0, 2)
    g('H', 1)
    g('CS', 1, 2)
    g('H', 2)
    g('SWAP', 2, 0)
  }
  return L
}

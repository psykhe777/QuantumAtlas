import type { Params } from './lab'
import { slitSolver } from './slits'
declare const SOLVER_SOURCE: string
type Values = ReturnType<ReturnType<typeof slitSolver>>
let key = '',
  worker: Worker | undefined,
  current = -1,
  requested = -1,
  values: Values
let url = '',
  fallback = false,
  solve: ReturnType<typeof slitSolver>
export function requestSlit(p: Params, f: number, redraw: () => void) {
  const k = [p.N, p.m, p.wave, p.d, p.a, p.dt].join()
  if (key !== k) {
    worker?.terminate()
    current = requested = -1
    key = k
    if (!fallback) {
      try {
        url ||= URL.createObjectURL(new Blob([SOLVER_SOURCE], { type: 'text/javascript' }))
        worker = new Worker(url)
        worker.onmessage = ({ data }) => {
          if (key !== k) return
          current = data.f
          values = data.values
          requested = -1
          redraw()
        }
        worker.onerror = () => {
          fallback = true
          key = ''
          redraw()
        }
      } catch {
        fallback = true
      }
    }
    if (fallback) solve = slitSolver({ ...p })
  }
  if (fallback) return solve(f)
  if (current === f) return values
  if (requested < 0) {
    requested = f
    worker!.postMessage({ p, f })
  }
  return null
}

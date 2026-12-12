import { slitSolver } from './slits'
let solve: ReturnType<typeof slitSolver>
self.onmessage = ({ data: { p, f } }) => {
  solve ??= slitSolver(p)
  self.postMessage({ f, values: solve(f) })
}

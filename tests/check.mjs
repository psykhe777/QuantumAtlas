import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
mkdirSync('test-out', { recursive: true })
const exports = ['engine', 'atom', 'waves', 'slits', 'gauss', 'quantum', 'open', 'circuit']
await build({
  stdin: {
    contents: exports.map((x) => "export * from './src/" + x + "'").join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'test-out/lib.mjs',
})
const Q = await import(pathToFileURL(resolve('test-out/lib.mjs')))
const { PI, cos, sin, abs, sqrt, exp, max, min } = Math
const {
  arr,
  sum,
  vec,
  fft,
  gaussian,
  density,
  crank,
  energy,
  hamiltonian,
  eigen,
  hermite,
  transmission,
  slitSolver,
  makeTunnel,
  uncertaintyState,
  radial,
  polar,
  openPath,
  bloch,
  trace,
  purity,
  adj,
  inner,
  product,
  apply,
  tensor,
  I,
  X,
  Y,
  Z,
  H,
  gates,
  pauli,
  axis,
  rotation,
  corr,
  chsh,
  local,
  bell,
  circuit,
  basis,
  operate,
  entanglement,
  sq,
} = Q
const rows = [],
  oracle = {}
function check(name, error, limit = 1e-10) {
  const ok = Number.isFinite(error) && error >= 0 && error <= limit
  rows.push([name, error.toExponential(5), limit, ok ? '通过' : '失败'])
  console.log(ok ? 'PASS' : 'FAIL', name, error.toExponential(5))
  if (!ok) process.exitCode = 1
}
const error = (a, b) => {
  const values = b.flat(Infinity)
  return max(...a.flat(Infinity).map((v, i) => abs(v - values[i])))
}
const v = gaussian(
    arr(256, (j) => (j - 128) / 20),
    -1,
    0.7,
    2,
    0.15,
  ),
  old = [...v.r, ...v.i]
fft(v)
check('FFT Parseval', abs(sum(density(v)) / 256 - 1))
fft(v, true)
check('FFT 往返', error([...v.r, ...v.i], old))
const h = hamiltonian(
    arr(256, (i) => (i >= 100 && i < 120 ? 2 : 0)),
    0.05,
  ),
  step = crank(h, 0.005),
  E = energy(v, h)
for (let i = 0; i < 1500; i++) step(v)
check('CN 1500 步范数平方漂移', abs(sum(density(v)) - 1))
check('CN 1500 步能量漂移', abs(energy(v, h) - E))
const back = crank(h, -0.005)
for (let i = 0; i < 1500; i++) back(v)
check('CN 时间反演', error([...v.r, ...v.i], old))
const gridErrors = [63, 127, 255].map((n) => {
  const dx = 1 / (n + 1),
    A = hamiltonian(arr(n), dx),
    m = eigen(A, 5)
  const d = abs(m[0].E - PI ** 2 / 2)
  check('无限阱基态误差 N=' + n, d, 5 * dx ** 2)
  check(
    '本征对残差 N=' + n,
    max(
      ...m.map(({ q, E }) =>
        max(...q.map((x, j) => abs((A.d[j] - E) * x + A.b * ((q[j - 1] || 0) + (q[j + 1] || 0))))),
      ),
    ),
    1e-9,
  )
  check('本征向量正交性 N=' + n, abs(sum(m[3].q.map((x, j) => x * m[4].q[j]))))
  return d
})
check('空间二阶收敛比与 4 的差', abs(gridErrors[1] / gridErrors[2] - 4), 0.005)
const dtErrors = [0.04, 0.02, 0.01].map((dt) => {
  const A = hamiltonian([2], 1),
    v = vec(1),
    step = crank(A, dt)
  v.r[0] = 1
  for (let k = 0; k < 1 / dt; k++) step(v)
  const d = Math.hypot(v.r[0] - cos(3), v.i[0] + sin(3))
  check('单模相位误差 Δt=' + dt, d, 2.3 * dt ** 2)
  return d
})
check('CN 时间二阶收敛比与 4 的差', abs(dtErrors[1] / dtErrors[2] - 4), 0.005)
const V = arr(256, (i) => 0.8 * sin(i * 0.037) + cos(i * 0.061) ** 2)
oracle.eig = eigen(hamiltonian(V, 0.05), 8).map((v) => v.E)
const t = makeTunnel({ grid: 2, dt: 0.005, k: 2, mass: 1, V: 2.5, a: 1, sigma: 2 })(600)
oracle.tunnel = t.P
const right = sum(t.P.filter((v, j) => t.x[j] > 0.5)) * t.dx
const avg =
  (sum(
    arr(1201, (j) => {
      const y = (j - 600) / 100
      return exp(-0.5 * y * y) * transmission((2 + y / 4) ** 2 / 2, 2.5, 1)
    }),
  ) *
    0.01) /
  sqrt(2 * PI)
check('波包远端透射 vs 正动量谱平均', abs(right - avg), 0.004)
check('E = V 解析极限', abs(transmission(2, 2, 1) - 0.5))
const slit = slitSolver({ N: 0, wave: 2, m: 1, a: 1.75, d: 5, dt: 0.04 }),
  s = slit(600)
check('二维内部加累计吸收', abs(sum(density(s.v)) + s.lost - 1))
check('二维已记录正吸收', +(s.lost <= 0), 0)
const restore = slit(300),
  reference = slitSolver({ N: 0, wave: 2, m: 1, a: 1.75, d: 5, dt: 0.04 })(300)
check('二维回拖重演', error([...restore.v.r], [...reference.v.r]))
const u = uncertaintyState(0, 1.2, 0.9, 0, 0)
check('最小高斯 ΔxΔp', abs(u.X.sd * u.K.sd - 0.5))
check('高斯平均动量', abs(u.K.mean - 0.9))
check('自由展宽 σ²', abs(uncertaintyState(0, 1.2, 0.9, 0, 2).X.variance - (1.44 + 1 / 1.44)))
check('Hermite H4', abs(hermite(4, 0.4) - (16 * 0.4 ** 4 - 48 * 0.4 ** 2 + 12)))
let rErr = 0,
  aErr = 0
for (let n = 1; n <= 6; n++)
  for (let l = 0; l < n; l++) {
    const d = 0.002 * n * n
    rErr = max(
      rErr,
      abs(
        d *
          sum(
            arr(14000, (j) => {
              const r = (j + 0.5) * d
              return (r * radial(n, l, r)) ** 2
            }),
          ) -
          1,
      ),
    )
    for (let m = -l; m <= l; m++)
      aErr = max(
        aErr,
        abs((sum(arr(10000, (j) => polar(l, m, (j + 0.5) / 5000 - 1) ** 2)) * 2 * PI) / 5000 - 1),
      )
  }
check('n≤6 径向归一化最大误差', rErr, 1e-8)
check('n≤6 球谐归一化最大误差', aErr, 1e-6)
oracle.wave = arr(60).map((_, j) => Q.wave(5, 3, -2, j / 3 - 10, 3, 2))
const A = axis(0.76, 1.8)
for (const [name, M] of Object.entries({ ...gates, R: rotation(A, 3.4) }))
  check(name + ' 酉性', error(product(adj(M), M), I))
check('Pauli 与自旋算符厄米性', max(...[X, Y, Z, pauli(A)].map((M) => error(adj(M), M))))
check('张量积厄米性', error(adj(tensor(X, Y)), tensor(X, Y)))
const bp = bell(0)
check(
  'CHSH 与 2√2',
  abs(
    chsh(
      [
        [0, 45],
        [0, -45],
        [90, 45],
        [90, -45],
      ].map((x) => corr(bp, ...x)),
    ) -
      2 * sqrt(2),
  ),
)
check(
  '局域上界超额',
  max(
    0,
    ...arr(
      1000,
      (j) =>
        abs(
          chsh(
            [
              [j, 37],
              [j, 53],
              [j * 3, 37],
              [j * 3, 53],
            ].map((x) => local(...x)),
          ),
        ) - 2,
    ),
  ),
)
check('Bell 约化单方期望', abs(Q.probability(bp, tensor(I, pauli(A)))))
const states = openPath(1.8, 0.3, 2, 0.27, 0.16, 0.015, 600)
oracle.rho = states[600]
check('Lindblad 迹误差', max(...states.map((R) => abs(trace(R)[0] - 1))))
check('密度矩阵厄米性', max(...states.map((R) => error(R, adj(R)))))
check('最小特征值负部', max(0, ...states.map((R) => (Math.hypot(...bloch(R)) - 1) / 2)))
check(
  'Lindblad 布居解析误差',
  max(...states.map((R, k) => abs(R[1][1][0] - sin(0.9) ** 2 * exp(-0.27 * 0.015 * k)))),
)
check(
  'Lindblad 相干解析误差',
  max(
    ...states.map((R, k) =>
      abs(R[0][1][0] - (sin(1.8) / 2) * exp(-0.295 * 0.015 * k) * cos(0.3 - 2 * 0.015 * k)),
    ),
  ),
  1e-7,
)
const run = (p, i = 0) => circuit(p).reduce(operate, basis(i))
check('GHZ 三个单比特熵', max(...[0, 1, 2].map((q) => abs(1 - entanglement(run(0), q)))))
for (const [p, n] of [
  [1, 3],
  [2, 0],
  [3, 3],
])
  check(
    ['', 'DJ 平衡', 'DJ 常量', 'Grover 搜索'][p],
    abs(
      sum(
        run(p)
          .slice(2 * n, 2 * n + 2)
          .map(sq),
      ) - 1,
    ),
  )
check(
  'QFT 全部 8 个输入对比 DFT',
  max(
    ...arr(8, (k) =>
      error(
        run(4, k),
        arr(8).map((_, j) => [cos((PI * j * k) / 4) / sqrt(8), sin((PI * j * k) / 4) / sqrt(8)]),
      ),
    ),
  ),
)
check('Toffoli 双控制位', abs(sq(operate(basis(6), { name: 'CCX', t: 2, c: 1 })[7]) - 1))
writeFileSync('test-out/oracle.json', JSON.stringify(oracle))
writeFileSync(
  'docs/TESTS.md',
  '# Quantum Atlas 数值测试\n\n运行环境 ' +
    process.platform +
    ' · Node ' +
    process.version +
    '，命令 `npm test`。' +
    rows.filter((r) => r[3] === '通过').length +
    ' / ' +
    rows.length +
    ' 项通过。误差为绝对误差或标明的量，0 表示本次浮点比较相等。\n\n|检查|误差|容限|结果|\n|---|---:|---:|---|\n' +
    rows.map((r) => '|' + r.join('|') + '|').join('\n') +
    '\n',
)

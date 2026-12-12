import { build } from 'esbuild'
import { writeFileSync, mkdirSync } from 'node:fs'
mkdirSync('test-out', { recursive: true })
await build({
  stdin: {
    contents: "export {labs} from './src/labs';export {core} from './src/theory'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'test-out/theory.mjs',
})
const { labs, core } = await import('./test-out/theory.mjs')
const eq = (s) => '\n\n$$\n' + s + '\n$$\n\n'
let md =
  '# Quantum Atlas · 数学与计算方法\n\n采用原子单位 ħ=mₑ=e=a₀=1，长度 a₀≈0.0529177 nm，时间 t₀≈24.18884 as，能量 Eₕ≈27.211386 eV。角度滑块用度，内部三角函数用弧度。二维与一维网格的离散态分别乘以 Δx 与 √Δx，单位一致时欧氏范数的平方就是总概率。自旋和电路的基底按计算基顺序排列。\n\n每节与内置教材共享内容。图中的青色与橙色在相位图分别表示相位 0 与 π，其他图按各自图例。时间轴在不同实验中表示演化时间、样本数、视角或电路位置。\n'
for (const lab of labs) {
  md +=
    '\n## ' +
    String(lab.id).padStart(2, '0') +
    '　' +
    lab.title +
    ' · ' +
    lab.en +
    '\n\n' +
    lab.observe +
    eq(lab.formula) +
    lab.derive +
    '\n'
  for (const [title, f, text] of core[lab.id]) md += '\n### ' + title + eq(f) + text + '\n'
  md +=
    '\n### 数值实现与误差\n\n' +
    lab.method +
    '\n\n' +
    lab.source.map((name) => '[' + name + '.ts](../src/' + name + '.ts)').join(' · ') +
    '\n'
}
writeFileSync('docs/THEORY.md', md)

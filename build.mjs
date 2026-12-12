import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write, readdirSync } from 'node:fs'
const txt = (f) => read(f, 'utf8')
const source = Object.fromEntries(
  readdirSync('src')
    .filter((f) => f.endsWith('.ts'))
    .map((f) => [f.slice(0, -3), txt('src/' + f)]),
)
const css = txt('node_modules/katex/dist/katex.min.css').replace(
  /url\(fonts\/(.+?\.woff2)\) format\("woff2"\)[^;}]+/g,
  (_, font) =>
    'url(data:font/woff2;base64,' +
    read('node_modules/katex/dist/fonts/' + font).toString('base64') +
    ') format("woff2")',
)
const worker = await build({
  entryPoints: ['src/solver.worker.ts'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2021',
})
const result = await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  write: false,
  platform: 'browser',
  target: 'es2021',
  minify: true,
  define: { SOLVER_SOURCE: JSON.stringify(worker.outputFiles[0].text), SOURCES: JSON.stringify(source) },
})
const html =
  '<!doctype html><!-- KaTeX ' +
  txt('node_modules/katex/LICENSE') +
  '--><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Quantum Atlas · 量子力学实验室</title><style>' +
  css +
  txt('src/style.css') +
  '</style><body><script>' +
  result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
  '</script></body></html>'
write('QuantumAtlas.html', html)
console.log('Offline HTML', (Buffer.byteLength(html) / 1024).toFixed(0), 'KiB')

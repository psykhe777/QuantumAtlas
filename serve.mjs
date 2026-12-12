import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const port = Number(process.env.PORT || 4173)
createServer(async (req, res) => {
  if (req.url === '/' || req.url === '/QuantumAtlas.html') {
    res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(await readFile('QuantumAtlas.html'))
  } else {
    res.writeHead(404)
    res.end()
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))

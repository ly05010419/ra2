import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
process.env.TIDAL_PROCEDURAL = '1'

const { app, script } = await import('./scene.mjs')
const template = await readFile('src/template.html', 'utf8')
const page = template
 .replace('潮汐前哨 · 海岸基地', '潮汐前哨 · 纯 Three.js')
 .replace('/*EDITION*/', '纯 Three.js 版')
 .replace('/*VERSION*/', String(Date.now()))
 .replace(/<a [^>]+href="(?:IMG_[^"]+\.jpeg|match-report\.html)">[^<]*<\/a>/g, '')
 .replace('<script type="module">/*SCRIPT*/</script>', '<script type="module" src="/scene.js"></script>')

const html = { type: 'text/html; charset=utf-8', body: page }
const files = new Map([
 ['/', html],
 ['/index.html', html],
 ['/scene.js', { type: 'text/javascript; charset=utf-8', body: script + '\n{\n' + app + '\n}' }],
])
const port = Number(process.env.PORT ?? 4173)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new RangeError('PORT must be between 1 and 65535')

createServer((request, response) => {
 if (request.method !== 'GET' && request.method !== 'HEAD') {
  response.writeHead(405, { Allow: 'GET, HEAD' }).end()
  return
 }
 const path = request.url.split('?', 1)[0]
 if (path === '/favicon.ico') {
  response.writeHead(204).end()
  return
 }
 const file = files.get(path)
 if (!file) {
  response.writeHead(404).end()
  return
 }
 response.writeHead(200, {
  'Content-Type': file.type,
  'Content-Length': Buffer.byteLength(file.body),
  'Cache-Control': 'no-store',
 })
 response.end(request.method === 'HEAD' ? undefined : file.body)
}).on('error', error => {
 console.error(`本地服务器启动失败（127.0.0.1:${port}）`, error.message)
 process.exitCode = 1
}).listen(port, '127.0.0.1', () => {
 console.log(`潮汐前哨运行于 http://127.0.0.1:${port}/`)
})

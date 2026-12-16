// A small standalone vector cursor for builds without the local artwork.
const arrows = Array.from(
  { length: 4 },
  (_, i) =>
    `<g transform="rotate(${i * 90})"><path d="M-5 -20 L0 -17 L5 -20 L0 -10Z" fill="url(#lime)"/>
  <path d="M7 -13 Q11 -11 13 -7" fill="none" stroke="#50ee38" stroke-width="2.7"/></g>`,
).join('')
const cursor = `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="48" viewBox="-30 -24 60 48">
<defs><linearGradient id="lime" x2="0.5" y2="1"><stop stop-color="#fffeb1"/><stop offset=".5" stop-color="#7eff0c"/><stop offset="1" stop-color="#00b519"/></linearGradient></defs>
<g stroke="#083a0a" stroke-width="1.5" stroke-linejoin="round" transform="scale(1.34 1) rotate(-17)">
${arrows}<path d="M0 -4 L4 0 L0 4 L-4 0Z" fill="url(#lime)"/></g></svg>`

export function fallbackCursor() {
  return {
    name: 'cursor',
    configureServer(server) {
      server.middlewares.use('/move.svg', (_req, res) => {
        res.setHeader('Content-Type', 'image/svg+xml')
        res.end(cursor)
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'move.svg', source: cursor })
    },
  }
}

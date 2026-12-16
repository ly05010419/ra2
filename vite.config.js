import { existsSync } from 'node:fs'
import { fallbackCursor } from './tools/cursor.mjs'
import { defineConfig } from 'vite'

// Local artwork stays on the developer's machine. Production is source-only.
export default defineConfig(({ command }) => {
  const localCursor = command === 'serve' && existsSync('public/move.svg')
  return {
    publicDir: localCursor ? 'public' : false,
    plugins: localCursor ? [] : [fallbackCursor()],
    // Stamped into exported input logs so a trace can be matched to its build.
    define: {
      __TIDAL_BUILD__: JSON.stringify(new Date().toISOString()),
      // Vercel sets VERCEL=1 during its builds; TIDAL_PUBLIC=1 reproduces that locally.
      __TIDAL_PUBLIC__: JSON.stringify(process.env.VERCEL === '1' || process.env.TIDAL_PUBLIC === '1'),
    },
    server: { host: '127.0.0.1', port: 5173 },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true },
    build: {
      target: 'es2022',
      // The scene is one large module graph; three.js alone is over 500 kB.
      chunkSizeWarningLimit: 4096,
    },
  }
})

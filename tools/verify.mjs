// Build the game, serve the build on a private port and run the pixel,
// shader and interaction regression checks against it. Exit code is non-zero on any change.
//
//   npm run verify
import { spawn } from 'node:child_process'
import { build, preview } from 'vite'

const PORT = 4199

function run(script, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { stdio: 'inherit' })
    child.on('error', reject)
    child.on('exit', code => (code === 0 ? resolve() : reject(new Error(`${script} exited with ${code}`))))
  })
}

async function main() {
  await build({ logLevel: 'warn' })
  const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'warn' })
  const url = `http://127.0.0.1:${PORT}/`
  try {
    await run('tools/visual/capture.mjs', ['--url', url])
    await run('tools/visual/compare.mjs', [])
    await run('tools/visual/shaders.mjs', ['--url', url, '--mode', 'check'])
    await run('tools/e2e/interaction.mjs', ['--url', url, '--expected', 'tests/e2e/baseline/state.json'])
    await run('tools/visual/compare.mjs', [
      '--expected',
      'tests/e2e/baseline',
      '--actual',
      'tests/e2e/current',
      '--diff',
      'tests/e2e/diff',
    ])
    await run('tools/e2e/factions.mjs', ['--url', url])
  } finally {
    await server.close()
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})

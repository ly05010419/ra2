import { defineConfig } from 'vitest/config'

export default defineConfig({
  define: { __TIDAL_BUILD__: JSON.stringify('test'), __TIDAL_PUBLIC__: 'false' },
  test: {
    include: ['tests/unit/**/*.test.js'],
    exclude: ['**/._*', '**/node_modules/**'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      // Logic modules with unit tests. Rendering and scene construction are
      // covered by the pixel, shader and interaction regression checks.
      include: [
        'src/engine/kit.js',
        'src/app/timing.js',
        'src/gameplay/navigation.js',
        'src/input/keyboard.js',
        'src/render/shaders/compose.js',
        'src/view/camera-rig.js',
        'src/view/camera.js',
      ],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
})

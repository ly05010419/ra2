import js from '@eslint/js'
import globals from 'globals'

export default [
  { ignores: ['dist/', 'node_modules/', 'tests/visual/', 'tests/e2e/', 'coverage/', '**/._*'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: { ...globals.browser, __TIDAL_BUILD__: 'readonly', __TIDAL_PUBLIC__: 'readonly' },
    },
    rules: {
      'no-unused-vars': ['error', { args: 'none' }],
      'no-console': ['error', { allow: ['error', 'info'] }],
    },
  },
  {
    files: ['tools/**/*.mjs', 'tests/**/*.js', '*.config.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
  },
]

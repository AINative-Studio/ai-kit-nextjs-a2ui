import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    // Server Components/Actions tests render to strings in a Node
    // context, not a browser DOM - jsdom is reserved for the client
    // hooks (useA2UIServerState, useOptimisticA2UI), set per-file via
    // a `// @vitest-environment jsdom` docblock.
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.{test,spec}.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        'examples/',
        '**/*.config.ts',
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/*.spec.ts',
        '**/*.spec.tsx',
        '**/index.ts',
      ],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
})

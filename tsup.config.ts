import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'server/index': 'src/server/index.ts',
    'actions/index': 'src/actions/index.ts',
    'streaming/index': 'src/streaming/index.ts',
    'edge/index': 'src/edge/index.ts',
    'hooks/index': 'src/hooks/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: false,
  minify: false,
  treeshake: true,
  external: ['react', 'react-dom', 'next'],
  target: 'es2022',
  outDir: 'dist',
})

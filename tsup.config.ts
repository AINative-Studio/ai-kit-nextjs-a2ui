import { defineConfig } from 'tsup'
import { readFileSync, writeFileSync } from 'node:fs'

// tsup (via esbuild's bundling pass) drops a module-level directive
// with only a build-time warning ("Module level directives cause
// errors when bundled... was ignored") on ANY file it processes as a
// bundle, even a one-line re-export with its only import already
// marked external and nothing actually inlined - confirmed against
// bare esbuild (which preserves the exact same source's directive
// fine) and against tsup's own `banner` option (the injected banner
// text gets caught and stripped by the same check as the source
// directive, landing zero "use client" occurrences in the output
// either way). This is a known tsup limitation, not something fixable
// via its public config surface - re-inject the directive as a build
// output post-processing step instead.
const DIRECTIVE_FILES: Array<{ file: string; directive: string }> = [
  { file: 'dist/shared/A2UIClientBoundary.js', directive: 'use client' },
  { file: 'dist/shared/A2UIClientBoundary.cjs', directive: 'use client' },
  // actions/index.ts re-exports the Server Actions in src/actions/a2ui.ts
  // (the only file in this package actually marked 'use server') - the
  // bundled output needs the directive at its own top for Next.js to
  // treat its exports as Server Actions, same stripping issue as above.
  { file: 'dist/actions/index.js', directive: 'use server' },
  { file: 'dist/actions/index.cjs', directive: 'use server' },
  // hooks/index.ts re-exports 4 client hooks, each individually
  // marked 'use client' in its own source file - bundling them
  // together into one hooks/index output drops every one of those
  // with NO build warning at all here (unlike the 'use client' cases
  // above, which at least log "...was ignored"), confirmed by
  // grepping the built file for the literal string.
  { file: 'dist/hooks/index.js', directive: 'use client' },
  { file: 'dist/hooks/index.cjs', directive: 'use client' },
]

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'server/index': 'src/server/index.ts',
    'shared/A2UIClientBoundary': 'src/shared/A2UIClientBoundary.tsx',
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
  // A2UIClientBoundary.tsx is marked external here too (by every
  // relative specifier that imports it) so that importers' compiled
  // output resolves it, at runtime, to its own separately-built dist
  // file (which carries the re-injected 'use client' directive)
  // instead of getting inlined a second time without one.
  external: ['react', 'react-dom', 'next', './A2UIClientBoundary', '../shared/A2UIClientBoundary'],
  target: 'es2022',
  outDir: 'dist',
  onSuccess: async () => {
    for (const { file, directive } of DIRECTIVE_FILES) {
      const content = readFileSync(file, 'utf8')
      if (!content.startsWith(`'${directive}'`)) {
        writeFileSync(file, `'${directive}';\n${content}`)
      }
    }
  },
})

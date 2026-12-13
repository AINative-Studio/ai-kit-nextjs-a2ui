/**
 * Module Directive Preservation Test (#2, #3, #4, #6)
 *
 * tsup/esbuild silently drops a module-level directive ('use client',
 * 'use server') whenever esbuild bundles that file at all - even a
 * one-line re-export with its only import already external - and the
 * warning coverage is inconsistent: a build-time warning for 'use
 * client' in some cases ("... was ignored"), none at all for 'use
 * server', and none at all for hooks/index.ts, which bundles 4
 * separately-'use client'-marked source files into one output with
 * zero directives surviving and zero warnings logged. Never a build
 * failure either way. This is exactly the kind of regression that's
 * invisible unless something explicitly checks the built output,
 * since `npm run build` still exits 0 and `npm test`/`npm run
 * type-check` can't see it (TypeScript doesn't know what either
 * directive means). Requires `npm run build` to have already produced
 * dist/ - run as part of `npm run test:build`.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const distDir = path.resolve(__dirname, '../../dist')

describe('use client directive preservation', () => {
  it.each(['shared/A2UIClientBoundary.js', 'shared/A2UIClientBoundary.cjs'])(
    'keeps the "use client" directive at the top of %s',
    (file) => {
      const content = readFileSync(path.join(distDir, file), 'utf8')
      expect(content.trimStart().startsWith("'use client'")).toBe(true)
    }
  )

  it('server/index does not inline A2UIClientBoundary (imports it as a sibling module)', () => {
    const esm = readFileSync(path.join(distDir, 'server/index.js'), 'utf8')
    const cjs = readFileSync(path.join(distDir, 'server/index.cjs'), 'utf8')

    expect(esm).toContain("from '../shared/A2UIClientBoundary'")
    expect(cjs).toContain("require('../shared/A2UIClientBoundary')")
  })

  it('streaming/index does not inline A2UIClientBoundary either', () => {
    const esm = readFileSync(path.join(distDir, 'streaming/index.js'), 'utf8')
    const cjs = readFileSync(path.join(distDir, 'streaming/index.cjs'), 'utf8')

    expect(esm).toContain("from '../shared/A2UIClientBoundary'")
    expect(cjs).toContain("require('../shared/A2UIClientBoundary')")
  })

  it.each(['hooks/index.js', 'hooks/index.cjs'])('keeps the "use client" directive at the top of %s', (file) => {
    const content = readFileSync(path.join(distDir, file), 'utf8')
    expect(content.trimStart().startsWith("'use client'")).toBe(true)
  })
})

describe('use server directive preservation', () => {
  it.each(['actions/index.js', 'actions/index.cjs'])(
    'keeps the "use server" directive at the top of %s',
    (file) => {
      const content = readFileSync(path.join(distDir, file), 'utf8')
      expect(content.trimStart().startsWith("'use server'")).toBe(true)
    }
  )
})

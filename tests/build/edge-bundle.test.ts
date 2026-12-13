/**
 * Edge Bundle Constraints Test (#5)
 *
 * Mechanically checks the two acceptance criteria from issue #5 that
 * are actually checkable without a real Vercel/Cloudflare deployment:
 * bundle size and absence of Node.js-specific APIs. "Runs on Vercel
 * Edge Runtime" and "response time < 50ms" require a real edge
 * deployment to verify and aren't covered here. Requires `npm run
 * build` to have already produced dist/ - run as part of `npm run
 * test:build`.
 */
import { describe, it, expect } from 'vitest'
import { statSync, readFileSync } from 'node:fs'
import path from 'node:path'

const distDir = path.resolve(__dirname, '../../dist')
const MAX_EDGE_BUNDLE_BYTES = 50 * 1024

describe('edge bundle constraints', () => {
  it.each(['edge/index.js', 'edge/index.cjs'])('%s is under 50 KB', (file) => {
    const size = statSync(path.join(distDir, file)).size
    expect(size).toBeLessThan(MAX_EDGE_BUNDLE_BYTES)
  })

  it.each(['edge/index.js', 'edge/index.cjs'])('%s imports no Node.js built-in modules', (file) => {
    const content = readFileSync(path.join(distDir, file), 'utf8')
    // Matches both ESM (`from 'node:fs'` / `from 'fs'`) and CJS
    // (`require('node:fs')` / `require('fs')`) forms for the Node
    // built-ins this package could plausibly reach for (process.env
    // access itself doesn't require an import, so it's not checked
    // here - it's also valid on Edge Runtime).
    const nodeBuiltinPattern =
      /(?:from\s+['"]|require\(['"])node:|(?:from\s+['"]|require\(['"])(?:fs|http|https|net|tls|crypto|path|os|child_process|cluster|dgram|dns|readline|repl|stream|tty|v8|vm|zlib)['"]/
    expect(content).not.toMatch(nodeBuiltinPattern)
  })
})

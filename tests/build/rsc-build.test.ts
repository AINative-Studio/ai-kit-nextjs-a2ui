/**
 * RSC Build Regression Test (#2, #4)
 *
 * react-dom/server's renderToString can't exercise an async Server
 * Component the way Next.js's own RSC bundler does (confirmed: it
 * throws "Objects are not valid as a React child (found:
 * [object Promise])" for a plain async function component) - so the
 * only faithful way to catch a 'use client' boundary regression is a
 * real `next build` of a fixture app. This is slow (~20-30s) and
 * network-independent (every page here is force-dynamic, so the build
 * never actually calls an agent), kept out of the default `npm test`
 * run via `tests/build/` naming - run explicitly with
 * `npx vitest run tests/build/`.
 *
 * One `next build` invocation compiles every page in the fixture app
 * (app/page.tsx for A2UIServerRenderer, app/streaming/page.tsx for
 * A2UIStreamingRenderer) in a single pass, so both are covered here.
 */
import { describe, it, expect } from 'vitest'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { rm } from 'node:fs/promises'
import path from 'node:path'

const execFileAsync = promisify(execFile)
const fixtureDir = path.resolve(__dirname, '../fixtures/rsc-build-app')

describe('RSC build', () => {
  it('builds every fixture page without a "createContext is not a function" Server Component error', async () => {
    await rm(path.join(fixtureDir, '.next'), { recursive: true, force: true })

    const nextBin = path.resolve(__dirname, '../../node_modules/.bin/next')

    await expect(
      execFileAsync(nextBin, ['build'], { cwd: fixtureDir, timeout: 120_000 })
    ).resolves.toBeDefined()
  }, 150_000)
})

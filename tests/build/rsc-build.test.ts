/**
 * RSC Build Regression Test (#2, #4, #5, #6, #9)
 *
 * react-dom/server's renderToString can't exercise an async Server
 * Component the way Next.js's own RSC bundler does (confirmed: it
 * throws "Objects are not valid as a React child (found:
 * [object Promise])" for a plain async function component) - so the
 * only faithful way to catch a 'use client' boundary regression is a
 * real `next build` of a fixture app. This is slow (~20-30s), kept out
 * of the default `npm test` run via `tests/build/` naming - run
 * explicitly with `npx vitest run tests/build/`.
 *
 * One `next build` invocation compiles every page in the fixture app
 * (app/page.tsx for A2UIServerRenderer, app/streaming/page.tsx for
 * A2UIStreamingRenderer, app/api/a2ui/route.ts for A2UIEdgeHandler,
 * app/hooks-demo/page.tsx + ClientWidget.tsx for the hooks package) in
 * a single pass, so all four are covered here. For the edge route
 * specifically, a successful build is real evidence of edge
 * compatibility, not just a grep for Node API names: Next.js's build
 * step itself validates that a route marked `runtime = 'edge'` only
 * uses APIs the Edge Runtime actually supports, and fails the build if
 * it doesn't. Every page above is force-dynamic and never actually
 * calls an agent at build time, so this first test alone is
 * network-independent - but it also means it can't catch a bug that
 * only manifests when a component genuinely resolves and renders
 * through ComponentMapper, which the second test below exists for.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { rm } from 'node:fs/promises'
import path from 'node:path'
import { startTestAgent } from './testAgent'

const execFileAsync = promisify(execFile)
const fixtureDir = path.resolve(__dirname, '../fixtures/rsc-build-app')
const nextBin = path.resolve(__dirname, '../../node_modules/.bin/next')

describe('RSC build', () => {
  it('builds every fixture page without a "createContext is not a function" Server Component error', async () => {
    await rm(path.join(fixtureDir, '.next'), { recursive: true, force: true })

    const result = await execFileAsync(nextBin, ['build'], { cwd: fixtureDir, timeout: 120_000 })
    expect(result).toBeDefined()
    // Next.js's route summary marks an edge-runtime route with a
    // dynamic-function marker ('ƒ') and reports it at all only if the
    // build accepted it as edge-compatible.
    expect(result.stdout).toContain('/api/a2ui')
  }, 150_000)

  it('serves /streaming-live without an "Event handlers cannot be passed to Client Component props" error', async () => {
    // Reuses the .next build from the previous test (vitest runs
    // tests in a file sequentially by default) - a real `next start`
    // against a real connected agent is the only way to exercise
    // StreamedComponent's onAction default actually rendering through
    // ComponentMapper, which neither `next build` (never renders a
    // force-dynamic page) nor react-dom/server (can't run an async
    // Server Component at all) can catch.
    const agent = await startTestAgent([
      { id: 'a', type: 'text', properties: { value: 'Fast metric' } },
    ])
    const port = 3099

    const server = spawn(nextBin, ['start', '-p', String(port)], {
      cwd: fixtureDir,
      env: { ...process.env, STREAMING_LIVE_AGENT_URL: agent.url },
    })

    try {
      await waitForServerReady(server)

      const response = await fetch(`http://localhost:${port}/streaming-live`)
      const body = await response.text()

      expect(response.status).toBe(200)
      // A server-side rendering error inside a Suspense boundary never
      // reaches the client as plain text (Next.js only sends an
      // opaque numeric digest in production) - the component's props
      // DO still appear verbatim in the RSC payload's embedded JSON
      // even when rendering failed (React serializes props before
      // attempting to render), so a naive `body.toContain('Fast
      // metric')` passes whether or not the bug is present. The real
      // signal is the digest placeholder Next.js emits in place of a
      // boundary that errored (`data-dgst="..."` on the still-pending
      // fallback markup) and the resolved text's absence from the
      // actual rendered HTML (outside the <script> payload).
      expect(body).not.toMatch(/data-dgst="\d+"/)
      const renderedHtmlOnly = body.replace(/<script[\s\S]*?<\/script>/g, '')
      expect(renderedHtmlOnly).toContain('Fast metric')
    } finally {
      server.kill()
      await agent.close()
    }
  }, 60_000)

  describe('with a whole surface', () => {
    const texts = Array.from({ length: 25 }, (_, i) => ({
      id: `extra-${i}`,
      type: 'text',
      properties: { value: `Extra ${i}.` },
    }))
    const components = [
      { id: 'box', type: 'card', properties: { title: 'Card title' }, children: ['inside'] },
      { id: 'inside', type: 'text', properties: { value: 'Inside the card' } },
      ...texts,
    ]
    const port = 3098
    const visible = async (path: string) => {
      const response = await fetch(`http://localhost:${port}${path}`)
      return (await response.text()).replace(/<script[\s\S]*?<\/script>/g, '')
    }
    const count = (html: string, text: string) => html.split(text).length - 1

    let agent: Awaited<ReturnType<typeof startTestAgent>>
    let server: ReturnType<typeof spawn>

    beforeAll(async () => {
      agent = await startTestAgent(components)
      server = spawn(nextBin, ['start', '-p', String(port)], {
        cwd: fixtureDir,
        env: { ...process.env, STREAMING_LIVE_AGENT_URL: agent.url },
      })
      await waitForServerReady(server)
    }, 60_000)

    afterAll(async () => {
      server.kill()
      await agent.close().catch(() => {})
    })

    it('streams a child once, inside its parent, and every other component', async () => {
      const html = await visible('/streaming-live')
      expect(count(html, 'Card title')).toBe(1)
      expect(count(html, 'Inside the card')).toBe(1)
      expect(html).toContain('Extra 24.')
    })

    it('closes its agent connection after streaming', async () => {
      await visible('/streaming-live')
      await vi.waitFor(() => expect(agent.openConnections()).toBe(0), { timeout: 3000 })
    })

    it('puts the surface in the HTML of A2UIServerRenderer, and passes on the API key', async () => {
      const html = await visible('/server-live')
      expect(html).toContain('Inside the card')
      expect(html).not.toContain('Connecting to agent')
      expect(agent.requestedPaths).toContain('/?apiKey=server-secret')
    })

    it('says so, and does not hang, when the agent is unreachable', async () => {
      await agent.close().catch(() => {})
      const started = Date.now()
      const html = await visible('/streaming-live')
      expect(Date.now() - started).toBeLessThan(5000)
      expect(html).toContain('could not be loaded')
    }, 10_000)
  })
})

function waitForServerReady(server: ReturnType<typeof spawn>): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('next start did not become ready in time')), 30_000)

    const onData = (chunk: Buffer) => {
      if (chunk.toString().includes('Ready in')) {
        clearTimeout(timer)
        server.stdout?.off('data', onData)
        // A short grace period after Next.js logs "Ready" - the log
        // line fires before the listener is guaranteed to accept
        // connections on every platform.
        setTimeout(resolve, 300)
      }
    }

    server.stdout?.on('data', onData)
    server.on('error', (err) => {
      clearTimeout(timer)
      reject(err)
    })
    server.on('exit', (code) => {
      if (code !== null && code !== 0) {
        clearTimeout(timer)
        reject(new Error(`next start exited early with code ${code}`))
      }
    })
  })
}

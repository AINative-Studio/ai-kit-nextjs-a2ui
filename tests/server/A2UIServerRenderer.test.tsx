/**
 * A2UIServerRenderer Tests
 * TDD: RED phase - Write failing tests first
 *
 * A2UIServerRenderer is an async Server Component. react-dom/server's
 * renderToString can't execute an async component the way Next.js's
 * own RSC bundler does (confirmed: it throws "Objects are not valid
 * as a React child (found: [object Promise])" for a plain async
 * function component) - so this calls it directly as a plain async
 * function and inspects the returned element tree, which exercises
 * its actual logic (the fetchInitialSurface call and prop plumbing)
 * without needing a real React render pass. The 'use client' boundary
 * that makes this safe to import into a real Server Component tree is
 * covered separately by tests/build/rsc-build.test.ts, a real `next
 * build` of a fixture app - the only faithful way to catch that class
 * of regression.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { A2UIServerRenderer } from '../../src/server/A2UIServerRenderer'
import * as fetchInitialSurfaceModule from '../../src/server/fetchInitialSurface'

describe('A2UIServerRenderer', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('fetches the initial surface and passes it to A2UIRenderer as props', async () => {
    const spy = vi.spyOn(fetchInitialSurfaceModule, 'fetchInitialSurface').mockResolvedValue({
      surfaceId: 'surface-1',
      components: [{ id: 'text-1', type: 'text', properties: { value: 'Hello' } }],
      dataModel: { greeting: 'Hello' },
    })

    const element = await A2UIServerRenderer({ agentUrl: 'wss://agent.example.com' })

    expect(spy).toHaveBeenCalledWith('wss://agent.example.com', { timeoutMs: undefined })
    expect(element.props.agentUrl).toBe('wss://agent.example.com')
    expect(element.props.initialComponents).toEqual([
      { id: 'text-1', type: 'text', properties: { value: 'Hello' } },
    ])
    expect(element.props.initialDataModel).toEqual({ greeting: 'Hello' })
  })

  it('forwards a custom timeoutMs to fetchInitialSurface', async () => {
    const spy = vi.spyOn(fetchInitialSurfaceModule, 'fetchInitialSurface').mockResolvedValue({
      surfaceId: 'surface-1',
      components: [],
      dataModel: {},
    })

    await A2UIServerRenderer({ agentUrl: 'wss://agent.example.com', timeoutMs: 1000 })

    expect(spy).toHaveBeenCalledWith('wss://agent.example.com', { timeoutMs: 1000 })
  })

  it('propagates a rejection from fetchInitialSurface', async () => {
    vi.spyOn(fetchInitialSurfaceModule, 'fetchInitialSurface').mockRejectedValue(
      new Error('connection failed')
    )

    await expect(A2UIServerRenderer({ agentUrl: 'wss://agent.example.com' })).rejects.toThrow(
      'connection failed'
    )
  })
})

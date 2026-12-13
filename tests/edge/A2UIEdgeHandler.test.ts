/**
 * A2UIEdgeHandler Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { A2UIEdgeHandler } from '../../src/edge/A2UIEdgeHandler'
import * as sendAgentActionModule from '../../src/actions/sendAgentAction'
import * as fetchA2UIStateModule from '../../src/actions/fetchA2UIState'

describe('A2UIEdgeHandler', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns a function that handles a POST request as a userAction submission', async () => {
    const spy = vi.spyOn(sendAgentActionModule, 'sendAgentAction').mockResolvedValue({ ok: true })

    const handler = A2UIEdgeHandler({ agentUrl: 'wss://agent.example.com', apiKey: 'secret' })
    const request = new Request('https://example.com/api/a2ui', {
      method: 'POST',
      body: JSON.stringify({ surfaceId: 'surface-1', action: 'submit', data: { name: 'Ada' } }),
    })

    const response = await handler(request)

    expect(spy).toHaveBeenCalledWith({
      agentUrl: 'wss://agent.example.com',
      apiKey: 'secret',
      surfaceId: 'surface-1',
      action: 'submit',
      data: { name: 'Ada' },
    })
    expect(response).toBeInstanceOf(Response)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
  })

  it('handles a GET request by fetching the current agent state', async () => {
    const spy = vi
      .spyOn(fetchA2UIStateModule, 'fetchA2UIState')
      .mockResolvedValue({ surfaceId: 's', components: [], dataModel: {} })

    const handler = A2UIEdgeHandler({ agentUrl: 'wss://agent.example.com' })
    const request = new Request('https://example.com/api/a2ui', { method: 'GET' })

    const response = await handler(request)

    expect(spy).toHaveBeenCalledWith({ agentUrl: 'wss://agent.example.com', apiKey: undefined })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ surfaceId: 's', components: [], dataModel: {} })
  })

  it('returns a 400 response for a POST request with an invalid body', async () => {
    const handler = A2UIEdgeHandler({ agentUrl: 'wss://agent.example.com' })
    const request = new Request('https://example.com/api/a2ui', {
      method: 'POST',
      body: 'not json',
    })

    const response = await handler(request)
    expect(response.status).toBe(400)
  })

  it('returns a 400 response for a POST request with valid JSON in the wrong shape', async () => {
    const handler = A2UIEdgeHandler({ agentUrl: 'wss://agent.example.com' })
    const request = new Request('https://example.com/api/a2ui', {
      method: 'POST',
      body: JSON.stringify({ foo: 'bar' }),
    })

    const response = await handler(request)
    expect(response.status).toBe(400)
    const body = await response.json()
    expect(body.error).toContain('surfaceId')
  })

  it('returns a 500 response when fetchA2UIState rejects on GET', async () => {
    vi.spyOn(fetchA2UIStateModule, 'fetchA2UIState').mockRejectedValue(new Error('agent unreachable'))

    const handler = A2UIEdgeHandler({ agentUrl: 'wss://agent.example.com' })
    const request = new Request('https://example.com/api/a2ui', { method: 'GET' })

    const response = await handler(request)
    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body.error).toContain('agent unreachable')
  })

  it('returns a 500 response when sendAgentAction rejects', async () => {
    vi.spyOn(sendAgentActionModule, 'sendAgentAction').mockRejectedValue(new Error('connection failed'))

    const handler = A2UIEdgeHandler({ agentUrl: 'wss://agent.example.com' })
    const request = new Request('https://example.com/api/a2ui', {
      method: 'POST',
      body: JSON.stringify({ surfaceId: 's', action: 'submit', data: {} }),
    })

    const response = await handler(request)
    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body.error).toContain('connection failed')
  })

  it('returns a 405 response for an unsupported method', async () => {
    const handler = A2UIEdgeHandler({ agentUrl: 'wss://agent.example.com' })
    const request = new Request('https://example.com/api/a2ui', { method: 'DELETE' })

    const response = await handler(request)
    expect(response.status).toBe(405)
  })
})

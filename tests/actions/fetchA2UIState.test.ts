/**
 * fetchA2UIState Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { fetchA2UIState } from '../../src/actions/fetchA2UIState'

let lastWebSocketInstance: MockWebSocket | null = null
let constructedUrls: string[] = []

class MockWebSocket {
  static CONNECTING = 0
  static OPEN = 1
  static CLOSING = 2
  static CLOSED = 3

  readyState = MockWebSocket.CONNECTING
  onopen: ((event: Event) => void) | null = null
  onclose: ((event: CloseEvent) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent) => void) | null = null
  closeCalls = 0

  constructor(public url: string) {
    lastWebSocketInstance = this
    constructedUrls.push(url)
    setTimeout(() => {
      this.readyState = MockWebSocket.OPEN
      if (this.onopen) this.onopen(new Event('open'))
    }, 10)
  }

  send(): void {}

  close(): void {
    this.closeCalls += 1
    this.readyState = MockWebSocket.CLOSED
    if (this.onclose) this.onclose(new CloseEvent('close'))
  }
}

class MockCloseEvent extends Event {
  constructor(type: string) {
    super(type)
  }
}
;(globalThis as unknown as { CloseEvent: typeof MockCloseEvent }).CloseEvent = MockCloseEvent
;(globalThis as unknown as { WebSocket: typeof MockWebSocket }).WebSocket = MockWebSocket

describe('fetchA2UIState', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    lastWebSocketInstance = null
    constructedUrls = []
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns the agent surface as a plain JSON-serializable object', async () => {
    const promise = fetchA2UIState({ agentUrl: 'wss://agent.example.com' })

    await vi.waitFor(() => expect(lastWebSocketInstance).not.toBeNull())
    await vi.waitFor(() => expect(lastWebSocketInstance!.readyState).toBe(MockWebSocket.OPEN))

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [{ id: 'text-1', type: 'text', properties: { value: 'Hello' } }],
          dataModel: { greeting: 'Hello' },
        }),
      })
    )

    const result = await promise
    expect(JSON.parse(JSON.stringify(result))).toEqual(result)
    expect(result.surfaceId).toBe('surface-1')
    expect(result.components).toHaveLength(1)
    expect(result.dataModel).toEqual({ greeting: 'Hello' })
    expect(lastWebSocketInstance!.closeCalls).toBe(1)
  })

  it('appends apiKey as a query parameter', async () => {
    const promise = fetchA2UIState({ agentUrl: 'wss://agent.example.com', apiKey: 'secret-abc' })

    await vi.waitFor(() => expect(lastWebSocketInstance).not.toBeNull())
    await vi.waitFor(() => expect(lastWebSocketInstance!.readyState).toBe(MockWebSocket.OPEN))
    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({ type: 'createSurface', surfaceId: 's', components: [], dataModel: {} }),
      })
    )
    await promise

    expect(constructedUrls[0]).toContain('apiKey=secret-abc')
  })
})

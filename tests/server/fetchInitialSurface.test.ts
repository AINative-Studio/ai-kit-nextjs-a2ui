/**
 * fetchInitialSurface Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { fetchInitialSurface } from '../../src/server/fetchInitialSurface'

let lastWebSocketInstance: MockWebSocket | null = null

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

describe('fetchInitialSurface', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    lastWebSocketInstance = null
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('connects, waits for createSurface, and disconnects', async () => {
    const promise = fetchInitialSurface('wss://agent.example.com')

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
    expect(result.components).toHaveLength(1)
    expect(result.dataModel).toEqual({ greeting: 'Hello' })
    expect(result.surfaceId).toBe('surface-1')
    expect(lastWebSocketInstance!.closeCalls).toBe(1)
  })

  it('rejects with a timeout error if no createSurface arrives in time', async () => {
    const promise = fetchInitialSurface('wss://agent.example.com', { timeoutMs: 50 })
    await expect(promise).rejects.toThrow(/timed out/i)
  })

  it('rejects when the transport emits an error before connecting', async () => {
    class FailingWebSocket extends MockWebSocket {
      constructor(url: string) {
        super(url)
        setTimeout(() => {
          if (this.onerror) this.onerror(new Event('error'))
        }, 5)
      }
    }
    ;(globalThis as unknown as { WebSocket: typeof MockWebSocket }).WebSocket = FailingWebSocket as unknown as typeof MockWebSocket

    await expect(fetchInitialSurface('wss://agent.example.com', { timeoutMs: 500 })).rejects.toThrow()

    ;(globalThis as unknown as { WebSocket: typeof MockWebSocket }).WebSocket = MockWebSocket
  })

  it('wraps a non-Error rejection (e.g. a thrown string) in a real Error', async () => {
    class ThrowingWebSocket {
      constructor() {
        // eslint-disable-next-line @typescript-eslint/no-throw-literal
        throw 'constructor exploded'
      }
    }
    ;(globalThis as unknown as { WebSocket: unknown }).WebSocket = ThrowingWebSocket

    await expect(fetchInitialSurface('wss://agent.example.com')).rejects.toThrow('constructor exploded')

    ;(globalThis as unknown as { WebSocket: typeof MockWebSocket }).WebSocket = MockWebSocket
  })
})

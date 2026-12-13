/**
 * sendAgentAction Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { sendAgentAction } from '../../src/actions/sendAgentAction'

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
  sent: string[] = []
  closeCalls = 0

  constructor(public url: string) {
    lastWebSocketInstance = this
    constructedUrls.push(url)
    setTimeout(() => {
      this.readyState = MockWebSocket.OPEN
      if (this.onopen) this.onopen(new Event('open'))
    }, 10)
  }

  send(data: string): void {
    this.sent.push(data)
  }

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

describe('sendAgentAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    lastWebSocketInstance = null
    constructedUrls = []
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('connects, sends a userAction message, and disconnects after a response', async () => {
    const promise = sendAgentAction({
      agentUrl: 'wss://agent.example.com',
      surfaceId: 'surface-1',
      action: 'submit',
      data: { name: 'Ada' },
    })

    await vi.waitFor(() => expect(lastWebSocketInstance).not.toBeNull())
    await vi.waitFor(() => expect(lastWebSocketInstance!.readyState).toBe(MockWebSocket.OPEN))

    expect(lastWebSocketInstance!.sent).toHaveLength(1)
    const sentMessage = JSON.parse(lastWebSocketInstance!.sent[0])
    expect(sentMessage).toMatchObject({
      type: 'userAction',
      surfaceId: 'surface-1',
      action: 'submit',
      context: { name: 'Ada' },
    })

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'updateDataModel',
          surfaceId: 'surface-1',
          updates: [{ path: '/status', operation: 'set', value: 'ok' }],
        }),
      })
    )

    const result = await promise
    expect(result.ok).toBe(true)
    expect(lastWebSocketInstance!.closeCalls).toBe(1)
  })

  it('appends apiKey as a query parameter, never returning it in the result', async () => {
    const promise = sendAgentAction({
      agentUrl: 'wss://agent.example.com',
      apiKey: 'secret-key-123',
      surfaceId: 'surface-1',
      action: 'submit',
      data: {},
    })

    await vi.waitFor(() => expect(lastWebSocketInstance).not.toBeNull())
    await vi.waitFor(() => expect(lastWebSocketInstance!.readyState).toBe(MockWebSocket.OPEN))
    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({ type: 'updateDataModel', surfaceId: 'surface-1', updates: [] }),
      })
    )

    const result = await promise

    expect(constructedUrls[0]).toContain('apiKey=secret-key-123')
    expect(JSON.stringify(result)).not.toContain('secret-key-123')
  })

  it('rejects with a timeout error if no response arrives in time', async () => {
    const promise = sendAgentAction({
      agentUrl: 'wss://agent.example.com',
      surfaceId: 'surface-1',
      action: 'submit',
      data: {},
      timeoutMs: 50,
    })

    await expect(promise).rejects.toThrow(/timed out/i)
  })

  it('rejects when the transport emits an error', async () => {
    class FailingWebSocket extends MockWebSocket {
      constructor(url: string) {
        super(url)
        setTimeout(() => {
          if (this.onerror) this.onerror(new Event('error'))
        }, 5)
      }
    }
    ;(globalThis as unknown as { WebSocket: typeof MockWebSocket }).WebSocket = FailingWebSocket as unknown as typeof MockWebSocket

    await expect(
      sendAgentAction({
        agentUrl: 'wss://agent.example.com',
        surfaceId: 'surface-1',
        action: 'submit',
        data: {},
        timeoutMs: 500,
      })
    ).rejects.toThrow()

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

    await expect(
      sendAgentAction({
        agentUrl: 'wss://agent.example.com',
        surfaceId: 'surface-1',
        action: 'submit',
        data: {},
      })
    ).rejects.toThrow('constructor exploded')

    ;(globalThis as unknown as { WebSocket: typeof MockWebSocket }).WebSocket = MockWebSocket
  })
})

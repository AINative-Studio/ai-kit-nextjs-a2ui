/**
 * createStreamingSurface Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createStreamingSurface } from '../../src/streaming/createStreamingSurface'
import { A2UITransport } from '@ainative/ai-kit-a2ui-core/transport'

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

async function waitUntilOpen() {
  await vi.waitFor(() => expect(lastWebSocketInstance).not.toBeNull())
  await vi.waitFor(() => expect(lastWebSocketInstance!.readyState).toBe(MockWebSocket.OPEN))
}

async function readSuccessfully<T>(read: () => T): Promise<T> {
  for (let i = 0; i < 10; i++) {
    try {
      return read()
    } catch (thrown) {
      if (thrown instanceof Promise) {
        await thrown
        continue
      }
      throw thrown
    }
  }
  throw new Error('read() did not resolve after 10 attempts')
}

describe('createStreamingSurface', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    lastWebSocketInstance = null
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('resolves componentAt(0) once createSurface arrives, before later components', async () => {
    const surface = createStreamingSurface('wss://agent.example.com')
    await waitUntilOpen()

    const resource0 = surface.componentAt(0)
    expect(() => resource0.read()).toThrow()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [{ id: 'a', type: 'text', properties: { value: 'First' } }],
          dataModel: {},
        }),
      })
    )

    const component = await readSuccessfully(() => resource0.read())
    expect(component.id).toBe('a')

    surface.disconnect()
  })

  it('resolves a later component slot only after an updateComponents add arrives', async () => {
    const surface = createStreamingSurface('wss://agent.example.com')
    await waitUntilOpen()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [{ id: 'a', type: 'text', properties: { value: 'First' } }],
          dataModel: {},
        }),
      })
    )
    await readSuccessfully(() => surface.componentAt(0).read())

    const resource1 = surface.componentAt(1)
    expect(() => resource1.read()).toThrow()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'updateComponents',
          surfaceId: 'surface-1',
          updates: [{ id: 'b', operation: 'add', component: { id: 'b', type: 'text', properties: { value: 'Second' } } }],
        }),
      })
    )

    const component = await readSuccessfully(() => resource1.read())
    expect(component.id).toBe('b')

    surface.disconnect()
  })

  it('resolves expectedCount from createSurface', async () => {
    const surface = createStreamingSurface('wss://agent.example.com')
    await waitUntilOpen()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [
            { id: 'a', type: 'text', properties: {} },
            { id: 'b', type: 'text', properties: {} },
          ],
          dataModel: {},
        }),
      })
    )

    await expect(surface.expectedCount).resolves.toBe(2)
    surface.disconnect()
  })

  it('updates the data model via JSON Pointer semantics and notifies listeners', async () => {
    const surface = createStreamingSurface('wss://agent.example.com')
    await waitUntilOpen()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [],
          dataModel: { order: { status: 'pending' } },
        }),
      })
    )

    const listener = vi.fn()
    surface.onDataModelChange(listener)

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'updateDataModel',
          surfaceId: 'surface-1',
          updates: [{ path: '/order/status', operation: 'set', value: 'shipped' }],
        }),
      })
    )

    expect(listener).toHaveBeenCalled()
    expect(surface.getDataModel()).toEqual({ order: { status: 'shipped' } })

    surface.disconnect()
  })

  it('removes a path from the data model via a "remove" update operation', async () => {
    const surface = createStreamingSurface('wss://agent.example.com')
    await waitUntilOpen()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [],
          dataModel: { order: { status: 'pending' } },
        }),
      })
    )

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'updateDataModel',
          surfaceId: 'surface-1',
          updates: [{ path: '/order/status', operation: 'remove' }],
        }),
      })
    )

    expect(surface.getDataModel()).toEqual({ order: {} })

    surface.disconnect()
  })

  it('rejects all pending slots when transport.connect() itself rejects', async () => {
    const connectSpy = vi.spyOn(A2UITransport.prototype, 'connect').mockRejectedValue(new Error('connect failed'))

    const surface = createStreamingSurface('wss://agent.example.com')
    const resource0 = surface.componentAt(0)

    await expect(
      (async () => {
        for (let i = 0; i < 10; i++) {
          try {
            resource0.read()
          } catch (thrown) {
            if (thrown instanceof Promise) {
              await thrown
              continue
            }
            throw thrown
          }
        }
        throw new Error('read() did not reject after 10 attempts')
      })()
    ).rejects.toThrow('connect failed')

    connectSpy.mockRestore()
  })

  it('rejects all pending slots when the transport errors', async () => {
    const surface = createStreamingSurface('wss://agent.example.com')
    await waitUntilOpen()

    const resource0 = surface.componentAt(0)
    lastWebSocketInstance!.onerror!(new Event('error'))

    await expect(
      (async () => {
        try {
          resource0.read()
        } catch (thrown) {
          if (thrown instanceof Promise) await thrown
          throw new Error('rethrow-check')
        }
      })()
    ).rejects.toThrow()

    surface.disconnect()
  })

  it('disconnects the underlying transport', async () => {
    const surface = createStreamingSurface('wss://agent.example.com')
    await waitUntilOpen()

    surface.disconnect()
    expect(lastWebSocketInstance!.closeCalls).toBe(1)
  })

  // Issue #23: A2UIStreamingRenderer has no path to deliver a later
  // updateDataModel push to an already-rendered client, since it's an
  // async Server Component that renders once per request. The
  // documented escape hatch (README + this module's own docblock) is
  // for a consumer to call createStreamingSurface directly from a
  // Client Component and subscribe via onDataModelChange, entirely
  // independent of A2UIStreamingRenderer. This proves that escape
  // hatch actually works across multiple push cycles, the same shape
  // as the issue's real repro (an agent pushing updateDataModel on an
  // interval).
  it('delivers multiple live updateDataModel pushes to an onDataModelChange subscriber, independent of any renderer', async () => {
    const surface = createStreamingSurface('wss://agent.example.com')
    await waitUntilOpen()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [],
          dataModel: { ticks: 0 },
        }),
      })
    )

    const seen: Array<Record<string, unknown>> = []
    const unsubscribe = surface.onDataModelChange(() => {
      seen.push(surface.getDataModel())
    })

    for (let tick = 1; tick <= 3; tick++) {
      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'updateDataModel',
            surfaceId: 'surface-1',
            updates: [{ path: '/ticks', operation: 'set', value: tick }],
          }),
        })
      )
    }

    expect(seen).toEqual([{ ticks: 1 }, { ticks: 2 }, { ticks: 3 }])
    expect(surface.getDataModel()).toEqual({ ticks: 3 })

    unsubscribe()
    // After unsubscribing, further pushes must not notify the removed listener.
    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'updateDataModel',
          surfaceId: 'surface-1',
          updates: [{ path: '/ticks', operation: 'set', value: 4 }],
        }),
      })
    )
    expect(seen).toHaveLength(3)
    expect(surface.getDataModel()).toEqual({ ticks: 4 })

    surface.disconnect()
  })

  it('rejects expectedCount when the connection fails', async () => {
    const connectSpy = vi.spyOn(A2UITransport.prototype, 'connect').mockRejectedValue(new Error('connect failed'))
    await expect(createStreamingSurface('wss://agent.example.com').expectedCount).rejects.toThrow('connect failed')
    connectSpy.mockRestore()
  })

  it('rejects expectedCount when the agent never sends a surface', async () => {
    const surface = createStreamingSurface('wss://agent.example.com', { timeoutMs: 30 })
    await expect(surface.expectedCount).rejects.toThrow('timed out after 30ms')
  })

  it('lists the components that have arrived', async () => {
    const surface = createStreamingSurface('wss://agent.example.com')
    await waitUntilOpen()
    expect(surface.getComponents()).toEqual([])
    const components = [{ id: 'a', type: 'text' }, { id: 'b', type: 'text' }]
    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', { data: JSON.stringify({ type: 'createSurface', surfaceId: 's', components }) })
    )
    await surface.expectedCount
    expect(surface.getComponents()).toEqual(components)
    surface.disconnect()
  })
})

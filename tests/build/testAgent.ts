/**
 * A minimal real WebSocket server speaking just enough of the A2UI
 * protocol for tests/build/rsc-build.test.ts's live-request test - a
 * genuine `ws` server (not a mock), since the bug it exists to catch
 * ("Event handlers cannot be passed to Client Component props") only
 * manifests once a component actually resolves and renders through
 * ComponentMapper inside a real Next.js server response, which a
 * never-connecting agentUrl (as used by the rest of this fixture
 * app's pages) can't exercise.
 */
import { WebSocketServer } from 'ws'

export interface TestAgent {
  url: string
  /** Connections that are still open */
  openConnections(): number
  /** The path each connection asked for, including its query */
  requestedPaths: string[]
  close(): Promise<void>
}

export function startTestAgent(components: Array<{ id: string; type: string; properties?: Record<string, unknown>; children?: string[] }>): Promise<TestAgent> {
  const requestedPaths: string[] = []
  return new Promise((resolve) => {
    const wss = new WebSocketServer({ port: 0 }, () => {
      const address = wss.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({
        url: `ws://localhost:${port}`,
        openConnections: () => wss.clients.size,
        requestedPaths,
        close: () =>
          new Promise((closeResolve, closeReject) => {
            wss.close((err) => (err ? closeReject(err) : closeResolve()))
          }),
      })
    })

    wss.on('connection', (socket, request) => {
      requestedPaths.push(request.url ?? '')
      socket.send(
        JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components,
          dataModel: {},
        })
      )
    })
  })
}

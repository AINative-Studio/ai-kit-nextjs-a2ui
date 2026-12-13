/**
 * fetchInitialSurface
 * Opens a one-shot WebSocket connection to an A2UI agent, waits for its
 * initial createSurface message, then disconnects - used by
 * A2UIServerRenderer to pre-render the agent's starting UI on the
 * server for SEO, before the client takes over the live connection.
 * Also the implementation behind actions/fetchA2UIState, the
 * client-triggered Server Action equivalent of this same operation.
 */
import type { A2UIComponent, A2UIMessage } from '@ainative/ai-kit-a2ui-core/types'
import { A2UITransport } from '@ainative/ai-kit-a2ui-core/transport'
import { buildAgentUrl } from '../shared/buildAgentUrl'

export interface InitialSurface {
  surfaceId: string
  components: A2UIComponent[]
  dataModel: Record<string, unknown>
}

export interface FetchInitialSurfaceOptions {
  /** How long to wait for createSurface before rejecting. Default 5000ms. */
  timeoutMs?: number
  /** Optional API key, sent as a query parameter (see sendAgentAction's docs for why). */
  apiKey?: string
}

/**
 * Connects to `agentUrl`, resolves with the agent's first createSurface
 * message, and disconnects. Rejects if the connection errors or no
 * createSurface arrives within `timeoutMs`.
 */
export function fetchInitialSurface(
  agentUrl: string,
  options: FetchInitialSurfaceOptions = {}
): Promise<InitialSurface> {
  const { timeoutMs = 5000, apiKey } = options

  return new Promise((resolve, reject) => {
    const transport = new A2UITransport(buildAgentUrl(agentUrl, apiKey))
    let settled = false

    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      transport.disconnect()
      reject(new Error(`fetchInitialSurface timed out after ${timeoutMs}ms waiting for createSurface`))
    }, timeoutMs)

    function settle(fn: () => void) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      fn()
    }

    transport.on('error', (err: Error) => {
      settle(() => {
        transport.disconnect()
        reject(err)
      })
    })

    transport.on('createSurface', (message: A2UIMessage) => {
      if (message.type === 'createSurface') {
        settle(() => {
          transport.disconnect()
          resolve({
            surfaceId: message.surfaceId,
            components: message.components,
            dataModel: message.dataModel || {},
          })
        })
      }
    })

    transport.connect().catch((err: unknown) => {
      settle(() => {
        transport.disconnect()
        reject(err instanceof Error ? err : new Error(String(err)))
      })
    })
  })
}

/**
 * sendAgentAction
 * Server-only helper for sending a userAction to an A2UI agent and
 * waiting for its first response. Intended to be called from within a
 * 'use server' Server Action (see actions/index.ts's re-export and
 * the module docblock there) so the agent URL and API key never reach
 * client code - only this function's JSON-serializable result does.
 */
import type { A2UIMessage } from '@ainative/ai-kit-a2ui-core/types'
import { A2UITransport } from '@ainative/ai-kit-a2ui-core/transport'
import { buildAgentUrl } from '../shared/buildAgentUrl'

export interface SendAgentActionOptions {
  /** The agent's WebSocket URL. Read from a server-only env var - never passed from the client. */
  agentUrl: string
  /**
   * Optional API key, sent to the agent as a `apiKey` query parameter
   * on the WebSocket URL (the only place a WebSocket handshake can
   * carry credentials a browser client could set itself, since custom
   * headers aren't available - this function runs server-side, so the
   * key is never exposed to the browser regardless). Read from a
   * server-only env var - never passed from the client.
   */
  apiKey?: string
  /** The surface the action applies to. */
  surfaceId: string
  /** The action name, as declared by the component that triggered it. */
  action: string
  /** Arbitrary JSON-serializable context for the action. */
  data: Record<string, unknown>
  /** How long to wait for the agent's response before rejecting. Default 5000ms. */
  timeoutMs?: number
}

export interface SendAgentActionResult {
  ok: true
  /** The first message the agent sent back after the action, if any. */
  response?: A2UIMessage
}

/**
 * Connects to `agentUrl`, sends a userAction message, resolves with
 * the agent's next message (or `{ ok: true }` alone if the agent sends
 * nothing back before the connection would otherwise idle), and
 * disconnects. Rejects if the connection errors or no response
 * arrives within `timeoutMs`.
 */
export function sendAgentAction(options: SendAgentActionOptions): Promise<SendAgentActionResult> {
  const { agentUrl, apiKey, surfaceId, action, data, timeoutMs = 5000 } = options

  return new Promise((resolve, reject) => {
    const transport = new A2UITransport(buildAgentUrl(agentUrl, apiKey))
    let settled = false

    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      transport.disconnect()
      reject(new Error(`sendAgentAction timed out after ${timeoutMs}ms waiting for a response`))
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

    transport.on('message', (message: A2UIMessage) => {
      settle(() => {
        transport.disconnect()
        resolve({ ok: true, response: message })
      })
    })

    transport
      .connect()
      .then(() => {
        transport.send({
          type: 'userAction',
          surfaceId,
          action,
          context: data,
          dataModel: {},
        })
      })
      .catch((err: unknown) => {
        settle(() => {
          transport.disconnect()
          reject(err instanceof Error ? err : new Error(String(err)))
        })
      })
  })
}

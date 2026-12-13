/**
 * A2UIEdgeHandler
 * Creates a Next.js App Router Route Handler for exposing agent
 * communication over HTTP, for contexts that need a plain HTTP
 * endpoint instead of (or alongside) Server Actions - e.g. a public
 * API route, or a client that isn't a React component at all. Built
 * only on sendAgentAction/fetchA2UIState and the Web-standard
 * Request/Response (no Node.js APIs: no `http`, `fs`, `process`
 * beyond reading env vars, which Edge Runtime also supports) so the
 * returned handler runs on Vercel's or any other Web-standard Edge
 * Runtime, not just Node.js.
 *
 * @example
 * ```ts
 * // app/api/a2ui/route.ts
 * import { A2UIEdgeHandler } from '@ainative/ai-kit-nextjs-a2ui/edge'
 *
 * export const runtime = 'edge'
 *
 * const handler = A2UIEdgeHandler({
 *   agentUrl: process.env.AGENT_URL!,
 *   apiKey: process.env.AGENT_API_KEY,
 * })
 *
 * export const GET = handler
 * export const POST = handler
 * ```
 */
import { sendAgentAction } from '../actions/sendAgentAction'
import { fetchA2UIState } from '../actions/fetchA2UIState'

export interface A2UIEdgeHandlerOptions {
  /** The agent's WebSocket URL. */
  agentUrl: string
  /** Optional API key, forwarded the same way sendAgentAction/fetchA2UIState use it. */
  apiKey?: string
}

interface SubmitActionBody {
  surfaceId: string
  action: string
  data: Record<string, unknown>
}

function isSubmitActionBody(value: unknown): value is SubmitActionBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>)['surfaceId'] === 'string' &&
    typeof (value as Record<string, unknown>)['action'] === 'string' &&
    typeof (value as Record<string, unknown>)['data'] === 'object'
  )
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

/**
 * Returns a `(request: Request) => Promise<Response>` handler: a
 * GET request fetches the agent's current state, a POST request with
 * a `{ surfaceId, action, data }` JSON body submits a userAction. Any
 * other method gets a 405.
 */
export function A2UIEdgeHandler(options: A2UIEdgeHandlerOptions): (request: Request) => Promise<Response> {
  const { agentUrl, apiKey } = options

  return async function handler(request: Request): Promise<Response> {
    if (request.method === 'GET') {
      try {
        const state = await fetchA2UIState({ agentUrl, apiKey })
        return json(state, 200)
      } catch (err) {
        return json({ error: err instanceof Error ? err.message : String(err) }, 500)
      }
    }

    if (request.method === 'POST') {
      let body: unknown
      try {
        body = await request.json()
      } catch {
        return json({ error: 'Request body must be valid JSON' }, 400)
      }

      if (!isSubmitActionBody(body)) {
        return json({ error: 'Request body must be { surfaceId, action, data }' }, 400)
      }

      try {
        const result = await sendAgentAction({
          agentUrl,
          apiKey,
          surfaceId: body.surfaceId,
          action: body.action,
          data: body.data,
        })
        return json(result, 200)
      } catch (err) {
        return json({ error: err instanceof Error ? err.message : String(err) }, 500)
      }
    }

    return json({ error: `Method ${request.method} not supported` }, 405)
  }
}

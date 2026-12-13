'use server'

/**
 * a2ui
 * The actual Server Actions a Next.js app imports and calls from
 * Client Components. These are the only functions in this package
 * marked 'use server' - everything else in actions/ is a plain
 * server-only helper these call into, kept separate so it can be unit
 * tested without needing a real Next.js Server Actions runtime (which
 * - like the async Server Component rendering covered by
 * tests/build/rsc-build.test.ts - only exists inside Next.js itself,
 * not in react-dom/server or a plain Node test).
 *
 * @example
 * ```tsx
 * 'use client'
 * import { submitAgentAction } from '@ainative/ai-kit-nextjs-a2ui/actions'
 *
 * async function handleSubmit(formData: FormData) {
 *   const result = await submitAgentAction({
 *     surfaceId: 'order-form',
 *     action: 'submit',
 *     data: Object.fromEntries(formData),
 *   })
 * }
 * ```
 */
import { sendAgentAction as sendAgentActionImpl } from './sendAgentAction'
import { fetchA2UIState as fetchA2UIStateImpl } from './fetchA2UIState'
import type { SendAgentActionResult } from './sendAgentAction'
import type { A2UIState } from './fetchA2UIState'

export interface SubmitAgentActionInput {
  surfaceId: string
  action: string
  data: Record<string, unknown>
}

/**
 * Sends a userAction to the agent configured via AGENT_URL (and
 * optionally AGENT_API_KEY) server-side env vars. The agent URL and
 * API key are read here, inside the Server Action, and never passed
 * in from the client - callers only ever provide the action's own
 * data.
 */
export async function submitAgentAction(input: SubmitAgentActionInput): Promise<SendAgentActionResult> {
  const agentUrl = process.env['AGENT_URL']
  if (!agentUrl) {
    throw new Error('submitAgentAction: the AGENT_URL environment variable is not set')
  }

  return sendAgentActionImpl({
    agentUrl,
    apiKey: process.env['AGENT_API_KEY'],
    surfaceId: input.surfaceId,
    action: input.action,
    data: input.data,
  })
}

/**
 * Fetches the agent's current surface, using the same AGENT_URL/
 * AGENT_API_KEY environment variables as submitAgentAction.
 */
export async function getAgentState(): Promise<A2UIState> {
  const agentUrl = process.env['AGENT_URL']
  if (!agentUrl) {
    throw new Error('getAgentState: the AGENT_URL environment variable is not set')
  }

  return fetchA2UIStateImpl({
    agentUrl,
    apiKey: process.env['AGENT_API_KEY'],
  })
}

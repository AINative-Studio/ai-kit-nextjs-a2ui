/**
 * @ainative/ai-kit-nextjs-a2ui/actions
 * Server Actions for secure agent communication - import these into a
 * Client Component and call them directly; the agent URL and any API
 * key stay server-side (read from AGENT_URL/AGENT_API_KEY env vars
 * inside the action itself).
 */
export { submitAgentAction, getAgentState } from './a2ui'
export type { SubmitAgentActionInput } from './a2ui'
export { sendAgentAction } from './sendAgentAction'
export type { SendAgentActionOptions, SendAgentActionResult } from './sendAgentAction'
export { fetchA2UIState } from './fetchA2UIState'
export type { FetchA2UIStateOptions, A2UIState } from './fetchA2UIState'

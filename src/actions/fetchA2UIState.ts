/**
 * fetchA2UIState
 * Server-only helper for fetching an agent's current surface state.
 * Intended to be called from within a 'use server' Server Action (see
 * actions/index.ts) so the agent URL and API key never reach client
 * code - only this function's JSON-serializable result does.
 *
 * A thin wrapper over server/fetchInitialSurface, which already does
 * exactly this (connect, wait for createSurface, disconnect) for
 * A2UIServerRenderer - this just exposes it under the actions/
 * subpath and name the issue this implements calls for.
 */
import { fetchInitialSurface, type InitialSurface } from '../server/fetchInitialSurface'

export interface FetchA2UIStateOptions {
  /** The agent's WebSocket URL. Read from a server-only env var - never passed from the client. */
  agentUrl: string
  /** Optional API key, sent as a query parameter (see sendAgentAction's docs for why). */
  apiKey?: string
  /** How long to wait for createSurface before rejecting. Default 5000ms. */
  timeoutMs?: number
}

export type A2UIState = InitialSurface

export function fetchA2UIState(options: FetchA2UIStateOptions): Promise<A2UIState> {
  const { agentUrl, apiKey, timeoutMs } = options
  return fetchInitialSurface(agentUrl, { apiKey, timeoutMs })
}

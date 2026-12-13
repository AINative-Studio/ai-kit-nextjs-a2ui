/**
 * Appends an optional API key to an agent WebSocket URL as a query
 * parameter - the only place a WebSocket handshake can carry a
 * credential, since custom headers aren't available to a WebSocket
 * client. Shared by sendAgentAction and fetchA2UIState so both
 * Server Actions authenticate the same way.
 */
export function buildAgentUrl(agentUrl: string, apiKey: string | undefined): string {
  if (!apiKey) return agentUrl
  const separator = agentUrl.includes('?') ? '&' : '?'
  return `${agentUrl}${separator}apiKey=${encodeURIComponent(apiKey)}`
}

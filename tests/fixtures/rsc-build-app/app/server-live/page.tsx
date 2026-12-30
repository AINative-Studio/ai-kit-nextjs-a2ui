import { A2UIServerRenderer } from '../../../../../src/server/A2UIServerRenderer'

export const dynamic = 'force-dynamic'

export default function ServerLivePage() {
  const agentUrl = process.env['STREAMING_LIVE_AGENT_URL'] || 'ws://localhost:1'
  return <A2UIServerRenderer agentUrl={agentUrl} apiKey="server-secret" />
}

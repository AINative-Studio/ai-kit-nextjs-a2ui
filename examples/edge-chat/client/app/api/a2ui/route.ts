import { A2UIEdgeHandler } from '@ainative/ai-kit-nextjs-a2ui/edge'

// Edge Runtime, not Node.js - the whole point of this example.
// A2UIEdgeHandler is built only on Web-standard Request/Response (see
// its own docblock), so this route compiles and runs under Edge.
export const runtime = 'edge'

const handler = A2UIEdgeHandler({
  agentUrl: process.env['AGENT_URL'] || 'ws://localhost:8795',
  apiKey: process.env['AGENT_API_KEY'],
})

export const GET = handler
export const POST = handler

import { A2UIEdgeHandler } from '../../../../../../src/edge/A2UIEdgeHandler'

export const runtime = 'edge'

const handler = A2UIEdgeHandler({ agentUrl: 'wss://example.com' })

export const GET = handler
export const POST = handler

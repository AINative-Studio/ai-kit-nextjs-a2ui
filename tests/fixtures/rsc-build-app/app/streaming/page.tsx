import { A2UIStreamingRenderer } from '../../../../../src/streaming/A2UIStreamingRenderer'

// Force dynamic rendering so `next build` only checks that this page
// compiles (the real question this fixture exists to answer), without
// also trying to statically prerender it - which would require an
// actual agent connection to succeed.
export const dynamic = 'force-dynamic'

export default function StreamingPage() {
  return <A2UIStreamingRenderer agentUrl="wss://example.com" fallback={<p>Loading...</p>} />
}

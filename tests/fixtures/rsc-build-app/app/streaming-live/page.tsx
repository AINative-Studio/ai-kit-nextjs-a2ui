import { A2UIStreamingRenderer } from '../../../../../src/streaming/A2UIStreamingRenderer'

// Unlike app/streaming/page.tsx (build-only, never actually connects),
// this page reads a real agent URL from STREAMING_LIVE_AGENT_URL so
// tests/build/rsc-build.test.ts can make a genuine HTTP request
// against a running `next start` and catch runtime-only regressions -
// like the "Event handlers cannot be passed to Client Component
// props" crash that only manifests once StreamedComponent actually
// renders a resolved component through ComponentMapper, which never
// happens against the build-only page's always-unreachable agentUrl.
export const dynamic = 'force-dynamic'

export default function StreamingLivePage() {
  const agentUrl = process.env['STREAMING_LIVE_AGENT_URL'] || 'ws://localhost:1'
  return <A2UIStreamingRenderer agentUrl={agentUrl} fallback={<p>Loading...</p>} />
}

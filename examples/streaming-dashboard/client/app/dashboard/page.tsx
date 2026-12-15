import type { Metadata } from 'next'
import { A2UIStreamingRenderer } from '@ainative/ai-kit-nextjs-a2ui/streaming'
import { DashboardSkeleton } from './DashboardSkeleton'
import { LiveRefresh } from './LiveRefresh'

export const metadata: Metadata = {
  title: 'Live Metrics Dashboard',
}

// Cart/metrics state is inherently per-request, so this renders
// dynamically rather than being statically generated at build time -
// see examples/ecommerce/client's equivalent page for the same
// reasoning in more detail.
export const dynamic = 'force-dynamic'

export default function DashboardPage() {
  const agentUrl = process.env['AGENT_URL'] || 'ws://localhost:8790'

  return (
    <main>
      <LiveRefresh intervalMs={5000} />
      <A2UIStreamingRenderer agentUrl={agentUrl} fallback={<DashboardSkeleton />} />
    </main>
  )
}

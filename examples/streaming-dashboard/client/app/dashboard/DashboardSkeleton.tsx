/**
 * Shown by A2UIStreamingRenderer's `fallback` while waiting for the
 * agent's createSurface to arrive - the whole dashboard's connect-time
 * loading state, not a per-widget one (see the agent's own docblock
 * for why A2UIStreamingRenderer can't suspend each metric
 * individually once createSurface has already declared them all).
 */
export function DashboardSkeleton() {
  return (
    <div data-testid="dashboard-skeleton">
      <h2>Live metrics</h2>
      <p>Loading dashboard…</p>
    </div>
  )
}

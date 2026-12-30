/**
 * A2UIServerRenderer
 * An async Server Component that fetches an agent's initial surface on
 * the server (via fetchInitialSurface) and pre-renders it, so the
 * agent-generated UI is visible in the server-rendered HTML (view
 * source, SEO crawlers) before the client ever connects. Once mounted
 * on the client, the inner A2UIRenderer client component takes over
 * the live WebSocket connection, picking up right where the server
 * left off via initialComponents/initialDataModel.
 *
 * `apiKey` is used for the server's request only. It is never sent to
 * the browser, so the live connection opens without it.
 *
 * @example
 * ```tsx
 * // app/dashboard/page.tsx (Server Component)
 * import { A2UIServerRenderer } from '@ainative/ai-kit-nextjs-a2ui/server'
 *
 * export default function DashboardPage() {
 *   return <A2UIServerRenderer agentUrl={process.env.AGENT_URL!} />
 * }
 * ```
 */
import { A2UIRenderer } from '../shared/A2UIClientBoundary'
import { fetchInitialSurface, type FetchInitialSurfaceOptions } from './fetchInitialSurface'

export interface A2UIServerRendererProps extends FetchInitialSurfaceOptions {
  /** The agent's WebSocket URL. Typically read from a server-only env var. */
  agentUrl: string
}

export async function A2UIServerRenderer({ agentUrl, timeoutMs, apiKey }: A2UIServerRendererProps) {
  const initial = await fetchInitialSurface(agentUrl, { timeoutMs, ...(apiKey && { apiKey }) })

  return (
    <A2UIRenderer
      agentUrl={agentUrl}
      initialComponents={initial.components}
      initialDataModel={initial.dataModel}
    />
  )
}

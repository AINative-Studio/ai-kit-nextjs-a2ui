/**
 * A2UIStreamingRenderer
 * Progressive rendering of an agent's surface: each component appears
 * as soon as it arrives from the agent, behind its own <Suspense>
 * boundary showing `fallback` until then - no full-page blocking on
 * the whole surface loading at once, the streaming equivalent of
 * A2UIServerRenderer.
 *
 * @example
 * ```tsx
 * // app/chat/page.tsx
 * import { A2UIStreamingRenderer } from '@ainative/ai-kit-nextjs-a2ui/streaming'
 *
 * export default function ChatPage() {
 *   return (
 *     <A2UIStreamingRenderer
 *       agentUrl={process.env.AGENT_URL!}
 *       fallback={<LoadingSkeleton />}
 *     />
 *   )
 * }
 * ```
 *
 * @remarks
 * **No live data-model subscription.** This is an async **Server
 * Component** - its entire render happens once per request, from a
 * one-shot connection (`createStreamingSurface`, constructed
 * internally and not exposed to the caller). A later agent
 * `updateDataModel` push is received by that connection but has no
 * path to reach the already-rendered client; values will NOT update
 * live the way they do with `A2UIRenderer`/`A2UIServerRenderer`'s
 * client-side connection (which re-renders via `useState`/
 * `useEffect` on every push). This is a real limitation, not
 * by-design: see https://github.com/AINative-Studio/ai-kit-nextjs-a2ui/issues/23
 * for the full writeup, including why a client-side companion fix
 * would require a second, separately-connected data path rather than
 * a small bounded change (the live `StreamingSurface` object cannot
 * cross the Server/Client Component boundary as a prop).
 *
 * Two ways to get fresher data today:
 * - `useA2UICache().invalidate()` on a client-side interval (see the
 *   README's Hooks Reference) re-runs this whole Server Component
 *   tree against a brand-new agent connection. Simple, but reopens
 *   the WebSocket and briefly re-shows `fallback` on every refresh.
 * - For partial updates without a full refresh, call
 *   `createStreamingSurface(agentUrl)` yourself from a Client
 *   Component and subscribe via `surface.onDataModelChange(listener)`
 *   (exported from this same `./streaming` subpath) to drive your own
 *   data-bound UI independently of this renderer's Suspense tree.
 */
import { Suspense, type ComponentType, type ReactNode } from 'react'
import { createStreamingSurface, type StreamingSurface } from './createStreamingSurface'
import { StreamedComponent } from './StreamedComponent'

export interface A2UIStreamingRendererProps {
  /** The agent's WebSocket URL. Typically read from a server-only env var. */
  agentUrl: string
  /** Shown while waiting for the agent. */
  fallback: ReactNode
  /** Shown when the agent cannot be reached or does not answer in time. */
  errorFallback?: ReactNode
  /** How long to wait for the agent's surface. Default 30000ms. */
  timeoutMs?: number
  /** @deprecated Has no effect. Every component the agent sends is rendered. */
  maxPendingSlots?: number
  onAction?: (action: string, context: Record<string, unknown>) => void
}

type StreamingSlotsProps = Pick<A2UIStreamingRendererProps, 'fallback' | 'errorFallback' | 'onAction'> & {
  surface: StreamingSurface
}

async function StreamingSlots({ surface, fallback, errorFallback, onAction }: StreamingSlotsProps) {
  try {
    await surface.expectedCount
  } catch (error) {
    console.error('[a2ui] The agent surface could not be loaded:', error)
    return <>{errorFallback ?? <p role="alert">This section could not be loaded.</p>}</>
  } finally {
    // This render only ever uses the first surface, so an open connection
    // would be left behind on the server after every request
    surface.disconnect()
  }

  const components = surface.getComponents()
  const componentsById = Object.fromEntries(components.map((component) => [component.id, component]))
  // A child is rendered by its parent, so it must not be rendered here as well
  const childIds = new Set(components.flatMap((component) => component.children ?? []))

  return (
    <>
      {components.map((component, index) =>
        childIds.has(component.id) ? null : (
          <Suspense key={component.id} fallback={fallback}>
            <StreamedComponent
              resource={surface.componentAt(index)}
              componentsById={componentsById}
              dataModel={surface.getDataModel()}
              onAction={onAction}
            />
          </Suspense>
        )
      )}
    </>
  )
}

export function A2UIStreamingRenderer({
  agentUrl,
  fallback,
  errorFallback,
  timeoutMs,
  onAction,
}: A2UIStreamingRendererProps) {
  const surface = createStreamingSurface(agentUrl, { timeoutMs })

  // @types/react 18, which this package still supports, does not accept an
  // async component as a JSX element type. It works at runtime, and React
  // 19's types allow it, so this cast only satisfies the compiler.
  const AsyncStreamingSlots = StreamingSlots as unknown as ComponentType<StreamingSlotsProps>

  return (
    <Suspense fallback={fallback}>
      <AsyncStreamingSlots
        surface={surface}
        fallback={fallback}
        errorFallback={errorFallback}
        onAction={onAction}
      />
    </Suspense>
  )
}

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
import type { A2UIComponent } from '@ainative/ai-kit-a2ui-core/types'
import { createStreamingSurface, type StreamingSurface } from './createStreamingSurface'
import { StreamedComponent } from './StreamedComponent'

export interface A2UIStreamingRendererProps {
  /** The agent's WebSocket URL. Typically read from a server-only env var. */
  agentUrl: string
  /** Shown in place of each not-yet-arrived component. */
  fallback: ReactNode
  /** Maximum number of component slots to render Suspense boundaries for while expectedCount is still unknown. */
  maxPendingSlots?: number
  onAction?: (action: string, context: Record<string, unknown>) => void
}

async function StreamingSlots({
  surface,
  fallback,
  maxPendingSlots,
  onAction,
}: {
  surface: StreamingSurface
  fallback: ReactNode
  maxPendingSlots: number
  onAction?: (action: string, context: Record<string, unknown>) => void
}) {
  const count = await surface.expectedCount
  const slotCount = Math.min(count, maxPendingSlots)
  const indices = Array.from({ length: slotCount }, (_, i) => i)

  // componentsById needs the full set to resolve a container's
  // children, but a streaming surface doesn't have that until every
  // slot has arrived - each StreamedComponent reads the ids it can
  // from a function Suspense re-invokes on every render, rather than
  // a snapshot taken once here.
  function componentsById(): Record<string, A2UIComponent> {
    const byId: Record<string, A2UIComponent> = {}
    for (const index of indices) {
      try {
        const component = surface.componentAt(index).read()
        byId[component.id] = component
      } catch {
        // Not arrived yet - fine, a container referencing this id
        // simply won't resolve it until this function is called again
        // after the slot resolves.
      }
    }
    return byId
  }

  return (
    <>
      {indices.map((index) => (
        <Suspense key={index} fallback={fallback}>
          <StreamedComponentSlot
            surface={surface}
            index={index}
            componentsById={componentsById}
            onAction={onAction}
          />
        </Suspense>
      ))}
    </>
  )
}

function StreamedComponentSlot({
  surface,
  index,
  componentsById,
  onAction,
}: {
  surface: StreamingSurface
  index: number
  componentsById: () => Record<string, A2UIComponent>
  onAction?: (action: string, context: Record<string, unknown>) => void
}) {
  return (
    <StreamedComponent
      resource={surface.componentAt(index)}
      componentsById={componentsById()}
      dataModel={surface.getDataModel()}
      onAction={onAction}
    />
  )
}

export function A2UIStreamingRenderer({
  agentUrl,
  fallback,
  maxPendingSlots = 20,
  onAction,
}: A2UIStreamingRendererProps) {
  const surface = createStreamingSurface(agentUrl)

  // @types/react (pinned to the React 18 peer range this package
  // supports) doesn't model an async function component as a valid
  // JSX element type - React 18 shipped async Server Components
  // before its own types caught up (fixed in React 19's types). The
  // runtime behavior is correct, and this exact pattern - an async
  // component nested as another component's JSX child - is how
  // Next.js's own App Router examples use Server Components; this
  // cast only tells TypeScript what's already true at runtime.
  const AsyncStreamingSlots = StreamingSlots as unknown as ComponentType<{
    surface: StreamingSurface
    fallback: ReactNode
    maxPendingSlots: number
    onAction?: (action: string, context: Record<string, unknown>) => void
  }>

  return (
    <Suspense fallback={fallback}>
      <AsyncStreamingSlots
        surface={surface}
        fallback={fallback}
        maxPendingSlots={maxPendingSlots}
        onAction={onAction}
      />
    </Suspense>
  )
}

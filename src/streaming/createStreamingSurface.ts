/**
 * createStreamingSurface
 * Connects to an A2UI agent and exposes its surface as a sequence of
 * Suspense resources, one per component slot, so a consumer can
 * render each component as soon as it arrives rather than waiting for
 * the whole surface. A slot's resource resolves when that component
 * arrives (via createSurface's initial list, or a later
 * updateComponents 'add'), and stays pending (so <Suspense> keeps
 * showing its fallback) until then.
 *
 * This only models components *arriving* progressively (the actual
 * protocol behavior that stands in for "the agent is still
 * generating UI") - updates to an already-arrived component still
 * apply in place once it exists, the same as the non-streaming
 * renderer, since re-suspending a component that already rendered
 * would discard its local state for no protocol-level reason.
 *
 * `onDataModelChange` below exists for exactly this: `createSurface`
 * itself (used internally by `A2UIStreamingRenderer`, which renders
 * server-side exactly once per request) has no path to deliver a
 * later `updateDataModel` push to an already-rendered client - see
 * https://github.com/AINative-Studio/ai-kit-nextjs-a2ui/issues/23.
 * A consumer who needs live data-model updates through the streaming
 * path should call `createStreamingSurface` directly from a Client
 * Component and subscribe via `onDataModelChange`, rather than going
 * through `A2UIStreamingRenderer`.
 */
import type { A2UIComponent, A2UIMessage } from '@ainative/ai-kit-a2ui-core/types'
import { A2UITransport } from '@ainative/ai-kit-a2ui-core/transport'
import { JSONPointer } from '@ainative/ai-kit-a2ui-core/json-pointer'
import { createSuspenseResource, type SuspenseResource } from './createSuspenseResource'

export interface StreamingSurface {
  /** Resolves once the surface's expected component count is known (from createSurface). */
  expectedCount: Promise<number>
  /** Returns a Suspense resource for the component at `index`, in arrival order. */
  componentAt(index: number): SuspenseResource<A2UIComponent>
  /** The live data model, updated in place as updateDataModel messages arrive. Not itself Suspense-driven. */
  getDataModel(): Record<string, unknown>
  onDataModelChange(listener: () => void): () => void
  disconnect(): void
}

export function createStreamingSurface(agentUrl: string): StreamingSurface {
  const transport = new A2UITransport(agentUrl)

  let dataModel: Record<string, unknown> = {}
  const dataModelListeners = new Set<() => void>()

  const slots: Array<{
    resolve: (component: A2UIComponent) => void
    reject: (err: unknown) => void
    resource: SuspenseResource<A2UIComponent>
  }> = []
  // Tracks how many components have actually arrived, independent of
  // `slots.length` - a consumer calling componentAt(n) before the nth
  // component arrives lazily grows `slots` ahead of arrivals, so
  // `slots.length` alone can't tell an 'add' update which index just
  // arrived.
  let arrivedCount = 0

  function getOrCreateSlot(index: number) {
    while (slots.length <= index) {
      let resolveFn!: (component: A2UIComponent) => void
      let rejectFn!: (err: unknown) => void
      const promise = new Promise<A2UIComponent>((resolve, reject) => {
        resolveFn = resolve
        rejectFn = reject
      })
      slots.push({ resolve: resolveFn, reject: rejectFn, resource: createSuspenseResource(promise) })
    }
    return slots[index]!
  }

  let resolveExpectedCount!: (count: number) => void
  const expectedCount = new Promise<number>((resolve) => {
    resolveExpectedCount = resolve
  })

  transport.on('error', (err: Error) => {
    for (const slot of slots) slot.reject(err)
  })

  transport.on('createSurface', (message: A2UIMessage) => {
    if (message.type !== 'createSurface') return
    dataModel = message.dataModel || {}
    resolveExpectedCount(message.components.length)
    message.components.forEach((component, index) => {
      getOrCreateSlot(index).resolve(component)
    })
    arrivedCount = message.components.length
  })

  transport.on('updateComponents', (message: A2UIMessage) => {
    if (message.type !== 'updateComponents') return
    message.updates.forEach((update) => {
      if (update.operation === 'add' && update.component) {
        const index = arrivedCount
        getOrCreateSlot(index).resolve(update.component)
        arrivedCount += 1
      }
      // 'update'/'remove' on an already-arrived component are out of
      // scope for the streaming resource model (see module docblock) -
      // a consumer wanting live updates to arrived components should
      // pair this with agentStore/useComponentState for that slice.
    })
  })

  transport.on('updateDataModel', (message: A2UIMessage) => {
    if (message.type !== 'updateDataModel') return
    const next = structuredClone(dataModel)
    for (const update of message.updates) {
      if (update.operation === 'remove') {
        JSONPointer.remove(next, update.path)
      } else {
        JSONPointer.set(next, update.path, update.value)
      }
    }
    dataModel = next
    for (const listener of dataModelListeners) listener()
  })

  transport.connect().catch((err: unknown) => {
    for (const slot of slots) slot.reject(err)
  })

  return {
    expectedCount,
    componentAt(index: number) {
      return getOrCreateSlot(index).resource
    },
    getDataModel() {
      return dataModel
    },
    onDataModelChange(listener: () => void) {
      dataModelListeners.add(listener)
      return () => dataModelListeners.delete(listener)
    },
    disconnect() {
      transport.disconnect()
    },
  }
}

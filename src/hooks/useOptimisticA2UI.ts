'use client'

/**
 * useOptimisticA2UI
 * A manual fallback for React's useOptimistic hook, which doesn't
 * exist in React 18 (it shipped in React 19) - this package's React
 * peer range is pinned to ^18.3.0 to match @ainative/ai-kit-a2ui's own
 * peer range, which can't move to 19 yet either. Matches
 * useOptimistic's (state, addOptimistic) return shape: calling
 * addOptimistic immediately shows the optimistic value; the next
 * render that passes a `baseState` clears the override and goes back
 * to showing it directly.
 *
 * Deliberately does NOT compare `baseState` across renders to decide
 * when to reconcile (an earlier version did, via a useEffect keyed on
 * object identity) - a real caller very often passes an inline object
 * literal or a freshly-computed value as `baseState` on every render,
 * which is a *different reference* every time even when nothing
 * meaningful changed, and reconciling on every render whose baseState
 * "changed" by reference alone turns one addOptimistic call into an
 * infinite render loop (confirmed: a test using an inline literal hung
 * the whole suite). Reconciliation only needs to happen once, the
 * render after addOptimistic itself ran - tracked with a plain flag,
 * not a snapshot of the previous baseState to compare against.
 */
import { useRef, useState } from 'react'

export type OptimisticReducer<State, OptimisticValue> = (state: State, optimisticValue: OptimisticValue) => State

/**
 * Without a reducer, the optimistic value becomes the new state
 * directly - the common case for A2UI, where a Server Action's
 * "optimistic" argument is usually already the next full data model.
 */
export function useOptimisticA2UI<State>(baseState: State): [State, (optimisticValue: State) => void]
export function useOptimisticA2UI<State, OptimisticValue>(
  baseState: State,
  reducer: OptimisticReducer<State, OptimisticValue>
): [State, (optimisticValue: OptimisticValue) => void]
export function useOptimisticA2UI<State, OptimisticValue>(
  baseState: State,
  reducer?: OptimisticReducer<State, OptimisticValue>
): [State, (optimisticValue: OptimisticValue) => void] {
  const [override, setOverride] = useState<{ value: State } | null>(null)
  const hasPendingOptimisticUpdate = useRef(false)

  if (override && !hasPendingOptimisticUpdate.current) {
    // A previous addOptimistic call's override has already been shown
    // for one render; this render's baseState is the real,
    // now-current value, so clear the override and fall through to
    // returning baseState below - no setState call needed mid-render.
    setOverride(null)
  }
  hasPendingOptimisticUpdate.current = false

  function addOptimistic(optimisticValue: OptimisticValue) {
    hasPendingOptimisticUpdate.current = true
    setOverride({ value: reducer ? reducer(baseState, optimisticValue) : (optimisticValue as unknown as State) })
  }

  return [override ? override.value : baseState, addOptimistic]
}

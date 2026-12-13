'use client'

/**
 * useA2UIServerState
 * Takes a value fetched on the server (e.g. by a Server Component
 * calling actions/fetchA2UIState or server/fetchInitialSurface) and
 * manages it as client state from there on: `setState` lets the
 * client update it locally (optimistic UI, local form edits before a
 * Server Action confirms them).
 *
 * Deliberately does NOT watch `serverState` for changes across
 * renders (an earlier version did, via a useEffect keyed on object
 * identity) - in real Next.js App Router usage, a genuinely new
 * server-fetched value means a navigation re-ran the Server Component
 * that produced it, which remounts the client subtree consuming it
 * (a new component instance, not a prop change on the same one), so
 * useState's initializer already picks up the new value correctly
 * with no effect needed. Watching for identity changes instead is
 * actively harmful: a consumer passing a freshly-computed object (an
 * inline literal, or any value recomputed every render) as
 * `serverState` is a *different reference* every render even when
 * nothing meaningful changed, turning one setState call into an
 * infinite render loop (confirmed with this exact pattern in the
 * sibling useOptimisticA2UI hook, which had the same bug).
 */
import { useState } from 'react'
import type { A2UIState } from '../actions/fetchA2UIState'

export interface UseA2UIServerStateResult {
  state: A2UIState
  setState: (next: A2UIState) => void
}

export function useA2UIServerState(serverState: A2UIState): UseA2UIServerStateResult {
  const [state, setState] = useState(serverState)
  return { state, setState }
}

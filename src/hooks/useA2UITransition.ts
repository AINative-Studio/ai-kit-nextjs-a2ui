'use client'

/**
 * useA2UITransition
 * A thin wrapper over React's useTransition, named for discoverability
 * alongside this package's other A2UI-specific hooks. Use it to mark
 * an A2UI state update (e.g. applying a Server Action's result, or an
 * agent-pushed update) as a non-blocking transition, so React can keep
 * the UI responsive while it's in flight rather than this package
 * reaching for useTransition directly and callers needing to remember
 * which updates matter for that.
 */
import { useTransition } from 'react'

export interface UseA2UITransitionResult {
  isPending: boolean
  startA2UITransition: (callback: () => void) => void
}

export function useA2UITransition(): UseA2UITransitionResult {
  const [isPending, startTransition] = useTransition()
  return { isPending, startA2UITransition: startTransition }
}

'use client'

/**
 * useA2UICache
 * App Router cache integration: `invalidate()` calls the router's
 * `refresh()`, which re-runs Server Components on the current route
 * without a full page reload or losing client state outside them -
 * the standard App Router mechanism for picking up fresh
 * server-fetched data (e.g. after a Server Action mutated something
 * an A2UIServerRenderer/fetchA2UIState call depends on).
 */
import { useCallback } from 'react'
import { useRouter } from 'next/navigation'

export interface UseA2UICacheResult {
  /** Re-runs Server Components on the current route, refreshing any server-fetched A2UI state. */
  invalidate: () => void
}

export function useA2UICache(): UseA2UICacheResult {
  const router = useRouter()
  const invalidate = useCallback(() => {
    router.refresh()
  }, [router])

  return { invalidate }
}

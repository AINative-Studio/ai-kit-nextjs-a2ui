'use client'

import { useEffect } from 'react'
import { useA2UICache } from '@ainative/ai-kit-nextjs-a2ui/hooks'

/**
 * A2UIStreamingRenderer has no client-side subscription to the
 * agent's later updateDataModel pushes - it's a Server Component that
 * renders once per request from a one-shot connection. useA2UICache's
 * invalidate() (a thin wrapper over Next.js's router.refresh()) is the
 * library's actual mechanism for "fresher data": it re-runs the
 * Server Component tree, which reconnects to the agent and gets a
 * brand-new createSurface. Rendered as its own component (not inline
 * in page.tsx) purely so this interval lives in a Client Component,
 * since Server Components can't use hooks at all.
 */
export function LiveRefresh({ intervalMs = 5000 }: { intervalMs?: number }) {
  const { invalidate } = useA2UICache()

  useEffect(() => {
    const id = setInterval(invalidate, intervalMs)
    return () => clearInterval(id)
  }, [invalidate, intervalMs])

  return null
}

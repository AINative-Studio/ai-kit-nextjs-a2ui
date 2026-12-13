// @vitest-environment jsdom
/**
 * useA2UICache Tests
 * TDD: RED phase - Write failing tests first
 *
 * next/navigation's useRouter reads from Next.js's AppRouterContext,
 * which is null outside a real Next.js app - mocking the module is the
 * standard way to test a hook built on it without wiring up a real
 * router context provider.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

const refresh = vi.fn()
// Next's real useRouter() returns a stable router object (it reads
// from AppRouterContext, which holds one long-lived router instance),
// so the mock returns the same object every call too - returning a
// fresh object each render would make any useCallback/useMemo keyed
// on it "unstable" for a reason that has nothing to do with the code
// under test.
const router = { refresh }
vi.mock('next/navigation', () => ({
  useRouter: () => router,
}))

const { useA2UICache } = await import('../../src/hooks/useA2UICache')

describe('useA2UICache', () => {
  beforeEach(() => {
    refresh.mockClear()
  })

  it('invalidate() calls the router\'s refresh()', () => {
    const { result } = renderHook(() => useA2UICache())

    act(() => {
      result.current.invalidate()
    })

    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('returns a stable invalidate function reference across re-renders', () => {
    const { result, rerender } = renderHook(() => useA2UICache())
    const first = result.current.invalidate
    rerender()
    expect(result.current.invalidate).toBe(first)
  })
})

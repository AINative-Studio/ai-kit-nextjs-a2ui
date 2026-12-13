// @vitest-environment jsdom
/**
 * useOptimisticA2UI Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useOptimisticA2UI } from '../../src/hooks/useOptimisticA2UI'

describe('useOptimisticA2UI', () => {
  it('returns the base state until an optimistic update is applied', () => {
    const { result } = renderHook(() => useOptimisticA2UI({ status: 'pending' }))
    expect(result.current[0]).toEqual({ status: 'pending' })
  })

  it('immediately reflects an optimistic update via the reducer', () => {
    const { result } = renderHook(() =>
      useOptimisticA2UI({ status: 'pending' }, (state, optimisticValue: string) => ({
        ...state,
        status: optimisticValue,
      }))
    )

    act(() => {
      result.current[1]('submitting')
    })

    expect(result.current[0]).toEqual({ status: 'submitting' })
  })

  it('reconciles back to the real state once the base state prop updates', () => {
    const { result, rerender } = renderHook(
      ({ base }) =>
        useOptimisticA2UI(base, (state, optimisticValue: string) => ({ ...state, status: optimisticValue })),
      { initialProps: { base: { status: 'pending' } } }
    )

    act(() => {
      result.current[1]('submitting')
    })
    expect(result.current[0]).toEqual({ status: 'submitting' })

    rerender({ base: { status: 'confirmed' } })
    expect(result.current[0]).toEqual({ status: 'confirmed' })
  })

  it('without a reducer, treats the optimistic value as the new state directly', () => {
    const { result } = renderHook(() => useOptimisticA2UI({ status: 'pending' }))

    act(() => {
      result.current[1]({ status: 'submitting' })
    })

    expect(result.current[0]).toEqual({ status: 'submitting' })
  })

  it('does not loop when baseState is a fresh object literal on every render', () => {
    // Regression test: an earlier implementation reconciled by
    // comparing baseState's object identity across renders in a
    // useEffect, which infinite-looped here - a literal created
    // inline in the hook's own call site is a new reference every
    // render even though its contents never change.
    const { result } = renderHook(() =>
      useOptimisticA2UI({ status: 'pending' }, (state, optimisticValue: string) => ({
        ...state,
        status: optimisticValue,
      }))
    )

    act(() => {
      result.current[1]('submitting')
    })

    expect(result.current[0]).toEqual({ status: 'submitting' })
  }, 2000)
})

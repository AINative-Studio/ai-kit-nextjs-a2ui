// @vitest-environment jsdom
/**
 * useA2UITransition Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useA2UITransition } from '../../src/hooks/useA2UITransition'

describe('useA2UITransition', () => {
  it('starts not pending', () => {
    const { result } = renderHook(() => useA2UITransition())
    expect(result.current.isPending).toBe(false)
  })

  it('runs the given callback via startA2UITransition', () => {
    const { result } = renderHook(() => useA2UITransition())
    let ran = false

    act(() => {
      result.current.startA2UITransition(() => {
        ran = true
      })
    })

    expect(ran).toBe(true)
  })

  it('exposes isPending as a boolean throughout', () => {
    const { result } = renderHook(() => useA2UITransition())
    expect(typeof result.current.isPending).toBe('boolean')
  })
})

// @vitest-environment jsdom
/**
 * useA2UIServerState Tests
 */
import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useA2UIServerState } from '../../src/hooks/useA2UIServerState'
import type { A2UIState } from '../../src/actions/fetchA2UIState'

const initial: A2UIState = {
  surfaceId: 'surface-1',
  components: [{ id: 'text-1', type: 'text', properties: { value: 'Hello' } }],
  dataModel: { greeting: 'Hello' },
}

describe('useA2UIServerState', () => {
  it('returns the server-fetched state as its initial client state', () => {
    const { result } = renderHook(() => useA2UIServerState(initial))
    expect(result.current.state).toEqual(initial)
  })

  it('setState lets a consumer update the state locally', () => {
    const { result } = renderHook(() => useA2UIServerState(initial))

    act(() => {
      result.current.setState({ ...initial, dataModel: { greeting: 'Updated locally' } })
    })

    expect(result.current.state.dataModel).toEqual({ greeting: 'Updated locally' })
  })

  it('does not reset local changes on a re-render passing a new serverState object with the same content', () => {
    // A consumer very commonly passes a freshly-computed object (an
    // inline literal, or a value recomputed on every render) as
    // serverState - this must never be mistaken for "the server sent
    // a new value" and overwrite a local edit, since within a single
    // mount's lifetime there's no way to distinguish "same data,
    // different reference" from "genuinely new server data" by value
    // alone, and treating every new reference as new data caused an
    // infinite render loop in an earlier version of this hook.
    const { result, rerender } = renderHook(({ serverState }) => useA2UIServerState(serverState), {
      initialProps: { serverState: initial },
    })

    act(() => {
      result.current.setState({ ...initial, dataModel: { greeting: 'Local edit' } })
    })

    // A structurally-identical but newly-allocated object, same as
    // `initial` would be if the caller recomputed it inline.
    rerender({ serverState: { ...initial } })

    expect(result.current.state.dataModel).toEqual({ greeting: 'Local edit' })
  })

  it('does not loop when serverState is a fresh object literal on every render', () => {
    const { result } = renderHook(() => useA2UIServerState({ ...initial }))
    expect(result.current.state).toEqual(initial)
  }, 2000)
})

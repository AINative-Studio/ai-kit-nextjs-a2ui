'use client'

import { useA2UIServerState, useA2UITransition, useA2UICache } from '../../../../../src/hooks'
import type { A2UIState } from '../../../../../src/actions/fetchA2UIState'

export function ClientWidget({ initial }: { initial: A2UIState }) {
  const { state } = useA2UIServerState(initial)
  const { isPending } = useA2UITransition()
  const { invalidate } = useA2UICache()

  return (
    <div>
      <p>{state.surfaceId}</p>
      <p>{isPending ? 'pending' : 'idle'}</p>
      <button onClick={invalidate}>Refresh</button>
    </div>
  )
}

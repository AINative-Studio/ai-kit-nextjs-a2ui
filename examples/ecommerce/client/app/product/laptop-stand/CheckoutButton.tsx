'use client'

import { useState, useTransition } from 'react'
import { submitAgentAction } from '@ainative/ai-kit-nextjs-a2ui/actions'

/**
 * A separate client component (not part of A2UIRenderer's own
 * component tree) calling the submitAgentAction Server Action
 * directly - demonstrating that an app can mix agent-rendered
 * widgets with its own hand-written client UI that still talks to
 * the same agent, with the agent URL/API key staying server-side.
 */
export function CheckoutButton() {
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<string | null>(null)

  function handleCheckout() {
    startTransition(async () => {
      try {
        await submitAgentAction({
          surfaceId: 'product-cart',
          action: 'add-to-cart',
          data: {},
        })
        setResult('Checkout started - see the cart status above.')
      } catch (err) {
        setResult(err instanceof Error ? err.message : 'Checkout failed')
      }
    })
  }

  return (
    <div>
      <button onClick={handleCheckout} disabled={isPending}>
        {isPending ? 'Processing…' : 'Checkout via Server Action'}
      </button>
      {result && <p>{result}</p>}
    </div>
  )
}

import type { Metadata } from 'next'
import { A2UIServerRenderer } from '@ainative/ai-kit-nextjs-a2ui/server'
import { CheckoutButton } from './CheckoutButton'

// Plain static data, not agent-generated - this is what a crawler (or
// `curl`, or view-source with JavaScript off) sees immediately, with
// no WebSocket connection involved. Matching UNIT_PRICE_CENTS in
// agent/server.py.
const PRODUCT = {
  name: 'Adjustable Aluminum Laptop Stand',
  price: '$49.00',
  description:
    'A sturdy, adjustable aluminum stand that raises your laptop to eye level and improves airflow underneath. Folds flat for travel.',
}

export const metadata: Metadata = {
  title: PRODUCT.name,
  description: PRODUCT.description,
}

// Cart state (quantity, subtotal) is inherently per-request, so this
// page renders dynamically (SSR on every request) rather than being
// statically generated at build time - the product name/price/
// description above are still in the same server-rendered response a
// crawler sees, just computed per-request instead of once ahead of
// time. A static product catalog page wanting to prerender this at
// build time would need a reachable agent during `next build` itself;
// this example avoids that build-time dependency.
export const dynamic = 'force-dynamic'

export default function ProductPage() {
  const agentUrl = process.env['AGENT_URL'] || 'ws://localhost:8780'

  return (
    <main>
      <h1>{PRODUCT.name}</h1>
      <p data-testid="price">{PRODUCT.price}</p>
      <p>{PRODUCT.description}</p>

      {/*
        Everything above this line is plain server-rendered HTML -
        the product's SEO-relevant content - with zero A2UI
        involvement. A2UIServerRenderer pre-renders only the cart
        widget below, which A2UIRenderer (inside it) then takes over
        live once the client connects.
      */}
      <A2UIServerRenderer agentUrl={agentUrl} />

      {/*
        A hand-written Client Component, separate from the agent's
        own component tree, calling submitAgentAction directly - the
        Server Action reads AGENT_URL/AGENT_API_KEY itself, so no
        agent connection details ever reach this component's props.
      */}
      <CheckoutButton />
    </main>
  )
}

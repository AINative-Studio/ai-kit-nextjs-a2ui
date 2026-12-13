# E-commerce product page (A2UI Next.js example)

A Next.js App Router product page where the product's name, price,
and description are plain server-rendered HTML (visible in
view-source, no WebSocket involved, indexable by any crawler), and
the "Add to cart" widget below it is agent-generated: the quantity
slider, the running subtotal, and the cart status text are all data
the agent pushes over the A2UI protocol via `A2UIServerRenderer` /
`A2UIRenderer` - the page has no cart-pricing logic of its own.
`A2UIServerRenderer` also pre-renders the cart's *initial* state
(quantity 1, the seed subtotal) on the server, so the widget isn't
blank before the client WebSocket connects.

A separate "Checkout via Server Action" button demonstrates calling
`submitAgentAction` directly from a hand-written Client Component -
the agent URL and API key are read from `AGENT_URL`/`AGENT_API_KEY`
environment variables inside the Server Action itself, never passed
to the client.

> **Note:** `@ainative/ai-kit-nextjs-a2ui` is not yet published to npm.
> Until it is, build and link it from the repo root first:
>
> ```bash
> cd ../..           # repo root
> npm run build
> npm link
> cd examples/ecommerce/client
> npm link @ainative/ai-kit-nextjs-a2ui  # also installs every other dependency
> ```
>
> Don't run a plain `npm install` here first - npm tries to resolve
> `@ainative/ai-kit-nextjs-a2ui` from the registry and 404s before it
> gets a chance to honor the link.

## Run it

In one terminal, start the agent:

```bash
cd agent
pip install websockets
python server.py
```

In another terminal, start the client:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:3000/product/laptop-stand`. View source (or
run `curl http://localhost:3000/product/laptop-stand`) and confirm
the product name, price, and description are present without running
any JavaScript - only the cart widget below them is populated by the
agent after the page loads and the WebSocket connects.

Drag the quantity slider; the subtotal updates immediately ($49.00 x
quantity). Click "Add to cart"; the cart status text updates with a
running item count. Click "Checkout via Server Action" to exercise
the same agent connection via a plain Server Action call instead of
the A2UI component tree.

## Deploying to Vercel

This example is a standard Next.js app and deploys to Vercel with no
special configuration beyond setting the `AGENT_URL` (and optionally
`AGENT_API_KEY`) environment variable to point at a publicly
reachable agent - `ws://localhost:8780` only works for local
development, since Vercel's servers can't reach your machine's
localhost.

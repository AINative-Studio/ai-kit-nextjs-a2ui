# Streaming metrics dashboard (A2UI Next.js example)

A dashboard page using `A2UIStreamingRenderer` to render an
agent-generated metrics view: requests/sec, error rate, P99 latency,
and active users - with "live" updates driven by `useA2UICache`'s
`router.refresh()` wrapper rather than a persistent client-side
WebSocket subscription.

## What "streaming" actually means here

`A2UIStreamingRenderer` shows its `fallback` while it waits for the
agent's `createSurface` message to arrive, then renders every
component that message declares - all at once, not one at a time.
Individual widgets added later via `updateComponents` can only ever
*append new slots* beyond what `createSurface` already declared; they
can't retroactively make an already-declared widget appear
progressively. So the honest way to exercise its Suspense behavior is
connect-time loading: the agent in this example takes ~1.2 seconds to
"aggregate" its metrics (simulating a slower backend query) before
sending `createSurface`, during which the page genuinely shows
`DashboardSkeleton`.

## Why updates come from `router.refresh()`, not a live socket

`A2UIStreamingRenderer` is an async **Server Component** - it renders
once per request from a one-shot WebSocket connection opened
server-side, and has no mechanism to push a later `updateDataModel`
message down to an already-rendered client. (Contrast with
`A2UIRenderer`/`A2UIServerRenderer`, which are built around a
long-lived client-side connection and genuinely do update live - see
the `examples/ecommerce` example's cart widget for that.)

So "real-time" here means `LiveRefresh.tsx`, a small Client Component
that calls `useA2UICache().invalidate()` (a thin wrapper over
`router.refresh()`) every 5 seconds. Each call re-runs the Server
Component tree, which opens a **new** connection to the agent and
gets a **new** `createSurface` with freshly randomized values - so
every refresh briefly shows the loading skeleton again before the
updated numbers appear. That's an honest tradeoff of this approach,
not a polish gap: it's what the library's documented
Server-Component-refresh pattern actually costs.

> **Note:** `@ainative/ai-kit-nextjs-a2ui` is not yet published to npm.
> Until it is, build and link it from the repo root first:
>
> ```bash
> cd ../..           # repo root
> npm run build
> npm link
> cd examples/streaming-dashboard/client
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

Open `http://localhost:3000/dashboard`. You'll see "Loading
dashboard…" for a little over a second, then the four metrics appear
together. Every 5 seconds the page will briefly show the skeleton
again and then display freshly randomized values - that's
`LiveRefresh` calling `router.refresh()`, not a live-ticking counter.

## Deploying to Vercel

This example is a standard Next.js app and deploys to Vercel with no
special configuration beyond setting the `AGENT_URL` environment
variable to point at a publicly reachable agent - `ws://localhost:8790`
only works for local development.

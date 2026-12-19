# @ainative/ai-kit-nextjs-a2ui

> A2UI renderer for Next.js App Router - Server Components, Server Actions, Streaming SSR, and Edge Runtime support.

[![npm version](https://img.shields.io/npm/v/@ainative/ai-kit-nextjs-a2ui)](https://www.npmjs.com/package/@ainative/ai-kit-nextjs-a2ui)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14%20%7C%2015%20%7C%2016-black.svg)](https://nextjs.org/)

Next.js App Router integration for the [A2UI protocol (v0.9)](https://github.com/google/a2ui), which lets an AI agent dynamically generate rich, interactive user interfaces as declarative JSON. Built on top of [`@ainative/ai-kit-a2ui`](https://github.com/AINative-Studio/ai-kit-a2ui) (the React renderer) and [`@ainative/ai-kit-a2ui-core`](https://github.com/AINative-Studio/ai-kit-a2ui-core) (the protocol/transport layer) - this package's job is wiring that renderer into App Router's specific architecture: Server Components, Server Actions, Streaming SSR, and Edge Runtime routes.

## Features

- **Server Component pre-rendering** (`A2UIServerRenderer`) - fetches an agent's initial surface on the server and renders it into the response HTML, so agent-generated UI is visible in view-source and to SEO crawlers before the client ever connects
- **Server Actions** (`submitAgentAction`, `getAgentState`) - call an agent directly from a Client Component with the agent URL/API key staying server-side, read from `AGENT_URL`/`AGENT_API_KEY` env vars inside the action itself
- **Streaming SSR** (`A2UIStreamingRenderer`) - a Suspense-driven renderer that shows a `fallback` while connecting, then reveals every component from the agent's `createSurface` at once
- **Edge Runtime support** (`A2UIEdgeHandler`) - a Route Handler factory built only on Web-standard `Request`/`Response`, runnable on Vercel's or any other Edge Runtime, for a plain HTTP endpoint or a non-React client
- **Client hooks** (`useA2UIServerState`, `useOptimisticA2UI`, `useA2UICache`, `useA2UITransition`) - bridging server-fetched A2UI state into ongoing client-side interaction
- **96%+ statement / 81%+ branch test coverage**, including real `next build`/`next start` regression tests for every Server/Client Component boundary

## Prerequisites

- **Node.js** >= 18.0.0
- **Next.js** 14, 15, or 16 (App Router; this package has no Pages Router support)
- **React** 18.3+ (peer dependency, not bundled - pinned to the 18.x range because `useOptimisticA2UI` exists specifically as a manual fallback for `useOptimistic`, which only shipped in React 19)
- A running **A2UI agent** to connect to over WebSocket - see [`examples/`](./examples) for three complete, runnable agents (Python)

## Installation

```bash
npm install @ainative/ai-kit-nextjs-a2ui
```

```bash
yarn add @ainative/ai-kit-nextjs-a2ui
```

```bash
pnpm add @ainative/ai-kit-nextjs-a2ui
```

### Peer Dependencies

```bash
npm install next@^15.0.0 react@^18.3.0 react-dom@^18.3.0
```

## Package Entry Points

Each subpath is a separate export, so your bundle only includes what you actually import:

| Entry point | Exports | Use from |
|---|---|---|
| `@ainative/ai-kit-nextjs-a2ui/server` | `A2UIServerRenderer`, `fetchInitialSurface` | Server Components |
| `@ainative/ai-kit-nextjs-a2ui/actions` | `submitAgentAction`, `getAgentState`, `sendAgentAction`, `fetchA2UIState` | Client Components (via Server Actions) |
| `@ainative/ai-kit-nextjs-a2ui/streaming` | `A2UIStreamingRenderer`, `createStreamingSurface`, `createSuspenseResource` | Server Components |
| `@ainative/ai-kit-nextjs-a2ui/edge` | `A2UIEdgeHandler` | Edge Runtime Route Handlers |
| `@ainative/ai-kit-nextjs-a2ui/hooks` | `useA2UIServerState`, `useOptimisticA2UI`, `useA2UICache`, `useA2UITransition` | Client Components |

## Quick Start: Server Components Guide

`A2UIServerRenderer` is the simplest integration: an async Server Component that fetches the agent's initial surface during the server render, then hands off to the real `A2UIRenderer` client component (from `@ainative/ai-kit-a2ui`) for the live connection.

```tsx
// app/dashboard/page.tsx (Server Component)
import { A2UIServerRenderer } from '@ainative/ai-kit-nextjs-a2ui/server'

export default function DashboardPage() {
  return <A2UIServerRenderer agentUrl={process.env.AGENT_URL!} />
}
```

What this buys you: the agent's first `createSurface` message is fetched over a one-shot WebSocket connection during the server render (`fetchInitialSurface`, default 5s timeout), and its components/data model are baked into the initial HTML response as `A2UIRenderer`'s `initialComponents`/`initialDataModel` props. A crawler or `curl` sees real content immediately - no JavaScript required. Once the page hydrates on the client, `A2UIRenderer` picks up exactly where the server left off and opens its own live WebSocket connection.

`A2UIServerRenderer` and `A2UIStreamingRenderer` both import `A2UIRenderer`/`ComponentMapper` through an internal `A2UIClientBoundary` module marked `'use client'` - `@ainative/ai-kit-a2ui`'s own exports have no directive of their own (it uses React hooks internally, which crashes if a Server Component imports it directly), so this package establishes that boundary for you. You never need to do this yourself unless you're building a custom renderer on `ComponentMapper`.

**Dynamic rendering**: a page using `A2UIServerRenderer` needs live, per-request agent state, so mark it `export const dynamic = 'force-dynamic'` unless you specifically want it statically generated at build time against whatever the agent returns during the build (which requires a reachable agent at build time). See [`examples/ecommerce`](./examples/ecommerce) for a complete page combining static SEO content with this pattern.

## Server Actions Guide

Server Actions let a Client Component call the agent directly, without you writing an API route - and without the agent's URL or API key ever reaching the browser.

```tsx
'use client'
import { submitAgentAction } from '@ainative/ai-kit-nextjs-a2ui/actions'

async function handleSubmit(formData: FormData) {
  const result = await submitAgentAction({
    surfaceId: 'order-form',
    action: 'submit',
    data: Object.fromEntries(formData),
  })
}
```

`submitAgentAction` and `getAgentState` (both marked `'use server'`) read `AGENT_URL`/`AGENT_API_KEY` from environment variables **inside the action itself** - callers only ever provide the action-specific data (`surfaceId`, `action`, `data`), never the connection details. Each call opens a fresh one-shot WebSocket connection (`sendAgentAction`/`fetchA2UIState`), waits for the agent's next message, and disconnects - there's no persistent connection held across Server Action calls.

If you need the agent URL or API key to vary per call (e.g. multi-tenant agents) rather than being fixed server-wide env vars, use the lower-level `sendAgentAction`/`fetchA2UIState` functions directly (same module), which take `agentUrl`/`apiKey` as explicit parameters instead of reading them from the environment.

See [`examples/ecommerce`](./examples/ecommerce)'s "Checkout via Server Action" button for a complete, runnable example calling `submitAgentAction` from a hand-written Client Component separate from the A2UI renderer's own component tree.

## Streaming SSR Guide

`A2UIStreamingRenderer` wraps the agent connection in Suspense: it shows your `fallback` while waiting for the agent's `createSurface` message, then renders every component that message declares.

```tsx
// app/chat/page.tsx
import { A2UIStreamingRenderer } from '@ainative/ai-kit-nextjs-a2ui/streaming'

export default function ChatPage() {
  return (
    <A2UIStreamingRenderer
      agentUrl={process.env.AGENT_URL!}
      fallback={<LoadingSkeleton />}
    />
  )
}
```

**What "streaming" actually means**: `expectedCount` (the number of Suspense boundaries rendered) is fixed to `createSurface.components.length` the moment that message arrives - every component in it resolves simultaneously, in one render. A component can still arrive *later* via an agent-sent `updateComponents` `'add'` operation (appending a brand-new slot beyond what `createSurface` already declared), and that slot's own `<Suspense>` boundary will genuinely show your `fallback` until it resolves - but `'add'` can never retroactively make an *already-declared* slot appear progressively, and `'update'`/`'remove'` operations on an already-arrived component are out of scope for this renderer entirely (see `createStreamingSurface`'s own comments). In practice, the honest way to get a visible loading-skeleton-then-reveal transition is connect-time: have your agent take a moment before sending `createSurface` at all. See [`examples/streaming-dashboard`](./examples/streaming-dashboard) for exactly this pattern.

**No live data-model subscription**: `A2UIStreamingRenderer` is an async **Server Component** - its entire render happens once per request, from a one-shot connection (`createStreamingSurface`). A later `updateDataModel` message from the agent is received by that connection but has no path to reach an already-rendered client at all; values will not update live the way they do with `A2UIRenderer`/`A2UIServerRenderer`'s client-side connection. If you need genuinely live-updating data through the streaming renderer, the documented pattern is `useA2UICache().invalidate()` (see the Hooks Reference below) on a client-side interval, which re-runs the whole Server Component tree against a fresh agent connection - at the cost of the `fallback` briefly reappearing on every refresh. This is tracked as a real limitation, not by design: see [issue #23](https://github.com/AINative-Studio/ai-kit-nextjs-a2ui/issues/23).

A full client-side companion that patches just the data-bound text nodes without the `invalidate()` refresh was evaluated and deliberately deferred: `StreamedComponent`/`StreamingSlots` are pure Server Components, and the live `StreamingSurface` object (holding the open `A2UITransport`/WebSocket and pending Suspense promises) cannot cross the Server/Client Component boundary as a prop - only plain serializable data can. Building that companion for real would mean a second, independently-connected client-side data path living alongside the server-streamed one, not a small bounded change, so it wasn't forced. What IS already possible with no new API: `createStreamingSurface` and its returned `onDataModelChange(listener)` are exported from `@ainative/ai-kit-nextjs-a2ui/streaming` today. Call `createStreamingSurface(agentUrl)` yourself from a Client Component and subscribe via `onDataModelChange` to build your own partial-update UI against the data model, independently of `A2UIStreamingRenderer`'s Suspense tree.

## Edge Runtime Guide

`A2UIEdgeHandler` creates a Next.js Route Handler built only on `sendAgentAction`/`fetchA2UIState` and the Web-standard `Request`/`Response` - no Node.js APIs (`fs`, `http`, etc.) - so it runs on Vercel's (or any other Web-standard) Edge Runtime.

```ts
// app/api/a2ui/route.ts
import { A2UIEdgeHandler } from '@ainative/ai-kit-nextjs-a2ui/edge'

export const runtime = 'edge'

const handler = A2UIEdgeHandler({
  agentUrl: process.env.AGENT_URL!,
  apiKey: process.env.AGENT_API_KEY,
})

export const GET = handler
export const POST = handler
```

- **GET** calls `fetchA2UIState` and returns the agent's current surface as JSON.
- **POST** expects a `{ surfaceId, action, data }` JSON body, calls `sendAgentAction`, and returns its result. A malformed body (invalid JSON, or valid JSON missing a required field) returns `400`; an agent connection error returns `500`; any other HTTP method returns `405`.

Use this when you need a plain HTTP endpoint instead of (or alongside) Server Actions - a public API route, a client that isn't a React component tree at all, or a context where Edge Runtime's lower cold-start latency matters more than the richer Server Action integration. `next build`'s own build step validates Edge Runtime compatibility and fails the build if a route uses an unsupported API - a successful build is real evidence the handler is Edge-compatible, not just a documentation claim. See [`examples/edge-chat`](./examples/edge-chat) for a complete chat interface built this way, including a real measured round-trip latency display (with an honest note on what that measurement does and doesn't prove about global edge performance - see that example's own README).

## Hooks Reference

### `useA2UIServerState(serverState)`

```tsx
'use client'
import { useA2UIServerState } from '@ainative/ai-kit-nextjs-a2ui/hooks'

const { state, setState } = useA2UIServerState(initialStateFromServer)
```

Takes a value fetched on the server (e.g. via `fetchA2UIState`/`fetchInitialSurface` inside a Server Component) and manages it as client state from there on - `setState` lets the client update it locally (optimistic UI, local form edits before a Server Action confirms them). Deliberately does **not** watch `serverState` for reference changes across renders: in real App Router usage, a genuinely new server-fetched value means a navigation remounted the client subtree consuming it, which `useState`'s initializer already handles correctly.

### `useOptimisticA2UI(baseState, reducer?)`

```tsx
'use client'
import { useOptimisticA2UI } from '@ainative/ai-kit-nextjs-a2ui/hooks'

const [state, addOptimistic] = useOptimisticA2UI(baseState)
addOptimistic(nextValue) // shows immediately, reconciles on the next real baseState
```

A manual fallback for React's `useOptimistic`, which doesn't exist in React 18 (it shipped in React 19) - this package's React peer range stays on 18.x to match `@ainative/ai-kit-a2ui`'s own peer range. Matches `useOptimistic`'s `[state, addOptimistic]` shape. With a `reducer`, `addOptimistic(optimisticValue)` computes the shown state as `reducer(baseState, optimisticValue)`; without one, the optimistic value becomes the new state directly - the common case for A2UI, where a Server Action's "optimistic" argument is usually already the next full data model.

### `useA2UICache()`

```tsx
'use client'
import { useA2UICache } from '@ainative/ai-kit-nextjs-a2ui/hooks'

const { invalidate } = useA2UICache()
invalidate() // re-runs Server Components on the current route
```

A thin wrapper over `useRouter().refresh()` - the standard App Router mechanism for re-fetching server-rendered data (e.g. after a Server Action mutated something an `A2UIServerRenderer`/`fetchA2UIState` call depends on, or for simulating "live" updates through `A2UIStreamingRenderer` - see that guide above).

### `useA2UITransition()`

```tsx
'use client'
import { useA2UITransition } from '@ainative/ai-kit-nextjs-a2ui/hooks'

const { isPending, startA2UITransition } = useA2UITransition()
startA2UITransition(() => { /* state update */ })
```

A thin wrapper over React's `useTransition`, named for discoverability alongside this package's other A2UI-specific hooks - marks an A2UI state update (applying a Server Action's result, an agent-pushed update) as non-blocking so React keeps the UI responsive while it's in flight.

## Migration from the React Renderer

If you're coming from `@ainative/ai-kit-a2ui` (the plain React renderer, no Next.js integration), the top-level renderer maps directly:

| React (`ai-kit-a2ui`) | Next.js (`ai-kit-nextjs-a2ui`) | Difference |
|---|---|---|
| `<A2UIRenderer agentUrl={...} onAction={...} />` | `<A2UIServerRenderer agentUrl={...} />` (Server Component) | Adds server-side pre-rendering of the initial surface for SEO/view-source; same `A2UIRenderer` takes over on the client underneath |
| Client-only, no server integration | `submitAgentAction`/`getAgentState` (Server Actions) | New - lets a Client Component call the agent without exposing its URL/API key |
| No streaming/Suspense support | `A2UIStreamingRenderer` | New - see the Streaming SSR Guide's caveats above before reaching for this over `A2UIServerRenderer` |
| No Edge Runtime support | `A2UIEdgeHandler` | New - a plain HTTP endpoint, for non-component clients |

`@ainative/ai-kit-a2ui` itself has no hooks of its own (its `hooks/` entry point is currently a placeholder) - this package's `useA2UIServerState`/`useOptimisticA2UI`/`useA2UICache`/`useA2UITransition` are Next.js-specific additions with no React-renderer equivalent to map from. The underlying protocol behavior (message types, JSON Pointer resolution, component vocabulary) is identical - this package depends on `@ainative/ai-kit-a2ui` directly rather than reimplementing any rendering logic.

## Performance Optimization Tips

- **Prefer `A2UIServerRenderer` over `A2UIStreamingRenderer`** unless you specifically need per-slot Suspense boundaries for components arriving via `updateComponents` 'add' - the streaming renderer's `fallback` only ever covers the whole surface at connect time in the common case (see the Streaming SSR Guide above), so for most pages the simpler renderer gives the same practical result with less code.
- **Set a realistic `timeoutMs`** on `A2UIServerRenderer`/`fetchInitialSurface`/`sendAgentAction` (default 5000ms) - a page rendering synchronously on the server will hang for the full timeout if the agent is slow or unreachable before showing anything.
- **Use `A2UIEdgeHandler` for latency-sensitive, simple request/response flows** (a single action, a state poll) rather than the full `A2UIRenderer` component tree - its bundle only depends on `sendAgentAction`/`fetchA2UIState`, not the React component renderer (`A2UIRenderer`/`ComponentMapper` are never imported), so it's meaningfully smaller and Edge-compatible out of the box.
- **Don't call Server Actions in a tight loop** - each `submitAgentAction`/`getAgentState` call opens a brand-new WebSocket connection, sends/waits for one message, and disconnects; this is a request/response primitive, not a persistent channel. For a live, continuously-updating UI, use the real `A2UIRenderer` client component (via `A2UIServerRenderer`) instead, which holds one connection open for its whole lifetime.

## Deployment Guide

This package has no deployment step of its own - it's a library your Next.js app bundles. A few things to check when deploying an app that uses it:

1. **Build your app normally** (`next build`) - this package ships pre-built ESM/CJS with its own `.d.ts` types via `tsup`, so no special bundler configuration is required.
2. **Agent URL/API key**: never hardcode a `ws://localhost:...` URL in production - read `AGENT_URL`/`AGENT_API_KEY` from your deployment platform's environment variables, and use `wss://` (TLS) for any non-local deployment.
3. **Vercel**: works with zero extra configuration. A route marked `export const runtime = 'edge'` (using `A2UIEdgeHandler`) automatically deploys as a Vercel Edge Function; everything else deploys as a standard Vercel serverless function/page. Set `AGENT_URL`/`AGENT_API_KEY` as Vercel environment variables for each environment (Production/Preview/Development) you deploy.
4. **Cloudflare / other Edge-compatible platforms**: `A2UIEdgeHandler` is built only on Web-standard `Request`/`Response` (verified: `next build` itself validates this for any `runtime = 'edge'` route and fails the build otherwise), so it should be compatible with any platform that runs Next.js's Edge Runtime output (e.g. via `@cloudflare/next-on-pages`). This has not been deployed to and verified on Cloudflare specifically as part of this package's own test suite - if you deploy there, verify your specific setup rather than assuming parity with the Vercel-verified path.
5. **Dynamic rendering**: pages using `A2UIServerRenderer`/`A2UIStreamingRenderer` almost always need `export const dynamic = 'force-dynamic'` (see the Server Components Guide above) - without it, `next build` will attempt to statically prerender the page, which requires a reachable agent at build time.

## Troubleshooting

**`TypeError: (0, f.createContext) is not a function` when importing anything from this package into a Server Component**
You're importing `A2UIRenderer`/`ComponentMapper` from `@ainative/ai-kit-a2ui` directly inside a Server Component tree, instead of through `A2UIServerRenderer`/`A2UIStreamingRenderer`. `@ainative/ai-kit-a2ui`'s own exports have no `'use client'` directive (it uses React hooks internally), so importing it directly from a Server Component crashes exactly this way. Use `A2UIServerRenderer`/`A2UIStreamingRenderer` instead, which establish the client boundary for you via an internal `A2UIClientBoundary` module.

**"Module level directives cause errors when bundled... was ignored" warning when building a package that wraps this one**
This package's own build (`tsup`) hits the same esbuild limitation and works around it with a post-build directive re-injection step (see `tsup.config.ts`'s `onSuccess` hook) - if you're seeing this warning in your *own* app's build rather than this package's, it usually means your bundler is re-processing one of this package's already-built output files as if it were raw source. Make sure you're importing from the package's published subpaths (`@ainative/ai-kit-nextjs-a2ui/server`, etc.), not reaching into its `dist/` internals directly.

**`submitAgentAction`/`getAgentState` throws "the AGENT_URL environment variable is not set"**
These Server Actions read `AGENT_URL` from `process.env` at call time, server-side. Make sure it's set in your deployment platform's environment variables (not just a local `.env.local` that isn't deployed), and that you're not confusing it with a client-exposed `NEXT_PUBLIC_*` variable - this one is deliberately server-only.

**A page using `A2UIServerRenderer`/`A2UIStreamingRenderer` hangs for several seconds, then the build fails or the page errors**
The page is trying to statically prerender against an agent that isn't reachable at build/request time. Add `export const dynamic = 'force-dynamic'` to the page (see the Server Components Guide), and make sure `AGENT_URL` actually points at a running, reachable agent in whatever environment you're building/running in.

**`A2UIStreamingRenderer`'s values never update after the initial load, even though the agent is pushing `updateDataModel`**
This is expected, not a bug in your code - see the Streaming SSR Guide's "No live data-model subscription" section and [issue #23](https://github.com/AINative-Studio/ai-kit-nextjs-a2ui/issues/23). Use `useA2UICache().invalidate()` on an interval for periodic refreshes, or switch to `A2UIServerRenderer` (whose underlying `A2UIRenderer` client component genuinely does update live) if you need continuous real-time updates.

**Type-checking fails with "Could not find a declaration file for module '@ainative/ai-kit-nextjs-a2ui'"**
If you're developing against an unpublished/linked copy of this package (`npm link`), make sure you ran `npm run build` in the package first - `tsup`'s `dts` output needs to exist before `dist/*.d.ts` is there to find. Also run a plain `npm link @ainative/ai-kit-nextjs-a2ui` in the consuming app rather than `npm install` first - npm tries to resolve the package from the registry and 404s before it gets a chance to honor the link.

## Examples

See [`examples/`](./examples) for three complete, runnable apps:

- **[`ecommerce`](./examples/ecommerce)** - a product page with server-rendered SEO content and an agent-generated cart widget (`A2UIServerRenderer`), plus a "Checkout via Server Action" button
- **[`streaming-dashboard`](./examples/streaming-dashboard)** - a live metrics dashboard demonstrating `A2UIStreamingRenderer`'s real Suspense fallback behavior and the `useA2UICache` refresh pattern for "live" data
- **[`edge-chat`](./examples/edge-chat)** - a chat interface calling `A2UIEdgeHandler` directly as a plain Edge Runtime HTTP route, with measured round-trip latency

Each example is a standalone Python `websockets` agent + a Next.js client. See each example's own README for setup; all currently require `npm link` until this package is published.

## Deployment Checklist

- [ ] `AGENT_URL` (and `AGENT_API_KEY` if your agent requires one) set as real environment variables on your deployment platform, not just locally
- [ ] Agent URL uses `wss://` (not `ws://`) for any non-local deployment
- [ ] Every page using `A2UIServerRenderer`/`A2UIStreamingRenderer` has `export const dynamic = 'force-dynamic'` unless you deliberately want static generation against a build-time-reachable agent
- [ ] Any route using `A2UIEdgeHandler` has `export const runtime = 'edge'`
- [ ] `npm run build` (or your framework's build command) succeeds locally against a real, reachable agent before deploying
- [ ] If using `A2UIStreamingRenderer` for "live" data, confirm you've added a `useA2UICache().invalidate()` refresh mechanism - it does not update live on its own (see Troubleshooting)

## License

MIT © [AINative Studio](https://ainative.studio)

## Links

- **GitHub**: https://github.com/AINative-Studio/ai-kit-nextjs-a2ui
- **Core Package**: https://github.com/AINative-Studio/ai-kit-a2ui-core
- **React Renderer**: https://github.com/AINative-Studio/ai-kit-a2ui
- **Vue Renderer**: https://github.com/AINative-Studio/ai-kit-vue-a2ui
- **Svelte Renderer**: https://github.com/AINative-Studio/ai-kit-svelte-a2ui
- **A2UI Specification**: https://github.com/google/a2ui

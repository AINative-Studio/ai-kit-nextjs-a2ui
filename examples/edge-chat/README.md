# Edge Runtime chat (A2UI Next.js example)

A lightweight chat interface backed by `A2UIEdgeHandler`, exposed as a
plain Edge Runtime route handler (`app/api/a2ui/route.ts`, marked
`export const runtime = 'edge'`) rather than through Server Actions or
`A2UIRenderer`'s own component tree - demonstrating `A2UIEdgeHandler`'s
intended use case: an HTTP endpoint for a client that isn't a React
A2UI component tree at all (see the handler's own docblock).

## How it works

Every message the chat sends is a plain `fetch('/api/a2ui', { method:
'POST', ... })` from `ChatInterface.tsx`. `A2UIEdgeHandler`'s POST path
(`sendAgentAction`) opens a brand-new, one-shot WebSocket connection
to the agent per request, sends the message as a `userAction`, waits
for the agent's single reply, and disconnects - there's no persisted
agent-side conversation state in this example; the chat history you
see lives entirely in `ChatInterface`'s own React state, accumulated
across independent requests.

## Performance

This example measures and displays each message's real **round-trip
time from this browser to this `next start` instance** ("Last
round-trip" under the chat). That's a genuine, honest local
measurement - typically well under 50ms on localhost, since there's no
real network hop involved.

**What this example does NOT measure or claim**: global edge latency
under real multi-region traffic. That requires an actual deployment
to Vercel's Edge Network (or another real edge platform) with
requests originating from multiple real geographic regions - neither
of which exists in a local dev loop. If you deploy this example to
Vercel and want to verify the "<50ms globally" bar for your own setup,
measure it with Vercel's own Edge Function analytics or a real
multi-region testing tool (e.g. a status-page synthetic monitor) -
don't trust a number that wasn't measured against real deployed
infrastructure.

What IS verified here: the route genuinely builds and runs under Edge
Runtime (`next build` marks `/api/a2ui` as a dynamic Edge function,
and Next.js's own build step would fail if `A2UIEdgeHandler` used any
Node-only API - see its docblock), and the bundle is small because
`A2UIEdgeHandler` only depends on `sendAgentAction`/`fetchA2UIState`
and the Web-standard `Request`/`Response`, not the full A2UI React
renderer (`A2UIRenderer`/`ComponentMapper` are never imported by this
example at all).

> **Note:** `@ainative/ai-kit-nextjs-a2ui` is not yet published to npm.
> Until it is, build and link it from the repo root first:
>
> ```bash
> cd ../..           # repo root
> npm run build
> npm link
> cd examples/edge-chat/client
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

Open `http://localhost:3000/chat`, type a message, and press Send (or
Enter). You'll see the bot's reply and the measured round-trip time.

## Deploying to Vercel

This example deploys to Vercel like any Next.js app; `/api/a2ui`
automatically runs as a Vercel Edge Function because of its
`runtime = 'edge'` export. Set the `AGENT_URL` (and optionally
`AGENT_API_KEY`) environment variable to point at a publicly
reachable agent - `ws://localhost:8795` only works for local
development.

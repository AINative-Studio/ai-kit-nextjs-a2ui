# @ainative/ai-kit-nextjs-a2ui

## Project Overview

A2UI (Agent-to-User Interface) renderer for Next.js App Router: Server Components, Server Actions, Streaming SSR, and Edge Runtime support, extending `@ainative/ai-kit-a2ui` (the React renderer).

**Tech stack**: TypeScript, Next.js (App Router, 14+), React 18.3, `tsup` (build), `vitest` (tests).

## No AI Attribution (Zero Tolerance)

See `.claude/git-rules.md`. Never include "Claude", "Anthropic", "Generated with", or any AI-tool co-author line in commits, PRs, or issues.

## TDD Required

Write a failing test before implementing. Coverage threshold is 80% (statements/branches/functions/lines), enforced by `vitest.config.ts`. Run: `npm run test:coverage`.

## Repository Structure

```
src/
  index.ts        # Root export (shared types/utilities)
  server/         # Server Components (A2UIServerRenderer) - subpath: @ainative/ai-kit-nextjs-a2ui/server
  actions/        # Server Actions (sendAgentAction) - subpath: .../actions
  streaming/       # Streaming SSR (A2UIStreamingRenderer) - subpath: .../streaming
  edge/           # Edge Runtime handler (A2UIEdgeHandler) - subpath: .../edge
  hooks/          # Client hooks (useA2UIServerState, useOptimisticA2UI) - subpath: .../hooks
tests/            # Mirrors src/ structure
examples/         # Runnable example Next.js apps (added per-issue, each with its own README)
docs/PRD.md       # Product requirements - NOTE: its "Implementation Timeline" checklist
                  # claims every issue is done; that is stale/wrong. Trust GitHub issue
                  # state and the actual src/ contents, not that checklist.
```

## Testing Environments

Server Components/Actions tests render to strings in a Node context (`vitest.config.ts` defaults `environment: 'node'`). Client hooks (`useA2UIServerState`, `useOptimisticA2UI`) need jsdom - set `// @vitest-environment jsdom` as the first line of those test files, and keep server-context and jsdom-context tests of the *same* source file in separate test files. Mixing `svelte/server`-style node rendering and jsdom rendering of one module in a single test file broke lifecycle-hook resolution and corrupted coverage instrumentation in the sibling `ai-kit-svelte-a2ui` package - the same risk applies here with Next.js's server/client module graph split.

## Security: Server Actions

`sendAgentAction` (in `src/actions/`) is the only place API keys and the agent URL should ever be read from `process.env` - never pass them as props into a component that could render client-side, and never accept them as arguments to a function callable from client code. A Server Action file must start with `'use server'`.

## Peer Dependencies

- `next`: `^14.0.0 || ^15.0.0 || ^16.0.0`
- `react` / `react-dom`: `^18.3.0` (matches `@ainative/ai-kit-a2ui`'s own peer range - this package cannot support React 19 until that one does)

## Related Repos

- React renderer (dependency): `AINative-Studio/ai-kit-a2ui`
- Core protocol library (dependency): `AINative-Studio/ai-kit-a2ui-core`
- Vue renderer (sibling, same protocol): `AINative-Studio/ai-kit-vue-a2ui`
- Svelte renderer (sibling, same protocol): `AINative-Studio/ai-kit-svelte-a2ui`

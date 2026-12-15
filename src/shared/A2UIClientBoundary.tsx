'use client'

/**
 * A2UIClientBoundary
 * @ainative/ai-kit-a2ui's A2UIRenderer and ComponentMapper have no
 * 'use client' directive of their own (both use React hooks
 * internally), so importing either directly into a Server Component
 * tree fails at build time with errors like "createContext is not a
 * function" - React resolves the server-only build for any module
 * reachable from a Server Component, and these need the client React
 * runtime. Re-exporting them from a file that opens with 'use client'
 * establishes the boundary Next.js needs, regardless of whether the
 * upstream package adds its own directive later. Shared (not under
 * server/) because streaming/StreamedComponent.tsx needs the same
 * boundary for ComponentMapper.
 */
export { A2UIRenderer, ComponentMapper } from '@ainative/ai-kit-a2ui'

/**
 * A no-op onAction, defined inside this 'use client' module so it's a
 * stable reference to a function that already lives in the client
 * bundle - unlike `onAction ?? (() => {})` written inline at a
 * server-side call site (e.g. StreamedComponent), which creates a
 * fresh closure during server rendering that Next.js refuses to pass
 * across the Server/Client Component boundary ("Event handlers cannot
 * be passed to Client Component props").
 */
export function noopAction(): void {}

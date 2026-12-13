'use client'

/**
 * A2UIClientBoundary
 * @ainative/ai-kit-a2ui's A2UIRenderer has no 'use client' directive of
 * its own (it uses useState/useEffect internally), so importing it
 * directly into a Server Component tree fails at build time with
 * errors like "createContext is not a function" - React resolves the
 * server-only build for any module reachable from a Server Component,
 * and that component needs the client React runtime. Re-exporting it
 * from a file that opens with 'use client' establishes the boundary
 * Next.js needs, regardless of whether the upstream package adds its
 * own directive later.
 */
export { A2UIRenderer } from '@ainative/ai-kit-a2ui'

import { A2UIServerRenderer } from '../../../../src/server/A2UIServerRenderer'

// Force dynamic rendering so `next build` only checks that this page
// compiles (the real question this fixture exists to answer), without
// also trying to statically prerender it - which would require an
// actual agent connection to succeed.
export const dynamic = 'force-dynamic'

export default function Page() {
  return <A2UIServerRenderer agentUrl="wss://example.com" timeoutMs={1} />
}

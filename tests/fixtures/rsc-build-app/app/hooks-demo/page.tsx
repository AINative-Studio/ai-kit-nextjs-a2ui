import { ClientWidget } from './ClientWidget'
import type { A2UIState } from '../../../../../src/actions/fetchA2UIState'

export const dynamic = 'force-dynamic'

export default function HooksDemoPage() {
  const initial: A2UIState = { surfaceId: 'demo', components: [], dataModel: {} }
  return <ClientWidget initial={initial} />
}

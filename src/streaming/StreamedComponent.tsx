/**
 * StreamedComponent
 * Suspends (via resource.read()) until its component slot has
 * arrived from the agent, then renders it through the React
 * renderer's ComponentMapper. A parent <Suspense> boundary (added by
 * A2UIStreamingRenderer, one per slot) catches the suspension and
 * shows its fallback until this resolves.
 */
import { ComponentMapper, noopAction } from '../shared/A2UIClientBoundary'
import type { A2UIComponent } from '@ainative/ai-kit-a2ui-core/types'
import type { SuspenseResource } from './createSuspenseResource'

export interface StreamedComponentProps {
  resource: SuspenseResource<A2UIComponent>
  componentsById: Record<string, A2UIComponent>
  dataModel: Record<string, unknown>
  onAction?: (action: string, context: Record<string, unknown>) => void
}

export function StreamedComponent({ resource, componentsById, dataModel, onAction }: StreamedComponentProps) {
  const component = resource.read()

  return (
    <ComponentMapper
      component={component}
      componentsById={componentsById}
      dataModel={dataModel}
      onAction={onAction ?? noopAction}
    />
  )
}

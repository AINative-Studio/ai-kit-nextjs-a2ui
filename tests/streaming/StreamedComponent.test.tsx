/**
 * StreamedComponent Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect, vi } from 'vitest'
import { StreamedComponent } from '../../src/streaming/StreamedComponent'
import { createSuspenseResource } from '../../src/streaming/createSuspenseResource'
import type { A2UIComponent } from '@ainative/ai-kit-a2ui-core/types'

describe('StreamedComponent', () => {
  it('suspends (throws the underlying promise) before its resource resolves', () => {
    const resource = createSuspenseResource<A2UIComponent>(new Promise(() => {}))

    expect(() =>
      StreamedComponent({
        resource,
        componentsById: {},
        dataModel: {},
      })
    ).toThrow()
  })

  it('calls resource.read() and forwards its result, componentsById, and dataModel to ComponentMapper props', async () => {
    const component: A2UIComponent = { id: 'text-1', type: 'text', properties: { value: 'Hello' } }
    const resource = createSuspenseResource(Promise.resolve(component))

    // Resolve the resource the same way Suspense would: await the
    // thrown promise once, then read() succeeds.
    try {
      resource.read()
    } catch (thrown) {
      if (thrown instanceof Promise) await thrown
    }

    const onAction = vi.fn()
    const element = StreamedComponent({
      resource,
      componentsById: { 'text-1': component },
      dataModel: { foo: 'bar' },
      onAction,
    })

    expect(element.props.component).toEqual(component)
    expect(element.props.componentsById).toEqual({ 'text-1': component })
    expect(element.props.dataModel).toEqual({ foo: 'bar' })
    expect(element.props.onAction).toBe(onAction)
  })

  it('defaults onAction to a no-op when not provided', async () => {
    const component: A2UIComponent = { id: 'text-1', type: 'text', properties: {} }
    const resource = createSuspenseResource(Promise.resolve(component))
    try {
      resource.read()
    } catch (thrown) {
      if (thrown instanceof Promise) await thrown
    }

    const element = StreamedComponent({ resource, componentsById: {}, dataModel: {} })
    expect(typeof element.props.onAction).toBe('function')
    expect(() => element.props.onAction('x', {})).not.toThrow()
  })
})

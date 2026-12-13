/**
 * createSuspenseResource Tests
 */
import { describe, it, expect } from 'vitest'
import { createSuspenseResource } from '../../src/streaming/createSuspenseResource'

describe('createSuspenseResource', () => {
  it('throws the underlying promise while pending', () => {
    const resource = createSuspenseResource(new Promise(() => {}))
    expect(() => resource.read()).toThrow()

    let thrown: unknown
    try {
      resource.read()
    } catch (e) {
      thrown = e
    }
    expect(thrown).toBeInstanceOf(Promise)
  })

  it('returns the resolved value once the promise settles', async () => {
    const resource = createSuspenseResource(Promise.resolve('hello'))

    // Suspense's contract: read() throws the promise once, the caller
    // (React) awaits it, then calls read() again - simulate that here.
    try {
      resource.read()
    } catch (suspender) {
      await suspender
    }

    expect(resource.read()).toBe('hello')
  })

  it('throws the rejection reason once the promise rejects', async () => {
    const resource = createSuspenseResource(Promise.reject(new Error('boom')))

    try {
      resource.read()
    } catch (suspender) {
      await (suspender as Promise<unknown>).catch(() => {})
    }

    expect(() => resource.read()).toThrow('boom')
  })
})

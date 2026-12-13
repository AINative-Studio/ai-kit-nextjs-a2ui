/**
 * createSuspenseResource
 * Wraps a promise in React 18's "suspense resource" shape: calling
 * `.read()` before the promise settles throws the promise itself
 * (which Suspense catches and awaits), throws the rejection reason if
 * it rejected, and returns the resolved value once it has. This is
 * the same pattern React's own docs and most data-fetching libraries
 * use to make a plain promise Suspense-compatible - there's no public
 * React API for this, it's a convention a <Suspense> boundary's
 * internals rely on (a thrown thenable).
 */
export interface SuspenseResource<T> {
  read(): T
}

export function createSuspenseResource<T>(promise: Promise<T>): SuspenseResource<T> {
  let status: 'pending' | 'success' | 'error' = 'pending'
  let result: T
  let error: unknown

  const suspender = promise.then(
    (value) => {
      status = 'success'
      result = value
    },
    (err) => {
      status = 'error'
      error = err
    }
  )

  return {
    read(): T {
      if (status === 'pending') throw suspender
      if (status === 'error') throw error
      return result
    },
  }
}

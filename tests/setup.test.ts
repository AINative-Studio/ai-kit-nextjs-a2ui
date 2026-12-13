import { describe, it, expect } from 'vitest'
import { VERSION } from '../src/index'

describe('package setup', () => {
  it('exports a version string', () => {
    expect(VERSION).toBe('0.1.0-alpha.1')
  })
})

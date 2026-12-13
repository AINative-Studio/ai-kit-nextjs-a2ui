/**
 * buildAgentUrl Tests
 */
import { describe, it, expect } from 'vitest'
import { buildAgentUrl } from '../../src/shared/buildAgentUrl'

describe('buildAgentUrl', () => {
  it('returns the agentUrl unchanged when no apiKey is provided', () => {
    expect(buildAgentUrl('wss://agent.example.com', undefined)).toBe('wss://agent.example.com')
  })

  it('appends apiKey with a "?" separator when the agentUrl has no existing query string', () => {
    expect(buildAgentUrl('wss://agent.example.com', 'secret-key')).toBe(
      'wss://agent.example.com?apiKey=secret-key'
    )
  })

  it('appends apiKey with a "&" separator when the agentUrl already has a query string', () => {
    expect(buildAgentUrl('wss://agent.example.com?room=1', 'secret-key')).toBe(
      'wss://agent.example.com?room=1&apiKey=secret-key'
    )
  })

  it('URL-encodes the apiKey', () => {
    expect(buildAgentUrl('wss://agent.example.com', 'a b&c')).toBe(
      'wss://agent.example.com?apiKey=a%20b%26c'
    )
  })
})

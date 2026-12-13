/**
 * a2ui Server Actions Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { submitAgentAction, getAgentState } from '../../src/actions/a2ui'
import * as sendAgentActionModule from '../../src/actions/sendAgentAction'
import * as fetchA2UIStateModule from '../../src/actions/fetchA2UIState'

describe('a2ui Server Actions', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    vi.restoreAllMocks()
  })

  describe('submitAgentAction', () => {
    it('reads AGENT_URL and AGENT_API_KEY from the environment, not from its input', async () => {
      process.env.AGENT_URL = 'wss://agent.example.com'
      process.env.AGENT_API_KEY = 'env-secret-key'
      const spy = vi.spyOn(sendAgentActionModule, 'sendAgentAction').mockResolvedValue({ ok: true })

      await submitAgentAction({ surfaceId: 'surface-1', action: 'submit', data: { name: 'Ada' } })

      expect(spy).toHaveBeenCalledWith({
        agentUrl: 'wss://agent.example.com',
        apiKey: 'env-secret-key',
        surfaceId: 'surface-1',
        action: 'submit',
        data: { name: 'Ada' },
      })
    })

    it('throws a clear error when AGENT_URL is not configured', async () => {
      delete process.env.AGENT_URL
      await expect(
        submitAgentAction({ surfaceId: 'surface-1', action: 'submit', data: {} })
      ).rejects.toThrow(/AGENT_URL/)
    })
  })

  describe('getAgentState', () => {
    it('reads AGENT_URL and AGENT_API_KEY from the environment', async () => {
      process.env.AGENT_URL = 'wss://agent.example.com'
      process.env.AGENT_API_KEY = 'env-secret-key'
      const spy = vi
        .spyOn(fetchA2UIStateModule, 'fetchA2UIState')
        .mockResolvedValue({ surfaceId: 's', components: [], dataModel: {} })

      await getAgentState()

      expect(spy).toHaveBeenCalledWith({
        agentUrl: 'wss://agent.example.com',
        apiKey: 'env-secret-key',
      })
    })

    it('throws a clear error when AGENT_URL is not configured', async () => {
      delete process.env.AGENT_URL
      await expect(getAgentState()).rejects.toThrow(/AGENT_URL/)
    })
  })
})

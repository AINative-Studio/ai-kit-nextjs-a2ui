'use client'

import { useState } from 'react'

interface ChatMessage {
  role: 'user' | 'bot'
  text: string
}

/**
 * Calls the Edge Runtime route directly via fetch rather than through
 * A2UIRenderer/the Server Actions path - this example is specifically
 * about A2UIEdgeHandler as a plain HTTP endpoint for a client that
 * isn't a React A2UI component tree at all (see its own docblock).
 * Each sent message is a fresh POST /api/a2ui, which A2UIEdgeHandler
 * turns into a brand-new one-shot agent connection via sendAgentAction
 * - there's no persisted conversation on the agent side, so this
 * component is the only place chat history lives.
 */
export function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null)

  async function sendMessage() {
    const text = input.trim()
    if (!text || isSending) return

    setMessages((prev) => [...prev, { role: 'user', text }])
    setInput('')
    setIsSending(true)

    const start = performance.now()
    try {
      const response = await fetch('/api/a2ui', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          surfaceId: 'edge-chat',
          action: 'send-message',
          data: { message: text },
        }),
      })
      const elapsed = performance.now() - start
      setLastLatencyMs(elapsed)

      const body = await response.json()
      const update = body.response?.updates?.[0]
      const replyText = typeof update?.value === 'string' ? update.value : '(no reply)'
      setMessages((prev) => [...prev, { role: 'bot', text: replyText }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: err instanceof Error ? `Error: ${err.message}` : 'Error sending message' },
      ])
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div>
      <ul>
        {messages.map((message, index) => (
          <li key={index}>
            <strong>{message.role === 'user' ? 'You' : 'Bot'}:</strong> {message.text}
          </li>
        ))}
      </ul>
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') sendMessage()
        }}
        placeholder="Type a message…"
        disabled={isSending}
      />
      <button onClick={sendMessage} disabled={isSending}>
        {isSending ? 'Sending…' : 'Send'}
      </button>
      {lastLatencyMs !== null && (
        <p data-testid="last-latency">Last round-trip: {lastLatencyMs.toFixed(0)}ms (this browser to this server)</p>
      )}
    </div>
  )
}

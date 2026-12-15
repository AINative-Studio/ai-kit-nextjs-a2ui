import type { Metadata } from 'next'
import { ChatInterface } from './ChatInterface'

export const metadata: Metadata = {
  title: 'Edge Chat',
}

export default function ChatPage() {
  return (
    <main>
      <h1>Edge Runtime chat</h1>
      <p>
        Every message you send is a POST to /api/a2ui, an Edge Runtime route handler (see
        app/api/a2ui/route.ts).
      </p>
      <ChatInterface />
    </main>
  )
}

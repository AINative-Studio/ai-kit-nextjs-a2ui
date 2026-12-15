import Link from 'next/link'

export default function HomePage() {
  return (
    <main>
      <h1>A2UI Edge Chat Example</h1>
      <p>
        <Link href="/chat">Open the chat</Link>
      </p>
    </main>
  )
}

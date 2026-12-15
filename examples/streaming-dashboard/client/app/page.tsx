import Link from 'next/link'

export default function HomePage() {
  return (
    <main>
      <h1>A2UI Streaming Dashboard Example</h1>
      <p>
        <Link href="/dashboard">View the live metrics dashboard</Link>
      </p>
    </main>
  )
}

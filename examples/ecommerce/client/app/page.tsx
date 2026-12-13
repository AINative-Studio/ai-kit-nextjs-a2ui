import Link from 'next/link'

export default function HomePage() {
  return (
    <main>
      <h1>A2UI E-commerce Example</h1>
      <p>
        <Link href="/product/laptop-stand">View the laptop stand product page</Link>
      </p>
    </main>
  )
}

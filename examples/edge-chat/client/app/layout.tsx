import type { ReactNode } from 'react'

export const metadata = {
  title: 'A2UI Edge Chat Example',
  description: 'A chat interface backed by an Edge Runtime route handler',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

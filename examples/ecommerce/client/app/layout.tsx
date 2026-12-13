import type { ReactNode } from 'react'

export const metadata = {
  title: 'A2UI E-commerce Example',
  description: 'Server-rendered product page with an agent-generated cart',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

import type { ReactNode } from 'react'

export const metadata = {
  title: 'A2UI Streaming Dashboard Example',
  description: 'Progressive dashboard loading with A2UIStreamingRenderer',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

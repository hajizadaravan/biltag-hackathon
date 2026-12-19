import type { ReactNode } from 'react'

export const metadata = { title: 'EŞİT' }

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="tr"><body>{children}</body></html>
}

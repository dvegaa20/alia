import { GoogleAnalytics } from '@next/third-parties/google'
import { Navbar, Footer, OrgSearchProvider } from '@/components/public'
import { SmoothScrolling } from '@/components/providers/smooth-scrolling'

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const gaId = process.env.NODE_ENV === 'production' ? process.env.NEXT_PUBLIC_GA_ID : undefined

  return (
    <SmoothScrolling>
      <OrgSearchProvider>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </OrgSearchProvider>
      {gaId ? <GoogleAnalytics gaId={gaId} /> : null}
    </SmoothScrolling>
  )
}

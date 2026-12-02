import { Plus } from 'lucide-react'
import { UserButton } from '@clerk/nextjs'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Button } from '../ui/button'
import Link from 'next/link'

export function AdminHeader() {
  return (
    <header className="flex justify-between items-center px-6 md:px-10 sticky top-0 z-40 w-full h-16 bg-[#FAF7F0]/90 backdrop-blur-md border-b border-[#DFD5C0]">
      <div className="flex items-center gap-4">
        <SidebarTrigger className="lg:hidden text-[#0C354C]" />
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B] hidden sm:inline">
            Alia
          </span>
          <span className="text-[#DFD5C0] hidden sm:inline">/</span>
          <h1 className="font-sans text-sm sm:text-base font-medium text-[#0C354C]">
            Panel Administrativo
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Button
          asChild
          className="bg-[#16587B] hover:bg-[#0C354C] text-white px-4 py-2 h-auto rounded-[4px] text-sm font-medium shadow-none transition-colors flex items-center gap-2"
        >
          <Link href="/admin?action=new-org">
            <Plus className="size-4" strokeWidth={1.75} />
            <span>Nueva organización</span>
          </Link>
        </Button>
        <div className="flex items-center">
          <UserButton
            appearance={{
              elements: {
                avatarBox: 'w-8 h-8 ring-1 ring-[#DFD5C0]',
              },
            }}
          />
        </div>
      </div>
    </header>
  )
}

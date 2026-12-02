'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SignOutButton, useUser } from '@clerk/nextjs'
import { LayoutDashboard, ChartColumn, Tags, ClipboardList, LogOut } from 'lucide-react'
import { AliaLogo } from '@/components/public/layout/alia-logo'

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from '@/components/ui/sidebar'

export function AdminSidebar({ pendingCount = 0 }: { pendingCount?: number }) {
  const { user } = useUser()
  const pathname = usePathname()

  const routes = [
    {
      label: 'Organizaciones',
      icon: LayoutDashboard,
      href: '/admin',
    },
    {
      label: 'Analítica (GA4)',
      icon: ChartColumn,
      href: '/admin/analytics',
    },
    {
      label: 'Categorías',
      icon: Tags,
      href: '/admin/categories',
    },
    {
      label: 'Sugerencias',
      icon: ClipboardList,
      href: '/admin/suggestions',
      badge: pendingCount,
    },
  ]

  return (
    <Sidebar className="border-r border-[#84B3CE]/15 bg-[#0C354C] text-[#F5EEDD]">
      <SidebarHeader className="px-6 py-7 flex flex-col gap-1 border-b border-[#84B3CE]/15">
        <Link
          href="/"
          className="mb-3 inline-flex w-fit items-center hover:opacity-85 transition-opacity"
        >
          <AliaLogo className="h-9 origin-bottom-left scale-[1.7]" />
        </Link>
        <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#A8CBE0]">
          Panel de Curaduría
        </span>
        <span className="font-sans text-sm font-medium text-white truncate">
          {user?.fullName || user?.firstName || 'Equipo Alia'}
        </span>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4">
        <SidebarMenu className="flex flex-col gap-1">
          {routes.map((route) => {
            const isActive =
              pathname === route.href ||
              (route.href !== '/admin' && pathname?.startsWith(route.href))

            return (
              <SidebarMenuItem key={route.href}>
                <Link
                  href={route.href}
                  className={
                    isActive
                      ? 'flex w-full items-center gap-3 px-4 py-3 text-white font-medium border-l-2 border-[#84B3CE] bg-[#124866] rounded-[4px] text-sm transition-colors'
                      : 'flex w-full items-center gap-3 px-4 py-3 text-[#F5EEDD]/80 hover:bg-[#124866]/60 hover:text-white transition-colors duration-200 rounded-[4px] font-normal text-sm'
                  }
                >
                  <route.icon
                    className={`size-4 shrink-0 ${isActive ? 'text-[#84B3CE]' : 'text-[#A8CBE0]/75'}`}
                    strokeWidth={1.75}
                  />
                  <span className="flex-1">{route.label}</span>
                  {'badge' in route && route.badge !== undefined && route.badge > 0 && (
                    <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-[#C84B31] text-white font-mono text-[11px] font-medium tabular-nums rounded-full">
                      {route.badge > 99 ? '99+' : route.badge}
                    </span>
                  )}
                </Link>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-[#84B3CE]/15">
        <SidebarMenu className="flex flex-col gap-1">
          <SidebarMenuItem>
            <SignOutButton redirectUrl="/">
              <button
                type="button"
                className="flex w-full items-center gap-3 px-4 py-3 text-[#F5EEDD]/80 hover:bg-[#124866]/70 hover:text-white transition-colors duration-200 rounded-[4px] font-medium text-sm cursor-pointer"
              >
                <LogOut className="size-4 text-[#A8CBE0]" strokeWidth={1.75} />
                Cerrar sesión
              </button>
            </SignOutButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

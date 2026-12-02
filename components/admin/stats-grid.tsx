import prisma from '@/lib/prisma'
import { OrganizationStatus, SuggestionStatus } from '@/prisma/generated/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export async function StatsGrid() {
  const [publishedOrgs, draftOrgs, pendingSuggestions, totalCategories] = await Promise.all([
    prisma.organization.count({ where: { status: OrganizationStatus.PUBLISHED } }),
    prisma.organization.count({ where: { status: OrganizationStatus.DRAFT } }),
    prisma.suggestion.count({ where: { status: SuggestionStatus.PENDING } }),
    prisma.category.count(),
  ])

  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <Card className="bg-[#FAF7F0] border border-[#DFD5C0] rounded-xl shadow-none py-0">
        <CardHeader className="px-6 pt-5 pb-2">
          <CardTitle className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B]">
            Organizaciones publicadas
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-3xl font-medium tabular-nums text-[#0C354C]">
              {publishedOrgs}
            </span>
            <span className="font-mono text-[11px] font-medium tabular-nums text-[#1E8E68] bg-[#1E8E68]/12 border border-[#1E8E68]/25 px-2.5 py-0.5 rounded-[4px]">
              {draftOrgs} en borrador
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-[#FAF7F0] border border-[#DFD5C0] rounded-xl shadow-none py-0">
        <CardHeader className="px-6 pt-5 pb-2">
          <CardTitle className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B]">
            Categorías activas
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-3xl font-medium tabular-nums text-[#0C354C]">
              {totalCategories}
            </span>
            <span className="font-mono text-[11px] font-medium text-[#0C354C]/65 bg-[#EAE1CD] px-2.5 py-0.5 rounded-[4px]">
              Taxonomía
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-[#FAF7F0] border border-[#DFD5C0] rounded-xl shadow-none py-0">
        <CardHeader className="px-6 pt-5 pb-2">
          <CardTitle className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B]">
            Sugerencias pendientes
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-3xl font-medium tabular-nums text-[#0C354C]">
              {pendingSuggestions}
            </span>
            {pendingSuggestions > 0 ? (
              <span className="font-mono text-[11px] font-medium text-[#C84B31] bg-[#C84B31]/12 border border-[#C84B31]/25 px-2.5 py-0.5 rounded-[4px]">
                Requieren revisión
              </span>
            ) : (
              <span className="font-mono text-[11px] font-medium text-[#1E8E68] bg-[#1E8E68]/12 border border-[#1E8E68]/25 px-2.5 py-0.5 rounded-[4px]">
                Al día
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  )
}

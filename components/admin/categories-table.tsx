'use client'

import { useState } from 'react'
import {
  MoreVertical,
  Pencil,
  Trash2,
  Tags,
  Search,
  ArrowDownNarrowWide,
  ArrowUpNarrowWide,
  Plus,
} from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import { deleteAdminCategory } from '@/server/actions'
import { CategoryFormDialog } from './category-form-dialog'
import { AdminPagination } from './admin-pagination'
import type { CategoryWithCount, CategoriesTableProps as Props } from '@/types'

export function CategoriesTable({ categories }: Props) {
  const [search, setSearch] = useState('')
  const [sortField, setSortField] = useState<'name' | 'count'>('name')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const limit = 10

  const [editCategory, setEditCategory] = useState<CategoryWithCount | null>(null)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    name: string
    orgCount: number
  } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const filteredCategories = (
    search.trim() === ''
      ? categories
      : categories.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
  )
    .slice()
    .sort((a, b) => {
      let comparison = 0
      if (sortField === 'name') {
        comparison = a.name.localeCompare(b.name, 'es')
      } else if (sortField === 'count') {
        comparison = a._count.organizations - b._count.organizations
      }
      return sortOrder === 'asc' ? comparison : -comparison
    })

  const total = filteredCategories.length
  const totalPages = Math.ceil(total / limit)
  const safePage = totalPages > 0 ? Math.min(page, totalPages) : 1
  const paginatedCategories = filteredCategories.slice((safePage - 1) * limit, safePage * limit)

  async function handleDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const res = await deleteAdminCategory(deleteTarget.id)
      if (res.success) {
        toast.success('Categoría eliminada', {
          description: `"${deleteTarget.name}" fue eliminada permanentemente.`,
        })
        setDeleteTarget(null)
      } else {
        toast.error('No se pudo eliminar la categoría', {
          description: res.error || 'Intenta de nuevo.',
        })
      }
    } catch {
      toast.error('No se pudo eliminar la categoría', {
        description: 'Ocurrió un error al comunicarse con el servidor.',
      })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <section className="bg-[#FAF7F0] rounded-xl overflow-hidden border border-[#DFD5C0]">
        {/* Header */}
        <div className="px-6 sm:px-8 py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DFD5C0]">
          <div className="space-y-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B]">
              Taxonomía
            </p>
            <h2 className="font-sans font-light text-2xl sm:text-[28px] text-[#0C354C] leading-tight">
              Directorio de{' '}
              <span className="font-serif italic font-normal text-[#16587B]">categorías</span>
            </h2>
            <p className="text-sm text-[#0C354C]/70">
              Administra las áreas de impacto social en las que operan las causas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0C354C]/50 size-4" />
              <Input
                className="pl-9 pr-4 py-2 bg-[#F5EEDD] border border-[#DFD5C0] rounded-[4px] text-sm w-full focus-visible:ring-1 focus-visible:ring-[#16587B] focus-visible:border-[#16587B] shadow-none"
                placeholder="Buscar por nombre..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>

            <div className="flex items-center gap-1">
              <Select
                value={sortField}
                onValueChange={(v) => {
                  setSortField(v as 'name' | 'count')
                  setPage(1)
                }}
              >
                <SelectTrigger className="w-36 bg-[#F5EEDD] border border-[#DFD5C0] rounded-[4px] text-sm text-[#0C354C]">
                  <SelectValue placeholder="Ordenar" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Nombre</SelectItem>
                  <SelectItem value="count">Organizaciones</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => {
                  setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))
                  setPage(1)
                }}
                className="h-9 w-9 border-[#DFD5C0] bg-[#F5EEDD] hover:bg-[#EAE1CD] rounded-[4px] shrink-0 shadow-none"
                title={sortOrder === 'desc' ? 'Orden descendente' : 'Orden ascendente'}
              >
                {sortOrder === 'desc' ? (
                  <ArrowDownNarrowWide className="size-4 text-[#0C354C]/70" />
                ) : (
                  <ArrowUpNarrowWide className="size-4 text-[#0C354C]/70" />
                )}
              </Button>
            </div>

            <Button
              type="button"
              onClick={() => {
                setEditCategory(null)
                setIsEditDialogOpen(true)
              }}
              className="rounded-[4px] bg-[#16587B] hover:bg-[#0C354C] text-white px-4 gap-1.5 shadow-none"
            >
              <Plus className="size-4" />
              Nueva categoría
            </Button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <Table className="w-full text-left">
            <TableHeader>
              <TableRow className="bg-[#F5EEDD]/80 hover:bg-[#F5EEDD]/80 border-b border-[#DFD5C0]">
                <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                  Nombre
                </TableHead>
                <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                  Slug
                </TableHead>
                <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                  Descripción
                </TableHead>
                <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em]">
                  Organizaciones
                </TableHead>
                <TableHead className="px-6 sm:px-8 py-3.5 font-medium text-[#0C354C]/65 text-[11px] uppercase tracking-[0.06em] text-right">
                  Acciones
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCategories.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="px-8 py-16 text-center text-[#0C354C]/65">
                    <div className="flex flex-col items-center gap-2">
                      <Tags className="size-8 opacity-40" strokeWidth={1.5} />
                      <p className="text-sm font-medium text-[#0C354C]">
                        No se encontraron categorías
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedCategories.map((cat) => (
                  <TableRow
                    key={cat.id}
                    className="group border-b border-[#DFD5C0]/70 hover:bg-[#F5EEDD]/50"
                  >
                    <TableCell className="px-6 sm:px-8 py-4 font-medium text-sm text-[#0C354C]">
                      {cat.name}
                    </TableCell>

                    <TableCell className="px-6 sm:px-8 py-4">
                      <span className="px-2.5 py-0.5 bg-[#EAE1CD] text-[#0C354C]/80 font-mono text-xs rounded-[4px]">
                        {cat.slug}
                      </span>
                    </TableCell>

                    <TableCell className="px-6 sm:px-8 py-4">
                      <span className="text-sm text-[#0C354C]/70 line-clamp-1 max-w-sm">
                        {cat.description || '—'}
                      </span>
                    </TableCell>

                    <TableCell className="px-6 sm:px-8 py-4 text-sm text-[#0C354C]/70">
                      <span className="font-mono font-medium tabular-nums text-[#0C354C]">
                        {cat._count.organizations}
                      </span>{' '}
                      asignadas
                    </TableCell>

                    <TableCell className="px-6 sm:px-8 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-[#0C354C]/65 hover:text-[#0C354C] hover:bg-[#EAE1CD]"
                          >
                            <MoreVertical className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-48 bg-[#FAF7F0] border-[#DFD5C0]"
                        >
                          <DropdownMenuItem
                            onClick={() => {
                              setEditCategory(cat)
                              setIsEditDialogOpen(true)
                            }}
                          >
                            <Pencil className="size-4 mr-2" />
                            Editar
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            className="text-[#C84B31] focus:text-[#C84B31]"
                            onClick={() =>
                              setDeleteTarget({
                                id: cat.id,
                                name: cat.name,
                                orgCount: cat._count.organizations,
                              })
                            }
                          >
                            <Trash2 className="size-4 mr-2" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <AdminPagination
          meta={{ page: safePage, limit, total, totalPages }}
          onPageChange={setPage}
        />
      </section>

      <CategoryFormDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        initialData={
          editCategory
            ? {
                id: editCategory.id,
                name: editCategory.name,
                description: editCategory.description || undefined,
              }
            : null
        }
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && !isDeleting && setDeleteTarget(null)}
      >
        <AlertDialogContent className="bg-[#FAF7F0] border-[#DFD5C0]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-sans text-lg font-semibold text-[#0C354C]">
              ¿Eliminar categoría?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#0C354C]/75">
              La categoría{' '}
              <span className="font-semibold text-[#0C354C]">{deleteTarget?.name}</span> será
              eliminada permanentemente. Las organizaciones asociadas conservarán su perfil.
              {deleteTarget && deleteTarget.orgCount > 0 && (
                <span className="block mt-2 font-medium text-[#C84B31]">
                  Atención: {deleteTarget.orgCount}{' '}
                  {deleteTarget.orgCount === 1 ? 'organización perderá' : 'organizaciones perderán'}{' '}
                  esta categoría asignada.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className="rounded-[4px] border-[#DFD5C0]">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault()
                handleDelete()
              }}
              className="rounded-[4px] bg-[#C84B31] hover:bg-[#C84B31]/90 text-white"
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

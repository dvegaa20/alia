'use client'

import { useState, useTransition } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { upsertAdminCategory } from '@/server/actions'
import { INPUT_CX, LABEL_CX } from '@/lib/styles'

const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, { message: 'El nombre debe tener al menos 2 caracteres' }),
  description: z.string().optional(),
})

type CategoryFormValues = z.infer<typeof categorySchema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: CategoryFormValues | null
}

export function CategoryFormDialog({ open, onOpenChange, initialData }: Props) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      id: initialData?.id || '',
      name: initialData?.name || '',
      description: initialData?.description || '',
    },
    values: initialData || { id: '', name: '', description: '' },
  })

  function handleOpenChange(nextOpen: boolean) {
    setError(null)
    onOpenChange(nextOpen)
  }

  function onSubmit(data: CategoryFormValues) {
    setError(null)
    startTransition(async () => {
      try {
        const res = await upsertAdminCategory(data)
        if (!res.success) {
          const msg =
            res.error ||
            'Ocurrió un error al guardar la categoría. (Es posible que el nombre o slug ya exista)'
          setError(msg)
          toast.error('Error al guardar categoría', {
            description: msg,
          })
          return
        }
        toast.success(initialData ? 'Categoría actualizada' : 'Categoría creada', {
          description: data.name,
        })
        form.reset()
        onOpenChange(false)
      } catch {
        const msg = 'Ocurrió un error al comunicarse con el servidor.'
        setError(msg)
        toast.error('Error al guardar categoría', {
          description: msg,
        })
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[460px] bg-[#FAF7F0] border-[#DFD5C0] shadow-none rounded-xl">
        <DialogHeader>
          <DialogTitle className="font-sans font-light text-2xl text-[#0C354C]">
            {initialData ? 'Editar categoría' : 'Nueva categoría'}
          </DialogTitle>
          <DialogDescription className="text-[#0C354C]/70 text-sm">
            {initialData
              ? 'Modifica los detalles de la categoría. El slug se actualizará automáticamente.'
              : 'Ingresa el nombre de la nueva categoría. El slug se generará automáticamente.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="pt-2">
          <FieldGroup>
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="category-name" className={LABEL_CX}>
                    Nombre *
                  </FieldLabel>
                  <Input
                    placeholder="Ej. Medio Ambiente"
                    disabled={isPending}
                    className={INPUT_CX}
                    {...field}
                    id="category-name"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="category-description" className={LABEL_CX}>
                    Descripción (Opcional)
                  </FieldLabel>
                  <Textarea
                    placeholder="Breve descripción de la categoría..."
                    className={`${INPUT_CX} resize-none min-h-24`}
                    disabled={isPending}
                    {...field}
                    id="category-description"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            {error && <p className="text-sm font-medium text-[#C84B31]">{error}</p>}

            <div className="flex justify-end pt-4 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
                className="rounded-[4px] border-[#DFD5C0] text-[#0C354C] hover:bg-[#EAE1CD]"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="rounded-[4px] bg-[#16587B] hover:bg-[#0C354C] text-white"
              >
                {isPending && <Loader2 className="size-4 mr-2 animate-spin" />}
                {initialData ? 'Guardar cambios' : 'Crear categoría'}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}

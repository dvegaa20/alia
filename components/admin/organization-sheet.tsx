'use client'

import * as React from 'react'
import { useForm, useFieldArray, Controller, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Plus, Trash2, CheckCircle2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { orgFormSchema, parseOrganizationJson, type OrgFormValues } from '@/lib/schemas'
import { MEXICO_STATES } from '@/lib/mexico-states'
import { slugify } from '@/lib/utils'

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldContent,
} from '@/components/ui/field'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'

import type { OrgWithAllRelations, OrganizationSheetProps } from '@/types'
export type { OrgWithAllRelations }

import { DEFAULT_OFFICE_HOURS, TAB_FIELD_MAP, TAB_LABELS, DAYS } from '@/lib/constants'
import { LABEL_CX, INPUT_CX } from '@/lib/styles'

const SHEET_TAB_TRIGGER_CX =
  'rounded-[4px] px-4 py-2 text-xs sm:text-sm font-medium text-[#0C354C]/70 data-[state=active]:bg-[#16587B] data-[state=active]:text-white data-[state=active]:shadow-none transition-colors cursor-pointer whitespace-nowrap'

export function OrganizationSheet({
  open,
  onOpenChange,
  organization,
  isLoading = false,
  categories,
  onSave,
}: OrganizationSheetProps) {
  const [isPending, setIsPending] = React.useState(false)
  const [savedSuccess, setSavedSuccess] = React.useState(false)
  const [slugManuallyEdited, setSlugManuallyEdited] = React.useState(false)

  const defaultValues: OrgFormValues = React.useMemo(() => {
    if (!organization) {
      return {
        name: '',
        slug: '',
        shortDescription: '',
        fullDescription: '',
        logoUrl: '',
        coverImageUrl: '',
        status: 'DRAFT',
        featured: false,
        verified: false,
        website: '',
        email: '',
        phone: '',
        donationLink: '',
        causeType: 'ONG',
        address: '',
        whatsapp: '',
        isDonatariaAutorizada: false,
        howToDonate: '',
        foundedYear: undefined,
        galleryImages: ['', '', '', ''],
        needs: [],
        impactTestimony: null,
        volunteering: {
          description: '',
          activities: [''],
          ageRequirement: '',
        },
        events: [],
        officeHours: DEFAULT_OFFICE_HOURS,
        location: undefined,
        socialLinks: [],
        categoryIds: [],
      }
    }

    const {
      location,
      socialLinks,
      categories: orgCategories,
      galleryImages,
      fullDescription,
      logoUrl,
      coverImageUrl,
      website,
      phone,
      address,
      whatsapp,
      howToDonate,
      causeType,
      isDonatariaAutorizada,
      donationLink,
      foundedYear,
      id: _omitId,
      createdAt: _omitCreated,
      updatedAt: _omitUpdated,
      needs: _omitNeeds,
      volunteering: _omitVol,
      events: _omitEvents,
      impactTestimony: _omitTestimony,
      officeHours: _omitHours,
      ...rest
    } = organization
    void _omitId
    void _omitCreated
    void _omitUpdated
    void _omitNeeds
    void _omitVol
    void _omitEvents
    void _omitTestimony
    void _omitHours

    const parsed = parseOrganizationJson(organization)

    return {
      ...rest,
      causeType: (causeType as 'ONG' | 'YOUTH_INITIATIVE') || 'ONG',
      isDonatariaAutorizada: isDonatariaAutorizada ?? false,
      howToDonate: howToDonate ?? '',
      address: address ?? '',
      whatsapp: whatsapp ?? '',
      fullDescription: fullDescription ?? '',
      logoUrl: logoUrl ?? '',
      coverImageUrl: coverImageUrl ?? '',
      website: website ?? '',
      phone: phone ?? '',
      donationLink: donationLink ?? '',
      foundedYear: foundedYear ?? undefined,
      impactTestimony: parsed.impactTestimony ?? null,
      categoryIds: orgCategories?.map((c: { id: string }) => c.id) || [],
      location: location
        ? {
            city: location.city,
            state: location.state,
            googleMapsUrl: location.googleMapsUrl ?? '',
            latitude: location.latitude,
            longitude: location.longitude,
          }
        : undefined,
      socialLinks: socialLinks?.map((l) => ({ platform: l.platform, url: l.url })) || [],
      galleryImages: galleryImages?.length
        ? [...galleryImages, ...Array(Math.max(0, 4 - galleryImages.length)).fill('')].slice(0, 4)
        : ['', '', '', ''],
      needs: parsed.needs,
      volunteering: {
        description: parsed.volunteering?.description || '',
        activities: parsed.volunteering?.activities?.length ? parsed.volunteering.activities : [''],
        ageRequirement: parsed.volunteering?.ageRequirement || '',
      },
      events: parsed.events,
      officeHours: parsed.officeHours ?? null,
    }
  }, [organization])

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<OrgFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- zod v4 preprocess types vs react-hook-form Resolver generic
    resolver: zodResolver(orgFormSchema) as any,
    defaultValues,
    mode: 'onTouched',
  })

  // eslint-disable-next-line react-hooks/incompatible-library -- RHF watch used intentionally for live counters & slug preview
  const nameValue = watch('name')
  const shortDescValue = watch('shortDescription') || ''
  const officeHoursWatch = watch('officeHours')

  React.useEffect(() => {
    if (!organization?.id && !slugManuallyEdited && nameValue) {
      setValue('slug', slugify(nameValue), { shouldValidate: true })
    }
  }, [nameValue, organization?.id, slugManuallyEdited, setValue])

  React.useEffect(() => {
    if (open) {
      reset(defaultValues)
      setSavedSuccess(false)
      setSlugManuallyEdited(false)
    }
  }, [open, defaultValues, reset])

  const {
    fields: socialFields,
    append: appendSocial,
    remove: removeSocial,
  } = useFieldArray({
    control,
    name: 'socialLinks',
  })

  const {
    fields: needsFields,
    append: appendNeed,
    remove: removeNeed,
  } = useFieldArray({
    control,
    name: 'needs',
  })

  const {
    fields: activityFields,
    append: appendActivity,
    remove: removeActivity,
  } = useFieldArray({
    control,
    name: 'volunteering.activities' as never,
  })

  const {
    fields: eventFields,
    append: appendEvent,
    remove: removeEvent,
  } = useFieldArray({
    control,
    name: 'events',
  })

  function onFormError(formErrors: FieldErrors<OrgFormValues>) {
    const tabsWithErrors = new Set<string>()
    Object.keys(formErrors).forEach((key) => {
      const tab = TAB_FIELD_MAP[key]
      if (tab) tabsWithErrors.add(tab)
    })

    const tabNames = Array.from(tabsWithErrors).map((t) => TAB_LABELS[t] || t)

    toast.error('Hay errores en el formulario', {
      description:
        tabNames.length > 0
          ? `Revisa los campos en: ${tabNames.join(', ')}`
          : 'Revisa los campos marcados en rojo.',
      duration: 5000,
    })
  }

  async function onSubmit(data: OrgFormValues) {
    setIsPending(true)
    setSavedSuccess(false)

    const cleanedActivities = data.volunteering?.activities?.filter(Boolean) || []
    const hasVolunteering =
      Boolean(data.volunteering?.description?.trim()) ||
      Boolean(data.volunteering?.ageRequirement?.trim()) ||
      cleanedActivities.length > 0

    const cleanedData: OrgFormValues = {
      ...data,
      galleryImages: (data.galleryImages || []).filter((url): url is string => Boolean(url)),
      volunteering: hasVolunteering
        ? {
            description: data.volunteering?.description?.trim() || '',
            ageRequirement: data.volunteering?.ageRequirement?.trim() || '',
            activities: cleanedActivities,
          }
        : undefined,
    }

    const result = await onSave(cleanedData, organization?.id)
    setIsPending(false)

    if (result.success) {
      setSavedSuccess(true)
      toast.success(
        organization ? 'Cambios guardados correctamente' : 'Organización creada correctamente',
        { duration: 3000 }
      )
      setTimeout(() => setSavedSuccess(false), 2500)
    } else {
      console.error(result.error)
      toast.error('Error al guardar', {
        description: result.error || 'Algo salió mal. Intenta de nuevo.',
        duration: 5000,
      })
    }
  }

  const hasAnyOfficeHours = Boolean(
    officeHoursWatch && Object.values(officeHoursWatch).some((v) => v !== null)
  )

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        size="xl"
        data-lenis-prevent
        className="h-full flex flex-col p-0 bg-[#FAF7F0] text-[#0C354C] border-l border-[#DFD5C0] shadow-none"
      >
        <SheetHeader className="px-6 sm:px-8 py-5 border-b border-[#DFD5C0] bg-[#FAF7F0] shrink-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B]">
            Ficha de organización
          </p>
          <SheetTitle className="font-sans font-light text-2xl text-[#0C354C]">
            {organization ? (
              <>
                Editar <span className="font-serif italic font-normal text-[#16587B]">perfil</span>
              </>
            ) : (
              <>
                Nueva{' '}
                <span className="font-serif italic font-normal text-[#16587B]">organización</span>
              </>
            )}
          </SheetTitle>
          <SheetDescription className="text-sm text-[#0C354C]/70">
            {organization
              ? 'Actualiza la información pública, necesidades, eventos y canales de contacto.'
              : 'Completa la ficha editorial para publicar o guardar en borrador.'}
          </SheetDescription>
        </SheetHeader>

        <form
          id="org-form"
          onSubmit={handleSubmit(onSubmit, onFormError)}
          className="flex-1 overflow-hidden flex flex-col min-h-0"
        >
          <div className="flex-1 overflow-y-auto @container">
            {isLoading ? (
              <div className="p-6 sm:p-8 space-y-8">
                <div className="flex gap-2">
                  {[150, 120, 180].map((w, i) => (
                    <Skeleton
                      key={i}
                      className="h-9 rounded-[4px] bg-[#EAE1CD]"
                      style={{ width: w }}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-1 @md:grid-cols-2 gap-6">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-3 w-24 bg-[#EAE1CD]" />
                      <Skeleton className="h-11 w-full rounded-xl bg-[#EAE1CD]" />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <Tabs defaultValue="proposito" className="w-full">
                {/* Sticky Tab Bar */}
                {(() => {
                  const errorKeys = Object.keys(errors)
                  const tabErrors: Record<string, number> = {
                    proposito: 0,
                    apoyar: 0,
                    contacto: 0,
                  }
                  errorKeys.forEach((key) => {
                    const tab = TAB_FIELD_MAP[key]
                    if (tab && tab in tabErrors) tabErrors[tab]++
                  })
                  return (
                    <div className="sticky top-0 z-20 bg-[#FAF7F0]/95 backdrop-blur-sm border-b border-[#DFD5C0] px-6 sm:px-8 py-3 overflow-x-auto scrollbar-none">
                      <TabsList className="p-1 flex w-fit bg-[#EAE1CD]/80 border border-[#DFD5C0] rounded-[6px] gap-1">
                        {(
                          [
                            { value: 'proposito', label: 'Propósito y General' },
                            { value: 'apoyar', label: 'Cómo apoyar' },
                            { value: 'contacto', label: 'Eventos, Ubicación y Contacto' },
                          ] as const
                        ).map((tab) => (
                          <TabsTrigger
                            key={tab.value}
                            value={tab.value}
                            className={`relative ${SHEET_TAB_TRIGGER_CX}`}
                          >
                            {tab.label}
                            {tabErrors[tab.value] > 0 && (
                              <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C84B31] font-mono text-[10px] font-medium text-white px-1">
                                {tabErrors[tab.value]}
                              </span>
                            )}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </div>
                  )
                })()}

                <div className="p-6 sm:p-8 max-w-5xl">
                  {/* TAB 1: PROPÓSITO Y GENERAL */}
                  <TabsContent value="proposito" className="space-y-8 mt-0">
                    <div className="grid grid-cols-1 @md:grid-cols-2 gap-6">
                      <Field>
                        <FieldLabel className={LABEL_CX}>Nombre *</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="Ej. TECHO México"
                            {...register('name')}
                          />
                          <FieldError errors={[errors.name]} />
                        </FieldContent>
                      </Field>

                      <Field>
                        <FieldLabel className={LABEL_CX}>Slug (URL amigable) *</FieldLabel>
                        <FieldContent>
                          <div className="flex items-center gap-2">
                            <Input
                              placeholder="techo-mexico"
                              {...register('slug', {
                                onChange: () => setSlugManuallyEdited(true),
                              })}
                              className={`${INPUT_CX} font-mono text-xs`}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              title="Regenerar slug desde el nombre"
                              onClick={() => {
                                if (nameValue) {
                                  setSlugManuallyEdited(false)
                                  setValue('slug', slugify(nameValue), { shouldValidate: true })
                                }
                              }}
                              className="h-11 w-11 shrink-0 rounded-xl border-[#DFD5C0] bg-[#F5EEDD] text-[#16587B] hover:bg-[#EAE1CD]"
                            >
                              <RefreshCw className="size-4" strokeWidth={1.5} />
                            </Button>
                          </div>
                          <FieldError errors={[errors.slug]} />
                        </FieldContent>
                      </Field>

                      <Field className="@md:col-span-2">
                        <div className="flex items-center justify-between gap-2">
                          <FieldLabel className={LABEL_CX}>Descripción Corta *</FieldLabel>
                          <span className="font-mono text-[11px] tabular-nums text-[#0C354C]/60">
                            {shortDescValue.length}/160
                          </span>
                        </div>
                        <FieldContent>
                          <Textarea
                            placeholder="Resumen de máximo 160 caracteres..."
                            {...register('shortDescription')}
                            maxLength={160}
                            className={INPUT_CX}
                          />
                          <FieldError errors={[errors.shortDescription]} />
                        </FieldContent>
                      </Field>

                      <Field className="@md:col-span-2">
                        <FieldLabel className={LABEL_CX}>Propósito / Historia completa</FieldLabel>
                        <FieldContent>
                          <Textarea
                            placeholder="Descripción detallada de la organización y su labor..."
                            className={`${INPUT_CX} min-h-36`}
                            {...register('fullDescription')}
                          />
                          <FieldDescription className="text-xs text-[#0C354C]/65 mt-1">
                            Soporta Markdown:{' '}
                            <code className="font-mono text-[11px] bg-[#EAE1CD] px-1.5 py-0.5 rounded">
                              **negrita**
                            </code>
                            ,{' '}
                            <code className="font-mono text-[11px] bg-[#EAE1CD] px-1.5 py-0.5 rounded">
                              *cursiva*
                            </code>
                            , listas con{' '}
                            <code className="font-mono text-[11px] bg-[#EAE1CD] px-1.5 py-0.5 rounded">
                              -
                            </code>{' '}
                            y párrafos.
                          </FieldDescription>
                          <FieldError errors={[errors.fullDescription]} />
                        </FieldContent>
                      </Field>
                    </div>

                    {/* Media & Metadata */}
                    <div className="grid grid-cols-1 @md:grid-cols-2 gap-6 pt-6 border-t border-[#DFD5C0]">
                      <Field>
                        <FieldLabel className={LABEL_CX}>URL del Logo</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="https://..."
                            {...register('logoUrl')}
                          />
                          <FieldError errors={[errors.logoUrl]} />
                        </FieldContent>
                      </Field>

                      <Field>
                        <FieldLabel className={LABEL_CX}>URL Imagen de Portada</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="https://..."
                            {...register('coverImageUrl')}
                          />
                          <FieldError errors={[errors.coverImageUrl]} />
                        </FieldContent>
                      </Field>

                      <Field>
                        <FieldLabel className={LABEL_CX}>Año de fundación</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            type="number"
                            placeholder="Ej. 2016"
                            {...register('foundedYear', {
                              setValueAs: (v) =>
                                v === '' || v === null || v === undefined ? undefined : Number(v),
                            })}
                          />
                          <FieldError errors={[errors.foundedYear]} />
                        </FieldContent>
                      </Field>

                      <Field>
                        <FieldLabel className={LABEL_CX}>Tipo de Causa</FieldLabel>
                        <FieldContent>
                          <Controller
                            control={control}
                            name="causeType"
                            render={({ field }) => (
                              <Select onValueChange={field.onChange} value={field.value || 'ONG'}>
                                <SelectTrigger className={INPUT_CX}>
                                  <SelectValue placeholder="Selecciona tipo..." />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="ONG">
                                    Organización Consolidada (ONG / A.C.)
                                  </SelectItem>
                                  <SelectItem value="YOUTH_INITIATIVE">
                                    Iniciativa Joven / Escolar
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                          />
                          <FieldError errors={[errors.causeType]} />
                        </FieldContent>
                      </Field>
                    </div>

                    {/* Status & Verification Switches */}
                    <div className="grid grid-cols-1 @md:grid-cols-2 @xl:grid-cols-4 gap-4 pt-6 border-t border-[#DFD5C0]">
                      <Field>
                        <FieldLabel className={LABEL_CX}>Estado</FieldLabel>
                        <FieldContent>
                          <Controller
                            control={control}
                            name="status"
                            render={({ field }) => (
                              <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger className={INPUT_CX}>
                                  <SelectValue placeholder="Selecciona..." />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="DRAFT">Borrador (DRAFT)</SelectItem>
                                  <SelectItem value="PUBLISHED">Publicada</SelectItem>
                                  <SelectItem value="ARCHIVED">Archivada</SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </FieldContent>
                      </Field>

                      <Field
                        orientation="horizontal"
                        className="bg-[#F5EEDD] p-4 rounded-xl border border-[#DFD5C0]"
                      >
                        <FieldContent>
                          <FieldLabel className="pointer-events-none p-0 border-none bg-transparent font-medium text-sm text-[#0C354C]">
                            Destacada
                          </FieldLabel>
                          <FieldDescription className="text-xs text-[#0C354C]/65">
                            Prioridad en portada.
                          </FieldDescription>
                        </FieldContent>
                        <Controller
                          control={control}
                          name="featured"
                          render={({ field }) => (
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          )}
                        />
                      </Field>

                      <Field
                        orientation="horizontal"
                        className="bg-[#F5EEDD] p-4 rounded-xl border border-[#DFD5C0]"
                      >
                        <FieldContent>
                          <FieldLabel className="pointer-events-none p-0 border-none bg-transparent font-medium text-sm text-[#0C354C]">
                            Verificada
                          </FieldLabel>
                          <FieldDescription className="text-xs text-[#0C354C]/65">
                            Badge de verificación.
                          </FieldDescription>
                        </FieldContent>
                        <Controller
                          control={control}
                          name="verified"
                          render={({ field }) => (
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          )}
                        />
                      </Field>

                      <Field
                        orientation="horizontal"
                        className="bg-[#F5EEDD] p-4 rounded-xl border border-[#DFD5C0]"
                      >
                        <FieldContent>
                          <FieldLabel className="pointer-events-none p-0 border-none bg-transparent font-medium text-sm text-[#0C354C]">
                            Donataria ISR
                          </FieldLabel>
                          <FieldDescription className="text-xs text-[#0C354C]/65">
                            Recibos deducibles.
                          </FieldDescription>
                        </FieldContent>
                        <Controller
                          control={control}
                          name="isDonatariaAutorizada"
                          render={({ field }) => (
                            <Switch
                              checked={Boolean(field.value)}
                              onCheckedChange={field.onChange}
                            />
                          )}
                        />
                      </Field>
                    </div>

                    {/* Categories */}
                    <div className="pt-6 border-t border-[#DFD5C0]">
                      <h3 className="font-sans text-base font-semibold text-[#0C354C] mb-4">
                        Categorías
                      </h3>
                      <div className="grid grid-cols-2 @md:grid-cols-3 gap-3">
                        {categories.map((cat) => (
                          <Controller
                            key={cat.id}
                            control={control}
                            name="categoryIds"
                            render={({ field }) => {
                              const checked = field.value?.includes(cat.id)
                              return (
                                <label
                                  htmlFor={`cat-${cat.id}`}
                                  className="flex items-center space-x-2.5 rounded-xl border border-[#DFD5C0] bg-[#F5EEDD]/70 px-3.5 py-2.5 cursor-pointer hover:border-[#84B3CE] transition-colors"
                                >
                                  <Checkbox
                                    id={`cat-${cat.id}`}
                                    checked={checked}
                                    onCheckedChange={(isChecked) => {
                                      if (isChecked) {
                                        field.onChange([...(field.value || []), cat.id])
                                      } else {
                                        field.onChange(field.value?.filter((id) => id !== cat.id))
                                      }
                                    }}
                                  />
                                  <span className="text-sm font-medium text-[#0C354C]">
                                    {cat.name}
                                  </span>
                                </label>
                              )
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Gallery */}
                    <div className="pt-6 border-t border-[#DFD5C0]">
                      <h3 className="font-sans text-base font-semibold text-[#0C354C] mb-1">
                        Galería de Imágenes
                      </h3>
                      <p className="text-sm text-[#0C354C]/65 mb-4">
                        Ingresa hasta 4 URLs de fotografías (la galería se adapta automáticamente al
                        número de fotos).
                      </p>
                      <div className="grid grid-cols-1 @md:grid-cols-2 gap-4">
                        {[0, 1, 2, 3].map((index) => (
                          <Field key={index}>
                            <FieldLabel className={LABEL_CX}>Imagen {index + 1}</FieldLabel>
                            <Input
                              className={INPUT_CX}
                              placeholder="https://..."
                              {...register(`galleryImages.${index}`)}
                            />
                            <FieldError errors={[errors.galleryImages?.[index]]} />
                          </Field>
                        ))}
                      </div>
                    </div>

                    {/* Optional Testimony */}
                    <div className="pt-6 border-t border-[#DFD5C0]">
                      <h3 className="font-sans text-base font-semibold text-[#0C354C] mb-1">
                        Testimonio (Opcional)
                      </h3>
                      <p className="text-sm text-[#0C354C]/65 mb-4">
                        Cita real de un beneficiario, voluntario o aliado para mostrar en el perfil
                        y portada.
                      </p>
                      <div className="space-y-4">
                        <Field>
                          <FieldLabel className={LABEL_CX}>Cita</FieldLabel>
                          <Textarea
                            className={`${INPUT_CX} min-h-24`}
                            placeholder="Ej. Gracias al taller comunitario nuestros hijos..."
                            {...register('impactTestimony.quote')}
                          />
                        </Field>
                        <div className="grid grid-cols-1 @md:grid-cols-2 gap-4">
                          <Field>
                            <FieldLabel className={LABEL_CX}>Autor</FieldLabel>
                            <Input
                              className={INPUT_CX}
                              placeholder="Ej. María González"
                              {...register('impactTestimony.author')}
                            />
                          </Field>
                          <Field>
                            <FieldLabel className={LABEL_CX}>Rol / Comunidad</FieldLabel>
                            <Input
                              className={INPUT_CX}
                              placeholder="Ej. Voluntaria en Querétaro"
                              {...register('impactTestimony.role')}
                            />
                          </Field>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  {/* TAB 2: CÓMO APOYAR */}
                  <TabsContent value="apoyar" className="space-y-8 mt-0">
                    <div className="grid grid-cols-1 gap-6">
                      <Field>
                        <FieldLabel className={LABEL_CX}>Link de Donación Directa</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="https://..."
                            {...register('donationLink')}
                          />
                          <FieldError errors={[errors.donationLink]} />
                        </FieldContent>
                      </Field>

                      <Field>
                        <FieldLabel className={LABEL_CX}>
                          ¿Cómo donar? (CLABE, centros de acopio o instrucciones)
                        </FieldLabel>
                        <FieldContent>
                          <Textarea
                            className={`${INPUT_CX} min-h-28`}
                            placeholder="Ej. Puedes entregar donativos en especie o transferir a CLABE..."
                            {...register('howToDonate')}
                          />
                          <FieldDescription className="text-xs text-[#0C354C]/65 mt-1">
                            Soporta Markdown (negritas, listas y enlaces).
                          </FieldDescription>
                          <FieldError errors={[errors.howToDonate]} />
                        </FieldContent>
                      </Field>
                    </div>

                    {/* Needs */}
                    <div className="pt-6 border-t border-[#DFD5C0]">
                      <h3 className="font-sans text-base font-semibold text-[#0C354C] mb-1">
                        Necesidades de la Organización
                      </h3>
                      <p className="text-sm text-[#0C354C]/65 mb-5">
                        Clasifica si son insumos urgentes o apoyos permanentes.
                      </p>

                      <div className="space-y-5">
                        {needsFields.map((field, index) => (
                          <div
                            key={field.id}
                            className="p-5 bg-[#F5EEDD] rounded-xl relative border border-[#DFD5C0] space-y-4"
                          >
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="absolute top-3 right-3 text-[#0C354C]/60 hover:text-[#C84B31] z-10"
                              onClick={() => removeNeed(index)}
                            >
                              <Trash2 className="size-4" />
                            </Button>

                            <div className="grid grid-cols-1 @md:grid-cols-2 gap-4 pr-8">
                              <Field>
                                <FieldLabel className={LABEL_CX}>Categoría</FieldLabel>
                                <Controller
                                  control={control}
                                  name={`needs.${index}.category`}
                                  render={({ field: f }) => (
                                    <Select onValueChange={f.onChange} value={f.value || 'otro'}>
                                      <SelectTrigger className={INPUT_CX}>
                                        <SelectValue placeholder="Selecciona..." />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="material">Donación Material</SelectItem>
                                        <SelectItem value="voluntariado">Voluntariado</SelectItem>
                                        <SelectItem value="economica">Apoyo Económico</SelectItem>
                                        <SelectItem value="alimentos">Alimentos</SelectItem>
                                        <SelectItem value="servicios">
                                          Servicios Profesionales
                                        </SelectItem>
                                        <SelectItem value="otro">Otro</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  )}
                                />
                              </Field>

                              <Field>
                                <FieldLabel className={LABEL_CX}>Urgencia</FieldLabel>
                                <Controller
                                  control={control}
                                  name={`needs.${index}.urgency`}
                                  render={({ field: f }) => (
                                    <Select onValueChange={f.onChange} value={f.value || 'media'}>
                                      <SelectTrigger className={INPUT_CX}>
                                        <SelectValue placeholder="Selecciona..." />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="alta">Alta (Con urgencia)</SelectItem>
                                        <SelectItem value="media">Media (Prioritaria)</SelectItem>
                                        <SelectItem value="baja">
                                          Baja (Sin urgencia / Permanente)
                                        </SelectItem>
                                      </SelectContent>
                                    </Select>
                                  )}
                                />
                              </Field>

                              <Field className="@md:col-span-2">
                                <FieldLabel className={LABEL_CX}>Título *</FieldLabel>
                                <Input
                                  className={INPUT_CX}
                                  placeholder="Ej. Cobijas e insumos de invierno"
                                  {...register(`needs.${index}.title`)}
                                />
                              </Field>

                              <Field className="@md:col-span-2">
                                <FieldLabel className={LABEL_CX}>Descripción</FieldLabel>
                                <Textarea
                                  className={`${INPUT_CX} min-h-20`}
                                  placeholder="Detalle de lo que se necesita..."
                                  {...register(`needs.${index}.description`)}
                                />
                              </Field>

                              <Field className="@md:col-span-2">
                                <FieldLabel className={LABEL_CX}>
                                  Cantidad Esperada (Opcional)
                                </FieldLabel>
                                <Input
                                  className={INPUT_CX}
                                  placeholder="Ej. 200 piezas / 15 voluntarios"
                                  {...register(`needs.${index}.quantity`)}
                                />
                              </Field>
                            </div>
                          </div>
                        ))}

                        {needsFields.length < 6 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              appendNeed({
                                category: 'material',
                                urgency: 'media',
                                title: '',
                                description: '',
                                quantity: '',
                              })
                            }
                            className="rounded-[4px] border-[#16587B] text-[#16587B] hover:bg-[#16587B] hover:text-white"
                          >
                            <Plus className="mr-2 size-4" /> Agregar Necesidad
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Volunteering */}
                    <div className="pt-6 border-t border-[#DFD5C0] space-y-5">
                      <div>
                        <h3 className="font-sans text-base font-semibold text-[#0C354C] mb-1">
                          Programa de Voluntariado
                        </h3>
                        <p className="text-sm text-[#0C354C]/65">
                          Describe actividades, requisitos de edad y cómo sumarse.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 @md:grid-cols-2 gap-5 p-5 bg-[#F5EEDD] rounded-xl border border-[#DFD5C0]">
                        <Field className="@md:col-span-2">
                          <FieldLabel className={LABEL_CX}>¿De qué trata?</FieldLabel>
                          <Textarea
                            className={`${INPUT_CX} min-h-24`}
                            placeholder="Ej. Nuestros voluntarios participan en brigadas..."
                            {...register('volunteering.description')}
                          />
                        </Field>

                        <Field className="@md:col-span-2">
                          <FieldLabel className={LABEL_CX}>
                            ¿Quién puede ayudar? / Edades
                          </FieldLabel>
                          <Input
                            className={INPUT_CX}
                            placeholder="Ej. Mayores de 18 años / Estudiantes 15+"
                            {...register('volunteering.ageRequirement')}
                          />
                        </Field>

                        <div className="@md:col-span-2 space-y-3">
                          <FieldLabel className={LABEL_CX}>Lista de Actividades</FieldLabel>
                          <div className="space-y-3">
                            {activityFields.map((actField, actIdx) => (
                              <div key={actField.id} className="flex items-center gap-3">
                                <Input
                                  className={`${INPUT_CX} flex-1`}
                                  placeholder={`Actividad ${actIdx + 1}`}
                                  {...register(`volunteering.activities.${actIdx}`)}
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeActivity(actIdx)}
                                  className="text-[#0C354C]/60 hover:text-[#C84B31]"
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              </div>
                            ))}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => appendActivity('' as never)}
                              className="rounded-[4px] border-[#16587B] text-[#16587B] hover:bg-[#16587B] hover:text-white"
                            >
                              <Plus className="mr-2 size-4" /> Agregar Actividad
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  {/* TAB 3: EVENTOS, UBICACIÓN Y CONTACTO */}
                  <TabsContent value="contacto" className="space-y-8 mt-0">
                    <div className="grid grid-cols-1 @md:grid-cols-2 gap-6">
                      <Field>
                        <FieldLabel className={LABEL_CX}>
                          Email Principal (obligatorio al publicar)
                        </FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            type="email"
                            placeholder="contacto@organizacion.org"
                            {...register('email')}
                          />
                          <FieldError errors={[errors.email]} />
                        </FieldContent>
                      </Field>

                      <Field>
                        <FieldLabel className={LABEL_CX}>Teléfono</FieldLabel>
                        <FieldContent>
                          <Input className={INPUT_CX} placeholder="+52..." {...register('phone')} />
                        </FieldContent>
                      </Field>

                      <Field>
                        <FieldLabel className={LABEL_CX}>WhatsApp Directo</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="Ej. +52 442 123 4567"
                            {...register('whatsapp')}
                          />
                          <FieldError errors={[errors.whatsapp]} />
                        </FieldContent>
                      </Field>

                      <Field>
                        <FieldLabel className={LABEL_CX}>Sitio Web</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="https://..."
                            {...register('website')}
                          />
                          <FieldError errors={[errors.website]} />
                        </FieldContent>
                      </Field>
                    </div>

                    {/* Social Links */}
                    <div className="pt-6 border-t border-[#DFD5C0]">
                      <h3 className="font-sans text-base font-semibold text-[#0C354C] mb-4">
                        Redes Sociales
                      </h3>
                      <div className="space-y-3">
                        {socialFields.map((field, index) => (
                          <div
                            key={field.id}
                            className="flex flex-col @sm:flex-row items-stretch @sm:items-center gap-3"
                          >
                            <Controller
                              control={control}
                              name={`socialLinks.${index}.platform`}
                              render={({ field: f }) => (
                                <Select onValueChange={f.onChange} value={f.value}>
                                  <SelectTrigger className={`@sm:w-44 ${INPUT_CX}`}>
                                    <SelectValue placeholder="Plataforma" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="INSTAGRAM">Instagram</SelectItem>
                                    <SelectItem value="FACEBOOK">Facebook</SelectItem>
                                    <SelectItem value="LINKEDIN">LinkedIn</SelectItem>
                                    <SelectItem value="TIKTOK">TikTok</SelectItem>
                                    <SelectItem value="X">X (Twitter)</SelectItem>
                                    <SelectItem value="YOUTUBE">YouTube</SelectItem>
                                    <SelectItem value="OTHER">Otro</SelectItem>
                                  </SelectContent>
                                </Select>
                              )}
                            />
                            <Input
                              className={`${INPUT_CX} flex-1`}
                              placeholder="https://..."
                              {...register(`socialLinks.${index}.url`)}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeSocial(index)}
                              className="text-[#0C354C]/60 hover:text-[#C84B31] self-end @sm:self-auto"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        ))}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => appendSocial({ platform: 'INSTAGRAM', url: '' })}
                          className="rounded-[4px] border-[#16587B] text-[#16587B] hover:bg-[#16587B] hover:text-white"
                        >
                          <Plus className="mr-2 size-4" /> Agregar Red Social
                        </Button>
                      </div>
                    </div>

                    {/* Location */}
                    <div className="pt-6 border-t border-[#DFD5C0]">
                      <h3 className="font-sans text-base font-semibold text-[#0C354C] mb-4">
                        Ubicación Física y Mapa
                      </h3>
                      <div className="grid grid-cols-1 @md:grid-cols-2 gap-6">
                        <Field className="@md:col-span-2">
                          <FieldLabel className={LABEL_CX}>
                            Dirección Física (Calle, número, colonia, C.P.)
                          </FieldLabel>
                          <FieldContent>
                            <Input
                              className={INPUT_CX}
                              placeholder="Ej. Av. Constituyentes 120, Centro, Querétaro"
                              {...register('address')}
                            />
                            <FieldError errors={[errors.address]} />
                          </FieldContent>
                        </Field>

                        <Field>
                          <FieldLabel className={LABEL_CX}>Estado</FieldLabel>
                          <FieldContent>
                            <Controller
                              control={control}
                              name="location.state"
                              render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value || ''}>
                                  <SelectTrigger className={INPUT_CX}>
                                    <SelectValue placeholder="Selecciona estado..." />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {MEXICO_STATES.map((state) => (
                                      <SelectItem key={state.slug} value={state.name}>
                                        {state.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                            <FieldError errors={[errors.location?.state]} />
                          </FieldContent>
                        </Field>

                        <Field>
                          <FieldLabel className={LABEL_CX}>Ciudad / Municipio</FieldLabel>
                          <FieldContent>
                            <Input className={INPUT_CX} {...register('location.city')} />
                            <FieldError errors={[errors.location?.city]} />
                          </FieldContent>
                        </Field>

                        <Field className="@md:col-span-2">
                          <FieldLabel className={LABEL_CX}>Google Maps URL</FieldLabel>
                          <FieldContent>
                            <Input
                              className={INPUT_CX}
                              placeholder="https://maps.app.goo.gl/..."
                              {...register('location.googleMapsUrl')}
                            />
                            <FieldError errors={[errors.location?.googleMapsUrl]} />
                          </FieldContent>
                        </Field>

                        <Field>
                          <FieldLabel className={LABEL_CX}>Latitud (Opcional)</FieldLabel>
                          <FieldContent>
                            <Input
                              className={`${INPUT_CX} font-mono tabular-nums`}
                              type="number"
                              step="any"
                              placeholder="Ej. 20.5888"
                              {...register('location.latitude', {
                                setValueAs: (v) =>
                                  v === '' || v === null || v === undefined ? null : Number(v),
                              })}
                            />
                            <FieldError errors={[errors.location?.latitude]} />
                          </FieldContent>
                        </Field>

                        <Field>
                          <FieldLabel className={LABEL_CX}>Longitud (Opcional)</FieldLabel>
                          <FieldContent>
                            <Input
                              className={`${INPUT_CX} font-mono tabular-nums`}
                              type="number"
                              step="any"
                              placeholder="Ej. -100.3899"
                              {...register('location.longitude', {
                                setValueAs: (v) =>
                                  v === '' || v === null || v === undefined ? null : Number(v),
                              })}
                            />
                            <FieldError errors={[errors.location?.longitude]} />
                          </FieldContent>
                        </Field>
                      </div>
                    </div>

                    {/* Office Hours */}
                    <div className="pt-6 border-t border-[#DFD5C0] space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-sans text-base font-semibold text-[#0C354C]">
                            Horarios de Atención (Opcional)
                          </h3>
                          <p className="text-xs text-[#0C354C]/65">
                            Si la iniciativa no tiene oficina física, déjalo sin horarios.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {hasAnyOfficeHours ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setValue('officeHours', null)}
                              className="rounded-[4px] border-[#DFD5C0] text-xs"
                            >
                              Sin oficina / Limpiar
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setValue('officeHours', DEFAULT_OFFICE_HOURS)}
                              className="rounded-[4px] border-[#16587B] text-[#16587B] text-xs"
                            >
                              Aplicar horario L-V
                            </Button>
                          )}
                        </div>
                      </div>

                      {officeHoursWatch && (
                        <div className="space-y-3 rounded-xl border border-[#DFD5C0] bg-[#F5EEDD]/70 p-4 max-w-2xl">
                          {DAYS.map((day) => {
                            const dayVal =
                              officeHoursWatch[day.key as keyof typeof officeHoursWatch] ?? null
                            const isOpen = dayVal !== null
                            return (
                              <div key={day.key} className="flex flex-wrap items-center gap-3">
                                <span className="w-24 font-medium text-sm text-[#0C354C]">
                                  {day.label}
                                </span>
                                <div className="flex items-center gap-2">
                                  <Switch
                                    checked={isOpen}
                                    onCheckedChange={(checked) => {
                                      setValue(
                                        `officeHours.${day.key}`,
                                        checked ? { open: '09:00', close: '18:00' } : null
                                      )
                                    }}
                                  />
                                  <span className="text-xs text-[#0C354C]/70 w-14">
                                    {isOpen ? 'Abierto' : 'Cerrado'}
                                  </span>
                                </div>
                                {isOpen && (
                                  <div className="flex items-center gap-2">
                                    <Input
                                      type="time"
                                      {...register(`officeHours.${day.key}.open`)}
                                      className="w-28 bg-[#FAF7F0] border-[#DFD5C0] font-mono text-xs"
                                    />
                                    <span className="text-xs text-[#0C354C]/60">a</span>
                                    <Input
                                      type="time"
                                      {...register(`officeHours.${day.key}.close`)}
                                      className="w-28 bg-[#FAF7F0] border-[#DFD5C0] font-mono text-xs"
                                    />
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    {/* Events */}
                    <div className="pt-6 border-t border-[#DFD5C0] pb-6 space-y-5">
                      <div>
                        <h3 className="font-sans text-base font-semibold text-[#0C354C] mb-1">
                          Eventos y Campañas (Pasados y Futuros)
                        </h3>
                        <p className="text-sm text-[#0C354C]/65">
                          Registra próximos eventos o reseñas de actividades pasadas.
                        </p>
                      </div>

                      <div className="space-y-5">
                        {eventFields.map((evField, evIdx) => (
                          <div
                            key={evField.id}
                            className="p-5 bg-[#F5EEDD] rounded-xl relative border border-[#DFD5C0] space-y-4"
                          >
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="absolute top-3 right-3 text-[#0C354C]/60 hover:text-[#C84B31] z-10"
                              onClick={() => removeEvent(evIdx)}
                            >
                              <Trash2 className="size-4" />
                            </Button>

                            <input type="hidden" {...register(`events.${evIdx}.id`)} />

                            <div className="grid grid-cols-1 @md:grid-cols-2 gap-4 pr-8">
                              <Field>
                                <FieldLabel className={LABEL_CX}>Título *</FieldLabel>
                                <Input
                                  className={INPUT_CX}
                                  placeholder="Ej. Colecta Invernal 2026"
                                  {...register(`events.${evIdx}.title`)}
                                />
                                <FieldError errors={[errors.events?.[evIdx]?.title]} />
                              </Field>

                              <Field>
                                <FieldLabel className={LABEL_CX}>Fecha o Periodo *</FieldLabel>
                                <Input
                                  className={INPUT_CX}
                                  placeholder="Ej. 15 de Diciembre, 2026"
                                  {...register(`events.${evIdx}.date`)}
                                />
                                <FieldError errors={[errors.events?.[evIdx]?.date]} />
                              </Field>

                              <Field
                                orientation="horizontal"
                                className="@md:col-span-2 bg-[#FAF7F0] p-3.5 rounded-xl border border-[#DFD5C0]"
                              >
                                <FieldContent>
                                  <FieldLabel className="pointer-events-none p-0 border-none bg-transparent font-medium text-sm text-[#0C354C]">
                                    ¿Es un evento pasado?
                                  </FieldLabel>
                                  <FieldDescription className="text-xs text-[#0C354C]/65">
                                    Actívalo si ya ocurrió para mostrarlo como reseña.
                                  </FieldDescription>
                                </FieldContent>
                                <Controller
                                  control={control}
                                  name={`events.${evIdx}.isPast`}
                                  render={({ field }) => (
                                    <Switch
                                      checked={Boolean(field.value)}
                                      onCheckedChange={field.onChange}
                                    />
                                  )}
                                />
                              </Field>

                              <Field className="@md:col-span-2">
                                <FieldLabel className={LABEL_CX}>Descripción / Reseña</FieldLabel>
                                <Textarea
                                  className={`${INPUT_CX} min-h-20`}
                                  placeholder="Describe de qué tratará el evento o qué impacto se logró..."
                                  {...register(`events.${evIdx}.description`)}
                                />
                              </Field>

                              <Field className="@md:col-span-2">
                                <FieldLabel className={LABEL_CX}>
                                  URL de Imagen del Evento (Opcional)
                                </FieldLabel>
                                <Input
                                  className={INPUT_CX}
                                  placeholder="https://..."
                                  {...register(`events.${evIdx}.imageUrl`)}
                                />
                                <FieldError errors={[errors.events?.[evIdx]?.imageUrl]} />
                              </Field>
                            </div>
                          </div>
                        ))}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            appendEvent({
                              id:
                                typeof crypto !== 'undefined' && crypto.randomUUID
                                  ? crypto.randomUUID()
                                  : `ev-${Date.now()}-${eventFields.length}`,
                              title: '',
                              date: '',
                              description: '',
                              isPast: false,
                              imageUrl: '',
                            })
                          }
                          className="rounded-[4px] border-[#16587B] text-[#16587B] hover:bg-[#16587B] hover:text-white"
                        >
                          <Plus className="mr-2 size-4" /> Agregar Evento o Campaña
                        </Button>
                      </div>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            )}
          </div>

          <SheetFooter className="flex-row items-center justify-end gap-3 px-6 sm:px-8 py-4 border-t border-[#DFD5C0] shrink-0 bg-[#FAF7F0]">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending || isLoading}
              className="rounded-[4px] border-[#DFD5C0] text-[#0C354C] hover:bg-[#EAE1CD]"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isPending || isLoading}
              className={`min-w-[180px] rounded-[4px] text-white transition-colors ${
                savedSuccess ? 'bg-[#1E8E68] hover:bg-[#1E8E68]' : 'bg-[#16587B] hover:bg-[#0C354C]'
              }`}
            >
              {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
              {savedSuccess && <CheckCircle2 className="mr-2 size-4" />}
              {isPending
                ? 'Guardando...'
                : savedSuccess
                  ? '¡Guardado!'
                  : organization
                    ? 'Guardar cambios'
                    : 'Crear organización'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}

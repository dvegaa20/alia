'use client'

import * as React from 'react'
import {
  useForm,
  useFieldArray,
  Controller,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form'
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

import {
  CAUSE_TYPE_OPTIONS,
  DEFAULT_OFFICE_HOURS,
  TAB_FIELD_MAP,
  TAB_LABELS,
  ORG_FIELD_LABELS,
  DAYS,
} from '@/lib/constants'
import type { CauseType, SocialPlatform } from '@/prisma/generated/enums'
import { LABEL_CX, INPUT_CX } from '@/lib/styles'

function countLeafErrors(err: unknown): number {
  if (!err || typeof err !== 'object') return 0
  if (Array.isArray(err)) {
    return err.reduce((sum, item) => sum + countLeafErrors(item), 0)
  }
  const record = err as Record<string, unknown>
  if (typeof record.message === 'string') return 1
  return Object.entries(record).reduce((sum, [key, value]) => {
    if (key === 'ref' || key === 'type' || !value || typeof value !== 'object') return sum
    if ('nodeType' in (value as object)) return sum
    return sum + countLeafErrors(value)
  }, 0)
}

const SOCIAL_URL_PLACEHOLDERS: Record<SocialPlatform, string> = {
  INSTAGRAM: 'https://instagram.com/tuorganizacion',
  FACEBOOK: 'https://facebook.com/tuorganizacion',
  LINKEDIN: 'https://linkedin.com/company/tuorganizacion',
  TIKTOK: 'https://tiktok.com/@tuorganizacion',
  X: 'https://x.com/tuorganizacion',
  YOUTUBE: 'https://youtube.com/@tuorganizacion',
  OTHER: 'https://...',
}

const SHEET_TAB_TRIGGER_CX =
  'flex-none h-full rounded-full border-0 px-3 sm:px-3.5 py-1.5 text-xs sm:text-[13px] font-medium text-[#0C354C]/75 hover:text-[#0C354C] data-[state=active]:bg-[#16587B] data-[state=active]:text-white data-[state=active]:hover:text-white data-[state=active]:shadow-none cursor-pointer transition-none gap-1.5 shrink-0'

function VolunteeringProgramCard({
  index,
  control,
  register,
  errors,
  onRemove,
}: {
  index: number
  control: Control<OrgFormValues>
  register: UseFormRegister<OrgFormValues>
  errors: FieldErrors<OrgFormValues>
  onRemove: () => void
}) {
  const {
    fields: activityFields,
    append: appendActivity,
    remove: removeActivity,
  } = useFieldArray({
    control,
    name: `volunteering.${index}.activities` as never,
  })

  const programErrors = errors.volunteering?.[index]

  return (
    <div className="p-5 bg-[#F5EEDD] rounded-xl relative border border-[#DFD5C0] space-y-4">
      <div className="flex items-center justify-between gap-2 pr-8">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B]">
          Programa de voluntariado #{index + 1}
        </span>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute top-3 right-3 text-[#0C354C]/60 hover:text-[#C84B31] z-10"
        onClick={onRemove}
        aria-label={`Eliminar programa de voluntariado ${index + 1}`}
      >
        <Trash2 className="size-4" />
      </Button>

      <input type="hidden" {...register(`volunteering.${index}.id`)} />

      <div className="grid grid-cols-1 @md:grid-cols-2 gap-4">
        <Field data-invalid={Boolean(programErrors?.title)}>
          <FieldLabel className={LABEL_CX}>Título del programa</FieldLabel>
          <Input
            className={INPUT_CX}
            placeholder="Ej. Armado de despensas, Tutorías escolares"
            aria-invalid={Boolean(programErrors?.title)}
            {...register(`volunteering.${index}.title`)}
          />
          <FieldError errors={[programErrors?.title]} />
        </Field>

        <Field data-invalid={Boolean(programErrors?.ageRequirement)}>
          <FieldLabel className={LABEL_CX}>¿Quién puede ayudar? / Edades</FieldLabel>
          <Input
            className={INPUT_CX}
            placeholder="Ej. Mayores de 18 años / Cualquier edad"
            aria-invalid={Boolean(programErrors?.ageRequirement)}
            {...register(`volunteering.${index}.ageRequirement`)}
          />
          <FieldError errors={[programErrors?.ageRequirement]} />
        </Field>

        <Field className="@md:col-span-2" data-invalid={Boolean(programErrors?.description)}>
          <FieldLabel className={LABEL_CX}>¿De qué trata?</FieldLabel>
          <Textarea
            className={`${INPUT_CX} min-h-24`}
            placeholder="Ej. Nuestros voluntarios participan en brigadas semanales..."
            aria-invalid={Boolean(programErrors?.description)}
            {...register(`volunteering.${index}.description`)}
          />
          <FieldError errors={[programErrors?.description]} />
        </Field>

        <div className="@md:col-span-2 space-y-3">
          <FieldLabel className={LABEL_CX}>Lista de Actividades</FieldLabel>
          <div className="space-y-2.5">
            {activityFields.map((actField, actIdx) => (
              <div key={actField.id} className="space-y-1">
                <div className="flex items-center gap-3">
                  <Input
                    className={`${INPUT_CX} flex-1`}
                    placeholder={`Actividad ${actIdx + 1}`}
                    aria-invalid={Boolean(programErrors?.activities?.[actIdx])}
                    {...register(`volunteering.${index}.activities.${actIdx}`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeActivity(actIdx)}
                    className="text-[#0C354C]/60 hover:text-[#C84B31]"
                    aria-label={`Eliminar actividad ${actIdx + 1}`}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <FieldError errors={[programErrors?.activities?.[actIdx]]} />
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
  )
}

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
  const [activeTab, setActiveTab] = React.useState<'proposito' | 'apoyar' | 'contacto'>('proposito')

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
        isTemporary: false,
        temporaryNote: '',
        address: '',
        whatsapp: '',
        isDonatariaAutorizada: false,
        howToDonate: '',
        foundedYear: undefined,
        galleryImages: ['', '', '', ''],
        needs: [],
        impactTestimony: null,
        volunteering: [],
        events: [],
        officeHours: DEFAULT_OFFICE_HOURS,
        locations: [],
        socialLinks: [],
        categoryIds: [],
      }
    }

    const {
      locations,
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
      isTemporary,
      temporaryNote,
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
      causeType: (causeType as CauseType) || 'ONG',
      isTemporary: isTemporary ?? false,
      temporaryNote: temporaryNote ?? '',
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
      locations:
        locations?.map((loc, idx) => ({
          id: loc.id,
          label: loc.label ?? '',
          address: loc.address ?? (idx === 0 ? (address ?? '') : ''),
          city: loc.city,
          state: loc.state,
          googleMapsUrl: loc.googleMapsUrl ?? '',
          latitude: loc.latitude,
          longitude: loc.longitude,
        })) || [],
      socialLinks: socialLinks?.map((l) => ({ platform: l.platform, url: l.url })) || [],
      galleryImages: galleryImages?.length
        ? [...galleryImages, ...Array(Math.max(0, 4 - galleryImages.length)).fill('')].slice(0, 4)
        : ['', '', '', ''],
      needs: parsed.needs,
      volunteering: parsed.volunteering.map((program) => ({
        ...program,
        activities: program.activities.length > 0 ? program.activities : [''],
      })),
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
    setError,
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
  const statusValue = watch('status')
  const featuredValue = watch('featured')
  const isTemporaryValue = watch('isTemporary')
  const temporaryNoteValue = watch('temporaryNote') || ''
  const socialLinksWatch = watch('socialLinks')

  React.useEffect(() => {
    if (statusValue !== 'PUBLISHED' && featuredValue) {
      setValue('featured', false)
    }
  }, [statusValue, featuredValue, setValue])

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
      setActiveTab('proposito')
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
    fields: volunteeringFields,
    append: appendVolunteering,
    remove: removeVolunteering,
  } = useFieldArray({
    control,
    name: 'volunteering',
  })

  const {
    fields: locationFields,
    append: appendLocation,
    remove: removeLocation,
  } = useFieldArray({
    control,
    name: 'locations',
  })

  const {
    fields: eventFields,
    append: appendEvent,
    remove: removeEvent,
  } = useFieldArray({
    control,
    name: 'events',
  })

  function focusFirstInvalidField() {
    setTimeout(() => {
      const firstInvalid = document.querySelector(
        '#org-form [data-invalid="true"], #org-form [aria-invalid="true"]'
      )
      firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 60)
  }

  function onFormError(formErrors: FieldErrors<OrgFormValues>) {
    const tabOrder = ['proposito', 'apoyar', 'contacto'] as const
    const fieldsByTab: Record<(typeof tabOrder)[number], string[]> = {
      proposito: [],
      apoyar: [],
      contacto: [],
    }

    Object.keys(formErrors).forEach((key) => {
      const tab = TAB_FIELD_MAP[key] as (typeof tabOrder)[number] | undefined
      if (tab && tab in fieldsByTab) {
        fieldsByTab[tab].push(ORG_FIELD_LABELS[key] || key)
      }
    })

    const firstErrorTab = tabOrder.find((tab) => fieldsByTab[tab].length > 0)
    if (firstErrorTab) {
      setActiveTab(firstErrorTab)
      focusFirstInvalidField()
    }

    const summaryParts = tabOrder
      .filter((tab) => fieldsByTab[tab].length > 0)
      .map((tab) => `${TAB_LABELS[tab] || tab}: ${fieldsByTab[tab].join(', ')}`)

    toast.error('Hay errores en el formulario', {
      description:
        summaryParts.length > 0 ? summaryParts.join(' · ') : 'Revisa los campos marcados en rojo.',
      duration: 6000,
    })
  }

  async function onSubmit(data: OrgFormValues) {
    setIsPending(true)
    setSavedSuccess(false)

    const cleanedVolunteering = (data.volunteering || [])
      .map((program, idx) => ({
        id: program.id?.trim() || `vol-${idx + 1}`,
        title: program.title?.trim() || '',
        description: program.description?.trim() || '',
        ageRequirement: program.ageRequirement?.trim() || '',
        activities: (program.activities || []).map((a) => a.trim()).filter(Boolean),
      }))
      .filter(
        (program) =>
          Boolean(program.title) ||
          Boolean(program.description) ||
          Boolean(program.ageRequirement) ||
          program.activities.length > 0
      )

    const cleanedLocations = (data.locations || []).map((loc) => ({
      ...loc,
      label: loc.label?.trim() || '',
      address: loc.address?.trim() || '',
      city: loc.city.trim(),
      state: loc.state.trim(),
      googleMapsUrl: loc.googleMapsUrl?.trim() || '',
      latitude:
        loc.latitude === null || loc.latitude === undefined || Number.isNaN(Number(loc.latitude))
          ? null
          : Number(loc.latitude),
      longitude:
        loc.longitude === null || loc.longitude === undefined || Number.isNaN(Number(loc.longitude))
          ? null
          : Number(loc.longitude),
    }))

    const cleanedData: OrgFormValues = {
      ...data,
      address: cleanedLocations[0]?.address || data.address?.trim() || '',
      locations: cleanedLocations,
      temporaryNote: data.isTemporary ? data.temporaryNote?.trim() || '' : '',
      galleryImages: (data.galleryImages || []).filter((url): url is string => Boolean(url)),
      volunteering: cleanedVolunteering,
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
      if (result.fieldErrors) {
        let firstTab: 'proposito' | 'apoyar' | 'contacto' | null = null
        Object.entries(result.fieldErrors).forEach(([field, message]) => {
          setError(field as keyof OrgFormValues, { type: 'server', message })
          const rootKey = field.split('.')[0]
          const tab = TAB_FIELD_MAP[rootKey] as 'proposito' | 'apoyar' | 'contacto' | undefined
          if (tab && !firstTab) {
            firstTab = tab
          }
        })
        if (firstTab) {
          setActiveTab(firstTab)
          focusFirstInvalidField()
        }
      }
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
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'proposito' | 'apoyar' | 'contacto')}
          className="flex-1 flex flex-col gap-0 min-h-0 overflow-hidden"
        >
          <SheetHeader className="px-6 sm:px-8 pt-5 pb-4 border-b border-[#DFD5C0] bg-[#FAF7F0] shrink-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B]">
              Ficha de organización
            </p>
            <SheetTitle className="font-sans font-light text-2xl text-[#0C354C]">
              {organization ? (
                <>
                  Editar{' '}
                  <span className="font-serif italic font-normal text-[#16587B]">perfil</span>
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

            <div className="pt-2.5 overflow-x-auto scrollbar-none">
              {isLoading ? (
                <div className="flex gap-2">
                  {[150, 120, 210].map((w, i) => (
                    <Skeleton
                      key={i}
                      className="h-8 rounded-full bg-[#EAE1CD]"
                      style={{ width: w }}
                    />
                  ))}
                </div>
              ) : (
                (() => {
                  const errorKeys = Object.keys(errors)
                  const tabErrors: Record<string, number> = {
                    proposito: 0,
                    apoyar: 0,
                    contacto: 0,
                  }
                  errorKeys.forEach((key) => {
                    const tab = TAB_FIELD_MAP[key]
                    if (tab && tab in tabErrors) {
                      tabErrors[tab] += countLeafErrors(errors[key as keyof OrgFormValues]) || 1
                    }
                  })
                  return (
                    <TabsList className="bg-[#FAF7F0] border border-[#DFD5C0] rounded-full p-0 overflow-x-auto overflow-y-hidden scrollbar-none h-auto group-data-horizontal/tabs:h-auto inline-flex flex-nowrap gap-0 max-w-full w-fit">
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
                          className={`group ${SHEET_TAB_TRIGGER_CX}`}
                        >
                          {tab.label}
                          {tabErrors[tab.value] > 0 && (
                            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C84B31] font-mono text-[10px] font-medium text-white px-1">
                              {tabErrors[tab.value]}
                            </span>
                          )}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  )
                })()
              )}
            </div>
          </SheetHeader>

          <form
            id="org-form"
            onSubmit={handleSubmit(onSubmit, onFormError)}
            className="flex-1 overflow-hidden flex flex-col min-h-0"
          >
            <div className="flex-1 overflow-y-auto @container">
              {isLoading ? (
                <div className="p-6 sm:p-8 space-y-8">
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
                <div className="p-6 sm:p-8 max-w-5xl">
                  {/* TAB 1: PROPÓSITO Y GENERAL */}
                  <TabsContent value="proposito" className="space-y-8 mt-0">
                    <div className="grid grid-cols-1 @md:grid-cols-2 gap-6">
                      <Field data-invalid={Boolean(errors.name)}>
                        <FieldLabel className={LABEL_CX}>Nombre *</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="Ej. TECHO México"
                            aria-invalid={Boolean(errors.name)}
                            {...register('name')}
                          />
                          <FieldError errors={[errors.name]} />
                        </FieldContent>
                      </Field>

                      <Field data-invalid={Boolean(errors.slug)}>
                        <FieldLabel className={LABEL_CX}>Slug (URL amigable) *</FieldLabel>
                        <FieldContent>
                          <div className="flex items-center gap-2">
                            <Input
                              placeholder="techo-mexico"
                              aria-invalid={Boolean(errors.slug)}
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

                      <Field
                        className="@md:col-span-2"
                        data-invalid={Boolean(errors.shortDescription)}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <FieldLabel className={LABEL_CX}>Descripción Corta *</FieldLabel>
                          <span className="font-mono text-[11px] tabular-nums text-[#0C354C]/60">
                            {shortDescValue.length}/160 (mín. 10)
                          </span>
                        </div>
                        <FieldContent>
                          <Textarea
                            placeholder="Resumen de máximo 160 caracteres..."
                            aria-invalid={Boolean(errors.shortDescription)}
                            {...register('shortDescription')}
                            maxLength={160}
                            className={INPUT_CX}
                          />
                          <FieldError errors={[errors.shortDescription]} />
                        </FieldContent>
                      </Field>

                      <Field
                        className="@md:col-span-2"
                        data-invalid={Boolean(errors.fullDescription)}
                      >
                        <FieldLabel className={LABEL_CX}>Propósito / Historia completa</FieldLabel>
                        <FieldContent>
                          <Textarea
                            placeholder="Descripción detallada de la organización y su labor..."
                            className={`${INPUT_CX} min-h-36`}
                            aria-invalid={Boolean(errors.fullDescription)}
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
                      <Field data-invalid={Boolean(errors.logoUrl)}>
                        <FieldLabel className={LABEL_CX}>URL del Logo</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="https://..."
                            aria-invalid={Boolean(errors.logoUrl)}
                            {...register('logoUrl')}
                          />
                          <FieldError errors={[errors.logoUrl]} />
                        </FieldContent>
                      </Field>

                      <Field data-invalid={Boolean(errors.coverImageUrl)}>
                        <FieldLabel className={LABEL_CX}>URL Imagen de Portada</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="https://..."
                            aria-invalid={Boolean(errors.coverImageUrl)}
                            {...register('coverImageUrl')}
                          />
                          <FieldError errors={[errors.coverImageUrl]} />
                        </FieldContent>
                      </Field>

                      <Field data-invalid={Boolean(errors.foundedYear)}>
                        <FieldLabel className={LABEL_CX}>Año de fundación</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            type="number"
                            placeholder="Ej. 2016"
                            aria-invalid={Boolean(errors.foundedYear)}
                            {...register('foundedYear', {
                              setValueAs: (v) =>
                                v === '' || v === null || v === undefined ? undefined : Number(v),
                            })}
                          />
                          <FieldError errors={[errors.foundedYear]} />
                        </FieldContent>
                      </Field>

                      <Field data-invalid={Boolean(errors.causeType)}>
                        <FieldLabel className={LABEL_CX}>Tipo de Causa</FieldLabel>
                        <FieldContent>
                          <Controller
                            control={control}
                            name="causeType"
                            render={({ field }) => (
                              <Select onValueChange={field.onChange} value={field.value || 'ONG'}>
                                <SelectTrigger
                                  className={INPUT_CX}
                                  aria-invalid={Boolean(errors.causeType)}
                                >
                                  <SelectValue placeholder="Selecciona tipo..." />
                                </SelectTrigger>
                                <SelectContent>
                                  {CAUSE_TYPE_OPTIONS.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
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
                      <Field data-invalid={Boolean(errors.status)}>
                        <FieldLabel className={LABEL_CX}>Estado</FieldLabel>
                        <FieldContent>
                          <Controller
                            control={control}
                            name="status"
                            render={({ field }) => (
                              <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger
                                  className={INPUT_CX}
                                  aria-invalid={Boolean(errors.status)}
                                >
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
                          <FieldError errors={[errors.status]} />
                        </FieldContent>
                      </Field>

                      <Field
                        orientation="horizontal"
                        data-disabled={statusValue !== 'PUBLISHED'}
                        className={`bg-[#F5EEDD] p-4 rounded-xl border border-[#DFD5C0] ${
                          statusValue !== 'PUBLISHED' ? 'opacity-65' : ''
                        }`}
                      >
                        <FieldContent>
                          <FieldLabel className="pointer-events-none p-0 border-none bg-transparent font-medium text-sm text-[#0C354C]">
                            Destacada
                          </FieldLabel>
                          <FieldDescription className="text-xs text-[#0C354C]/65">
                            {statusValue !== 'PUBLISHED'
                              ? 'Solo disponible al publicar.'
                              : 'Prioridad en portada.'}
                          </FieldDescription>
                        </FieldContent>
                        <Controller
                          control={control}
                          name="featured"
                          render={({ field }) => (
                            <Switch
                              checked={Boolean(field.value)}
                              onCheckedChange={field.onChange}
                              disabled={statusValue !== 'PUBLISHED'}
                            />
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

                    {/* Temporary / Seasonal Cause */}
                    <div className="space-y-4 rounded-xl border border-[#DFD5C0] bg-[#F5EEDD]/70 p-4 sm:p-5">
                      <Field orientation="horizontal" className="p-0 border-none bg-transparent">
                        <FieldContent>
                          <FieldLabel className="pointer-events-none p-0 border-none bg-transparent font-medium text-sm text-[#0C354C]">
                            ¿Es una causa temporal / de temporada?
                          </FieldLabel>
                          <FieldDescription className="text-xs text-[#0C354C]/65">
                            Actívalo para campañas, colectas o iniciativas con vigencia limitada
                            (ej. colecta invernal o campaña escolar).
                          </FieldDescription>
                        </FieldContent>
                        <Controller
                          control={control}
                          name="isTemporary"
                          render={({ field }) => (
                            <Switch
                              checked={Boolean(field.value)}
                              onCheckedChange={(checked) => {
                                field.onChange(checked)
                                if (!checked) {
                                  setValue('temporaryNote', '', { shouldValidate: true })
                                }
                              }}
                            />
                          )}
                        />
                      </Field>

                      {isTemporaryValue && (
                        <Field
                          data-invalid={Boolean(errors.temporaryNote)}
                          className="pt-3 border-t border-[#DFD5C0]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <FieldLabel className={LABEL_CX}>
                              Etiqueta o vigencia de temporada (opcional)
                            </FieldLabel>
                            <span className="font-mono text-[11px] tabular-nums text-[#0C354C]/60">
                              {temporaryNoteValue.length}/120
                            </span>
                          </div>
                          <FieldContent>
                            <Input
                              className={INPUT_CX}
                              maxLength={120}
                              placeholder="Ej. Solo temporada navideña · hasta el 20 de dic"
                              aria-invalid={Boolean(errors.temporaryNote)}
                              {...register('temporaryNote')}
                            />
                            <FieldDescription className="text-xs text-[#0C354C]/65">
                              Si lo dejas vacío, el perfil mostrará un aviso sobrio indicando que es
                              una causa de temporada con vigencia limitada.
                            </FieldDescription>
                            <FieldError errors={[errors.temporaryNote]} />
                          </FieldContent>
                        </Field>
                      )}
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
                      <FieldError errors={[errors.categoryIds]} className="mt-2" />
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
                          <Field key={index} data-invalid={Boolean(errors.galleryImages?.[index])}>
                            <FieldLabel className={LABEL_CX}>Imagen {index + 1}</FieldLabel>
                            <Input
                              className={INPUT_CX}
                              placeholder="https://..."
                              aria-invalid={Boolean(errors.galleryImages?.[index])}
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
                        <Field data-invalid={Boolean(errors.impactTestimony?.quote)}>
                          <FieldLabel className={LABEL_CX}>Cita</FieldLabel>
                          <Textarea
                            className={`${INPUT_CX} min-h-24`}
                            placeholder="Ej. Gracias al taller comunitario nuestros hijos..."
                            aria-invalid={Boolean(errors.impactTestimony?.quote)}
                            {...register('impactTestimony.quote')}
                          />
                          <FieldError errors={[errors.impactTestimony?.quote]} />
                        </Field>
                        <div className="grid grid-cols-1 @md:grid-cols-2 gap-4">
                          <Field data-invalid={Boolean(errors.impactTestimony?.author)}>
                            <FieldLabel className={LABEL_CX}>Autor</FieldLabel>
                            <Input
                              className={INPUT_CX}
                              placeholder="Ej. María González"
                              aria-invalid={Boolean(errors.impactTestimony?.author)}
                              {...register('impactTestimony.author')}
                            />
                            <FieldError errors={[errors.impactTestimony?.author]} />
                          </Field>
                          <Field data-invalid={Boolean(errors.impactTestimony?.role)}>
                            <FieldLabel className={LABEL_CX}>Rol / Comunidad</FieldLabel>
                            <Input
                              className={INPUT_CX}
                              placeholder="Ej. Voluntaria en Querétaro"
                              aria-invalid={Boolean(errors.impactTestimony?.role)}
                              {...register('impactTestimony.role')}
                            />
                            <FieldError errors={[errors.impactTestimony?.role]} />
                          </Field>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  {/* TAB 2: CÓMO APOYAR */}
                  <TabsContent value="apoyar" className="space-y-8 mt-0">
                    <div className="grid grid-cols-1 gap-6">
                      <Field data-invalid={Boolean(errors.donationLink)}>
                        <FieldLabel className={LABEL_CX}>Link de Donación Directa</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="https://..."
                            aria-invalid={Boolean(errors.donationLink)}
                            {...register('donationLink')}
                          />
                          <FieldError errors={[errors.donationLink]} />
                        </FieldContent>
                      </Field>

                      <Field data-invalid={Boolean(errors.howToDonate)}>
                        <FieldLabel className={LABEL_CX}>
                          ¿Cómo donar? (CLABE, centros de acopio o instrucciones)
                        </FieldLabel>
                        <FieldContent>
                          <Textarea
                            className={`${INPUT_CX} min-h-28`}
                            placeholder="Ej. Puedes entregar donativos en especie o transferir a CLABE..."
                            aria-invalid={Boolean(errors.howToDonate)}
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
                              <Field data-invalid={Boolean(errors.needs?.[index]?.category)}>
                                <FieldLabel className={LABEL_CX}>Categoría</FieldLabel>
                                <Controller
                                  control={control}
                                  name={`needs.${index}.category`}
                                  render={({ field: f }) => (
                                    <Select onValueChange={f.onChange} value={f.value || 'otro'}>
                                      <SelectTrigger
                                        className={INPUT_CX}
                                        aria-invalid={Boolean(errors.needs?.[index]?.category)}
                                      >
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
                                <FieldError errors={[errors.needs?.[index]?.category]} />
                              </Field>

                              <Field data-invalid={Boolean(errors.needs?.[index]?.urgency)}>
                                <FieldLabel className={LABEL_CX}>Urgencia</FieldLabel>
                                <Controller
                                  control={control}
                                  name={`needs.${index}.urgency`}
                                  render={({ field: f }) => (
                                    <Select onValueChange={f.onChange} value={f.value || 'media'}>
                                      <SelectTrigger
                                        className={INPUT_CX}
                                        aria-invalid={Boolean(errors.needs?.[index]?.urgency)}
                                      >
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
                                <FieldError errors={[errors.needs?.[index]?.urgency]} />
                              </Field>

                              <Field
                                className="@md:col-span-2"
                                data-invalid={Boolean(errors.needs?.[index]?.title)}
                              >
                                <FieldLabel className={LABEL_CX}>Título *</FieldLabel>
                                <Input
                                  className={INPUT_CX}
                                  placeholder="Ej. Cobijas e insumos de invierno"
                                  aria-invalid={Boolean(errors.needs?.[index]?.title)}
                                  {...register(`needs.${index}.title`)}
                                />
                                <FieldError errors={[errors.needs?.[index]?.title]} />
                              </Field>

                              <Field
                                className="@md:col-span-2"
                                data-invalid={Boolean(errors.needs?.[index]?.description)}
                              >
                                <FieldLabel className={LABEL_CX}>Descripción</FieldLabel>
                                <Textarea
                                  className={`${INPUT_CX} min-h-20`}
                                  placeholder="Detalle de lo que se necesita..."
                                  aria-invalid={Boolean(errors.needs?.[index]?.description)}
                                  {...register(`needs.${index}.description`)}
                                />
                                <FieldError errors={[errors.needs?.[index]?.description]} />
                              </Field>

                              <Field
                                className="@md:col-span-2"
                                data-invalid={Boolean(errors.needs?.[index]?.quantity)}
                              >
                                <FieldLabel className={LABEL_CX}>
                                  Cantidad Esperada (Opcional)
                                </FieldLabel>
                                <Input
                                  className={INPUT_CX}
                                  placeholder="Ej. 200 piezas / 15 voluntarios"
                                  aria-invalid={Boolean(errors.needs?.[index]?.quantity)}
                                  {...register(`needs.${index}.quantity`)}
                                />
                                <FieldError errors={[errors.needs?.[index]?.quantity]} />
                              </Field>
                            </div>
                          </div>
                        ))}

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
                      </div>
                    </div>

                    {/* Volunteering Programs */}
                    <div className="pt-6 border-t border-[#DFD5C0] space-y-5">
                      <div>
                        <h3 className="font-sans text-base font-semibold text-[#0C354C] mb-1">
                          Programas de Voluntariado
                        </h3>
                        <p className="text-sm text-[#0C354C]/65">
                          Agrega uno o más programas con su título, descripción, edades y
                          actividades específicas.
                        </p>
                      </div>

                      <div className="space-y-5">
                        {volunteeringFields.map((volField, volIdx) => (
                          <VolunteeringProgramCard
                            key={volField.id}
                            index={volIdx}
                            control={control}
                            register={register}
                            errors={errors}
                            onRemove={() => removeVolunteering(volIdx)}
                          />
                        ))}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            appendVolunteering({
                              id:
                                typeof crypto !== 'undefined' && crypto.randomUUID
                                  ? crypto.randomUUID()
                                  : `vol-${Date.now()}`,
                              title: '',
                              description: '',
                              ageRequirement: '',
                              activities: [''],
                            })
                          }
                          className="rounded-[4px] border-[#0C354C] text-[#0C354C] hover:bg-[#0C354C] hover:text-white"
                        >
                          <Plus className="mr-2 size-4" /> Agregar Programa de Voluntariado
                        </Button>
                      </div>
                    </div>
                  </TabsContent>

                  {/* TAB 3: EVENTOS, UBICACIÓN Y CONTACTO */}
                  <TabsContent value="contacto" className="space-y-8 mt-0">
                    <div className="grid grid-cols-1 @md:grid-cols-2 gap-6">
                      <Field data-invalid={Boolean(errors.email)}>
                        <FieldLabel className={LABEL_CX}>Email Principal</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            type="email"
                            placeholder="contacto@organizacion.org"
                            aria-invalid={Boolean(errors.email)}
                            {...register('email')}
                          />
                          <FieldError errors={[errors.email]} />
                        </FieldContent>
                      </Field>

                      <Field data-invalid={Boolean(errors.phone)}>
                        <FieldLabel className={LABEL_CX}>Teléfono</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="+52..."
                            aria-invalid={Boolean(errors.phone)}
                            {...register('phone')}
                          />
                          <FieldError errors={[errors.phone]} />
                        </FieldContent>
                      </Field>

                      <Field data-invalid={Boolean(errors.whatsapp)}>
                        <FieldLabel className={LABEL_CX}>WhatsApp Directo</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="Ej. +52 442 123 4567"
                            aria-invalid={Boolean(errors.whatsapp)}
                            {...register('whatsapp')}
                          />
                          <FieldError errors={[errors.whatsapp]} />
                        </FieldContent>
                      </Field>

                      <Field data-invalid={Boolean(errors.website)}>
                        <FieldLabel className={LABEL_CX}>Sitio Web</FieldLabel>
                        <FieldContent>
                          <Input
                            className={INPUT_CX}
                            placeholder="https://..."
                            aria-invalid={Boolean(errors.website)}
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
                          <div key={field.id} className="space-y-1.5">
                            <div className="flex flex-col @sm:flex-row items-stretch @sm:items-center gap-3">
                              <Controller
                                control={control}
                                name={`socialLinks.${index}.platform`}
                                render={({ field: f }) => (
                                  <Select onValueChange={f.onChange} value={f.value}>
                                    <SelectTrigger
                                      className={`@sm:w-44 ${INPUT_CX}`}
                                      aria-invalid={Boolean(errors.socialLinks?.[index]?.platform)}
                                    >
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
                                placeholder={
                                  SOCIAL_URL_PLACEHOLDERS[
                                    socialLinksWatch?.[index]?.platform || 'INSTAGRAM'
                                  ] || 'https://...'
                                }
                                aria-invalid={Boolean(errors.socialLinks?.[index]?.url)}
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
                            <FieldError
                              errors={[
                                errors.socialLinks?.[index]?.platform,
                                errors.socialLinks?.[index]?.url,
                              ]}
                            />
                          </div>
                        ))}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const existingPlatforms = new Set(
                              (socialLinksWatch || []).map((link) => link.platform)
                            )
                            const nextPlatform: SocialPlatform = !existingPlatforms.has('INSTAGRAM')
                              ? 'INSTAGRAM'
                              : !existingPlatforms.has('FACEBOOK')
                                ? 'FACEBOOK'
                                : 'INSTAGRAM'
                            appendSocial({ platform: nextPlatform, url: '' })
                          }}
                          className="rounded-[4px] border-[#16587B] text-[#16587B] hover:bg-[#16587B] hover:text-white"
                        >
                          <Plus className="mr-2 size-4" /> Agregar Red Social
                        </Button>
                      </div>
                    </div>

                    {/* Locations (Multiple) */}
                    <div className="pt-6 border-t border-[#DFD5C0] space-y-5">
                      <div>
                        <h3 className="font-sans text-base font-semibold text-[#0C354C] mb-1">
                          Ubicación Física y Mapa
                        </h3>
                        <p className="text-sm text-[#0C354C]/65">
                          Agrega una o varias sedes, sucursales o centros de acopio con su dirección
                          y enlace de mapa.
                        </p>
                      </div>

                      <div className="space-y-5">
                        {locationFields.map((locField, locIdx) => (
                          <div
                            key={locField.id}
                            className="p-5 bg-[#F5EEDD] rounded-xl relative border border-[#DFD5C0] space-y-4"
                          >
                            <div className="flex items-center justify-between gap-2 pr-8">
                              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#16587B]">
                                Ubicación #{locIdx + 1}
                              </span>
                            </div>

                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="absolute top-3 right-3 text-[#0C354C]/60 hover:text-[#C84B31] z-10"
                              onClick={() => removeLocation(locIdx)}
                              aria-label={`Eliminar ubicación ${locIdx + 1}`}
                            >
                              <Trash2 className="size-4" />
                            </Button>

                            <div className="grid grid-cols-1 @md:grid-cols-2 gap-4">
                              <Field
                                className="@md:col-span-2"
                                data-invalid={Boolean(errors.locations?.[locIdx]?.label)}
                              >
                                <FieldLabel className={LABEL_CX}>
                                  Etiqueta / Nombre de sede (Opcional)
                                </FieldLabel>
                                <FieldContent>
                                  <Input
                                    className={INPUT_CX}
                                    maxLength={80}
                                    placeholder="Ej. Sede principal, Centro de acopio"
                                    aria-invalid={Boolean(errors.locations?.[locIdx]?.label)}
                                    {...register(`locations.${locIdx}.label`)}
                                  />
                                  <FieldError errors={[errors.locations?.[locIdx]?.label]} />
                                </FieldContent>
                              </Field>

                              <Field
                                className="@md:col-span-2"
                                data-invalid={Boolean(errors.locations?.[locIdx]?.address)}
                              >
                                <FieldLabel className={LABEL_CX}>
                                  Dirección Física (Calle, número, colonia, C.P.)
                                </FieldLabel>
                                <FieldContent>
                                  <Input
                                    className={INPUT_CX}
                                    placeholder="Ej. Av. Constituyentes 120, Centro, Querétaro"
                                    aria-invalid={Boolean(errors.locations?.[locIdx]?.address)}
                                    {...register(`locations.${locIdx}.address`)}
                                  />
                                  <FieldError errors={[errors.locations?.[locIdx]?.address]} />
                                </FieldContent>
                              </Field>

                              <Field data-invalid={Boolean(errors.locations?.[locIdx]?.state)}>
                                <FieldLabel className={LABEL_CX}>Estado *</FieldLabel>
                                <FieldContent>
                                  <Controller
                                    control={control}
                                    name={`locations.${locIdx}.state`}
                                    render={({ field }) => (
                                      <Select
                                        onValueChange={field.onChange}
                                        value={field.value || ''}
                                      >
                                        <SelectTrigger
                                          className={INPUT_CX}
                                          aria-invalid={Boolean(errors.locations?.[locIdx]?.state)}
                                        >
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
                                  <FieldError errors={[errors.locations?.[locIdx]?.state]} />
                                </FieldContent>
                              </Field>

                              <Field data-invalid={Boolean(errors.locations?.[locIdx]?.city)}>
                                <FieldLabel className={LABEL_CX}>Ciudad / Municipio *</FieldLabel>
                                <FieldContent>
                                  <Input
                                    className={INPUT_CX}
                                    placeholder="Ej. Querétaro"
                                    aria-invalid={Boolean(errors.locations?.[locIdx]?.city)}
                                    {...register(`locations.${locIdx}.city`)}
                                  />
                                  <FieldError errors={[errors.locations?.[locIdx]?.city]} />
                                </FieldContent>
                              </Field>

                              <Field
                                className="@md:col-span-2"
                                data-invalid={Boolean(errors.locations?.[locIdx]?.googleMapsUrl)}
                              >
                                <FieldLabel className={LABEL_CX}>Google Maps URL</FieldLabel>
                                <FieldContent>
                                  <Input
                                    className={INPUT_CX}
                                    placeholder="https://maps.app.goo.gl/..."
                                    aria-invalid={Boolean(
                                      errors.locations?.[locIdx]?.googleMapsUrl
                                    )}
                                    {...register(`locations.${locIdx}.googleMapsUrl`)}
                                  />
                                  <FieldError
                                    errors={[errors.locations?.[locIdx]?.googleMapsUrl]}
                                  />
                                </FieldContent>
                              </Field>

                              <Field data-invalid={Boolean(errors.locations?.[locIdx]?.latitude)}>
                                <FieldLabel className={LABEL_CX}>Latitud (Opcional)</FieldLabel>
                                <FieldContent>
                                  <Input
                                    className={`${INPUT_CX} font-mono tabular-nums`}
                                    type="number"
                                    step="any"
                                    placeholder="Ej. 20.5888"
                                    aria-invalid={Boolean(errors.locations?.[locIdx]?.latitude)}
                                    {...register(`locations.${locIdx}.latitude`, {
                                      setValueAs: (v) =>
                                        v === '' ||
                                        v === null ||
                                        v === undefined ||
                                        Number.isNaN(Number(v))
                                          ? null
                                          : Number(v),
                                    })}
                                  />
                                  <FieldError errors={[errors.locations?.[locIdx]?.latitude]} />
                                </FieldContent>
                              </Field>

                              <Field data-invalid={Boolean(errors.locations?.[locIdx]?.longitude)}>
                                <FieldLabel className={LABEL_CX}>Longitud (Opcional)</FieldLabel>
                                <FieldContent>
                                  <Input
                                    className={`${INPUT_CX} font-mono tabular-nums`}
                                    type="number"
                                    step="any"
                                    placeholder="Ej. -100.3899"
                                    aria-invalid={Boolean(errors.locations?.[locIdx]?.longitude)}
                                    {...register(`locations.${locIdx}.longitude`, {
                                      setValueAs: (v) =>
                                        v === '' ||
                                        v === null ||
                                        v === undefined ||
                                        Number.isNaN(Number(v))
                                          ? null
                                          : Number(v),
                                    })}
                                  />
                                  <FieldError errors={[errors.locations?.[locIdx]?.longitude]} />
                                </FieldContent>
                              </Field>
                            </div>
                          </div>
                        ))}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            appendLocation({
                              label: '',
                              address: '',
                              city: '',
                              state: '',
                              googleMapsUrl: '',
                              latitude: null,
                              longitude: null,
                            })
                          }
                          className="rounded-[4px] border-[#0C354C] text-[#0C354C] hover:bg-[#0C354C] hover:text-white"
                        >
                          <Plus className="mr-2 size-4" /> Agregar Ubicación
                        </Button>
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
                      {errors.officeHours && (
                        <FieldError errors={[{ message: 'Revisa los horarios ingresados.' }]} />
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
                              <Field data-invalid={Boolean(errors.events?.[evIdx]?.title)}>
                                <FieldLabel className={LABEL_CX}>Título *</FieldLabel>
                                <Input
                                  className={INPUT_CX}
                                  placeholder="Ej. Colecta Invernal 2026"
                                  aria-invalid={Boolean(errors.events?.[evIdx]?.title)}
                                  {...register(`events.${evIdx}.title`)}
                                />
                                <FieldError errors={[errors.events?.[evIdx]?.title]} />
                              </Field>

                              <Field data-invalid={Boolean(errors.events?.[evIdx]?.date)}>
                                <FieldLabel className={LABEL_CX}>Fecha o Periodo *</FieldLabel>
                                <Input
                                  className={INPUT_CX}
                                  placeholder="Ej. 15 de Diciembre, 2026"
                                  aria-invalid={Boolean(errors.events?.[evIdx]?.date)}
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

                              <Field
                                className="@md:col-span-2"
                                data-invalid={Boolean(errors.events?.[evIdx]?.description)}
                              >
                                <FieldLabel className={LABEL_CX}>Descripción / Reseña</FieldLabel>
                                <Textarea
                                  className={`${INPUT_CX} min-h-20`}
                                  placeholder="Describe de qué tratará el evento o qué impacto se logró..."
                                  aria-invalid={Boolean(errors.events?.[evIdx]?.description)}
                                  {...register(`events.${evIdx}.description`)}
                                />
                                <FieldError errors={[errors.events?.[evIdx]?.description]} />
                              </Field>

                              <Field
                                className="@md:col-span-2"
                                data-invalid={Boolean(errors.events?.[evIdx]?.imageUrl)}
                              >
                                <FieldLabel className={LABEL_CX}>
                                  URL de Imagen del Evento (Opcional)
                                </FieldLabel>
                                <Input
                                  className={INPUT_CX}
                                  placeholder="https://..."
                                  aria-invalid={Boolean(errors.events?.[evIdx]?.imageUrl)}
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
                  savedSuccess
                    ? 'bg-[#1E8E68] hover:bg-[#1E8E68]'
                    : 'bg-[#16587B] hover:bg-[#0C354C]'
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
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}

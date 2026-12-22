import { notFound } from 'next/navigation'
import { type Metadata } from 'next'
import { cache } from 'react'
import { ContactSidebar, HeroCover, OrgHeader, OrgTabs } from '@/components/public'
import { BreadcrumbJsonLd, OrganizationProfileJsonLd } from '@/components/seo/json-ld'
import { getOrgBySlug } from '@/server/queries/organizations'
import { parseOrganizationJson } from '@/lib/schemas'

interface PageProps {
  params: Promise<{ slug: string }>
}

const getCachedOrg = cache(async (slug: string) => {
  const result = await getOrgBySlug(slug)
  return result.success ? result.data : null
})

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const org = await getCachedOrg(slug)

  if (!org) return { title: 'Organización no encontrada' }

  const primaryLoc = org.locations?.[0]
  const location = primaryLoc ? `${primaryLoc.city}, ${primaryLoc.state}` : 'México'

  return {
    title: org.name,
    description: org.shortDescription || `${org.name} — Organización social en ${location}`,
    alternates: { canonical: `/directory/${slug}` },
    openGraph: {
      title: org.name,
      description: org.shortDescription || undefined,
      images: org.coverImageUrl
        ? [{ url: org.coverImageUrl, width: 1200, height: 630, alt: org.name }]
        : undefined,
      type: 'profile',
    },
  }
}

export default async function OrganizationProfilePage({ params }: PageProps) {
  const { slug } = await params
  const org = await getCachedOrg(slug)

  if (!org) {
    notFound()
  }

  const orgLocations = (org.locations || []).map((loc, idx) => ({
    id: loc.id,
    label: loc.label,
    address: loc.address ?? (idx === 0 ? org.address : null),
    city: loc.city,
    state: loc.state,
    googleMapsUrl: loc.googleMapsUrl,
    latitude: loc.latitude,
    longitude: loc.longitude,
  }))
  const primaryLocation = orgLocations[0]
  const locationString = primaryLocation
    ? `${primaryLocation.city}, ${primaryLocation.state}`
    : 'México'
  const parsed = parseOrganizationJson(org)

  return (
    <div
      data-nav-theme="light"
      className="pt-28 pb-20 max-w-[1440px] mx-auto px-6 md:px-10 lg:px-14"
    >
      <OrganizationProfileJsonLd org={org} />
      <BreadcrumbJsonLd
        items={[
          { name: 'Inicio', path: '/' },
          { name: 'Directorio', path: '/directory' },
          { name: org.name, path: `/directory/${org.slug}` },
        ]}
      />

      <HeroCover
        coverImageUrl={org.coverImageUrl || '/images/landscape3.jpg'}
        logoUrl={org.logoUrl || ''}
        name={org.name}
        isTemporary={org.isTemporary}
        temporaryNote={org.temporaryNote}
      />

      <OrgHeader
        name={org.name}
        verified={org.verified}
        causeType={org.causeType}
        isDonatariaAutorizada={org.isDonatariaAutorizada}
        foundedYear={org.foundedYear}
        categories={org.categories || []}
        orgId={org.id}
        donationLink={org.donationLink}
      />

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10 lg:gap-12 items-start">
        <div className="min-w-0">
          <OrgTabs
            name={org.name}
            shortDescription={org.shortDescription}
            fullDescription={org.fullDescription}
            galleryImages={org.galleryImages || []}
            whatsapp={org.whatsapp}
            address={primaryLocation?.address || org.address}
            location={locationString}
            locations={orgLocations}
            coordinates={
              primaryLocation?.latitude != null && primaryLocation?.longitude != null
                ? { lat: primaryLocation.latitude, lng: primaryLocation.longitude }
                : null
            }
            googleMapsUrl={primaryLocation?.googleMapsUrl}
            needs={parsed.needs}
            howToDonate={org.howToDonate}
            isDonatariaAutorizada={org.isDonatariaAutorizada}
            volunteering={parsed.volunteering}
            events={parsed.events}
            impactTestimony={parsed.impactTestimony}
            officeHours={parsed.officeHours}
          />
        </div>

        <ContactSidebar
          orgName={org.name}
          location={locationString}
          locations={orgLocations}
          address={primaryLocation?.address || org.address}
          googleMapsUrl={primaryLocation?.googleMapsUrl}
          email={org.email}
          phone={org.phone}
          whatsapp={org.whatsapp}
          website={org.website}
          socialLinks={org.socialLinks || []}
        />
      </div>
    </div>
  )
}

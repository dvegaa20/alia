'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { MapPin, Clock, Navigation, User, Calendar, Sparkles, ExternalLink } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardTitle } from '@/components/ui/card'
import { Prose } from '@/components/ui/prose'
import {
  Map,
  MapMarker,
  MarkerContent,
  MarkerPopup,
  MapControls,
  MapRoute,
  useMap,
} from '@/components/ui/map'
import { isOptimizableImageSrc, normalizeImageUrl } from '@/lib/image'
import { trackSocialLead } from '@/lib/analytics'
import { cn } from '@/lib/utils'

import type { EventsLocationTabProps, OrgLocationItem } from '@/types'

const DAY_LABELS: Record<string, string> = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
  saturday: 'Sábado',
  sunday: 'Domingo',
}

export function EventsLocationTab({
  orgName,
  events,
  address,
  location,
  locations = [],
  googleMapsUrl,
  coordinates,
  officeHours,
}: EventsLocationTabProps) {
  const activeEvents = events && Array.isArray(events) ? events.filter((e) => e.title) : []
  const upcomingEvents = activeEvents.filter((e) => !e.isPast)
  const pastEvents = activeEvents.filter((e) => e.isPast)
  const hasBothEventTypes = upcomingEvents.length > 0 && pastEvents.length > 0

  const hasOpenOfficeHours = Boolean(
    officeHours && Object.values(officeHours).some((day) => day !== null && day.open && day.close)
  )

  const resolvedLocations: OrgLocationItem[] =
    locations.length > 0
      ? locations
      : location ||
          address ||
          googleMapsUrl ||
          (coordinates?.lat != null && coordinates?.lng != null)
        ? [
            {
              id: 'primary',
              label: null,
              address: address || null,
              city: location || 'México',
              state: '',
              googleMapsUrl: googleMapsUrl || null,
              latitude: coordinates?.lat ?? null,
              longitude: coordinates?.lng ?? null,
            },
          ]
        : []

  const geoLocations = resolvedLocations.filter(
    (loc): loc is OrgLocationItem & { latitude: number; longitude: number } =>
      loc.latitude != null && loc.longitude != null
  )

  const primaryLoc = resolvedLocations[0]
  const headerSubtitle =
    resolvedLocations.length > 1
      ? `${resolvedLocations.length} ubicaciones registradas`
      : primaryLoc
        ? primaryLoc.address ||
          (primaryLoc.state ? `${primaryLoc.city}, ${primaryLoc.state}` : primaryLoc.city)
        : 'Presencia en México'

  return (
    <div className="py-2 space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-400">
      {/* 1. Eventos y Campañas */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Calendar className="size-5" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="font-sans text-2xl font-semibold text-foreground">
              Eventos y actividades
            </h2>
            <p className="font-sans text-sm text-foreground-secondary">
              Próximas convocatorias y reseñas de jornadas realizadas.
            </p>
          </div>
        </div>

        {activeEvents.length > 0 ? (
          <div className={cn('grid grid-cols-1 gap-8', hasBothEventTypes && 'lg:grid-cols-2')}>
            {upcomingEvents.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-primary" strokeWidth={1.5} />
                  <h3 className="font-sans text-lg font-semibold text-foreground">
                    Próximos eventos ({upcomingEvents.length})
                  </h3>
                </div>

                <div className="relative pl-6 border-l-2 border-primary/30 space-y-5">
                  {upcomingEvents.map((ev, idx) => (
                    <div key={ev.id || idx} className="relative">
                      <div className="absolute -left-[31px] top-1.5 size-3.5 rounded-full bg-primary ring-4 ring-background" />
                      <Card className="rounded-2xl border border-border bg-surface py-0 overflow-hidden">
                        {ev.imageUrl && (
                          <div className="relative h-44 w-full overflow-hidden">
                            <Image
                              src={normalizeImageUrl(ev.imageUrl)}
                              alt={ev.title}
                              fill
                              unoptimized={!isOptimizableImageSrc(ev.imageUrl)}
                              className="object-cover"
                            />
                          </div>
                        )}
                        <CardContent className="p-5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <Badge className="bg-primary/10 text-primary border border-primary/20 rounded-full text-[10px] font-medium uppercase tracking-[0.04em]">
                              Próximo evento
                            </Badge>
                            <span className="font-mono text-xs font-medium tabular-nums text-foreground-muted flex items-center gap-1">
                              <Clock className="size-3.5" strokeWidth={1.5} />
                              {ev.date}
                            </span>
                          </div>
                          <h4 className="font-sans text-lg font-semibold text-foreground">
                            {ev.title}
                          </h4>
                          {ev.description && (
                            <Prose content={ev.description} size="sm" className="text-sm" />
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {pastEvents.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Clock className="size-4 text-foreground-muted" strokeWidth={1.5} />
                  <h3 className="font-sans text-lg font-semibold text-foreground">
                    Eventos realizados ({pastEvents.length})
                  </h3>
                </div>

                <div className="relative pl-6 border-l-2 border-border space-y-5">
                  {pastEvents.map((ev, idx) => (
                    <div key={ev.id || idx} className="relative">
                      <div className="absolute -left-[31px] top-1.5 size-3.5 rounded-full bg-foreground-muted/50 ring-4 ring-background" />
                      <Card className="rounded-2xl border border-border bg-surface py-0 overflow-hidden">
                        {ev.imageUrl && (
                          <div className="relative h-44 w-full overflow-hidden">
                            <Image
                              src={normalizeImageUrl(ev.imageUrl)}
                              alt={ev.title}
                              fill
                              unoptimized={!isOptimizableImageSrc(ev.imageUrl)}
                              className="object-cover"
                            />
                          </div>
                        )}
                        <CardContent className="p-5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <Badge
                              variant="outline"
                              className="rounded-full text-[10px] font-medium uppercase tracking-[0.04em] text-foreground-muted border-border"
                            >
                              Evento realizado
                            </Badge>
                            <span className="font-mono text-xs font-medium tabular-nums text-foreground-muted flex items-center gap-1">
                              <Calendar className="size-3.5" strokeWidth={1.5} />
                              {ev.date}
                            </span>
                          </div>
                          <h4 className="font-sans text-lg font-semibold text-foreground">
                            {ev.title}
                          </h4>
                          {ev.description && (
                            <Prose content={ev.description} size="sm" className="text-sm" />
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-6 rounded-2xl border border-dashed border-border bg-surface text-sm text-foreground-muted">
            Por ahora no hay eventos próximos ni reseñas registradas.
          </div>
        )}
      </section>

      {/* 2. Ubicación y Horarios */}
      <section className="space-y-6 pt-6 border-t border-border">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <MapPin className="size-5" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="font-sans text-2xl font-semibold text-foreground">
              {resolvedLocations.length > 1 ? 'Ubicaciones' : 'Ubicación'}
            </h2>
            <p className="font-sans text-sm text-foreground-secondary">{headerSubtitle}</p>
          </div>
        </div>

        <div
          className={cn(
            'grid grid-cols-1 gap-6 items-start',
            hasOpenOfficeHours && 'lg:grid-cols-12'
          )}
        >
          <div className={cn('space-y-4', hasOpenOfficeHours && 'lg:col-span-7')}>
            {geoLocations.length > 0 ? (
              <InteractiveMapCard orgName={orgName} locations={geoLocations} />
            ) : primaryLoc?.googleMapsUrl ? (
              <a
                href={primaryLoc.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialLead('click_maps', orgName)}
                className="block group/map"
              >
                <MapCardInner
                  location={
                    primaryLoc.address ||
                    (primaryLoc.state ? `${primaryLoc.city}, ${primaryLoc.state}` : primaryLoc.city)
                  }
                  hasLink
                />
              </a>
            ) : (
              <MapCardInner location={address || location || undefined} />
            )}

            {/* List of all registered locations */}
            {resolvedLocations.length > 0 && (
              <div
                className={cn(
                  'grid grid-cols-1 gap-3',
                  resolvedLocations.length > 1 && 'sm:grid-cols-2'
                )}
              >
                {resolvedLocations.map((loc, idx) => {
                  const cityState = loc.state ? `${loc.city}, ${loc.state}` : loc.city
                  return (
                    <Card
                      key={loc.id || idx}
                      className="rounded-2xl border border-border bg-surface py-0"
                    >
                      <CardContent className="p-4 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <MapPin className="size-3.5 text-primary shrink-0" strokeWidth={1.5} />
                            <span className="font-sans text-xs font-semibold uppercase tracking-[0.04em] text-primary truncate">
                              {loc.label?.trim() ||
                                (resolvedLocations.length > 1
                                  ? `Ubicación ${idx + 1}`
                                  : 'Sede principal')}
                            </span>
                          </div>
                          {loc.googleMapsUrl && (
                            <a
                              href={loc.googleMapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => trackSocialLead('click_maps', orgName)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0"
                            >
                              <span>Maps</span>
                              <ExternalLink className="size-3" strokeWidth={1.5} />
                            </a>
                          )}
                        </div>

                        {loc.address && (
                          <p className="font-sans text-sm font-medium text-foreground leading-snug">
                            {loc.address}
                          </p>
                        )}
                        {cityState && (
                          <p className="font-sans text-xs text-foreground-muted">{cityState}</p>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>

          {hasOpenOfficeHours && officeHours && (
            <Card className="lg:col-span-5 rounded-2xl border border-border bg-surface py-0">
              <CardContent className="p-6">
                <div className="flex items-center mb-4 gap-2.5">
                  <Clock className="size-4 text-primary shrink-0" strokeWidth={1.5} />
                  <CardTitle className="font-sans font-semibold text-foreground text-base">
                    Horarios de atención
                  </CardTitle>
                </div>
                <div className="space-y-2.5">
                  {Object.entries(DAY_LABELS).map(([key, label]) => {
                    const dayData = officeHours[key]
                    return (
                      <div key={key} className="flex justify-between items-center text-sm">
                        <span className="text-foreground-secondary font-sans">{label}</span>
                        {dayData ? (
                          <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                            {dayData.open} - {dayData.close}
                          </span>
                        ) : (
                          <span className="font-mono text-xs text-foreground-muted">Cerrado</span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </section>
    </div>
  )
}

function MapCardInner({ location, hasLink }: { location?: string; hasLink?: boolean }) {
  return (
    <Card className="rounded-2xl p-2 border border-border bg-surface transition-colors duration-200 group-hover/map:border-rock-blue">
      <div className="relative w-full h-56 bg-surface-subtle rounded-xl overflow-hidden border border-border flex flex-col justify-end p-4">
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at center, var(--primary) 1.5px, transparent 1.5px)',
            backgroundSize: '24px 24px',
          }}
        />

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -mt-4">
          <div className="size-7 bg-[#16587B] rounded-full flex items-center justify-center border-[3px] border-[#FAF7F0] relative z-10">
            <div className="size-2 bg-[#FAF7F0] rounded-full" />
          </div>
        </div>

        <div className="relative bg-surface rounded-full border border-border py-2.5 px-4 flex items-center justify-between gap-3 w-full z-20">
          <div className="flex items-center min-w-0">
            <Navigation className="size-4 text-primary mr-2.5 shrink-0" strokeWidth={1.5} />
            <span className="text-sm font-medium text-foreground truncate">
              {location || 'México'}
            </span>
          </div>
          {hasLink && (
            <span className="text-xs font-medium text-primary shrink-0">Abrir en Maps →</span>
          )}
        </div>
      </div>
    </Card>
  )
}

type GeoLocation = OrgLocationItem & { latitude: number; longitude: number }

function ProfileMapViewportController({
  locations,
  activeIndex,
}: {
  locations: GeoLocation[]
  activeIndex: number | null
}) {
  const { map, isLoaded } = useMap()

  useEffect(() => {
    if (!map || !isLoaded || locations.length === 0) return

    if (activeIndex !== null && locations[activeIndex]) {
      const target = locations[activeIndex]
      map.flyTo({
        center: [target.longitude, target.latitude],
        zoom: 14,
        duration: 750,
      })
      return
    }

    if (locations.length === 1) {
      map.flyTo({
        center: [locations[0].longitude, locations[0].latitude],
        zoom: 14,
        duration: 750,
      })
      return
    }

    let minLng = Infinity
    let minLat = Infinity
    let maxLng = -Infinity
    let maxLat = -Infinity

    for (const loc of locations) {
      if (loc.longitude < minLng) minLng = loc.longitude
      if (loc.latitude < minLat) minLat = loc.latitude
      if (loc.longitude > maxLng) maxLng = loc.longitude
      if (loc.latitude > maxLat) maxLat = loc.latitude
    }

    map.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat],
      ],
      { padding: { top: 56, bottom: 56, left: 56, right: 56 }, maxZoom: 14, duration: 750 }
    )
  }, [map, isLoaded, locations, activeIndex])

  return null
}

function InteractiveMapCard({ orgName, locations }: { orgName: string; locations: GeoLocation[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(locations.length > 1 ? null : 0)
  const [userLocation, setUserLocation] = useState<{ longitude: number; latitude: number } | null>(
    null
  )
  const [routeCoords, setRouteCoords] = useState<[number, number][] | null>(null)

  const focusedLoc = locations[activeIndex ?? 0] ?? locations[0]

  const fetchRoute = async (userLon: number, userLat: number, target: GeoLocation) => {
    try {
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${userLon},${userLat};${target.longitude},${target.latitude}?geometries=geojson`
      )
      const data = await res.json()
      if (data.routes && data.routes[0]) {
        setRouteCoords(data.routes[0].geometry.coordinates)
      }
    } catch (error) {
      console.error('Failed to fetch route', error)
    }
  }

  const handleLocate = (coords: { longitude: number; latitude: number }) => {
    setUserLocation(coords)
    if (focusedLoc) {
      fetchRoute(coords.longitude, coords.latitude, focusedLoc)
    }
  }

  const badgeText =
    activeIndex === null && locations.length > 1
      ? `${locations.length} ubicaciones en el mapa`
      : focusedLoc.label?.trim() ||
        (focusedLoc.state ? `${focusedLoc.city}, ${focusedLoc.state}` : focusedLoc.city)

  return (
    <Card className="rounded-2xl p-2 border border-border bg-surface space-y-2">
      {locations.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 pt-1">
          <button
            type="button"
            onClick={() => {
              setActiveIndex(null)
              setRouteCoords(null)
            }}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer border',
              activeIndex === null
                ? 'bg-[#16587B] text-white border-[#16587B]'
                : 'bg-[#FAF7F0] text-[#0C354C]/80 border-[#DFD5C0] hover:border-[#84B3CE]'
            )}
          >
            Ver todas ({locations.length})
          </button>
          {locations.map((loc, idx) => {
            const pillLabel =
              loc.label?.trim() || (loc.city ? `${loc.city}` : `Ubicación ${idx + 1}`)
            return (
              <button
                key={loc.id || idx}
                type="button"
                onClick={() => {
                  setActiveIndex(idx)
                  if (userLocation) {
                    fetchRoute(userLocation.longitude, userLocation.latitude, loc)
                  }
                }}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer border',
                  activeIndex === idx
                    ? 'bg-[#16587B] text-white border-[#16587B]'
                    : 'bg-[#FAF7F0] text-[#0C354C]/80 border-[#DFD5C0] hover:border-[#84B3CE]'
                )}
              >
                {pillLabel}
              </button>
            )
          })}
        </div>
      )}

      <div className="relative w-full h-[300px] rounded-xl overflow-hidden border border-border bg-surface-subtle group">
        <Map
          viewport={{
            center: [focusedLoc.longitude, focusedLoc.latitude],
            zoom: 14,
          }}
          className="h-full w-full"
        >
          <ProfileMapViewportController locations={locations} activeIndex={activeIndex} />

          {locations.map((loc, idx) => {
            const isSelected = activeIndex === idx
            const displayTitle =
              loc.label?.trim() ||
              loc.address ||
              (loc.state ? `${loc.city}, ${loc.state}` : loc.city) ||
              orgName
            const cityState = loc.state ? `${loc.city}, ${loc.state}` : loc.city
            return (
              <MapMarker
                key={loc.id || idx}
                longitude={loc.longitude}
                latitude={loc.latitude}
                offset={[0, -12]}
                onClick={() => setActiveIndex(idx)}
              >
                <MarkerContent>
                  <div
                    className={cn(
                      'size-7 rounded-full flex items-center justify-center border-[3px] border-[#FAF7F0] relative z-10 transition-transform hover:scale-110 cursor-pointer',
                      isSelected ? 'bg-[#0C354C] scale-110' : 'bg-[#16587B]'
                    )}
                  >
                    <div className="size-2 bg-[#FAF7F0] rounded-full" />
                  </div>
                </MarkerContent>
                <MarkerPopup className="text-sm font-medium w-52 text-center p-3 rounded-2xl border border-border bg-surface text-foreground">
                  <p className="font-sans font-semibold text-foreground">{displayTitle}</p>
                  {loc.address && loc.label && (
                    <p className="text-xs text-foreground-secondary mt-0.5">{loc.address}</p>
                  )}
                  {cityState && (
                    <p className="text-[11px] text-foreground-muted mt-0.5">{cityState}</p>
                  )}
                  {loc.googleMapsUrl && (
                    <a
                      href={loc.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackSocialLead('click_maps', orgName)}
                      className="block text-primary mt-1.5 text-[11px] font-medium uppercase tracking-[0.04em] hover:underline"
                    >
                      Ver indicaciones →
                    </a>
                  )}
                </MarkerPopup>
              </MapMarker>
            )
          })}

          {userLocation && (
            <MapMarker
              longitude={userLocation.longitude}
              latitude={userLocation.latitude}
              offset={[0, -12]}
            >
              <MarkerContent>
                <div className="size-6 bg-deep-harbor rounded-full flex items-center justify-center border-2 border-white text-white relative z-10 cursor-pointer">
                  <User className="size-3.5" strokeWidth={1.5} />
                </div>
              </MarkerContent>
              <MarkerPopup className="text-xs p-2 text-foreground font-medium whitespace-nowrap text-center border border-border bg-surface rounded-xl">
                Tu ubicación
              </MarkerPopup>
            </MapMarker>
          )}

          {routeCoords && (
            <MapRoute
              coordinates={routeCoords}
              color="#16587B"
              width={4}
              opacity={0.8}
              dashArray={[2, 2]}
            />
          )}

          <MapControls position="bottom-right" showZoom showLocate onLocate={handleLocate} />
        </Map>

        <div className="absolute top-3 left-3 z-20 pointer-events-none">
          <div className="bg-surface/95 backdrop-blur-md border border-border rounded-full py-1.5 px-3 flex items-center">
            <Navigation className="size-3 text-primary mr-1.5 shrink-0" strokeWidth={1.5} />
            <span className="text-xs font-medium text-foreground truncate select-none">
              {badgeText}
            </span>
          </div>
        </div>
      </div>
    </Card>
  )
}

'use client'

import { useState } from 'react'
import Image from 'next/image'
import { MapPin, Clock, Navigation, User, Calendar, Sparkles } from 'lucide-react'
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
} from '@/components/ui/map'
import { isOptimizableImageSrc } from '@/lib/image'
import { trackSocialLead } from '@/lib/analytics'
import { cn } from '@/lib/utils'

import type { EventsLocationTabProps } from '@/types'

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
                              src={ev.imageUrl}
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
                              src={ev.imageUrl}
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
            <h2 className="font-sans text-2xl font-semibold text-foreground">Ubicación</h2>
            <p className="font-sans text-sm text-foreground-secondary">
              {address || location || 'Presencia en México'}
            </p>
          </div>
        </div>

        <div
          className={cn(
            'grid grid-cols-1 gap-6 items-start',
            hasOpenOfficeHours && 'lg:grid-cols-12'
          )}
        >
          <div className={cn(hasOpenOfficeHours && 'lg:col-span-7')}>
            {coordinates?.lat != null && coordinates?.lng != null ? (
              <InteractiveMapCard
                orgName={orgName}
                location={location || undefined}
                coordinates={{ lat: coordinates.lat, lng: coordinates.lng }}
                googleMapsUrl={googleMapsUrl}
              />
            ) : googleMapsUrl ? (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSocialLead('click_maps', orgName)}
                className="block group/map"
              >
                <MapCardInner location={address || location || undefined} hasLink />
              </a>
            ) : (
              <MapCardInner location={address || location || undefined} />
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

function InteractiveMapCard({
  orgName,
  location,
  coordinates,
  googleMapsUrl,
}: {
  orgName: string
  location?: string
  coordinates: { lat: number; lng: number }
  googleMapsUrl?: string | null
}) {
  const [userLocation, setUserLocation] = useState<{ longitude: number; latitude: number } | null>(
    null
  )
  const [routeCoords, setRouteCoords] = useState<[number, number][] | null>(null)

  const fetchRoute = async (userLon: number, userLat: number) => {
    try {
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${userLon},${userLat};${coordinates.lng},${coordinates.lat}?geometries=geojson`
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
    fetchRoute(coords.longitude, coords.latitude)
  }

  return (
    <Card className="rounded-2xl p-2 border border-border bg-surface">
      <div className="relative w-full h-[300px] rounded-xl overflow-hidden border border-border bg-surface-subtle group">
        <Map
          viewport={{
            center: [coordinates.lng, coordinates.lat],
            zoom: 14,
          }}
          className="h-full w-full"
        >
          <MapMarker longitude={coordinates.lng} latitude={coordinates.lat} offset={[0, -12]}>
            <MarkerContent>
              <div className="size-7 bg-[#16587B] rounded-full flex items-center justify-center border-[3px] border-[#FAF7F0] relative z-10 transition-transform group-hover:scale-110 cursor-pointer">
                <div className="size-2 bg-[#FAF7F0] rounded-full" />
              </div>
            </MarkerContent>
            <MarkerPopup className="text-sm font-medium w-48 text-center p-3 rounded-2xl border border-border bg-surface text-foreground">
              <p className="font-sans font-medium">{location || orgName}</p>
              {googleMapsUrl && (
                <a
                  href={googleMapsUrl}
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
              {location || 'México'}
            </span>
          </div>
        </div>
      </div>
    </Card>
  )
}

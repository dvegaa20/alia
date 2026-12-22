'use client'

import { motion } from 'framer-motion'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AboutTab } from './tabs/about-tab'
import { NeedsTab } from './tabs/needs-tab'
import { EventsLocationTab } from './tabs/events-location-tab'

import { TAB_TRIGGER_CX } from '@/lib/styles'
import type { OrgTabsProps } from '@/types'

export function OrgTabs({
  name,
  shortDescription,
  fullDescription,
  galleryImages,
  whatsapp,
  address,
  location,
  locations,
  googleMapsUrl,
  coordinates,
  needs,
  howToDonate,
  isDonatariaAutorizada,
  volunteering,
  events,
  impactTestimony,
  officeHours,
}: OrgTabsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
    >
      <Tabs defaultValue="proposito">
        {/* Tab Navigation */}
        <TabsList className="bg-transparent border-b border-border rounded-none w-full justify-start gap-6 sm:gap-8 h-auto p-0 overflow-x-auto scrollbar-none">
          <TabsTrigger value="proposito" className={TAB_TRIGGER_CX}>
            Propósito
          </TabsTrigger>
          <TabsTrigger value="apoyar" className={TAB_TRIGGER_CX}>
            Cómo apoyar
          </TabsTrigger>
          <TabsTrigger value="eventos-ubicacion" className={TAB_TRIGGER_CX}>
            Eventos y Ubicación
          </TabsTrigger>
        </TabsList>

        <TabsContent value="proposito" className="mt-8">
          <AboutTab
            name={name}
            shortDescription={shortDescription}
            fullDescription={fullDescription}
            galleryImages={galleryImages}
            impactTestimony={impactTestimony}
          />
        </TabsContent>

        <TabsContent value="apoyar" className="mt-8">
          <NeedsTab
            needs={needs}
            howToDonate={howToDonate}
            isDonatariaAutorizada={isDonatariaAutorizada}
            volunteering={volunteering}
            whatsapp={whatsapp}
            orgName={name}
          />
        </TabsContent>

        <TabsContent value="eventos-ubicacion" className="mt-8">
          <EventsLocationTab
            orgName={name}
            events={events}
            address={address}
            location={location}
            locations={locations}
            googleMapsUrl={googleMapsUrl}
            coordinates={coordinates}
            officeHours={officeHours}
          />
        </TabsContent>
      </Tabs>
    </motion.div>
  )
}

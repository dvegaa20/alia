import type { CauseType } from '@/prisma/generated/enums'
import type { OrganizationCardProps } from './organization'
import type { CategoryData } from './category'

// ============================================================================
// Directory Types (map, grid, filters)
// ============================================================================

/** A point on the map representing an organization location */
export interface MapPoint {
  id: string
  slug: string
  name: string
  categories: string[]
  location: string
  locationLabel?: string | null
  coordinates: [number, number] // [lng, lat]
  logoImage: string
  verified: boolean
}

/** Props for MapView component */
export interface MapViewProps {
  total?: number
  mapPoints: MapPoint[]
}

/** View mode toggle for the directory */
export type ViewMode = 'list' | 'map'

/** Active collection tab in the directory */
export type DirectoryTab = 'all' | 'youth' | 'new'

/** Props for ResultsGrid component */
export interface ResultsGridProps {
  organizations: OrganizationCardProps[]
  mapPoints: MapPoint[]
  total: number
  currentPage: number
  totalPages: number
  searchQuery?: string
  sort?: string
  activeTab?: DirectoryTab
}

/** Props for SidebarFilters component */
export interface SidebarFiltersProps {
  searchQuery?: string
  categories?: CategoryData[]
  activeCategorySlug?: string
  activeCauseType?: CauseType
  activeState?: string
  activeCity?: string
  activeVerified?: boolean
  activeDonataria?: boolean
  activeTemporary?: boolean
  totalResults?: number
}

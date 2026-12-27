import type { CouncilClient, World, CouncilPin as Pin, permissions } from '@myaiworld/vara/council'
import type { Translate } from '@/project/dashboardCopy'
import type { Locale } from '@/shared/i18n'
import type { ManagementCopy } from '../duties/managementCopy'
export type View = {
  locale: Locale
  viewer?: string
  writable: boolean
  m: ManagementCopy
  permissions?: ReturnType<typeof permissions>
  s: World
  pin: Pin
  client: CouncilClient
  l: Translate
  params: URLSearchParams
  link: (section: number, fields?: Record<string, string | number>) => string
}

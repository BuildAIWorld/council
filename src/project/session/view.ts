import type { CouncilClient, World, CouncilPin as Pin, permissions } from '@myaiworld/vara/council'
import type { Translate } from '@/project/dashboardCopy'
import type { Locale } from '@/shared/i18n'
import type { ManagementCopy } from '../duties/managementCopy'
import type { Tracking } from '../governance/RuleStatus'
export type View = {
  tracking?: Partial<Record<'limits' | 'rules', Tracking>>
  track?: (entry: Tracking) => void
  refresh?: () => void
  locale: Locale
  viewer?: string
  disconnected?: boolean
  paused?: boolean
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

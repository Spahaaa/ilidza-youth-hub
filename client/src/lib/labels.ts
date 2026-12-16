import type { TranslationKey } from '@/i18n'
import type {
  Area,
  Category,
  HelpStatus,
  InitiativeStatus,
  OfferStatus,
  StrategyStatus,
} from '@/types'

// Maps enum values to dictionary keys. The texts themselves are in i18n/en.ts and bs.ts.

export type StatusProps =
  | { kind: 'help'; status: HelpStatus }
  | { kind: 'offer'; status: OfferStatus }
  | { kind: 'initiative'; status: InitiativeStatus }
  | { kind: 'strategy'; status: StrategyStatus }

export const CATEGORIES: Category[] = [
  'cv_career',
  'tutoring',
  'interview',
  'digital_skills',
  'other',
]
export const HELP_STATUSES: HelpStatus[] = [
  'pending',
  'open',
  'matched',
  'completed',
  'rejected',
  'cancelled',
]
export const INITIATIVE_STATUSES: InitiativeStatus[] = [
  'pending',
  'approved',
  'completed',
  'rejected',
  'cancelled',
]
export const AREAS: Area[] = [
  'education',
  'employment',
  'health',
  'culture_sport',
  'participation',
  'social',
]
export const STRATEGY_STATUSES: StrategyStatus[] = [
  'not_verified',
  'planned',
  'in_progress',
  'implemented',
]

export const categoryLabel = (category: Category): TranslationKey => `category.${category}`
export const areaLabel = (area: Area): TranslationKey => `area.${area}`

export function statusLabel(props: StatusProps): TranslationKey {
  switch (props.kind) {
    case 'help':
      return `helpStatus.${props.status}`
    case 'offer':
      return `offerStatus.${props.status}`
    case 'initiative':
      return `initiativeStatus.${props.status}`
    case 'strategy':
      return `strategyStatus.${props.status}`
  }
}

import { FilterSelect } from '@/components/common/FilterSelect'
import { SearchField } from '@/components/common/SearchField'
import { useI18n } from '@/i18n'
import { AREAS, STRATEGY_STATUSES, areaLabel, statusLabel } from '@/lib/labels'
import type { Area, StrategyStatus } from '@/types'

export interface MeasureFilter {
  search: string
  area: Area | 'all'
  status: StrategyStatus | 'all'
}

interface MeasureFiltersProps {
  filter: MeasureFilter
  onChange: (filter: MeasureFilter) => void
}

export function MeasureFilters({ filter, onChange }: MeasureFiltersProps) {
  const { t } = useI18n()
  return (
    <div role="search" className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <SearchField
          value={filter.search}
          onChange={(search) => onChange({ ...filter, search })}
          placeholder={t('strategy.searchPlaceholder')}
        />
      </div>
      <FilterSelect
        id="area"
        label={t('strategy.area')}
        value={filter.area}
        onChange={(area) => onChange({ ...filter, area: area as MeasureFilter['area'] })}
        options={[
          { value: 'all', text: t('strategy.allAreas') },
          ...AREAS.map((area) => ({ value: area, text: t(areaLabel(area)) })),
        ]}
      />
      <FilterSelect
        id="status"
        label={t('strategy.status')}
        value={filter.status}
        onChange={(status) => onChange({ ...filter, status: status as MeasureFilter['status'] })}
        options={[
          { value: 'all', text: t('strategy.allStatuses') },
          ...STRATEGY_STATUSES.map((status) => ({
            value: status,
            text: t(statusLabel({ kind: 'strategy', status })),
          })),
        ]}
      />
    </div>
  )
}

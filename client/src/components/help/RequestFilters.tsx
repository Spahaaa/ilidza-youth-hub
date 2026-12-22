import { FilterSelect } from '@/components/common/FilterSelect'
import { SearchField } from '@/components/common/SearchField'
import { useI18n } from '@/i18n'
import { CATEGORIES, categoryLabel } from '@/lib/labels'
import type { Category } from '@/types'

export type CategoryFilter = Category | 'all'

interface RequestFiltersProps {
  search: string
  onSearch: (search: string) => void
  category: CategoryFilter
  onCategory: (category: CategoryFilter) => void
}

export function RequestFilters({ search, onSearch, category, onCategory }: RequestFiltersProps) {
  const { t } = useI18n()
  return (
    <div role="search" className="mb-6 grid gap-4 sm:grid-cols-[1fr_15rem]">
      <SearchField value={search} onChange={onSearch} placeholder={t('help.searchPlaceholder')} />
      <FilterSelect
        id="category"
        label={t('help.category')}
        value={category}
        onChange={(value) => onCategory(value as CategoryFilter)}
        options={[
          { value: 'all', text: t('help.allCategories') },
          ...CATEGORIES.map((value) => ({ value, text: t(categoryLabel(value)) })),
        ]}
      />
    </div>
  )
}

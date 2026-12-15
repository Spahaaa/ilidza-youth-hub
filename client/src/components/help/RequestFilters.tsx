import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
      <div className="space-y-2">
        <Label htmlFor="search">{t('help.search')}</Label>
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="search"
            type="search"
            maxLength={100}
            className="pl-10"
            placeholder={t('help.searchPlaceholder')}
            value={search}
            onChange={(event) => onSearch(event.target.value)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="category">{t('help.category')}</Label>
        <Select value={category} onValueChange={(value) => onCategory(value as CategoryFilter)}>
          <SelectTrigger id="category" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="all">{t('help.allCategories')}</SelectItem>
            {CATEGORIES.map((option) => (
              <SelectItem key={option} value={option}>
                {t(categoryLabel(option))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

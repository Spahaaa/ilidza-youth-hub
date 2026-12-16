import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useI18n } from '@/i18n'

interface SearchFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
}

// Use it together with useDebounced, so that not every letter sends a request.
export function SearchField({ value, onChange, placeholder }: SearchFieldProps) {
  const { t } = useI18n()
  return (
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
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  )
}

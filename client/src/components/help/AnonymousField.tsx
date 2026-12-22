import { Checkbox } from '@/components/ui/checkbox'
import { useI18n } from '@/i18n'

export function AnonymousField({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  const { t } = useI18n()
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3">
      <Checkbox className="mt-0.5 size-5" checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      <span>
        <span className="block font-medium">{t('help.anonymous')}</span>
        <span className="block text-sm text-muted-foreground">{t('help.anonymousHint')}</span>
      </span>
    </label>
  )
}

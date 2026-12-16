import { useState } from 'react'
import { FormField } from '@/components/common/FormField'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useMutation } from '@/hooks/useMutation'
import { useI18n } from '@/i18n'
import { AREAS, STRATEGY_STATUSES, areaLabel, statusLabel } from '@/lib/labels'
import type { Area, StrategyMeasure, StrategyMeasureInput, StrategyStatus } from '@/types'

const HONEST_DEFAULT: StrategyStatus = 'not_verified'

interface MeasureFormProps {
  initial?: StrategyMeasure // filled in when editing
  save: (input: StrategyMeasureInput) => Promise<StrategyMeasure>
  onSaved: () => unknown
  onOutdated: () => unknown
}

// For new measures and for editing. The server checks the rules, also the honesty rule (A8.4).
export function MeasureForm({ initial, save, onSaved, onOutdated }: MeasureFormProps) {
  const { t } = useI18n()
  const [form, setForm] = useState({
    code: initial?.code ?? '',
    title: initial?.title ?? '',
    area: initial?.area,
    description: initial?.description ?? '',
    institution: initial?.institution ?? '',
    status: initial?.status ?? HONEST_DEFAULT,
    sourceUrl: initial?.sourceUrl ?? '',
    evidenceNote: initial?.evidenceNote ?? '',
    verifiedAt: initial?.verifiedAt ?? '',
    isSample: initial?.isSample ?? true,
  })
  const submit = useMutation(save, onSaved, onOutdated)
  const { fields } = submit
  const needsDate = form.status === 'in_progress' || form.status === 'implemented'

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault()
        // Without an area the server answers "required", which appears under the field.
        void submit.run({ ...form, verifiedAt: form.verifiedAt || null } as StrategyMeasureInput)
      }}
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <FormField name="code" label={t('measure.code')} hint={t('measure.codeHint')} error={fields.code}>
          {(control) => (
            <Input
              {...control}
              autoComplete="off"
              value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value })}
            />
          )}
        </FormField>
        <FormField name="area" label={t('strategy.area')} error={fields.area}>
          {(control) => (
            <Select value={form.area ?? ''} onValueChange={(area) => setForm({ ...form, area: area as Area })}>
              <SelectTrigger {...control} className="w-full">
                <SelectValue placeholder={t('measure.chooseArea')} />
              </SelectTrigger>
              <SelectContent position="popper">
                {AREAS.map((area) => (
                  <SelectItem key={area} value={area}>
                    {t(areaLabel(area))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
      </div>
      <FormField name="title" label={t('measure.title')} hint={t('measure.titleHint')} error={fields.title}>
        {(control) => (
          <Textarea
            {...control}
            className="max-h-60 min-h-16"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
        )}
      </FormField>
      <FormField
        name="description"
        label={t('measure.description')}
        hint={t('measure.descriptionHint')}
        error={fields.description}
      >
        {(control) => (
          <Textarea
            {...control}
            className="max-h-60 min-h-20"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        )}
      </FormField>
      <FormField name="institution" label={t('measure.institution')} error={fields.institution}>
        {(control) => (
          <Textarea
            {...control}
            className="max-h-60 min-h-16"
            value={form.institution}
            onChange={(event) => setForm({ ...form, institution: event.target.value })}
          />
        )}
      </FormField>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField
          name="status"
          label={t('strategy.status')}
          hint={t(`strategy.guide.${form.status}`)}
          error={fields.status}
        >
          {(control) => (
            <Select
              value={form.status}
              onValueChange={(status) => setForm({ ...form, status: status as StrategyStatus })}
            >
              <SelectTrigger {...control} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                {STRATEGY_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {t(statusLabel({ kind: 'strategy', status }))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
        <FormField
          name="verifiedAt"
          label={t(needsDate ? 'measure.verifiedAtRequired' : 'measure.verifiedAt')}
          hint={t(needsDate ? 'measure.verifiedAtRequiredHint' : 'measure.verifiedAtHint')}
          error={fields.verifiedAt}
        >
          {(control) => (
            <Input
              {...control}
              type="date"
              aria-required={needsDate}
              value={form.verifiedAt}
              onChange={(event) => setForm({ ...form, verifiedAt: event.target.value })}
            />
          )}
        </FormField>
      </div>
      <FormField
        name="sourceUrl"
        label={t('measure.sourceUrl')}
        hint={t('measure.sourceUrlHint')}
        error={fields.sourceUrl}
      >
        {(control) => (
          <Input
            {...control}
            type="url"
            autoComplete="off"
            placeholder="https://"
            value={form.sourceUrl}
            onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })}
          />
        )}
      </FormField>
      <FormField
        name="evidenceNote"
        label={t('measure.evidenceNote')}
        hint={t('measure.evidenceNoteHint')}
        error={fields.evidenceNote}
      >
        {(control) => (
          <Textarea
            {...control}
            className="max-h-60 min-h-20"
            value={form.evidenceNote}
            onChange={(event) => setForm({ ...form, evidenceNote: event.target.value })}
          />
        )}
      </FormField>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <Checkbox
          className="mt-0.5 size-5"
          checked={form.isSample}
          onCheckedChange={(isSample) => setForm({ ...form, isSample: isSample === true })}
        />
        <span>
          <span className="block font-medium">{t('measure.isSample')}</span>
          <span className="block text-sm text-muted-foreground">{t('measure.isSampleHint')}</span>
        </span>
      </label>

      <SubmitButton size="lg" className="w-full sm:w-auto" pending={submit.pending}>
        {t(initial ? 'help.save' : 'measure.create')}
      </SubmitButton>
    </form>
  )
}

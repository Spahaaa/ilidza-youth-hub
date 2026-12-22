import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { FilterSelect } from '@/components/common/FilterSelect'
import { FormDialog } from '@/components/common/FormDialog'
import { SampleBadge } from '@/components/common/SampleBadge'
import { SubmitButton } from '@/components/common/SubmitButton'
import { TextField } from '@/components/common/TextFields'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { TableCell, TableRow } from '@/components/ui/table'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { OPPORTUNITY_KINDS, opportunityLabel } from '@/lib/labels'
import type { Opportunity, OpportunityInput, OpportunityKind } from '@/types'
import { AdminTable } from './AdminTable'

export function OpportunitiesTable({ onChanged }: { onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatShortDate } = useFormat()
  const { data, error, reload } = useFetch(() => api.admin.opportunities(), [])

  async function refresh() {
    await Promise.all([reload(), onChanged()])
  }
  const remove = useMutation(
    api.admin.deleteOpportunity,
    () => {
      toast.success(<Trans k="opportunities.deleted" />)
      return refresh()
    },
    refresh,
  )

  return (
    <div className="space-y-5">
      <FormDialog
        title={t('opportunities.new')}
        trigger={
          <Button>
            <Plus aria-hidden />
            {t('opportunities.new')}
          </Button>
        }
      >
        {(close) => <OpportunityForm close={close} onSaved={refresh} />}
      </FormDialog>
      <AdminTable
        caption={t('nav.opportunities')}
        columns={[t('admin.title'), t('opportunities.kind'), t('opportunities.deadline'), t('admin.manage')]}
        isLoaded={data !== null}
        isEmpty={data?.items.length === 0}
        error={error}
        onRetry={reload}
      >
        {data?.items.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="min-w-64 font-semibold whitespace-normal wrap-anywhere">
              <span className="mr-2">{d(item.title)}</span>
              {item.isSample && <SampleBadge />}
            </TableCell>
            <TableCell>{t(opportunityLabel(item.kind))}</TableCell>
            <TableCell>{item.deadline ? formatShortDate(item.deadline) : '–'}</TableCell>
            <TableCell>
              <div className="flex gap-2">
                <FormDialog
                  title={t('opportunities.edit')}
                  trigger={
                    <Button variant="outline" size="icon" aria-label={`${t('help.edit')}: ${d(item.title)}`}>
                      <Pencil aria-hidden />
                    </Button>
                  }
                >
                  {(close) => <OpportunityForm initial={item} close={close} onSaved={refresh} />}
                </FormDialog>
                <ConfirmDialog
                  trigger={
                    <SubmitButton
                      type="button"
                      variant="outline"
                      size="icon"
                      pending={remove.pending}
                      aria-label={`${t('measure.delete')}: ${d(item.title)}`}
                    >
                      <Trash2 aria-hidden />
                    </SubmitButton>
                  }
                  title={t('opportunities.deleteTitle')}
                  description={d(item.title)}
                  confirmLabel={t('measure.delete')}
                  destructive
                  onConfirm={() => void remove.run(item.id)}
                />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </AdminTable>
    </div>
  )
}

const EMPTY: OpportunityInput = {
  title: '',
  kind: 'scholarship',
  organizer: '',
  description: '',
  deadline: null,
  sourceUrl: '',
  isSample: false,
}

interface OpportunityFormProps {
  initial?: Opportunity
  close: () => void
  onSaved: () => Promise<void>
}

function OpportunityForm({ initial, close, onSaved }: OpportunityFormProps) {
  const { t } = useI18n()
  const [form, setForm] = useState<OpportunityInput>(initial ?? EMPTY)
  const submit = useMutation(
    (input: OpportunityInput) =>
      initial ? api.admin.updateOpportunity(initial.id, input) : api.admin.createOpportunity(input),
    () => {
      toast.success(<Trans k="help.saved" />)
      close()
      return onSaved()
    },
  )
  const { fields } = submit
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        void submit.run(form)
      }}
    >
      <TextField name="title" label={t('admin.title')} value={form.title} onChange={(title) => setForm({ ...form, title })} errors={fields} />
      <TextField
        name="organizer"
        label={t('opportunities.organizer')}
        value={form.organizer}
        onChange={(organizer) => setForm({ ...form, organizer })}
        errors={fields}
      />
      <FilterSelect
        id="kind"
        label={t('opportunities.kind')}
        value={form.kind}
        onChange={(kind) => setForm({ ...form, kind: kind as OpportunityKind })}
        options={OPPORTUNITY_KINDS.map((value) => ({ value, text: t(opportunityLabel(value)) }))}
      />
      <TextField
        name="description"
        type="area"
        label={t('help.description')}
        value={form.description}
        onChange={(description) => setForm({ ...form, description })}
        errors={fields}
      />
      <TextField
        name="deadline"
        type="date"
        label={t('opportunities.deadline')}
        hint={t('opportunities.deadlineHint')}
        value={form.deadline ?? ''}
        onChange={(deadline) => setForm({ ...form, deadline: deadline || null })}
        errors={fields}
      />
      <TextField
        name="sourceUrl"
        type="url"
        label={t('opportunities.link')}
        hint={t('opportunities.linkHint')}
        value={form.sourceUrl}
        onChange={(sourceUrl) => setForm({ ...form, sourceUrl })}
        errors={fields}
      />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
        <Checkbox
          className="size-5"
          checked={form.isSample}
          onCheckedChange={(isSample) => setForm({ ...form, isSample: isSample === true })}
        />
        {t('measure.isSample')}
      </label>
      <SubmitButton pending={submit.pending}>{t('help.save')}</SubmitButton>
    </form>
  )
}

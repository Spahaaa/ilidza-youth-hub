import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { FormDialog } from '@/components/common/FormDialog'
import { SampleBadge } from '@/components/common/SampleBadge'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Button } from '@/components/ui/button'
import { TableCell, TableRow } from '@/components/ui/table'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { opportunityLabel } from '@/lib/labels'
import { AdminTable } from './AdminTable'
import { OpportunityForm } from './OpportunityForm'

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

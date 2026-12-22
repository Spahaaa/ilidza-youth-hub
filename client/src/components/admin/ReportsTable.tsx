import { toast } from 'sonner'
import { SubmitButton } from '@/components/common/SubmitButton'
import { TableCell, TableRow } from '@/components/ui/table'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import type { Report, ReportKind } from '@/types'
import { AdminTable, TitleCell } from './AdminTable'
import { CloseButton } from './ModerationButtons'

const pathOf: Record<ReportKind, (id: number) => string> = {
  request: (id) => `/help/${id}`,
  chat: (id) => `/help/${id}`,
  initiative: (id) => `/actions/${id}`,
  skill: () => '/volunteers',
  idea: () => '/ideas',
}

export function ReportsTable({ onChanged }: { onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatRelative } = useFormat()
  const { data, error, reload } = useFetch(() => api.admin.reports(), [])

  async function refresh() {
    await Promise.all([reload(), onChanged()])
  }

  return (
    <AdminTable
      caption={t('admin.reports')}
      columns={[t('report.about'), t('report.kind'), t('report.reason'), t('report.from'), t('admin.manage')]}
      isLoaded={data !== null}
      isEmpty={data?.items.length === 0}
      error={error}
      onRetry={reload}
    >
      {data?.items.map((report) => (
        <TableRow key={report.id}>
          <TitleCell to={pathOf[report.kind](report.targetId)}>{d(report.targetTitle ?? '–')}</TitleCell>
          <TableCell>{t(`reportKind.${report.kind}`)}</TableCell>
          <TableCell className="min-w-56 whitespace-pre-wrap wrap-anywhere">{report.reason}</TableCell>
          <TableCell>
            {report.reporter.displayName} · {formatRelative(report.createdAt)}
          </TableCell>
          <TableCell>
            <Manage report={report} onChanged={refresh} />
          </TableCell>
        </TableRow>
      ))}
    </AdminTable>
  )
}

// Requests and actions have their own page with a "close" button. Offers and ideas are closed here.
function Manage({ report, onChanged }: { report: Report; onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const resolve = useMutation(
    api.admin.resolveReport,
    () => {
      toast.success(<Trans k="report.resolved" />)
      return onChanged()
    },
    onChanged,
  )
  if (report.status === 'resolved') return <span className="text-muted-foreground">{t('report.done')}</span>
  return (
    <div className="flex gap-2">
      <SubmitButton type="button" pending={resolve.pending} onClick={() => void resolve.run(report.id)}>
        {t('report.resolve')}
      </SubmitButton>
      {(report.kind === 'skill' || report.kind === 'idea') && (
        <CloseButton kind={report.kind} id={report.targetId} label={t('posts.takeDown')} onChanged={onChanged} />
      )}
    </div>
  )
}

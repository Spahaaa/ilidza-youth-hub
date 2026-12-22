import { useState } from 'react'
import { FilterSelect } from '@/components/common/FilterSelect'
import { StatusBadge } from '@/components/common/StatusBadge'
import { TableCell, TableRow } from '@/components/ui/table'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { HELP_STATUSES, categoryLabel, statusLabel } from '@/lib/labels'
import type { HelpStatus } from '@/types'
import { AdminTable, TitleCell } from './AdminTable'
import { CloseButton } from './ModerationButtons'

const CAN_CLOSE: HelpStatus[] = ['pending', 'open', 'matched'] // the others are final (A8.1)

export function RequestsTable({ onChanged }: { onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatShortDate } = useFormat()
  const [status, setStatus] = useState<HelpStatus | 'all'>('all')
  const { data, error, reload } = useFetch(
    () => api.help.list({ scope: 'all', status: status === 'all' ? undefined : status }),
    [status],
  )

  async function refresh() {
    await Promise.all([reload(), onChanged()])
  }

  return (
    <div className="space-y-5">
      <div className="max-w-60">
        <FilterSelect
          id="status"
          label={t('admin.status')}
          value={status}
          onChange={(value) => setStatus(value as HelpStatus | 'all')}
          options={[
            { value: 'all', text: t('admin.allStatuses') },
            ...HELP_STATUSES.map((option) => ({
              value: option,
              text: t(statusLabel({ kind: 'help', status: option })),
            })),
          ]}
        />
      </div>
      <AdminTable
        caption={t('admin.requests')}
        columns={[
          t('admin.title'),
          t('admin.requester'),
          t('admin.category'),
          t('admin.status'),
          t('admin.offers'),
          t('admin.created'),
          t('admin.manage'),
        ]}
        isLoaded={data !== null}
        isEmpty={data?.items.length === 0}
        error={error}
        onRetry={reload}
      >
        {data?.items.map((request) => (
          <TableRow key={request.id}>
            <TitleCell to={`/help/${request.id}`}>{d(request.title)}</TitleCell>
            <TableCell className="max-w-48 whitespace-normal wrap-anywhere">{request.requester?.displayName}</TableCell>
            <TableCell>{t(categoryLabel(request.category))}</TableCell>
            <TableCell>
              <StatusBadge kind="help" status={request.status} />
            </TableCell>
            <TableCell className="tabular-nums">{request.offerCount}</TableCell>
            <TableCell>{formatShortDate(request.createdAt)}</TableCell>
            <TableCell>
              {CAN_CLOSE.includes(request.status) && (
                <CloseButton
                  kind="request"
                  id={request.id}
                  about={d(request.title)}
                  label={t('common.close')}
                  onChanged={refresh}
                />
              )}
            </TableCell>
          </TableRow>
        ))}
      </AdminTable>
    </div>
  )
}

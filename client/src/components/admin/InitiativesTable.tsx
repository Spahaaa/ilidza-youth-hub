import { useState } from 'react'
import { FilterSelect } from '@/components/common/FilterSelect'
import { StatusBadge } from '@/components/common/StatusBadge'
import { TableCell, TableRow } from '@/components/ui/table'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { INITIATIVE_STATUSES, statusLabel } from '@/lib/labels'
import type { InitiativeStatus } from '@/types'
import { AdminTable, TitleCell } from './AdminTable'
import { CloseButton } from './ModerationButtons'

const CAN_CLOSE: InitiativeStatus[] = ['pending', 'approved'] // the others are final (A8.3)

export function InitiativesTable({ onChanged }: { onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatDateTime, formatShortDate } = useFormat()
  const [status, setStatus] = useState<InitiativeStatus | 'all'>('all')
  const { data, error, reload } = useFetch(
    () => api.initiatives.list({ scope: 'all', status: status === 'all' ? undefined : status }),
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
          onChange={(value) => setStatus(value as InitiativeStatus | 'all')}
          options={[
            { value: 'all', text: t('admin.allStatuses') },
            ...INITIATIVE_STATUSES.map((option) => ({
              value: option,
              text: t(statusLabel({ kind: 'initiative', status: option })),
            })),
          ]}
        />
      </div>
      <AdminTable
        caption={t('admin.initiatives')}
        columns={[
          t('admin.title'),
          t('admin.organizer'),
          t('admin.date'),
          t('admin.status'),
          t('admin.signedUp'),
          t('admin.created'),
          t('admin.manage'),
        ]}
        isLoaded={data !== null}
        isEmpty={data?.items.length === 0}
        error={error}
        onRetry={reload}
      >
        {data?.items.map((initiative) => (
          <TableRow key={initiative.id}>
            <TitleCell to={`/actions/${initiative.id}`}>{d(initiative.title)}</TitleCell>
            <TableCell className="max-w-48 whitespace-normal wrap-anywhere">{initiative.creator.displayName}</TableCell>
            <TableCell>{formatDateTime(initiative.eventDate)}</TableCell>
            <TableCell>
              <StatusBadge kind="initiative" status={initiative.status} />
            </TableCell>
            <TableCell className="tabular-nums">
              {initiative.participantCount}
              {initiative.capacity !== null && ` / ${initiative.capacity}`}
            </TableCell>
            <TableCell>{formatShortDate(initiative.createdAt)}</TableCell>
            <TableCell>
              {CAN_CLOSE.includes(initiative.status) && (
                <CloseButton
                  kind="initiative"
                  id={initiative.id}
                  about={d(initiative.title)}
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

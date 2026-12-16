import { Badge } from '@/components/ui/badge'
import { TableCell, TableRow } from '@/components/ui/table'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { AdminTable } from './AdminTable'

// Read only. The one place where full names and emails of other people are shown.
export function UsersTable() {
  const { t } = useI18n()
  const { formatShortDate } = useFormat()
  const { data, error, reload } = useFetch(() => api.admin.users(), [])
  return (
    <AdminTable
      caption={t('admin.users')}
      columns={[
        t('admin.name'),
        t('admin.email'),
        t('admin.role'),
        t('admin.requests'),
        t('admin.offers'),
        t('admin.initiatives'),
        t('admin.joined'),
      ]}
      isLoaded={data !== null}
      isEmpty={data?.items.length === 0}
      error={error}
      onRetry={reload}
    >
      {data?.items.map((user) => (
        <TableRow key={user.id}>
          <TableCell className="min-w-40 font-semibold whitespace-normal wrap-anywhere">{user.name}</TableCell>
          <TableCell className="min-w-44 whitespace-normal wrap-anywhere">{user.email}</TableCell>
          <TableCell>
            {user.role === 'admin' ? (
              <Badge className="h-6 bg-deep px-2.5 text-white">{t('admin.roleAdmin')}</Badge>
            ) : (
              t('admin.roleUser')
            )}
          </TableCell>
          <TableCell className="tabular-nums">{user.requestCount}</TableCell>
          <TableCell className="tabular-nums">{user.offerCount}</TableCell>
          <TableCell className="tabular-nums">{user.initiativeCount}</TableCell>
          <TableCell>{formatShortDate(user.createdAt)}</TableCell>
        </TableRow>
      ))}
    </AdminTable>
  )
}

import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ErrorState } from '@/components/common/ErrorState'
import { LoadingState } from '@/components/common/LoadingState'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useI18n } from '@/i18n'

interface AdminTableProps {
  caption: string // for screen readers
  columns: string[]
  isLoaded: boolean
  isEmpty: boolean
  error: unknown
  onRetry: () => void
  children: ReactNode // the rows
}

// The frame of every table in the admin panel. On small screens it scrolls sideways inside its box.
export function AdminTable({ caption, columns, isLoaded, isEmpty, error, onRetry, children }: AdminTableProps) {
  const { t } = useI18n()
  if (error) return <ErrorState error={error} onRetry={onRetry} />
  if (!isLoaded) return <LoadingState variant="detail" />
  if (isEmpty) {
    return (
      <p className="rounded-2xl border border-dashed border-input/60 p-6 text-center text-base text-muted-foreground">
        {t('admin.tableEmpty')}
      </p>
    )
  }
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <Table>
        <caption className="sr-only">{caption}</caption>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column} className="px-3 first:pl-5">
                {column}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className="[&_td]:px-3 [&_td]:py-3 [&_td:first-child]:pl-5">{children}</TableBody>
      </Table>
    </div>
  )
}

// The first cell of a row: the title, which leads to the page of the request or action
export function TitleCell({ to, children }: { to: string; children: string }) {
  return (
    <TableCell className="max-w-80 min-w-52 whitespace-normal">
      <Link to={to} className="inline-flex min-h-10 items-center font-semibold wrap-anywhere underline-offset-4 hover:underline">
        {children}
      </Link>
    </TableCell>
  )
}

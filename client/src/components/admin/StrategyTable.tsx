import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { SampleBadge } from '@/components/common/SampleBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { SubmitButton } from '@/components/common/SubmitButton'
import { MeasureForm } from '@/components/strategy/MeasureForm'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { TableCell, TableRow } from '@/components/ui/table'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { areaLabel } from '@/lib/labels'
import { measureText } from '@/lib/measureText'
import type { StrategyMeasure } from '@/types'
import { AdminTable } from './AdminTable'

export function StrategyTable({ onChanged }: { onChanged: () => Promise<void> }) {
  const { lang, t } = useI18n()
  const { formatShortDate } = useFormat()
  const { data, error, reload } = useFetch(() => api.strategy.list(), [])

  async function refresh() {
    await Promise.all([reload(), onChanged()])
  }

  return (
    <div className="space-y-5">
      <MeasureDialog
        onChanged={refresh}
        trigger={
          <Button>
            <Plus aria-hidden />
            {t('measure.new')}
          </Button>
        }
      />
      <AdminTable
        caption={t('admin.strategy')}
        columns={[
          t('measure.code'),
          t('measure.title'),
          t('strategy.area'),
          t('admin.status'),
          t('measure.verifiedAt'),
          t('admin.manage'),
        ]}
        isLoaded={data !== null}
        isEmpty={data?.items.length === 0}
        error={error}
        onRetry={reload}
      >
        {data?.items.map((measure) => (
          <TableRow key={measure.id}>
            <TableCell className="font-mono font-semibold">{measure.code}</TableCell>
            <TableCell className="min-w-64 whitespace-normal wrap-anywhere">
              <span lang={measureText(measure, measure.title, lang).lang} className="mr-2">
                {measureText(measure, measure.title, lang).text}
              </span>
              {measure.isSample && <SampleBadge />}
            </TableCell>
            <TableCell className="min-w-36 whitespace-normal">{t(areaLabel(measure.area))}</TableCell>
            <TableCell>
              <StatusBadge kind="strategy" status={measure.status} />
            </TableCell>
            <TableCell>{measure.verifiedAt ? formatShortDate(measure.verifiedAt) : '–'}</TableCell>
            <TableCell>
              <div className="flex gap-2">
                <MeasureDialog
                  measure={measure}
                  onChanged={refresh}
                  trigger={
                    <Button variant="outline" size="icon" aria-label={`${t('help.edit')}: ${measure.code}`}>
                      <Pencil aria-hidden />
                    </Button>
                  }
                />
                <DeleteButton measure={measure} onChanged={refresh} />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </AdminTable>
    </div>
  )
}

interface MeasureDialogProps {
  measure?: StrategyMeasure // missing: a new one
  trigger: ReactNode
  onChanged: () => Promise<void>
}

function MeasureDialog({ measure, trigger, onChanged }: MeasureDialogProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="pr-10 text-2xl font-bold">
            {measure ? t('measure.editTitle', { code: measure.code }) : t('measure.new')}
          </DialogTitle>
        </DialogHeader>
        <MeasureForm
          initial={measure}
          save={(input) => (measure ? api.admin.updateMeasure(measure.id, input) : api.admin.createMeasure(input))}
          onSaved={() => {
            toast.success(<Trans k={measure ? 'help.saved' : 'measure.created'} />)
            setOpen(false)
            return onChanged()
          }}
          onOutdated={onChanged}
        />
      </DialogContent>
    </Dialog>
  )
}

function DeleteButton({ measure, onChanged }: { measure: StrategyMeasure; onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const remove = useMutation(
    api.admin.deleteMeasure,
    () => {
      toast.success(<Trans k="measure.deleted" />)
      return onChanged()
    },
    onChanged,
  )
  return (
    <ConfirmDialog
      trigger={
        <SubmitButton
          type="button"
          variant="outline"
          size="icon"
          aria-label={`${t('measure.delete')}: ${measure.code}`}
          pending={remove.pending}
        >
          {!remove.pending && <Trash2 aria-hidden />}
        </SubmitButton>
      }
      title={t('measure.deleteTitle', { code: measure.code })}
      description={t('measure.deleteText')}
      confirmLabel={t('measure.delete')}
      destructive
      onConfirm={() => void remove.run(measure.id)}
    />
  )
}

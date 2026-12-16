import { useState } from 'react'
import { toast } from 'sonner'
import { NoteDialog } from '@/components/admin/NoteDialog'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import type { HelpRequestDetail } from '@/types'
import { CompleteDialog } from './CompleteDialog'
import { RequestForm } from './RequestForm'

interface ActionsProps {
  request: HelpRequestDetail
  onChanged: () => Promise<void> // reloads the request
}

// What the person who asked can do: complete, edit, cancel
export function OwnerActions({ request, onChanged }: ActionsProps) {
  const { t } = useI18n()
  const { viewer } = request
  const cancel = useMutation(
    api.help.cancel,
    () => {
      toast.success(<Trans k="help.cancelled" />)
      return onChanged()
    },
    onChanged,
  )

  return (
    <section className="grid gap-3 rounded-2xl border bg-card p-5 shadow-sm">
      <h2 className="text-lg">{t('help.ownerTitle')}</h2>
      {viewer.canComplete && <CompleteDialog requestId={request.id} onChanged={onChanged} />}
      {viewer.canEdit && <EditDialog request={request} onChanged={onChanged} />}
      {viewer.canCancel && (
        <ConfirmDialog
          trigger={
            <SubmitButton type="button" variant="outline" pending={cancel.pending}>
              {t('help.cancel')}
            </SubmitButton>
          }
          title={t('help.cancelTitle')}
          description={t('help.cancelText')}
          confirmLabel={t('help.cancel')}
          destructive
          onConfirm={() => void cancel.run(request.id)}
        />
      )}
    </section>
  )
}

function EditDialog({ request, onChanged }: ActionsProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>{t('help.edit')}</Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">{t('help.editTitle')}</DialogTitle>
        </DialogHeader>
        <RequestForm
          initial={request}
          submitLabel={t('help.save')}
          save={(input) => api.help.update(request.id, input)}
          onSaved={() => {
            toast.success(<Trans k="help.saved" />)
            setOpen(false)
            return onChanged()
          }}
          onOutdated={onChanged}
        />
      </DialogContent>
    </Dialog>
  )
}

// Moderation right on the page of the request
export function AdminActions({ request, onChanged }: ActionsProps) {
  const { t } = useI18n()
  const { id, status, viewer } = request
  const isPending = status === 'pending'
  const approve = useMutation(
    api.admin.approveHelp,
    () => {
      toast.success(<Trans k="admin.approved" />)
      return onChanged()
    },
    onChanged,
  )

  return (
    <section className="grid gap-3 rounded-2xl bg-deep p-5 text-white shadow-sm **:data-[variant=outline]:text-foreground">
      <h2 className="text-lg">{t('admin.boxTitle')}</h2>
      {isPending && (
        <>
          <SubmitButton
            type="button"
            className="bg-accent text-accent-foreground hover:bg-white"
            pending={approve.pending}
            onClick={() => void approve.run(id)}
          >
            {t('admin.approve')}
          </SubmitButton>
          <NoteDialog
            label={t('admin.reject')}
            title={t('admin.rejectTitle')}
            hint={t('admin.noteHint')}
            action={(note) => api.admin.rejectHelp(id, note)}
            onDone={() => {
              toast.success(<Trans k="admin.rejected" />)
              return onChanged()
            }}
            onOutdated={onChanged}
          />
        </>
      )}
      {viewer.canComplete && !viewer.isOwner && <CompleteDialog requestId={id} onChanged={onChanged} />}
      <NoteDialog
        label={t('admin.close')}
        title={t('admin.closeTitle')}
        hint={t('admin.noteHint')}
        action={(note) => api.admin.closeHelp(id, note)}
        onDone={() => {
          toast.success(<Trans k="admin.closed" />)
          return onChanged()
        }}
        onOutdated={onChanged}
      />
    </section>
  )
}

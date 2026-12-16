import { CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { NoteDialog } from '@/components/admin/NoteDialog'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useAuth } from '@/context/AuthContext'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { loginPath } from '@/lib/loginPath'
import type { InitiativeDetail } from '@/types'
import { AttendanceDialog } from './AttendanceDialog'
import { InitiativeForm } from './InitiativeForm'

interface ActionsProps {
  initiative: InitiativeDetail
  onChanged: () => Promise<void> // reloads the initiative
}

// Sign up or leave. Show it only for upcoming actions, and not to the organizer.
export function TakePart({ initiative, onChanged }: ActionsProps) {
  const { t } = useI18n()
  const { user, loading } = useAuth()
  const { id, viewer, capacity, participantCount } = initiative
  const isFull = capacity !== null && participantCount >= capacity

  const join = useMutation(
    api.initiatives.join,
    () => {
      toast.success(<Trans k="actions.joined" />)
      return onChanged()
    },
    onChanged,
  )
  const leave = useMutation(
    api.initiatives.leave,
    () => {
      toast.success(<Trans k="actions.left" />)
      return onChanged()
    },
    onChanged,
  )

  return (
    <section className="grid gap-4 rounded-2xl border-2 border-primary bg-card p-5 shadow-sm">
      {viewer.isJoined ? (
        <h2 className="flex items-center gap-2 text-2xl">
          <CircleCheck aria-hidden className="size-6 shrink-0 text-primary" />
          {t('actions.youAreIn')}
        </h2>
      ) : (
        <h2 className="text-2xl">{t('actions.takePart')}</h2>
      )}
      {viewer.canLeave && (
        <ConfirmDialog
          trigger={
            <SubmitButton type="button" variant="outline" pending={leave.pending}>
              {t('actions.leave')}
            </SubmitButton>
          }
          title={t('actions.leaveTitle')}
          description={t('actions.leaveText')}
          confirmLabel={t('actions.leave')}
          destructive
          onConfirm={() => void leave.run(id)}
        />
      )}
      {viewer.canJoin && (
        <SubmitButton type="button" size="lg" pending={join.pending} onClick={() => void join.run(id)}>
          {t('actions.join')}
        </SubmitButton>
      )}
      {!viewer.isJoined && isFull && <p className="text-muted-foreground">{t('actions.full')}</p>}
      {!loading && !user && !isFull && (
        <Button asChild size="lg" className="h-auto min-h-12 py-2 text-center whitespace-normal">
          <Link to={loginPath(`/actions/${id}`)}>{t('actions.loginToJoin')}</Link>
        </Button>
      )}
    </section>
  )
}

// What the organizer can do: complete, edit, cancel
export function OrganizerActions({ initiative, onChanged }: ActionsProps) {
  const { t } = useI18n()
  const { viewer } = initiative
  const cancel = useMutation(
    api.initiatives.cancel,
    () => {
      toast.success(<Trans k="actions.cancelled" />)
      return onChanged()
    },
    onChanged,
  )

  return (
    <section className="grid gap-3 rounded-2xl border bg-card p-5 shadow-sm">
      <h2 className="text-lg">{t('actions.ownerTitle')}</h2>
      {viewer.canComplete && <AttendanceDialog initiative={initiative} onChanged={onChanged} />}
      {viewer.canEdit && <EditDialog initiative={initiative} onChanged={onChanged} />}
      {viewer.canCancel && (
        <ConfirmDialog
          trigger={
            <SubmitButton type="button" variant="outline" pending={cancel.pending}>
              {t('actions.cancel')}
            </SubmitButton>
          }
          title={t('actions.cancelTitle')}
          description={t('actions.cancelText')}
          confirmLabel={t('actions.cancel')}
          destructive
          onConfirm={() => void cancel.run(initiative.id)}
        />
      )}
    </section>
  )
}

function EditDialog({ initiative, onChanged }: ActionsProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>{t('help.edit')}</Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">{t('actions.editTitle')}</DialogTitle>
        </DialogHeader>
        <InitiativeForm
          initial={initiative}
          submitLabel={t('help.save')}
          save={(input) => api.initiatives.update(initiative.id, input)}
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

// Moderation right on the page of the action
export function AdminActions({ initiative, onChanged }: ActionsProps) {
  const { t } = useI18n()
  const { id, status, viewer } = initiative
  const approve = useMutation(
    api.admin.approveInitiative,
    () => {
      toast.success(<Trans k="actions.approved" />)
      return onChanged()
    },
    onChanged,
  )

  return (
    <section className="grid gap-3 rounded-2xl bg-deep p-5 text-white shadow-sm **:data-[variant=outline]:text-foreground">
      <h2 className="text-lg">{t('admin.boxTitle')}</h2>
      {status === 'pending' && (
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
            title={t('actions.rejectTitle')}
            hint={t('actions.noteHint')}
            action={(note) => api.admin.rejectInitiative(id, note)}
            onDone={() => {
              toast.success(<Trans k="actions.rejected" />)
              return onChanged()
            }}
            onOutdated={onChanged}
          />
        </>
      )}
      {viewer.canComplete && !viewer.isCreator && (
        <AttendanceDialog initiative={initiative} onChanged={onChanged} />
      )}
      <NoteDialog
        label={t('actions.close')}
        title={t('actions.closeTitle')}
        hint={t('actions.noteHint')}
        action={(note) => api.admin.closeInitiative(id, note)}
        onDone={() => {
          toast.success(<Trans k="actions.closed" />)
          return onChanged()
        }}
        onOutdated={onChanged}
      />
    </section>
  )
}

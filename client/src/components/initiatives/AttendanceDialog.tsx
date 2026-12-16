import { useState } from 'react'
import { toast } from 'sonner'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { ApiError, api } from '@/lib/api'
import type { InitiativeDetail } from '@/types'

interface AttendanceDialogProps {
  initiative: InitiativeDetail
  onChanged: () => Promise<void>
}

// The organizer (or an admin) confirms that the action took place and who came.
export function AttendanceDialog({ initiative, onChanged }: AttendanceDialogProps) {
  const { t } = useI18n()
  const { id, participants } = initiative
  const [open, setOpen] = useState(false)
  const [absent, setAbsent] = useState<number[]>([]) // ids of the unticked people. Everybody else came.

  const complete = useMutation(
    async () => {
      const attendance = participants.map(({ user }) => ({ userId: user.id, attended: !absent.includes(user.id) }))
      try {
        return await api.initiatives.complete(id, attendance)
      } catch (error) {
        // Somebody on our list has left in the meantime: get the new list.
        if (error instanceof ApiError && error.fields.attendance) await onChanged()
        throw error
      }
    },
    () => {
      toast.success(<Trans k="actions.completedToast" />)
      setOpen(false)
      return onChanged()
    },
    onChanged,
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" disabled={complete.pending}>
          {t('help.complete')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          className="grid min-w-0 gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            void complete.run()
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">{t('actions.completeTitle')}</DialogTitle>
            <DialogDescription>
              {t(participants.length > 0 ? 'actions.completeText' : 'actions.completeEmpty')}
            </DialogDescription>
          </DialogHeader>
          {participants.length > 0 && (
            <ul className="-mx-2 max-h-[45svh] overflow-y-auto">
              {participants.map(({ user }) => (
                <li key={user.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-base hover:bg-muted">
                    <Checkbox
                      className="size-5"
                      checked={!absent.includes(user.id)}
                      onCheckedChange={(came) =>
                        setAbsent(came ? absent.filter((userId) => userId !== user.id) : [...absent, user.id])
                      }
                    />
                    <span className="min-w-0 wrap-anywhere">{user.displayName}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {complete.fields.attendance && (
            <p role="alert" className="font-medium text-destructive">
              {t('actions.listChanged')}
            </p>
          )}
          <DialogFooter>
            <SubmitButton pending={complete.pending}>{t('help.complete')}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

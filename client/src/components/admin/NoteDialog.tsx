import { useState } from 'react'
import { FormField } from '@/components/common/FormField'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { useMutation } from '@/hooks/useMutation'
import { useI18n } from '@/i18n'

interface NoteDialogProps {
  label: string // on the button that opens the dialog and on the one that confirms
  title: string
  about?: string // what it is about, if that isn't clear from the page
  hint: string // who will read the note
  action: (note: string) => Promise<unknown>
  onDone: () => unknown // may return the reload, see useMutation
  onOutdated?: () => unknown
}

// An admin decision that needs an explanation, such as rejecting or closing something.
export function NoteDialog({ label, title, about, hint, action, onDone, onOutdated }: NoteDialogProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const submit = useMutation(
    action,
    () => {
      setOpen(false)
      setNote('')
      return onDone()
    },
    onOutdated,
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" aria-label={about && `${label}: ${about}`} disabled={submit.pending}>
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          className="grid gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            void submit.run(note)
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">{title}</DialogTitle>
            {about && <p className="text-base font-semibold wrap-anywhere">{about}</p>}
            <DialogDescription>{t('admin.final')}</DialogDescription>
          </DialogHeader>
          <FormField name="note" label={t('admin.note')} hint={hint} error={submit.fields.note}>
            {(control) => (
              <Textarea
                {...control}
                className="max-h-60"
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            )}
          </FormField>
          <DialogFooter>
            <SubmitButton variant="destructive" pending={submit.pending}>
              {label}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

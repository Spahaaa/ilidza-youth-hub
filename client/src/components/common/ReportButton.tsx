import { Flag } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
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
import { useAuth } from '@/context/AuthContext'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import type { ReportKind } from '@/types'

// Tells an administrator that something isn't okay. Only for people who are logged in.
export function ReportButton({ kind, id, about }: { kind: ReportKind; id: number; about?: string }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const send = useMutation(api.reports.create, () => {
    toast.success(<Trans k="report.sent" />)
    setOpen(false)
    setReason('')
  })
  if (!user) return null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="text-muted-foreground" aria-label={about && `${t('report.button')}: ${about}`}>
          <Flag aria-hidden />
          {t('report.button')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          className="grid gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            void send.run(kind, id, reason)
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">{t('report.title')}</DialogTitle>
            <DialogDescription>{t('report.text')}</DialogDescription>
          </DialogHeader>
          <FormField name="reason" label={t('report.reason')} error={send.fields.reason}>
            {(control) => (
              <Textarea
                {...control}
                className="max-h-60"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            )}
          </FormField>
          <DialogFooter>
            <SubmitButton pending={send.pending}>{t('report.submit')}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

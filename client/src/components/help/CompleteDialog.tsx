import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormField } from '@/components/common/FormField'
import { SubmitButton } from '@/components/common/SubmitButton'
import { TextField } from '@/components/common/TextFields'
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
import { Input } from '@/components/ui/input'
import { useFormat } from '@/hooks/useFormat'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'

const STEP = 0.5
const MIN = 0.5
const MAX = 100

// The owner (or an admin) confirms that the help happened and how long it took.
interface CompleteDialogProps {
  requestId: number
  canThank?: boolean // only the owner can say thank you, not an admin for them
  onChanged: () => Promise<void>
}

export function CompleteDialog({ requestId, canThank = false, onChanged }: CompleteDialogProps) {
  const { t } = useI18n()
  const { formatNumber } = useFormat()
  const [open, setOpen] = useState(false)
  // Text and not a number: an <input type="number"> in an English browser turns "1,5" into 15.
  const [text, setText] = useState('1')
  const [thankYou, setThankYou] = useState('')
  const hours = Number(text.replace(',', '.'))

  const complete = useMutation(
    api.help.complete,
    () => {
      toast.success(<Trans k="help.completed" />)
      setOpen(false)
      return onChanged()
    },
    onChanged,
  )

  function change(difference: number) {
    const next = Math.min(MAX, Math.max(MIN, (hours || 0) + difference))
    setText(formatNumber(next))
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full" disabled={complete.pending}>
          {t('help.complete')}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <form
          noValidate
          className="grid gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            // Something like "two" goes to the server as it is, so it answers "not valid".
            void complete.run(requestId, Number.isFinite(hours) ? hours : text, canThank ? thankYou : undefined)
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">{t('help.completeTitle')}</DialogTitle>
            <DialogDescription>{t('help.completeText')}</DialogDescription>
          </DialogHeader>
          <FormField name="hours" label={t('help.hours')} hint={t('help.hoursHint')} error={complete.fields.hours}>
            {(control) => (
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-lg"
                  aria-label={t('help.hoursLess')}
                  disabled={hours <= MIN}
                  onClick={() => change(-STEP)}
                >
                  <Minus aria-hidden />
                </Button>
                <Input
                  {...control}
                  inputMode="decimal"
                  autoComplete="off"
                  className="h-16 w-28 text-center font-heading text-4xl font-bold tabular-nums md:text-4xl"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon-lg"
                  aria-label={t('help.hoursMore')}
                  disabled={hours >= MAX}
                  onClick={() => change(STEP)}
                >
                  <Plus aria-hidden />
                </Button>
              </div>
            )}
          </FormField>
          {canThank && (
            <TextField
              name="thankYou"
              type="area"
              label={t('help.thankYou')}
              hint={t('help.thankYouHint')}
              value={thankYou}
              onChange={setThankYou}
              errors={complete.fields}
            />
          )}
          <DialogFooter>
            <SubmitButton pending={complete.pending}>{t('help.complete')}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

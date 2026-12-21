import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { FormField } from '@/components/common/FormField'
import { StatusBadge } from '@/components/common/StatusBadge'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Textarea } from '@/components/ui/textarea'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import type { Offer } from '@/types'

// "I want to help", with an optional message
export function OfferForm({ requestId, onChanged }: { requestId: number; onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const [message, setMessage] = useState('')
  const offer = useMutation(
    api.help.offer,
    () => {
      toast.success(<Trans k="offers.sent" />)
      setMessage('')
      return onChanged()
    },
    onChanged,
  )

  return (
    <form
      noValidate
      className="space-y-5 rounded-2xl border-2 border-primary bg-card p-5 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault()
        void offer.run(requestId, message)
      }}
    >
      <h2 className="text-2xl">{t('offers.formTitle')}</h2>
      <FormField
        name="message"
        label={t('offers.message')}
        hint={t('offers.messageHint')}
        error={offer.fields.message}
      >
        {(control) => (
          <Textarea
            {...control}
            className="max-h-60"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        )}
      </FormField>
      <SubmitButton size="lg" className="w-full" pending={offer.pending}>
        {t('offers.submit')}
      </SubmitButton>
    </form>
  )
}

// The volunteer's own offer and what became of it
export function MyOffer({ offer, onChanged }: { offer: Offer; onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const d = useDemoText()
  const withdraw = useMutation(
    api.offers.withdraw,
    () => {
      toast.success(<Trans k="offers.withdrawn" />)
      return onChanged()
    },
    onChanged,
  )

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg">{t('offers.mine')}</h2>
        <StatusBadge kind="offer" status={offer.status} />
      </div>
      <p className="max-h-60 overflow-y-auto whitespace-pre-wrap wrap-anywhere text-muted-foreground">
        {d(offer.message) || t('offers.noMessage')}
      </p>
      {(offer.status === 'pending' || offer.status === 'chosen') && (
        <ConfirmDialog
          trigger={
            <SubmitButton type="button" variant="outline" className="w-full" pending={withdraw.pending}>
              {t('offers.withdraw')}
            </SubmitButton>
          }
          title={t('offers.withdrawTitle')}
          description={t('offers.withdrawText')}
          confirmLabel={t('offers.withdraw')}
          destructive
          onConfirm={() => void withdraw.run(offer.id)}
        />
      )}
    </section>
  )
}

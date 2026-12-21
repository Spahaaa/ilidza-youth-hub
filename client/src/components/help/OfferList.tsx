import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { StatusBadge } from '@/components/common/StatusBadge'
import { SubmitButton } from '@/components/common/SubmitButton'
import { useFormat } from '@/hooks/useFormat'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import type { HelpRequestDetail, Offer } from '@/types'

// All offers on a request. The owner chooses, and an admin confirms the match (MatchDecision).
export function OfferList({ request, onChanged }: { request: HelpRequestDetail; onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const { awaitsMatch } = request
  const canDecide = request.viewer.isOwner && request.status === 'open'
  return (
    <section>
      <h2 className="text-2xl">{t('offers.title')}</h2>
      {request.offers.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-input/60 p-6 text-muted-foreground">
          {t('offers.empty')}
        </p>
      ) : (
        <ul className={request.offers.length > 1 ? 'mt-4 grid gap-4 md:grid-cols-2' : 'mt-4'}>
          {request.offers.map((offer) => (
            <OfferItem
              key={offer.id}
              offer={offer}
              // One volunteer at a time: to choose somebody else, decline the chosen one first.
              canAccept={canDecide && offer.status === 'pending' && !awaitsMatch}
              canDecline={canDecide && (offer.status === 'pending' || offer.status === 'chosen')}
              onChanged={onChanged}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

interface OfferItemProps {
  offer: Offer
  canAccept: boolean
  canDecline: boolean
  onChanged: () => Promise<void>
}

function OfferItem({ offer, canAccept, canDecline, onChanged }: OfferItemProps) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatRelative } = useFormat()
  const name = offer.volunteer.displayName

  const accept = useMutation(
    api.offers.accept,
    () => {
      toast.success(<Trans k="offers.accepted" />)
      return onChanged()
    },
    onChanged,
  )
  const decline = useMutation(
    api.offers.decline,
    () => {
      toast.success(<Trans k="offers.declined" />)
      return onChanged()
    },
    onChanged,
  )

  return (
    <li className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 wrap-anywhere">
          <span className="font-semibold">{name}</span>
          {/* The last change, because an offer can be withdrawn and then sent again */}
          <span className="text-sm text-muted-foreground"> · {formatRelative(offer.updatedAt)}</span>
        </p>
        <StatusBadge kind="offer" status={offer.status} />
      </div>
      <p
        className={
          offer.message ? 'mt-3 whitespace-pre-wrap wrap-anywhere' : 'mt-3 text-muted-foreground'
        }
      >
        {d(offer.message) || t('offers.noMessage')}
      </p>
      {(canAccept || canDecline) && (
        <div className="mt-5 flex flex-wrap gap-3">
          {canAccept && (
            <ConfirmDialog
              trigger={
                <SubmitButton type="button" pending={accept.pending} disabled={decline.pending}>
                  {t('offers.accept')}
                </SubmitButton>
              }
              title={t('offers.acceptTitle', { name })}
              description={t('offers.acceptText')}
              confirmLabel={t('offers.accept')}
              onConfirm={() => void accept.run(offer.id)}
            />
          )}
          {canDecline && (
            <ConfirmDialog
              trigger={
                <SubmitButton
                  type="button"
                  variant="outline"
                  pending={decline.pending}
                  disabled={accept.pending}
                >
                  {t('offers.decline')}
                </SubmitButton>
              }
              title={t('offers.declineTitle', { name })}
              description={t('offers.declineText')}
              confirmLabel={t('offers.decline')}
              destructive
              onConfirm={() => void decline.run(offer.id)}
            />
          )}
        </div>
      )}
    </li>
  )
}

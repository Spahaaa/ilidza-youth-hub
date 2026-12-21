import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { SubmitButton } from '@/components/common/SubmitButton'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'

interface MatchButtonsProps {
  offerId: number
  about?: string // the title of the request, if the buttons aren't on its page
  onChanged: () => Promise<void>
  className?: string // of the confirm button
}

// The last step of a match: the student has chosen a volunteer, and an admin confirms or refuses.
export function MatchButtons({ offerId, about, onChanged, className }: MatchButtonsProps) {
  const { t } = useI18n()
  const approve = useMutation(
    api.admin.approveMatch,
    () => {
      toast.success(<Trans k="admin.matchApproved" />)
      return onChanged()
    },
    onChanged,
  )
  const reject = useMutation(
    api.admin.rejectMatch,
    () => {
      toast.success(<Trans k="admin.matchRejected" />)
      return onChanged()
    },
    onChanged,
  )
  const label = (text: string) => about && `${text}: ${about}`

  return (
    <>
      <SubmitButton
        type="button"
        className={className}
        aria-label={label(t('admin.approveMatch'))}
        pending={approve.pending}
        disabled={reject.pending}
        onClick={() => void approve.run(offerId)}
      >
        {t('admin.approveMatch')}
      </SubmitButton>
      <ConfirmDialog
        trigger={
          <SubmitButton
            type="button"
            variant="outline"
            aria-label={label(t('admin.rejectMatch'))}
            pending={reject.pending}
            disabled={approve.pending}
          >
            {t('admin.rejectMatch')}
          </SubmitButton>
        }
        title={t('admin.rejectMatchTitle')}
        description={t('admin.rejectMatchText')}
        confirmLabel={t('admin.rejectMatch')}
        destructive
        onConfirm={() => void reject.run(offerId)}
      />
    </>
  )
}

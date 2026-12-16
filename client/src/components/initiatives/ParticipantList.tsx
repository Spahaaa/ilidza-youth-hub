import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import type { InitiativeDetail, Participant } from '@/types'

// Who signed up. The server sends the names only to the organizer and the admin.
export function ParticipantList({ initiative }: { initiative: InitiativeDetail }) {
  const { t } = useI18n()
  const { formatRelative } = useFormat()
  const { participants, status } = initiative
  return (
    <section>
      <h2 className="text-2xl">{t('actions.participants')}</h2>
      {participants.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-input/60 p-6 text-muted-foreground">
          {t('actions.noParticipants')}
        </p>
      ) : (
        <ul className="mt-4 divide-y rounded-2xl border bg-card px-5 shadow-sm">
          {participants.map((participant) => (
            <li
              key={participant.user.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5"
            >
              <p className="min-w-0 wrap-anywhere">
                <span className="font-semibold">{participant.user.displayName}</span>
                <span className="text-sm text-muted-foreground"> · {formatRelative(participant.joinedAt)}</span>
              </p>
              {status === 'completed' && <Attendance attended={participant.attended} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Attendance({ attended }: Pick<Participant, 'attended'>) {
  const { t } = useI18n()
  if (attended === null) return <p className="text-sm text-muted-foreground">{t('actions.notRecorded')}</p>
  return attended ? (
    <p className="text-sm font-semibold text-primary">{t('actions.attended')}</p>
  ) : (
    <p className="text-sm text-muted-foreground">{t('actions.absent')}</p>
  )
}

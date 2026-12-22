import { CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/common/EmptyState'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { useDemoText } from '@/lib/demoText'
import { categoryLabel } from '@/lib/labels'
import type { ChosenOffer, HelpRequestListItem, Idea, InitiativeListItem, SkillOffer } from '@/types'
import { MatchButtons } from './MatchButtons'
import { ApproveButton, RejectButton } from './ModerationButtons'

interface ModerationQueueProps {
  requests: HelpRequestListItem[]
  initiatives: InitiativeListItem[]
  matches: ChosenOffer[]
  skills: SkillOffer[]
  ideas: Idea[]
  onChanged: () => Promise<void>
}

// Everything that waits for a decision, with the full text, so nobody has to open each page.
export function ModerationQueue({ requests, initiatives, matches, skills, ideas, onChanged }: ModerationQueueProps) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatDateTime } = useFormat()
  if (requests.length + initiatives.length + matches.length + skills.length + ideas.length === 0) {
    return <EmptyState icon={CircleCheck} title={t('admin.queueEmptyTitle')} text={t('admin.queueEmptyText')} />
  }
  return (
    <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-8">
      {matches.length > 0 && (
        <div className="lg:col-span-2">
          <Queue title={t('admin.matches')} isEmpty={false}>
            {matches.map((match) => (
              <MatchItem key={match.id} match={match} onChanged={onChanged} />
            ))}
          </Queue>
        </div>
      )}
      <Queue title={t('admin.requests')} isEmpty={requests.length === 0}>
        {requests.map((request) => (
          <QueueItem
            key={request.id}
            kind="request"
            item={request}
            path={`/help/${request.id}`}
            person={request.requester?.displayName ?? t('help.someone')}
            details={[
              t(categoryLabel(request.category)),
              ...(request.isAnonymous ? [t('help.isAnonymous')] : []),
              ...(request.askedVolunteer ? [t('admin.askedDirectly', { name: request.askedVolunteer })] : []),
            ]}
            onChanged={onChanged}
          />
        ))}
      </Queue>
      <Queue title={t('admin.initiatives')} isEmpty={initiatives.length === 0}>
        {initiatives.map((initiative) => (
          <QueueItem
            key={initiative.id}
            kind="initiative"
            item={initiative}
            path={`/actions/${initiative.id}`}
            person={initiative.creator.displayName}
            details={[
              formatDateTime(initiative.eventDate),
              d(initiative.location),
              initiative.capacity === null
                ? t('actions.noLimit')
                : t('admin.spots', { count: initiative.capacity }),
            ]}
            onChanged={onChanged}
          />
        ))}
      </Queue>
      <Queue title={t('nav.volunteers')} isEmpty={skills.length === 0}>
        {skills.map((skill) => (
          <QueueItem
            key={skill.id}
            kind="skill"
            item={skill}
            path="/volunteers"
            person={skill.user.displayName}
            details={[t(categoryLabel(skill.category)), d(skill.availability)]}
            onChanged={onChanged}
          />
        ))}
      </Queue>
      <Queue title={t('nav.ideas')} isEmpty={ideas.length === 0}>
        {ideas.map((idea) => (
          <QueueItem
            key={idea.id}
            kind="idea"
            item={idea}
            path="/ideas"
            person={idea.user.displayName}
            details={[]}
            onChanged={onChanged}
          />
        ))}
      </Queue>
    </div>
  )
}

function Queue({ title, isEmpty, children }: { title: string; isEmpty: boolean; children: ReactNode }) {
  const { t } = useI18n()
  return (
    <section className="min-w-0">
      <h2 className="text-2xl">{title}</h2>
      {isEmpty ? (
        <p className="mt-4 rounded-2xl border border-dashed border-input/60 p-6 text-muted-foreground">
          {t('admin.nothingWaiting')}
        </p>
      ) : (
        <ul className="mt-4 space-y-4">{children}</ul>
      )}
    </section>
  )
}

// A volunteer whom somebody has chosen: who helps whom, and with what.
function MatchItem({ match, onChanged }: { match: ChosenOffer; onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatRelative } = useFormat()
  const { id, requestId, requestTitle, requester, volunteer, message, updatedAt } = match
  return (
    <li className="rounded-2xl border bg-card p-5 shadow-sm">
      <p className="text-sm wrap-anywhere">
        <span className="font-semibold">
          {t('admin.matchPeople', { requester: requester.displayName, volunteer: volunteer.displayName })}
        </span>
        <span className="text-muted-foreground"> · {formatRelative(updatedAt)}</span>
      </p>
      <h3 className="mt-2 text-xl leading-snug wrap-anywhere">
        <Link to={`/help/${requestId}`} className="underline-offset-4 hover:underline">
          {d(requestTitle)}
        </Link>
      </h3>
      <p className="mt-2 whitespace-pre-wrap wrap-anywhere text-muted-foreground">
        {d(message) || t('offers.noMessage')}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <MatchButtons offerId={id} about={d(requestTitle)} onChanged={onChanged} />
      </div>
    </li>
  )
}

interface QueueItemProps {
  kind: 'request' | 'initiative' | 'skill' | 'idea'
  item: { id: number; title: string; description: string; createdAt: string }
  path: string
  person: string
  details: string[]
  onChanged: () => Promise<void>
}

function QueueItem({ kind, item, path, person, details, onChanged }: QueueItemProps) {
  const d = useDemoText()
  const { formatRelative } = useFormat()
  const { id, title, description, createdAt } = item
  return (
    <li className="rounded-2xl border bg-card p-5 shadow-sm">
      <p className="text-sm wrap-anywhere">
        <span className="font-semibold">{person}</span>
        <span className="text-muted-foreground"> · {formatRelative(createdAt)}</span>
      </p>
      <h3 className="mt-2 text-xl leading-tight wrap-anywhere">
        <Link to={path} className="underline-offset-4 hover:underline">
          {d(title)}
        </Link>
      </h3>
      {details.length > 0 && (
        <p className="mt-1 text-sm font-medium wrap-anywhere text-primary">{details.join(' · ')}</p>
      )}
      <p className="mt-3 whitespace-pre-wrap wrap-anywhere">{d(description)}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <ApproveButton kind={kind} id={id} about={d(title)} onChanged={onChanged} />
        <RejectButton kind={kind} id={id} about={d(title)} onChanged={onChanged} />
      </div>
    </li>
  )
}

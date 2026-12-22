import { LockKeyhole } from 'lucide-react'
import { ErrorState } from '@/components/common/ErrorState'
import { ReportButton } from '@/components/common/ReportButton'
import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'
import { useMessages } from '@/hooks/useMessages'
import type { HelpRequestDetail } from '@/types'
import { MessageList } from './MessageList'
import { MessageForm } from './MessageForm'

// The private chat of a matched request. Give it key={request.id}.
export function ChatBox({ request, onOutdated }: { request: HelpRequestDetail; onOutdated: () => Promise<void> }) {
  const { t } = useI18n()
  const { viewer } = request
  const isLive = request.status === 'matched'
  const { messages, error, loadNew } = useMessages(request.id, isLive)
  const partner = viewer.isOwner ? request.matchedVolunteer : viewer.isMatchedVolunteer ? request.requester : null

  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <header className="border-b p-5">
        <h2 className="text-2xl wrap-anywhere">
          {partner ? t('chat.title', { name: partner.displayName }) : t('chat.adminTitle')}
        </h2>
        <p className="mt-1.5 flex gap-2 text-sm text-muted-foreground">
          <LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t('chat.privacy')}
        </p>
        {partner && (
          <div className="mt-2 -ml-3">
            <ReportButton kind="chat" id={request.id} />
          </div>
        )}
      </header>

      {messages ? (
        <MessageList messages={messages} emptyText={t(viewer.canWriteChat ? 'chat.emptyWrite' : 'chat.empty')} />
      ) : error ? (
        <div className="p-5">
          <ErrorState error={error} onRetry={() => void loadNew()} />
        </div>
      ) : (
        <div role="status" className="h-96 space-y-4 p-5">
          <span className="sr-only">{t('common.loading')}</span>
          <Skeleton className="h-14 w-2/3 rounded-2xl" />
          <Skeleton className="ml-auto h-14 w-1/2 rounded-2xl" />
        </div>
      )}

      {isLive && messages && error !== null && (
        <p role="status" className="border-t bg-accent/10 px-5 py-3 text-sm font-medium">
          {t('chat.offline')}
        </p>
      )}

      <footer className="border-t p-5">
        {viewer.canWriteChat ? (
          <MessageForm requestId={request.id} onSent={loadNew} onOutdated={onOutdated} />
        ) : (
          <p className="text-center font-medium text-muted-foreground">
            {t(isLive ? 'chat.readOnly' : 'chat.closed')}
          </p>
        )}
      </footer>
    </section>
  )
}

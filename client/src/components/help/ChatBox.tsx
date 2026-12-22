import { LockKeyhole, SendHorizontal } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ErrorState } from '@/components/common/ErrorState'
import { FormField } from '@/components/common/FormField'
import { ReportButton } from '@/components/common/ReportButton'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useFormat } from '@/hooks/useFormat'
import { useMutation } from '@/hooks/useMutation'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { cn } from '@/lib/utils'
import type { HelpRequestDetail, Message } from '@/types'

const POLL_EVERY = 5000

// Loads the conversation and, while it is live, asks for new messages every 5 seconds.
function useMessages(requestId: number, isLive: boolean) {
  const [messages, setMessages] = useState<Message[] | null>(null) // null: not loaded yet
  const [error, setError] = useState<unknown>(null)
  const lastId = useRef<number | undefined>(undefined)

  const loadNew = useCallback(async () => {
    try {
      const { items } = await api.help.messages(requestId, lastId.current)
      // Two answers can overlap (a poll and a sent message), so skip what we already have.
      const fresh = items.filter((message) => message.id > (lastId.current ?? 0))
      if (fresh.length > 0) lastId.current = fresh[fresh.length - 1].id
      setMessages((shown) => (shown && fresh.length === 0 ? shown : [...(shown ?? []), ...fresh]))
      setError(null)
    } catch (caught) {
      setError(caught) // the next poll tries again
    }
  }, [requestId])

  useEffect(() => {
    void loadNew() // also once more when the chat closes, to get the last messages
    if (!isLive) return

    function poll() {
      if (document.visibilityState === 'visible') void loadNew()
    }
    const timer = setInterval(poll, POLL_EVERY)
    document.addEventListener('visibilitychange', poll) // don't wait 5 s after coming back
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', poll)
    }
  }, [loadNew, isLive])

  return { messages, error, loadNew }
}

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

function MessageList({ messages, emptyText }: { messages: Message[]; emptyText: string }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatDateTime } = useFormat()
  const list = useRef<HTMLDivElement>(null)
  const isAtEnd = useRef(true)
  const last = messages[messages.length - 1]

  // Scroll to the newest message, unless the user is reading older ones.
  useLayoutEffect(() => {
    const element = list.current
    if (element && (isAtEnd.current || last?.isMine)) element.scrollTop = element.scrollHeight
  }, [last])

  return (
    <div
      ref={list}
      role="log"
      aria-label={t('chat.adminTitle')}
      tabIndex={0}
      onScroll={(event) => {
        const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
        isAtEnd.current = scrollHeight - scrollTop - clientHeight < 40
      }}
      className="h-96 space-y-4 overflow-y-auto overscroll-contain p-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
    >
      {messages.length === 0 && (
        <p className="grid h-full place-items-center text-center text-muted-foreground">{emptyText}</p>
      )}
      {messages.map((message) => (
        <div key={message.id} className={cn('flex flex-col', message.isMine ? 'items-end' : 'items-start')}>
          <p
            className={cn(
              'max-w-[85%] rounded-2xl px-4 py-2.5 whitespace-pre-wrap wrap-anywhere sm:max-w-[75%]',
              message.isMine
                ? 'rounded-br-sm bg-primary text-primary-foreground'
                : 'rounded-bl-sm bg-muted',
            )}
          >
            {d(message.body)}
          </p>
          <p className="mt-1 text-xs wrap-anywhere text-muted-foreground">
            {message.sender.displayName} · {formatDateTime(message.createdAt)}
          </p>
        </div>
      ))}
    </div>
  )
}

interface MessageFormProps {
  requestId: number
  onSent: () => Promise<void>
  onOutdated: () => Promise<void>
}

function MessageForm({ requestId, onSent, onOutdated }: MessageFormProps) {
  const { t } = useI18n()
  const [body, setBody] = useState('')
  const send = useMutation(
    api.help.sendMessage,
    () => {
      setBody('')
      // The server's answer is only our own message. Asking for everything new also brings
      // a message that the other person sent a moment earlier, in the right order.
      void onSent()
    },
    onOutdated,
  )

  function submit() {
    if (body.trim()) void send.run(requestId, body)
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <FormField name="body" label={t('chat.message')} hint={t('chat.hint')} error={send.fields.body}>
        {(control) => (
          <div className="flex items-end gap-3">
            <Textarea
              {...control}
              rows={1}
              className="max-h-40 min-h-11 resize-none"
              value={body}
              readOnly={send.pending}
              onChange={(event) => setBody(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
                event.preventDefault()
                submit()
              }}
            />
            <SubmitButton className="h-11" pending={send.pending} disabled={!body.trim()}>
              {!send.pending && <SendHorizontal aria-hidden />}
              {t('chat.send')}
            </SubmitButton>
          </div>
        )}
      </FormField>
    </form>
  )
}

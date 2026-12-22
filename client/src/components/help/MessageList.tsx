import { useLayoutEffect, useRef } from 'react'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { useDemoText } from '@/lib/demoText'
import { cn } from '@/lib/utils'
import type { Message } from '@/types'

export function MessageList({ messages, emptyText }: { messages: Message[]; emptyText: string }) {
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

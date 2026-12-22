import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '@/lib/api'
import type { Message } from '@/types'

const POLL_EVERY = 5000

// Loads the conversation and, while it is live, asks for new messages every 5 seconds.
export function useMessages(requestId: number, isLive: boolean) {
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

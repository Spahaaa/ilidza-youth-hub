import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { useAuth } from '@/context/AuthContext'
import { useFetch } from '@/hooks/useFetch'
import { CHANGED_EVENT } from '@/hooks/useMutation'
import { api } from '@/lib/api'
import type { HelpRequestListItem } from '@/types'

// Offers that wait for an answer. On an open request, every counted offer is still waiting,
// unless the owner has already chosen somebody.
export const countWaitingOffers = (myRequests: HelpRequestListItem[]) =>
  myRequests
    .filter((request) => request.status === 'open' && !request.awaitsMatch)
    .reduce((sum, request) => sum + request.offerCount, 0)

// The number in the main menu. It is loaded again on every page, after every change
// and when the window gets the focus.
export function useWaitingOffers(): number {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const { data, reload } = useFetch(async () => {
    if (!user) return 0
    return countWaitingOffers((await api.help.list({ scope: 'mine' })).items)
  }, [user?.id, pathname])

  useEffect(() => {
    const refresh = () => void reload()
    window.addEventListener(CHANGED_EVENT, refresh)
    return () => window.removeEventListener(CHANGED_EVENT, refresh)
  }, [reload])

  return user ? (data ?? 0) : 0
}

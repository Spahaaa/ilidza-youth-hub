import { useCallback, useEffect, useRef, useState } from 'react'
import type { DependencyList } from 'react'
import { ApiError } from '@/lib/api'

const MIN_REFETCH_GAP = 2000

// Loads data when the component appears and whenever deps change.
// Also refreshes quietly when the user comes back to the window, so nobody has to press F5.
export function useFetch<T>(fn: () => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [loading, setLoading] = useState(true)

  const latestFn = useRef(fn)
  latestFn.current = fn
  const requestNumber = useRef(0) // only the newest request may change the state
  const lastStart = useRef(0)
  const hasData = useRef(false)

  const load = useCallback(async (quiet: boolean) => {
    const current = ++requestNumber.current
    lastStart.current = Date.now()
    if (!quiet) setLoading(true)
    try {
      const result = await latestFn.current()
      if (current !== requestNumber.current) return
      hasData.current = true
      setData(result)
      setError(null)
    } catch (caught) {
      if (current !== requestNumber.current) return
      // A failed quiet refresh keeps the data that is already on the screen,
      // unless the server says that this user can't see it anymore.
      const isGone = caught instanceof ApiError && caught.status === 404
      if (!quiet || !hasData.current || isGone) {
        hasData.current = false
        setData(null)
        setError(caught)
      }
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load(false)
    return () => {
      requestNumber.current++ // ignore the answer if the component is gone
    }
    // The caller's deps decide when to load again.
  }, [load, ...deps])

  useEffect(() => {
    function refresh() {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastStart.current < MIN_REFETCH_GAP) return
      void load(true)
    }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [load])

  // After a change (e.g. accepting an offer): refresh without showing the skeleton.
  // After an error: show the skeleton again while retrying.
  const hasError = error !== null
  const reload = useCallback(() => load(!hasError), [load, hasError])

  return { data, error, loading, reload }
}

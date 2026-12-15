import { useEffect, useState } from 'react'

// The value, but only after it has stopped changing for a moment.
// Use it for search fields, so that not every letter sends a request.
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

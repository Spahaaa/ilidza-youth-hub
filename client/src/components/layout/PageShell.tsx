import { motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { APP_NAME } from '@/lib/constants'

interface PageShellProps {
  title?: string // browser tab title, already translated. The home page has none.
  children: ReactNode
}

// Wraps every page: width, spacing, tab title, and a short fade-in when the page opens.
export function PageShell({ title, children }: PageShellProps) {
  const { pathname } = useLocation()
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <motion.div
      key={pathname}
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="mx-auto w-full max-w-6xl px-4 pt-6 pb-14 sm:px-6 md:pt-8 md:pb-20"
    >
      {children}
    </motion.div>
  )
}

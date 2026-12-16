import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'

const NAV_MIDDLE = 40 // pixels from the top of the screen

// true while a dark part of the page (marked data-dark-water) is under the logo and the menu button
export function useOverDarkWater(): boolean {
  const { pathname } = useLocation()
  const [isDark, setIsDark] = useState(false)
  useEffect(() => {
    function update() {
      const parts = [...document.querySelectorAll('[data-dark-water]')].map((part) => part.getBoundingClientRect())
      setIsDark(parts.some((part) => part.top < NAV_MIDDLE && part.bottom > NAV_MIDDLE))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [pathname])
  return isDark
}

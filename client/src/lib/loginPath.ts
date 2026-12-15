// The login page address that brings the user back to "next" afterwards.
export function loginPath(next: string): string {
  return next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`
}

// Accepts only addresses on this site. Otherwise a link such as
// /login?next=https://evil.example could send people to a fake page after logging in.
export function safeNext(next: string | null): string {
  if (!next?.startsWith('/') || !URL.canParse(next, window.location.origin)) return '/'
  const url = new URL(next, window.location.origin)
  const path = url.pathname + url.search + url.hash
  const isOurs = url.origin === window.location.origin && !path.startsWith('//')
  return isOurs ? path : '/'
}

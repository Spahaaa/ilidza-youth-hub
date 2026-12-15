import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadingState } from '@/components/common/LoadingState'
import { useAuth } from '@/context/AuthContext'
import { loginPath } from '@/lib/loginPath'
import { PageShell } from './PageShell'

// Pages inside need a login. Visitors log in first and then come back to the page they wanted.
export function ProtectedRoute() {
  const { user, loading } = useAuth()
  const { pathname, search } = useLocation()

  if (loading) {
    return (
      <PageShell>
        <LoadingState />
      </PageShell>
    )
  }
  if (!user) return <Navigate to={loginPath(pathname + search)} replace />
  return <Outlet />
}

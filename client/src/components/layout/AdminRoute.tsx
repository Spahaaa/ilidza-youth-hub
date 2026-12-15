import { Lock } from 'lucide-react'
import { Outlet } from 'react-router'
import { MessagePage } from '@/components/common/MessagePage'
import { useAuth } from '@/context/AuthContext'
import { useI18n } from '@/i18n'

// Use inside ProtectedRoute. It only hides the page: the server checks the role again on every request.
export function AdminRoute() {
  const { t } = useI18n()
  const { user } = useAuth()
  if (user?.role === 'admin') return <Outlet />
  return (
    <MessagePage
      tabTitle={t('common.forbiddenPage')}
      icon={Lock}
      title={t('common.forbiddenTitle')}
      text={t('common.forbiddenText')}
    />
  )
}

import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router'
import { LoadingState } from '@/components/common/LoadingState'
import { AdminRoute } from '@/components/layout/AdminRoute'
import { Layout } from '@/components/layout/Layout'
import { PageShell } from '@/components/layout/PageShell'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { AdminPage } from '@/pages/AdminPage'
import { ConfirmationPage } from '@/pages/ConfirmationPage'
import { HelpBoardPage } from '@/pages/HelpBoardPage'
import { HelpDetailPage } from '@/pages/HelpDetailPage'
import { HelpNewPage } from '@/pages/HelpNewPage'
import { HomePage } from '@/pages/HomePage'
import { IdeasPage } from '@/pages/IdeasPage'
import { InitiativeDetailPage } from '@/pages/InitiativeDetailPage'
import { InitiativeNewPage } from '@/pages/InitiativeNewPage'
import { InitiativesPage } from '@/pages/InitiativesPage'
import { LoginPage } from '@/pages/LoginPage'
import { MyActivityPage } from '@/pages/MyActivityPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { NowPage } from '@/pages/NowPage'
import { OpportunitiesPage } from '@/pages/OpportunitiesPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { StrategyPage } from '@/pages/StrategyPage'
import { VolunteersPage } from '@/pages/VolunteersPage'

// The chart library is big, so the browser loads it only for the page that needs it.
const ImpactPage = lazy(() => import('@/pages/ImpactPage').then((page) => ({ default: page.ImpactPage })))

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/actions" element={<InitiativesPage />} />
        <Route path="/actions/:id" element={<InitiativeDetailPage />} />
        <Route path="/now" element={<NowPage />} />
        <Route path="/volunteers" element={<VolunteersPage />} />
        <Route path="/ideas" element={<IdeasPage />} />
        <Route path="/opportunities" element={<OpportunitiesPage />} />
        <Route path="/strategy" element={<StrategyPage />} />
        <Route
          path="/impact"
          element={
            <Suspense
              fallback={
                <PageShell>
                  <LoadingState />
                </PageShell>
              }
            >
              <ImpactPage />
            </Suspense>
          }
        />

        <Route element={<ProtectedRoute />}>
          <Route path="/help" element={<HelpBoardPage />} />
          <Route path="/help/new" element={<HelpNewPage />} />
          <Route path="/help/:id" element={<HelpDetailPage />} />
          <Route path="/my" element={<MyActivityPage />} />
          <Route path="/my/confirmation" element={<ConfirmationPage />} />
          <Route path="/actions/new" element={<InitiativeNewPage />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App

import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { LoadingState } from '@/components/common/LoadingState'
import { AdminRoute } from '@/components/layout/AdminRoute'
import { Layout } from '@/components/layout/Layout'
import { PageShell } from '@/components/layout/PageShell'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { ConfirmationPage } from '@/pages/ConfirmationPage'
import { HelpBoardPage } from '@/pages/HelpBoardPage'
import { HelpDetailPage } from '@/pages/HelpDetailPage'
import { HelpNewPage } from '@/pages/HelpNewPage'
import { HomePage } from '@/pages/HomePage'
import { IdeasPage } from '@/pages/IdeasPage'
import { ImpactPage } from '@/pages/ImpactPage'
import { InitiativeDetailPage } from '@/pages/InitiativeDetailPage'
import { InitiativeNewPage } from '@/pages/InitiativeNewPage'
import { InitiativesPage } from '@/pages/InitiativesPage'
import { LoginPage } from '@/pages/LoginPage'
import { MapPage } from '@/pages/MapPage'
import { MyActivityPage } from '@/pages/MyActivityPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { NowPage } from '@/pages/NowPage'
import { OpportunitiesPage } from '@/pages/OpportunitiesPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { StrategyPage } from '@/pages/StrategyPage'
import { VolunteersPage } from '@/pages/VolunteersPage'

const AdminPage = lazy(() => import('@/pages/AdminPage').then((module) => ({ default: module.AdminPage })))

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
        <Route path="/map" element={<MapPage />} />
        <Route path="/volunteers" element={<VolunteersPage />} />
        <Route path="/ideas" element={<IdeasPage />} />
        <Route path="/opportunities" element={<OpportunitiesPage />} />
        <Route path="/strategy" element={<StrategyPage />} />
        <Route path="/impact" element={<ImpactPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/help" element={<HelpBoardPage />} />
          <Route path="/help/new" element={<HelpNewPage />} />
          <Route path="/help/:id" element={<HelpDetailPage />} />
          <Route path="/my" element={<MyActivityPage />} />
          <Route path="/my/confirmation" element={<ConfirmationPage />} />
          <Route path="/actions/new" element={<InitiativeNewPage />} />
          <Route element={<AdminRoute />}>
            <Route
              path="/admin"
              element={
                <Suspense
                  fallback={
                    <PageShell>
                      <LoadingState variant="detail" />
                    </PageShell>
                  }
                >
                  <AdminPage />
                </Suspense>
              }
            />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App

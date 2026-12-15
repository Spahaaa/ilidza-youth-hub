import { Route, Routes } from 'react-router'
import { AdminRoute } from '@/components/layout/AdminRoute'
import { Layout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { ComingSoonPage } from '@/pages/ComingSoonPage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RegisterPage } from '@/pages/RegisterPage'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/actions" element={<ComingSoonPage title="nav.actions" />} />
        <Route path="/actions/:id" element={<ComingSoonPage title="nav.actions" />} />
        <Route path="/strategy" element={<ComingSoonPage title="nav.strategy" />} />
        <Route path="/impact" element={<ComingSoonPage title="nav.impact" />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/help" element={<ComingSoonPage title="nav.help" />} />
          <Route path="/help/new" element={<ComingSoonPage title="nav.help" />} />
          <Route path="/help/:id" element={<ComingSoonPage title="nav.help" />} />
          <Route path="/my" element={<ComingSoonPage title="nav.myActivity" />} />
          <Route path="/actions/new" element={<ComingSoonPage title="nav.actions" />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<ComingSoonPage title="nav.admin" />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App

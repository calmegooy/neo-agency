import { lazy, Suspense } from 'react'
import { PublicFaq } from './workspace/Resources'
import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { getSiteStatus } from './lib/cms'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { VisionPage } from './pages/VisionPage'
import { GroupProductsPage, IndividualProductsPage } from './pages/ProductsPage'
import { AgentsPage } from './pages/AgentsPage'
import { ContactPage } from './pages/ContactPage'
import { JourneyDetailPage } from './pages/JourneyDetailPage'
import { ConsultationPage, TrackingPage } from './consultation/Public'
import { Workspace } from './workspace/Workspace'
const AdminApp = lazy(() => import('./admin/AdminApp').then(module => ({default:module.AdminApp})))

export function UnderConstruction() {
  return (
    <main className="site-maintenance">
      <div className="site-maintenance__scene" aria-hidden="true">
        <img src="/assets/office/consultation.webp" alt="" loading="eager" decoding="async" />
      </div>
      <div className="site-maintenance__content">
        <img className="site-maintenance__logo" src="/assets/neo-logo-black.png" alt="Neo Agency" />
        <div className="site-maintenance__message">
          <h1 className="site-maintenance__title">
            <span>Website</span>
            <span>Underconstruction</span>
          </h1>
        </div>
        <footer className="site-maintenance__footer">
          <p className="site-maintenance__signature">Neo Agency</p>
        </footer>
      </div>
    </main>
  )
}

function PublicWebsite() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/visi-misi" element={<VisionPage />} />
        <Route path="/produk-individu" element={<IndividualProductsPage />} />
        <Route path="/produk-kumpulan" element={<GroupProductsPage />} />
        <Route path="/produk-layanan" element={<Navigate to="/produk-individu" replace />} />
        <Route path="/karier-nbo" element={<AgentsPage />} />
        <Route path="/agen-on-duty" element={<Navigate to="/karier-nbo" replace />} />
        <Route path="/perjalanan/:slug" element={<JourneyDetailPage />} />
        <Route path="/konsultasi" element={<ConsultationPage />} />
        <Route path="/lacak" element={<TrackingPage />} />
        <Route path="/kontak" element={<><ContactPage /><PublicFaq /></>} />
        <Route path="/under-construction" element={<UnderConstruction />} />
        <Route path="/underconstruction" element={<UnderConstruction />} />
        <Route path="/maintenance" element={<UnderConstruction />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

function MaintenanceGate() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  useEffect(() => {
    let active = true
    const check = () => {
      void getSiteStatus().then((result) => { if (active) setEnabled(result.enabled) }).catch(() => {
        if (active) setEnabled((previous) => previous ?? import.meta.env.DEV)
      })
    }
    check()
    const timer = window.setInterval(check, 30000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])
  if (enabled === null) return <div className="site-status-loading" aria-label="Memuat situs" />
  if (!enabled) return <UnderConstruction />
  return <PublicWebsite />
}

export default function App() {
  return (
    <Routes>
      <Route path="/portal" element={<Workspace />} />
      <Route path="/admin/*" element={<Suspense fallback={<div role="status">Memuat halaman…</div>}><AdminApp /></Suspense>} />
      <Route path="/under-construction" element={<UnderConstruction />} />
      <Route path="/underconstruction" element={<UnderConstruction />} />
      <Route path="/maintenance" element={<UnderConstruction />} />
      <Route path="*" element={<MaintenanceGate />} />
    </Routes>
  )
}
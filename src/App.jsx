import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { runMaintenance, useSessionUser } from './lib/store.js'
import { PublicTopBar, AppShell, Toasts, DemoTools } from './components/Shell.jsx'
import Landing from './pages/Landing.jsx'
import { Login, Join } from './pages/Auth.jsx'
import Impact from './pages/Impact.jsx'
import ProviderHome from './pages/ProviderHome.jsx'
import NewListing from './pages/NewListing.jsx'
import FindFood from './pages/FindFood.jsx'
import MyPickups from './pages/MyPickups.jsx'
import Requests from './pages/Requests.jsx'
import Messages from './pages/Messages.jsx'
import Admin from './pages/Admin.jsx'

function AppHome() {
  const user = useSessionUser()
  if (user.role === 'provider') return <ProviderHome />
  if (user.role === 'admin') return <Admin />
  return <FindFood />
}

function Private({ children, roles }) {
  const user = useSessionUser()
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/app" replace />
  return <AppShell>{children}</AppShell>
}

function Public({ children }) {
  return (
    <>
      <PublicTopBar />
      {children}
      <DemoTools />
    </>
  )
}

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    localStorage.removeItem('annsetu:data:v1')
    localStorage.removeItem('annsetu:data:v2')
    runMaintenance()
    const t = setInterval(runMaintenance, 4000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <>
      <Routes>
        <Route path="/" element={<Public><Landing /></Public>} />
        <Route path="/login" element={<Public><Login /></Public>} />
        <Route path="/join" element={<Public><Join /></Public>} />
        <Route path="/impact" element={<Public><div className="wrap" style={{ padding: '32px 0 80px' }}><Impact /></div></Public>} />
        <Route path="/app" element={<Private><AppHome /></Private>} />
        <Route path="/app/new" element={<Private roles={['provider']}><NewListing /></Private>} />
        <Route path="/app/pickups" element={<Private roles={['ngo', 'volunteer']}><MyPickups /></Private>} />
        <Route path="/app/requests" element={<Private roles={['ngo', 'provider']}><Requests /></Private>} />
        <Route path="/app/messages" element={<Private roles={['ngo', 'provider', 'volunteer']}><Messages /></Private>} />
        <Route path="/app/impact" element={<Private><Impact /></Private>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toasts />
    </>
  )
}

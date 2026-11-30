import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { StoreProvider } from './store'
import Layout, { Restricted } from './components/Layout'
import Dashboard from './pages/Dashboard'
import Contacts from './pages/Contacts'
import Sales from './pages/Sales'
import Quotations from './pages/Quotations'
import Bookings from './pages/Bookings'
import Exhibitions from './pages/Exhibitions'
import Payments from './pages/Payments'
import Inbox from './pages/Inbox'
import Automation from './pages/Automation'
import Settings from './pages/Settings'
import Coordination from './pages/Coordination'
import Accounting from './pages/Accounting'
import CalendarPage from './pages/Calendar'
import Meetings from './pages/Meetings'
import Coupons from './pages/Coupons'
import Leads from './pages/Leads'
import BookingSite from './public/BookingSite'
import Portal from './public/Portal'

// HashRouter keeps routing working on any static host (no server rewrites needed)
const routes = [
  ['calendar', CalendarPage], ['meetings', Meetings], ['leads', Leads], ['contacts', Contacts], ['sales', Sales], ['quotations', Quotations], ['coupons', Coupons], ['bookings', Bookings],
  ['exhibitions', Exhibitions], ['coordination', Coordination], ['payments', Payments], ['accounting', Accounting], ['inbox', Inbox], ['automation', Automation], ['settings', Settings],
]

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          {/* client-facing */}
          <Route path="book" element={<BookingSite />} />
          <Route path="portal" element={<Portal />} />
          {/* staff CRM */}
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            {routes.map(([key, Page]) => (
              <Route key={key} path={`${key}/*`} element={<Restricted module={key}><Page /></Restricted>} />
            ))}
            <Route path="*" element={<Navigate to="/" />} />
          </Route>
        </Routes>
      </HashRouter>
    </StoreProvider>
  )
}

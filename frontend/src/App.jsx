import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import StaffLayout from './components/StaffLayout.jsx'
import CalendarPage from './pages/CalendarPage.jsx'
import ActivityPage from './pages/ActivityPage.jsx'
import BookingPage from './pages/BookingPage.jsx'
import CatalogPage from './pages/CatalogPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import StaffActivitiesPage from './pages/staff/StaffActivitiesPage.jsx'
import DashboardPage from './pages/staff/DashboardPage.jsx'
import UsersPage from './pages/staff/UsersPage.jsx'
import ParticipantsPage from './pages/staff/ParticipantsPage.jsx'

const App = () => {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<CalendarPage />} />
        <Route path="/attivita/:id" element={<ActivityPage />} />
        <Route path="/prenotazione" element={<BookingPage />} />
        <Route path="/catalogo" element={<CatalogPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Area riservata: StaffLayout controlla il login prima di mostrare queste pagine */}
        <Route path="/gestione" element={<StaffLayout />}>
          <Route index element={<Navigate to="attivita" replace />} />
          <Route path="attivita" element={<StaffActivitiesPage />} />
          <Route path="attivita/:id/partecipanti" element={<ParticipantsPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="utenti" element={<UsersPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
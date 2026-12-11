import { Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import CalendarPage from './pages/CalendarPage.jsx'
import ActivityPage from './pages/ActivityPage.jsx'
import BookingPage from './pages/BookingPage.jsx'
import CatalogPage from './pages/CatalogPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

const App = () => {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<CalendarPage />} />
        <Route path="/attivita/:id" element={<ActivityPage />} />
        <Route path="/prenotazione" element={<BookingPage />} />
        <Route path="/catalogo" element={<CatalogPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
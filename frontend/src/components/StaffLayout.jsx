import { Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { Box, Button, Stack, Typography } from '@mui/material'
import { useAuth } from '../context/auth.js'

const MENU_STAFF = [
  { percorso: '/gestione/attivita', etichetta: 'Attività', soloAmministratore: false },
  { percorso: '/gestione/dashboard', etichetta: 'Dashboard', soloAmministratore: true },
  { percorso: '/gestione/utenti', etichetta: 'Utenti', soloAmministratore: true },
]

const StaffLayout = () => {
  const { sessione, logout } = useAuth()
  const location = useLocation()

  // Senza login si va alla pagina di accesso, ricordando dove si voleva andare
  if (!sessione) {
    return <Navigate to="/login" replace state={{ da: location.pathname }} />
  }

  const amministratore = sessione.ruolo === 'amministratore'
  const voci = MENU_STAFF.filter((voce) => amministratore || !voce.soloAmministratore)

  return (
    <>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 3, pb: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Box component="nav" aria-label="Menu dell'area riservata" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {voci.map((voce) => (
            <Button
              key={voce.percorso}
              component={NavLink}
              to={voce.percorso}
              sx={{ '&.active': { bgcolor: 'action.selected' } }}
            >
              {voce.etichetta}
            </Button>
          ))}
        </Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography color="text.secondary">
            {sessione.nome} ({sessione.ruolo})
          </Typography>
          <Button onClick={logout}>Esci</Button>
        </Stack>
      </Stack>

      <Outlet />
    </>
  )
}

export default StaffLayout
import { NavLink, Outlet } from 'react-router'
import { Alert, AppBar, Box, Button, Container, Link, Toolbar, Typography } from '@mui/material'

const MENU = [
  { percorso: '/', etichetta: 'Calendario' },
  { percorso: '/catalogo', etichetta: 'Opere' },
  { percorso: '/prenotazione', etichetta: 'La mia prenotazione' },
]

const Layout = () => {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* Header */}
      <AppBar position="static" elevation={0}>
        <Toolbar sx={{ flexWrap: 'wrap', gap: 1, py: 1 }}>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontFamily: 'Lora, Georgia, serif' }}>
            Museo Diocesano di Monopoli
          </Typography>
          <Box component="nav" aria-label="Menu principale" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {MENU.map((voce) => (
              <Button
                key={voce.percorso}
                component={NavLink}
                to={voce.percorso}
                end
                color="inherit"
                sx={{ '&.active': { textDecoration: 'underline', textUnderlineOffset: 6 } }}
              >
                {voce.etichetta}
              </Button>
            ))}
          </Box>
        </Toolbar>
      </AppBar>

      <Alert severity="info" square role="note">
        Prototipo didattico realizzato per il Project Work (L-31, traccia n. 22): non è il sistema ufficiale
        del Museo Diocesano di Monopoli. Attività, prenotazioni e visitatori sono dati simulati.
      </Alert>

      <Container component="main" maxWidth="md" sx={{ flexGrow: 1, py: 4 }}>
        <Outlet />
      </Container>

      {/* Footer */}
      <Box component="footer" sx={{ py: 2, px: 2, textAlign: 'center', color: 'text.secondary', fontSize: 14 }}>
        Project Work di{' '}
        <Link href="https://www.giuseppepisani.dev" target="_blank" rel="noopener noreferrer" color="inherit">
          Giuseppe Pisani
        </Link>{' '}
        - Università Telematica Pegaso - Matricola 0312401069 - Anno Accademico 2026/2027
      </Box>

    </Box>
  )
}

export default Layout
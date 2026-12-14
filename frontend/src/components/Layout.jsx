import { useState } from 'react'
import { Link as RouterLink, NavLink, Outlet } from 'react-router'
import {
  Alert, AppBar, Box, Button, Container, Drawer, IconButton, Link, List, ListItemButton, ListItemText, Toolbar,
  Typography,
} from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import CloseIcon from '@mui/icons-material/Close'

const MENU = [
  { percorso: '/', etichetta: 'Calendario' },
  { percorso: '/catalogo', etichetta: 'Opere' },
  { percorso: '/prenotazione', etichetta: 'La mia prenotazione' },
  { percorso: '/gestione', etichetta: 'Area riservata' },
]

const Layout = () => {
  const [menuAperto, setMenuAperto] = useState(false)

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <AppBar position="sticky" elevation={0}>
        <Toolbar>
          <Typography
            variant="h6"
            component={RouterLink}
            to="/"
            sx={{ color: 'inherit', textDecoration: 'none', fontFamily: 'Lora, Georgia, serif' }}
          >
            Museo Diocesano di Monopoli
          </Typography>
          <Box sx={{ flexGrow: 1 }} />

          {/* Menu orizzontale: solo da schermi medi in su */}
          <Box component="nav" aria-label="Menu principale" sx={{ display: { xs: 'none', md: 'flex' }, gap: 1 }}>
            {MENU.map((voce) => (
              <Button
                key={voce.percorso}
                component={NavLink}
                to={voce.percorso}
                end={voce.percorso === '/'}
                color="inherit"
                sx={{ '&.active': { textDecoration: 'underline', textUnderlineOffset: 6 } }}
              >
                {voce.etichetta}
              </Button>
            ))}
          </Box>

          {/* Pulsante hamburger: solo su schermi piccoli */}
          <IconButton
            color="inherit"
            edge="end"
            aria-label="Apri il menu"
            onClick={() => setMenuAperto(true)}
            sx={{ display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* Menu a tendina per il telefono */}
      <Drawer anchor="top" open={menuAperto} onClose={() => setMenuAperto(false)}>
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Typography
            variant="h6"
            component={RouterLink}
            to="/"
            onClick={() => setMenuAperto(false)}
            sx={{ color: 'inherit', textDecoration: 'none', fontFamily: 'Lora, Georgia, serif' }}
          >
            Museo Diocesano di Monopoli
          </Typography>
          <IconButton edge="end" aria-label="Chiudi il menu" onClick={() => setMenuAperto(false)}>
            <CloseIcon />
          </IconButton>
        </Toolbar>
        <Box component="nav" aria-label="Menu principale">
          <List>
            {MENU.map((voce) => (
              <ListItemButton
                key={voce.percorso}
                component={NavLink}
                to={voce.percorso}
                end={voce.percorso === '/'}
                onClick={() => setMenuAperto(false)}
                sx={{ '&.active': { color: 'primary.main', fontWeight: 600 } }}
              >
                <ListItemText primary={voce.etichetta} slotProps={{ primary: { sx: { fontWeight: 'inherit' } } }} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>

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
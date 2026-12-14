import { useEffect, useState } from 'react'
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
  Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material'
import UserFormDialog from '../../components/UserFormDialog.jsx'
import { useAuth } from '../../context/auth.js'

const UsersPage = () => {
  const { authFetch } = useAuth()
  const [utenti, setUtenti] = useState(null)
  const [errore, setErrore] = useState(null)
  const [moduloAperto, setModuloAperto] = useState(false)
  const [versione, setVersione] = useState(0)
  const [daDisattivare, setDaDisattivare] = useState(null) // l'utente per cui si chiede conferma

  useEffect(() => {
    let ignora = false
    const loadUtenti = async () => {
      try {
        const dati = await authFetch('/gestione/utenti')
        if (!ignora) setUtenti(dati)
      } catch (e) {
        if (!ignora) setErrore(e.message)
      }
    }
    loadUtenti()
    return () => {
      ignora = true
    }
  }, [authFetch, versione])

  // Disattiva o riattiva un utente, poi ricarica l'elenco
  const setAttivo = async (utente, attivo) => {
    setDaDisattivare(null)
    setErrore(null)
    try {
      await authFetch(`/gestione/utenti/${utente.id}`, { method: 'PATCH', body: JSON.stringify({ attivo }) })
      setVersione(versione + 1)
    } catch (e) {
      setErrore(e.message)
    }
  }

  return (
    <>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 3 }}>
        <Typography variant="h1">Utenti</Typography>
        <Button variant="contained" onClick={() => setModuloAperto(true)}>
          Nuovo utente
        </Button>
      </Stack>

      {errore && <Alert severity="error" sx={{ mb: 2 }}>{errore}</Alert>}

      {utenti === null && !errore && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {utenti && (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nome</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Ruolo</TableCell>
                <TableCell>Stato</TableCell>
                <TableCell align="right">Azioni</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {utenti.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>{u.nome}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    <Chip
                      label={u.ruolo === 'amministratore' ? 'Amministratore' : 'Operatore'}
                      color={u.ruolo === 'amministratore' ? 'primary' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{u.attivo ? 'Attivo' : 'Disattivato'}</TableCell>
                  <TableCell align="right">
                    {u.attivo ? (
                      <Button size="small" color="error" onClick={() => setDaDisattivare(u)}>
                        Disattiva
                      </Button>
                    ) : (
                      <Button size="small" onClick={() => setAttivo(u, true)}>
                        Riattiva
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={daDisattivare !== null} onClose={() => setDaDisattivare(null)}>
        <DialogTitle>Disattivare {daDisattivare?.nome}?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            L'utente non potrà più accedere all'area riservata. L'account resta nell'elenco e si può riattivare in
            qualsiasi momento.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDaDisattivare(null)}>Mantieni attivo</Button>
          <Button color="error" variant="contained" onClick={() => setAttivo(daDisattivare, false)}>
            Disattiva
          </Button>
        </DialogActions>
      </Dialog>

      {moduloAperto && (
        <UserFormDialog
          onClose={() => setModuloAperto(false)}
          onSaved={() => {
            setModuloAperto(false)
            setVersione(versione + 1)
          }}
        />
      )}
    </>
  )
}

export default UsersPage
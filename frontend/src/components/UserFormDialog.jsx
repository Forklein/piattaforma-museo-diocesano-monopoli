import { useState } from 'react'
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField,
} from '@mui/material'
import { useAuth } from '../context/auth.js'

const UserFormDialog = ({ onClose, onSaved }) => {
  const { authFetch } = useAuth()
  const [dati, setDati] = useState({ nome: '', email: '', password: '', ruolo: 'operatore' })
  const [invio, setInvio] = useState(false)
  const [errore, setErrore] = useState(null)

  const handleChange = (e) => setDati({ ...dati, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setInvio(true)
    setErrore(null)
    try {
      await authFetch('/gestione/utenti', { method: 'POST', body: JSON.stringify(dati) })
      onSaved()
    } catch (e) {
      setErrore(e.message)
      setInvio(false)
    }
  }

  return (
    <Dialog open onClose={(e, motivo) => motivo !== 'backdropClick' && onClose()} maxWidth="xs" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>Nuovo utente</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Nome" name="nome" value={dati.nome} onChange={handleChange} required />
            <TextField label="Email" name="email" type="email" value={dati.email} onChange={handleChange}
              autoComplete="off" required />
            <TextField
              label="Password iniziale"
              name="password"
              type="password"
              value={dati.password}
              onChange={handleChange}
              autoComplete="new-password"
              helperText="Almeno 10 caratteri. Comunicala all'utente in modo riservato."
              slotProps={{ htmlInput: { minLength: 10 } }}
              required
            />
            <TextField select label="Ruolo" name="ruolo" value={dati.ruolo} onChange={handleChange}>
              <MenuItem value="operatore">Operatore</MenuItem>
              <MenuItem value="amministratore">Amministratore</MenuItem>
            </TextField>
            {errore && <Alert severity="error">{errore}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Chiudi senza salvare</Button>
          <Button type="submit" variant="contained" disabled={invio}>
            {invio ? 'Salvataggio...' : 'Crea utente'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default UserFormDialog
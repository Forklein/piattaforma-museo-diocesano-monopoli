import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { Alert, Box, Button, Checkbox, FormControlLabel, Paper, Stack, TextField, Typography } from '@mui/material'
import apiFetch from '../utils/api.js'
import { formatPrezzo } from '../utils/format.js'

const SOGLIA_GRUPPO = 20
const MAX_BIGLIETTI = 40

const DATI_INIZIALI = {
  nome: '',
  email: '',
  telefono: '',
  n_interi: '1',
  n_ridotti: '0',
  consenso_privacy: false,
}

const BookingForm = ({ attivita, onPrenotata }) => {
  const [dati, setDati] = useState(DATI_INIZIALI)
  const [invio, setInvio] = useState(false) // true mentre la richiesta è in corso
  const [errore, setErrore] = useState(null)
  const [prenotazione, setPrenotazione] = useState(null) // la prenotazione confermata dal backend

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setDati({ ...dati, [name]: type === 'checkbox' ? checked : value })
  }

  const interi = Number(dati.n_interi) || 0
  const ridotti = Number(dati.n_ridotti) || 0
  const biglietti = interi + ridotti

  // Anteprima del totale: l'importo definitivo lo calcola il backend
  const tariffaGruppo = attivita.prezzo_gruppo !== null && biglietti > SOGLIA_GRUPPO
  const prezzoIntero = tariffaGruppo ? attivita.prezzo_gruppo : attivita.prezzo_intero
  const totale = interi * Number(prezzoIntero) + ridotti * Number(attivita.prezzo_ridotto)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setInvio(true)
    setErrore(null)
    try {
      const risposta = await apiFetch('/prenotazioni', {
        method: 'POST',
        body: JSON.stringify({
          ...dati,
          attivita_id: attivita.id,
          telefono: dati.telefono || null,
          n_interi: interi,
          n_ridotti: ridotti,
        }),
      })
      setPrenotazione(risposta)
      onPrenotata(risposta)
    } catch (e) {
      setErrore(e.message)
    } finally {
      setInvio(false)
    }
  }

  if (prenotazione) {
    return (
      <Alert severity="success">
        <Typography variant="h3" component="p" gutterBottom>
          Prenotazione confermata
        </Typography>
        <Typography>Il tuo codice di prenotazione è:</Typography>
        <Typography variant="h2" component="p" sx={{ my: 1, letterSpacing: 4 }}>
          {prenotazione.codice}
        </Typography>
        <Typography gutterBottom>
          Conservalo: ti servirà per consultare o annullare la prenotazione e per lasciare un commento dopo la
          visita. Importo da pagare in biglietteria: <strong>{formatPrezzo(prenotazione.importo)}</strong>.
        </Typography>
        <Button
          variant="contained"
          component={RouterLink}
          to={`/prenotazione?codice=${prenotazione.codice}`}
          sx={{ mt: 1 }}
        >
          Gestisci la prenotazione
        </Button>
      </Alert>
    )
  }

  if (attivita.annullata) {
    return <Alert severity="warning">L'attività è stata annullata: non è possibile prenotare.</Alert>
  }

  if (attivita.posti_disponibili === 0) {
    return <Alert severity="info">Posti esauriti: scegli un'altra data dal calendario.</Alert>
  }

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <TextField label="Nome e cognome" name="nome" value={dati.nome} onChange={handleChange} required />
          <TextField label="Email" name="email" type="email" value={dati.email} onChange={handleChange} required />
          <TextField
            label="Telefono (facoltativo)"
            name="telefono"
            type="tel"
            value={dati.telefono}
            onChange={handleChange}
          />

          <Stack direction="row" spacing={2}>
            <TextField
              label="Biglietti interi"
              name="n_interi"
              type="number"
              value={dati.n_interi}
              onChange={handleChange}
              slotProps={{ htmlInput: { min: 0, max: MAX_BIGLIETTI } }}
              fullWidth
            />
            <TextField
              label="Ridotti (14-18 anni)"
              name="n_ridotti"
              type="number"
              value={dati.n_ridotti}
              onChange={handleChange}
              slotProps={{ htmlInput: { min: 0, max: MAX_BIGLIETTI } }}
              fullWidth
            />
          </Stack>

          <Typography>
            Totale: <strong>{formatPrezzo(totale)}</strong>
            {tariffaGruppo && ' (tariffa di gruppo)'}
            <Typography component="span" color="text.secondary">
              {' '}da pagare in biglietteria il giorno della visita
            </Typography>
          </Typography>

          <FormControlLabel
            control={<Checkbox name="consenso_privacy" checked={dati.consenso_privacy} onChange={handleChange} />}
            label="Acconsento al trattamento dei dati personali per la gestione della prenotazione."
          />
          <Typography variant="body2" color="text.secondary">
            Questo è un prototipo: non inserire dati personali reali.
          </Typography>

          {errore && <Alert severity="error">{errore}</Alert>}

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={invio || biglietti < 1 || biglietti > MAX_BIGLIETTI || !dati.consenso_privacy}
          >
            {invio ? 'Invio in corso...' : 'Conferma la prenotazione'}
          </Button>
        </Stack>
      </Box>
    </Paper>
  )
}

export default BookingForm
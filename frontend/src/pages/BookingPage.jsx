import { useEffect, useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router'
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
  Link, Paper, Rating, Stack, TextField, Typography,
} from '@mui/material'
import FeedbackForm from '../components/FeedbackForm.jsx'
import apiFetch from '../utils/api.js'
import { formatGiorno, formatOra, formatPrezzo } from '../utils/format.js'

const BookingPage = () => {
  // Il codice sta nell'indirizzo (/prenotazione?codice=...): così la pagina si può ricaricare o salvare
  const [searchParams, setSearchParams] = useSearchParams()
  const codice = searchParams.get('codice') ?? ''

  const [campoCodice, setCampoCodice] = useState(codice)
  const [prenotazione, setPrenotazione] = useState(null)
  const [caricamento, setCaricamento] = useState(false)
  const [errore, setErrore] = useState(null)
  const [conferma, setConferma] = useState(false)
  const [adesso] = useState(() => new Date())

  // Carica la prenotazione ogni volta che cambia il codice nell'indirizzo
  useEffect(() => {
    if (!codice) return
    let ignora = false
    const loadPrenotazione = async () => {
      setCaricamento(true)
      setPrenotazione(null)
      setErrore(null)
      try {
        const dati = await apiFetch(`/prenotazioni/${encodeURIComponent(codice)}`)
        if (!ignora) setPrenotazione(dati)
      } catch (e) {
        if (!ignora) setErrore(e.message)
      } finally {
        if (!ignora) setCaricamento(false)
      }
    }
    loadPrenotazione()
    return () => {
      ignora = true
    }
  }, [codice])

  const handleSearch = (e) => {
    e.preventDefault()
    setSearchParams({ codice: campoCodice.trim().toUpperCase() })
  }

  const handleCancel = async () => {
    setConferma(false)
    setErrore(null)
    try {
      const aggiornata = await apiFetch(`/prenotazioni/${encodeURIComponent(prenotazione.codice)}`, {
        method: 'DELETE',
      })
      setPrenotazione(aggiornata)
    } catch (e) {
      setErrore(e.message)
    }
  }

  // Informazioni ricavate dalla prenotazione, per decidere quali azioni mostrare
  const attivita = prenotazione?.attivita
  const inizio = attivita && new Date(attivita.inizio)
  const fine = attivita && new Date(inizio.getTime() + attivita.durata_minuti * 60 * 1000)
  const confermata = prenotazione?.stato === 'confermata'

  return (
    <>
      <Typography variant="h1" gutterBottom>
        La mia prenotazione
      </Typography>
      <Typography sx={{ mb: 3 }}>
        Inserisci il codice ricevuto al momento della prenotazione per consultarla, annullarla o lasciare un
        commento dopo la visita.
      </Typography>

      <Box component="form" onSubmit={handleSearch} sx={{ display: 'flex', gap: 2, mb: 4 }}>
        <TextField
          label="Codice di prenotazione"
          value={campoCodice}
          onChange={(e) => setCampoCodice(e.target.value)}
          required
          slotProps={{ htmlInput: { maxLength: 12, style: { textTransform: 'uppercase' } } }}
          sx={{ flexGrow: 1, maxWidth: 320 }}
        />
        <Button type="submit" variant="contained">
          Cerca
        </Button>
      </Box>

      {caricamento && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {errore && <Alert severity="error" sx={{ mb: 3 }}>{errore}</Alert>}

      {prenotazione && (
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Typography variant="h3" component="h2">
              <Link component={RouterLink} to={`/attivita/${attivita.id}`} color="inherit">
                {attivita.titolo}
              </Link>
            </Typography>
            <Chip
              label={confermata ? 'Confermata' : 'Annullata'}
              color={confermata ? 'success' : 'default'}
              size="small"
            />
          </Stack>
          <Typography color="primary" sx={{ fontWeight: 600, my: 1, '&::first-letter': { textTransform: 'uppercase' } }}>
            {formatGiorno(attivita.inizio)}, ore {formatOra(attivita.inizio)}
          </Typography>
          <Typography>Intestata a: {prenotazione.nome}</Typography>
          <Typography>
            Biglietti: {prenotazione.n_interi} interi, {prenotazione.n_ridotti} ridotti
          </Typography>
          <Typography gutterBottom>Importo: {formatPrezzo(prenotazione.importo)}</Typography>

          <Box sx={{ mt: 3 }}>
            {/* Prima dell'inizio: si può annullare (regola 5) */}
            {confermata && inizio > adesso && (
              <Button variant="outlined" color="error" onClick={() => setConferma(true)}>
                Annulla la prenotazione
              </Button>
            )}

            {/* Durante l'attività: niente da fare */}
            {confermata && inizio <= adesso && fine > adesso && (
              <Alert severity="info">L'attività è in corso: buona visita!</Alert>
            )}

            {/* Dopo la fine: feedback (regola 6) */}
            {confermata && fine <= adesso && !prenotazione.feedback && (
              <FeedbackForm
                codice={prenotazione.codice}
                onInviato={(feedback) => setPrenotazione({ ...prenotazione, feedback })}
              />
            )}

            {prenotazione.feedback && (
              <>
                <Typography gutterBottom>Grazie per il tuo feedback:</Typography>
                <Rating value={prenotazione.feedback.voto} readOnly />
                {prenotazione.feedback.commento && (
                  <Typography color="text.secondary">«{prenotazione.feedback.commento}»</Typography>
                )}
              </>
            )}
          </Box>
        </Paper>
      )}

      <Dialog open={conferma} onClose={() => setConferma(false)}>
        <DialogTitle>Annullare la prenotazione?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            I posti torneranno disponibili per gli altri visitatori. L'operazione non si può annullare.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConferma(false)}>Mantieni</Button>
          <Button onClick={handleCancel} color="error" variant="contained">
            Annulla la prenotazione
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default BookingPage
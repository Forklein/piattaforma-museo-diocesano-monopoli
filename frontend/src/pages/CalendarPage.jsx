import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, FormControlLabel, MenuItem, Stack, Switch,
  TextField, Typography,
} from '@mui/material'
import apiFetch from '../utils/api.js'
import { LINGUE, TIPI, formatGiorno, formatOra, formatPrezzo } from '../utils/format.js'

const CalendarPage = () => {
  const [attivita, setAttivita] = useState(null) // null = dati non ancora arrivati
  const [errore, setErrore] = useState(null)
  const [tipo, setTipo] = useState('tutte')
  const [soloDisponibili, setSoloDisponibili] = useState(false)

  // Ricarica il calendario ogni volta che cambia un filtro
  useEffect(() => {
    let ignora = false
    const parametri = new URLSearchParams()
    if (tipo !== 'tutte') parametri.set('tipo', tipo)
    if (soloDisponibili) parametri.set('solo_disponibili', 'true')

    const loadAttivita = async () => {
      setAttivita(null)
      setErrore(null)
      try {
        const dati = await apiFetch(`/attivita?${parametri}`)
        if (!ignora) setAttivita(dati)
      } catch (e) {
        if (!ignora) setErrore(e.message)
      }
    }
    loadAttivita()

    // Se il filtro cambia prima della risposta, la risposta vecchia viene ignorata
    return () => {
      ignora = true
    }
  }, [tipo, soloDisponibili])

  return (
    <>
      <Typography variant="h1" gutterBottom>
        Calendario delle attività
      </Typography>
      <Typography sx={{ mb: 3 }}>
        Visite guidate e laboratori del museo. Le prenotazioni chiudono due giorni prima dell'attività.
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <TextField select label="Tipo di attività" value={tipo} onChange={(e) => setTipo(e.target.value)}
          sx={{ minWidth: 220 }}>
          <MenuItem value="tutte">Tutte</MenuItem>
          {Object.entries(TIPI).map(([valore, etichetta]) => (
            <MenuItem key={valore} value={valore}>{etichetta}</MenuItem>
          ))}
        </TextField>
        <FormControlLabel
          control={<Switch checked={soloDisponibili} onChange={(e) => setSoloDisponibili(e.target.checked)} />}
          label="Solo con posti disponibili"
        />
      </Stack>

      {errore && <Alert severity="error">Impossibile caricare il calendario: {errore}</Alert>}

      {!errore && attivita === null && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {attivita?.length === 0 && <Alert severity="info">Nessuna attività in programma con questi filtri.</Alert>}

      <Stack spacing={2}>
        {attivita?.map((a) => (
          <Card key={a.id} variant="outlined">
            <CardContent>
              <Typography color="primary" sx={{ fontWeight: 600, '&::first-letter': { textTransform: 'uppercase' } }}>
                {formatGiorno(a.inizio)}, ore {formatOra(a.inizio)}
              </Typography>
              <Typography variant="h3" component="h2" sx={{ my: 1 }}>
                {a.titolo}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap' }}>
                <Chip label={TIPI[a.tipo]} size="small" />
                <Chip label={LINGUE[a.lingua]} size="small" variant="outlined" />
                <Chip label={`${a.durata_minuti} minuti`} size="small" variant="outlined" />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}
                sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
                <Typography color="text.secondary">
                  Biglietto da {formatPrezzo(a.prezzo_ridotto)} ·{' '}
                  {a.posti_disponibili > 0 ? `${a.posti_disponibili} posti disponibili` : 'Posti esauriti'}
                </Typography>
                <Button variant="contained" component={Link} to={`/attivita/${a.id}`}>
                  Dettagli e prenotazione
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </>
  )
}

export default CalendarPage
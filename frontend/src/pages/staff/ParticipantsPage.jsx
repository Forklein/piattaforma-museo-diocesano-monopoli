import { useEffect, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router'
import {
  Alert, Box, Button, Chip, CircularProgress, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { useAuth } from '../../context/auth.js'
import apiFetch from '../../utils/api.js'
import { formatGiorno, formatOra } from '../../utils/format.js'

// La presenza ha tre valori: true (presente), false (assente), null (non ancora registrata)
const toValore = (presente) => (presente === null ? null : presente ? 'presente' : 'assente')

const ParticipantsPage = () => {
  const { id } = useParams()
  const { authFetch } = useAuth()
  const [attivita, setAttivita] = useState(null)
  const [partecipanti, setPartecipanti] = useState(null)
  const [errore, setErrore] = useState(null)

  useEffect(() => {
    let ignora = false
    const loadDati = async () => {
      try {
        // Le due richieste partono insieme e aspettiamo entrambe le risposte
        const [datiAttivita, datiPartecipanti] = await Promise.all([
          apiFetch(`/attivita/${id}`),
          authFetch(`/gestione/attivita/${id}/partecipanti`),
        ])
        if (!ignora) {
          setAttivita(datiAttivita)
          setPartecipanti(datiPartecipanti)
        }
      } catch (e) {
        if (!ignora) setErrore(e.message)
      }
    }
    loadDati()
    return () => {
      ignora = true
    }
  }, [id, authFetch])

  const handlePresenza = async (prenotazioneId, valore) => {
    if (valore === null) return // un secondo clic sullo stesso pulsante non cambia nulla
    setErrore(null)
    try {
      const aggiornata = await authFetch(`/gestione/prenotazioni/${prenotazioneId}/presenza`, {
        method: 'PUT',
        body: JSON.stringify({ presente: valore === 'presente' }),
      })
      // Sostituisce nell'elenco solo la riga modificata
      setPartecipanti(partecipanti.map((p) => (p.id === aggiornata.id ? aggiornata : p)))
    } catch (e) {
      setErrore(e.message)
    }
  }

  const tornaAlleAttivita = (
    <Button component={RouterLink} to="/gestione/attivita" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
      Torna alle attività
    </Button>
  )

  if (errore && partecipanti === null) {
    return (
      <>
        {tornaAlleAttivita}
        <Alert severity="error">{errore}</Alert>
      </>
    )
  }

  if (partecipanti === null) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    )
  }

  const confermate = partecipanti.filter((p) => p.stato === 'confermata')
  const persone = (lista) => lista.reduce((totale, p) => totale + p.n_interi + p.n_ridotti, 0)

  return (
    <>
      {tornaAlleAttivita}

      <Typography variant="h1" gutterBottom>
        Partecipanti
      </Typography>
      <Typography variant="h3" component="p">
        {attivita.titolo}
      </Typography>
      <Typography color="primary" sx={{ fontWeight: 600, mb: 2, '&::first-letter': { textTransform: 'uppercase' } }}>
        {formatGiorno(attivita.inizio)}, ore {formatOra(attivita.inizio)}
      </Typography>
      <Typography sx={{ mb: 3 }}>
        Prenotazioni confermate: {confermate.length}, per {persone(confermate)} persone. Presenze registrate:{' '}
        {persone(confermate.filter((p) => p.presente === true))} presenti,{' '}
        {persone(confermate.filter((p) => p.presente === false))} assenti.
      </Typography>

      {errore && <Alert severity="error" sx={{ mb: 2 }}>{errore}</Alert>}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Nome</TableCell>
              <TableCell>Contatti</TableCell>
              <TableCell align="right">Biglietti</TableCell>
              <TableCell>Codice</TableCell>
              <TableCell>Presenza</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {partecipanti.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.nome}</TableCell>
                <TableCell>
                  {p.email}
                  {p.telefono && (
                    <Typography variant="body2" color="text.secondary">
                      {p.telefono}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  {p.n_interi + p.n_ridotti}
                  {p.n_ridotti > 0 && (
                    <Typography variant="body2" color="text.secondary">
                      di cui {p.n_ridotti} ridotti
                    </Typography>
                  )}
                </TableCell>
                <TableCell sx={{ fontFamily: 'monospace' }}>{p.codice}</TableCell>
                <TableCell>
                  {p.stato === 'annullata' ? (
                    <Chip label="Annullata" size="small" />
                  ) : (
                    <ToggleButtonGroup
                      exclusive
                      size="small"
                      value={toValore(p.presente)}
                      onChange={(e, valore) => handlePresenza(p.id, valore)}
                      aria-label={`Presenza di ${p.nome}`}
                    >
                      <ToggleButton value="presente" color="success">
                        Presente
                      </ToggleButton>
                      <ToggleButton value="assente" color="error">
                        Assente
                      </ToggleButton>
                    </ToggleButtonGroup>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {partecipanti.length === 0 && (
              <TableRow>
                <TableCell colSpan={5}>Nessuna prenotazione per questa attività.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  )
}

export default ParticipantsPage
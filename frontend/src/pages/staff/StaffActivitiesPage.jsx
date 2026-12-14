import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router'
import {
  Alert, Box, Button, Chip, CircularProgress, FormControlLabel, Paper, Stack, Switch, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Typography,
} from '@mui/material'
import ActivityFormDialog from '../../components/ActivityFormDialog.jsx'
import { useAuth } from '../../context/auth.js'
import { LINGUE, TIPI, formatGiorno, formatOra } from '../../utils/format.js'

// Lo stato di un'attività, ricavato da annullamento e data
const getStato = (attivita, adesso) => {
  if (attivita.annullata) return { etichetta: 'Annullata', colore: 'default' }
  if (new Date(attivita.inizio) < adesso) return { etichetta: 'Svolta', colore: 'secondary' }
  return { etichetta: 'In programma', colore: 'success' }
}

const StaffActivitiesPage = () => {
  const { authFetch } = useAuth()
  const [attivita, setAttivita] = useState(null)
  const [errore, setErrore] = useState(null)
  const [mostraPassate, setMostraPassate] = useState(false)
  const [adesso] = useState(() => new Date())
  const [modulo, setModulo] = useState(null) // null = finestra chiusa, altrimenti { attivita } (null = nuova)
  const [versione, setVersione] = useState(0) // aumenta dopo ogni salvataggio per ricaricare l'elenco

  useEffect(() => {
    let ignora = false
    const loadAttivita = async () => {
      try {
        const dati = await authFetch('/gestione/attivita')
        if (!ignora) setAttivita(dati)
      } catch (e) {
        if (!ignora) setErrore(e.message)
      }
    }
    loadAttivita()
    return () => {
      ignora = true
    }
  }, [authFetch, versione])

  // Il backend le restituisce tutte (anche passate e annullate): qui scegliamo quali mostrare
  const visibili = attivita?.filter((a) => mostraPassate || new Date(a.inizio) >= adesso)

  return (
    <>
      <Typography variant="h1" gutterBottom>
        Gestione attività
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 2 }}>
        <FormControlLabel
          control={<Switch checked={mostraPassate} onChange={(e) => setMostraPassate(e.target.checked)} />}
          label="Mostra anche le attività già svolte"
        />
        <Button variant="contained" onClick={() => setModulo({ attivita: null })}>
          Nuova attività
        </Button>
      </Stack>

      {errore && <Alert severity="error">{errore}</Alert>}

      {!errore && attivita === null && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {visibili && (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Data e ora</TableCell>
                <TableCell>Attività</TableCell>
                <TableCell align="right">Posti prenotati</TableCell>
                <TableCell>Stato</TableCell>
                <TableCell align="right">Azioni</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visibili.map((a) => {
                const stato = getStato(a, adesso)
                return (
                  <TableRow key={a.id}>
                    <TableCell sx={{ whiteSpace: 'nowrap', '&::first-letter': { textTransform: 'uppercase' } }}>
                      {formatGiorno(a.inizio)}, {formatOra(a.inizio)}
                    </TableCell>
                    <TableCell>
                      {a.titolo}
                      <Typography variant="body2" color="text.secondary">
                        {TIPI[a.tipo]}, {LINGUE[a.lingua]}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      {a.capienza - a.posti_disponibili} / {a.capienza}
                    </TableCell>
                    <TableCell>
                      <Chip label={stato.etichetta} color={stato.colore} size="small" />
                    </TableCell>
                    
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Button size="small" component={RouterLink} to={`/gestione/attivita/${a.id}/partecipanti`}>
                        Partecipanti
                      </Button>
                      <Button size="small" onClick={() => setModulo({ attivita: a })}>
                        Modifica
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
              {visibili.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5}>Nessuna attività in programma.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {modulo && (
        <ActivityFormDialog
          attivita={modulo.attivita}
          onClose={() => setModulo(null)}
          onSaved={() => {
            setModulo(null)
            setVersione(versione + 1)
          }}
        />
      )}
    </>
  )
}

export default StaffActivitiesPage
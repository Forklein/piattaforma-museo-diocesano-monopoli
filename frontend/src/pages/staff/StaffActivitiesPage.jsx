import { useEffect, useState } from 'react'
import {
  Alert, Box, Chip, CircularProgress, FormControlLabel, Paper, Switch, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography,
} from '@mui/material'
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
  }, [authFetch])

  // Il backend le restituisce tutte (anche passate e annullate)
  const visibili = attivita?.filter((a) => mostraPassate || new Date(a.inizio) >= adesso)

  return (
    <>
      <Typography variant="h1" gutterBottom>
        Gestione attività
      </Typography>

      <FormControlLabel
        control={<Switch checked={mostraPassate} onChange={(e) => setMostraPassate(e.target.checked)} />}
        label="Mostra anche le attività già svolte"
        sx={{ mb: 2 }}
      />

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
                  </TableRow>
                )
              })}
              {visibili.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4}>Nessuna attività in programma.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </>
  )
}

export default StaffActivitiesPage
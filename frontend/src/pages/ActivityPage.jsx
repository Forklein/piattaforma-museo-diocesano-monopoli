import { useEffect, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router'
import {
  Alert, Box, Button, Chip, CircularProgress, List, ListItem, ListItemText, Paper, Stack, Table, TableBody,
  TableCell, TableRow, Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import apiFetch from '../utils/api.js'
import { LINGUE, TIPI, formatGiorno, formatOra, formatPrezzo } from '../utils/format.js'
import BookingForm from '../components/BookingForm.jsx'

const ActivityPage = () => {
  const { id } = useParams() // il numero nell'indirizzo /attivita/:id
  const [attivita, setAttivita] = useState(null)
  const [errore, setErrore] = useState(null)

  useEffect(() => {
    let ignora = false
    const loadAttivita = async () => {
      setAttivita(null)
      setErrore(null)
      try {
        const dati = await apiFetch(`/attivita/${id}`)
        if (!ignora) setAttivita(dati)
      } catch (e) {
        if (!ignora) setErrore(e.message)
      }
    }
    loadAttivita()
    return () => {
      ignora = true
    }
  }, [id])

  const tornaAlCalendario = (
    <Button component={RouterLink} to="/" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
      Torna al calendario
    </Button>
  )

  if (errore) {
    return (
      <>
        {tornaAlCalendario}
        <Alert severity="error">{errore}</Alert>
      </>
    )
  }

  if (attivita === null) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <>
      {tornaAlCalendario}

      <Typography color="primary" sx={{ fontWeight: 600, '&::first-letter': { textTransform: 'uppercase' } }}>
        {formatGiorno(attivita.inizio)}, ore {formatOra(attivita.inizio)}
      </Typography>
      <Typography variant="h1" sx={{ my: 1 }}>
        {attivita.titolo}
      </Typography>
      <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 3, flexWrap: 'wrap' }}>
        <Chip label={TIPI[attivita.tipo]} size="small" />
        <Chip label={LINGUE[attivita.lingua]} size="small" variant="outlined" />
        <Chip label={`${attivita.durata_minuti} minuti`} size="small" variant="outlined" />
      </Stack>

      {attivita.annullata && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Questa attività è stata annullata dal museo.
        </Alert>
      )}

      {attivita.descrizione && <Typography sx={{ mb: 2 }}>{attivita.descrizione}</Typography>}
      {attivita.destinatari && (
        <Typography sx={{ mb: 2 }}>
          <strong>Destinatari:</strong> {attivita.destinatari}
        </Typography>
      )}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ mb: 4 }}>
        <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
          <Typography variant="h3" component="h2" gutterBottom>
            Tariffe
          </Typography>
          <Table size="small">
            <TableBody>
              <TableRow>
                <TableCell>Intero</TableCell>
                <TableCell align="right">{formatPrezzo(attivita.prezzo_intero)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Ridotto (dai 14 ai 18 anni)</TableCell>
                <TableCell align="right">{formatPrezzo(attivita.prezzo_ridotto)}</TableCell>
              </TableRow>
              {attivita.prezzo_gruppo && (
                <TableRow>
                  <TableCell>Gruppi di oltre 20 persone (a persona)</TableCell>
                  <TableCell align="right">{formatPrezzo(attivita.prezzo_gruppo)}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
          <Typography variant="h3" component="h2" gutterBottom>
            Posti
          </Typography>
          <Typography variant="h2" component="p" color={attivita.posti_disponibili > 0 ? 'primary' : 'text.secondary'}>
            {attivita.posti_disponibili > 0 ? attivita.posti_disponibili : 'Esauriti'}
          </Typography>
          <Typography color="text.secondary">
            {attivita.posti_disponibili > 0
              ? `disponibili su ${attivita.capienza}`
              : `tutti i ${attivita.capienza} posti sono prenotati`}
          </Typography>
        </Paper>
      </Stack>

      {attivita.opere.length > 0 && (
        <>
          <Typography variant="h2" gutterBottom>
            Opere illustrate
          </Typography>
          <List disablePadding sx={{ mb: 4 }}>
            {attivita.opere.map((opera) => (
              <ListItem key={opera.id} disableGutters divider>
                <ListItemText
                  primary={opera.titolo}
                  secondary={[opera.autore, opera.datazione].filter(Boolean).join(', ') || 'Autore e datazione non noti'}
                />
              </ListItem>
            ))}
          </List>
        </>
      )}

      <Typography variant="h2" gutterBottom>
        Prenota
      </Typography>
      <BookingForm
        attivita={attivita}
        onPrenotata={(nuova) => setAttivita({ ...attivita, posti_disponibili: nuova.attivita.posti_disponibili })}
      />
    </>
  )
}

export default ActivityPage
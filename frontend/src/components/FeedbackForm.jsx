import { useState } from 'react'
import { Alert, Box, Button, Rating, Stack, TextField, Typography } from '@mui/material'
import apiFetch from '../utils/api.js'

const FeedbackForm = ({ codice, onInviato }) => {
  const [voto, setVoto] = useState(null)
  const [commento, setCommento] = useState('')
  const [invio, setInvio] = useState(false)
  const [errore, setErrore] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setInvio(true)
    setErrore(null)
    try {
      const feedback = await apiFetch('/feedback', {
        method: 'POST',
        body: JSON.stringify({ codice, voto, commento: commento || null }),
      })
      onInviato(feedback)
    } catch (e) {
      setErrore(e.message)
    } finally {
      setInvio(false)
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Stack spacing={2}>
        <Box>
          <Typography component="legend" gutterBottom>
            Com'è andata la visita?
          </Typography>
          <Rating name="voto" value={voto} onChange={(e, nuovoVoto) => setVoto(nuovoVoto)} size="large" />
        </Box>
        <TextField
          label="Commento (facoltativo)"
          value={commento}
          onChange={(e) => setCommento(e.target.value)}
          multiline
          minRows={3}
          slotProps={{ htmlInput: { maxLength: 1000 } }}
        />
        {errore && <Alert severity="error">{errore}</Alert>}
        <Button type="submit" variant="contained" disabled={invio || voto === null} sx={{ alignSelf: 'flex-start' }}>
          {invio ? 'Invio in corso...' : 'Invia il feedback'}
        </Button>
      </Stack>
    </Box>
  )
}

export default FeedbackForm
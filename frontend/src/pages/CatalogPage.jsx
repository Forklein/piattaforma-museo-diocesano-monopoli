import { useEffect, useState } from 'react'
import { Alert, Box, Card, CardContent, CircularProgress, Typography } from '@mui/material'
import apiFetch from '../utils/api.js'

// Opere raggruppate per sala
const groupBySala = (opere) => {
  const sale = []
  for (const opera of opere) {
    const nome = opera.sala?.nome ?? 'Opere non esposte'
    let sala = sale.find((s) => s.nome === nome)
    if (!sala) {
      sala = { nome, opere: [] }
      sale.push(sala)
    }
    sala.opere.push(opera)
  }
  return sale
}

const CatalogPage = () => {
  const [opere, setOpere] = useState(null)
  const [errore, setErrore] = useState(null)

  useEffect(() => {
    let ignora = false
    const loadOpere = async () => {
      try {
        const dati = await apiFetch('/opere')
        if (!ignora) setOpere(dati)
      } catch (e) {
        if (!ignora) setErrore(e.message)
      }
    }
    loadOpere()
    return () => {
      ignora = true
    }
  }, [])

  return (
    <>
      <Typography variant="h1" gutterBottom>
        Opere del museo
      </Typography>
      <Typography sx={{ mb: 4 }}>
        Una selezione delle opere conservate nel museo, sala per sala. Molte sono illustrate durante le visite
        guidate e i laboratori.
      </Typography>

      {errore && <Alert severity="error">Impossibile caricare il catalogo: {errore}</Alert>}

      {!errore && opere === null && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {opere &&
        groupBySala(opere).map((sala) => (
          <Box component="section" key={sala.nome} sx={{ mb: 5 }}>
            <Typography variant="h2" gutterBottom>
              {sala.nome}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 2 }}>
              {sala.opere.map((opera) => (
                <Card key={opera.id} variant="outlined">
                  <CardContent>
                    <Typography variant="h3" component="h3" gutterBottom>
                      {opera.titolo}
                    </Typography>
                    <Typography color="text.secondary">
                      {[opera.autore, opera.datazione].filter(Boolean).join(', ') || 'Autore e datazione non noti'}
                    </Typography>
                    {opera.tecnica && <Typography color="text.secondary">{opera.tecnica}</Typography>}
                    {opera.provenienza && (
                      <Typography color="text.secondary">Provenienza: {opera.provenienza}</Typography>
                    )}
                    {opera.descrizione && <Typography sx={{ mt: 1.5 }}>{opera.descrizione}</Typography>}
                  </CardContent>
                </Card>
              ))}
            </Box>
          </Box>
        ))}
    </>
  )
}

export default CatalogPage
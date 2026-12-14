import { useEffect, useState } from 'react'
import {
  Alert, Box, CircularProgress, LinearProgress, List, ListItem, ListItemText, Paper, Rating, Stack, ToggleButton,
  ToggleButtonGroup, Typography,
} from '@mui/material'
import { BarChart } from '@mui/x-charts/BarChart'
import { useAuth } from '../../context/auth.js'
import { LINGUE, TIPI, formatGiorno, formatPrezzo } from '../../utils/format.js'

const COLORE_GRAFICO = '#9a3343' // bordeaux più chiaro del tema

const PERIODI = [
  { giorni: 30, etichetta: '30 giorni' },
  { giorni: 90, etichetta: '3 mesi' },
  { giorni: 365, etichetta: '12 mesi' },
]

const formatPercentuale = (valore) => (valore === null ? 'n.d.' : `${Math.round(valore * 100)}%`)
const formatSettimana = (data) =>
  new Date(data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', timeZone: 'UTC' })

// Un indicatore: un numero in evidenza con la sua etichetta
const Indicatore = ({ etichetta, valore, nota }) => (
  <Paper variant="outlined" sx={{ p: 2 }}>
    <Typography color="text.secondary">{etichetta}</Typography>
    <Typography variant="h2" component="p">
      {valore}
    </Typography>
    {nota && (
      <Typography variant="body2" color="text.secondary">
        {nota}
      </Typography>
    )}
  </Paper>
)

// Una riga per gruppo (tipo o lingua): nome, barra del riempimento e voto medio
const Riempimento = ({ titolo, gruppi, nomi }) => (
  <Paper variant="outlined" sx={{ p: 2 }}>
    <Typography variant="h3" component="h2" gutterBottom>
      {titolo}
    </Typography>
    <Stack spacing={2}>
      {gruppi.map((g) => (
        <Box key={g.gruppo}>
          <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
            <Typography>{nomi[g.gruppo] ?? g.gruppo}</Typography>
            <Typography>{formatPercentuale(g.tasso_riempimento)}</Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={(g.tasso_riempimento ?? 0) * 100}
            aria-label={`Riempimento ${nomi[g.gruppo] ?? g.gruppo}`}
            sx={{ height: 8, borderRadius: 4, my: 0.5 }}
          />
          <Typography variant="body2" color="text.secondary">
            {g.attivita} attività, {g.partecipanti} partecipanti, voto medio{' '}
            {g.voto_medio === null ? 'n.d.' : g.voto_medio.toFixed(1)}
          </Typography>
        </Box>
      ))}
    </Stack>
  </Paper>
)

const DashboardPage = () => {
  const { authFetch } = useAuth()
  const [giorni, setGiorni] = useState(90)
  const [dati, setDati] = useState(null)
  const [errore, setErrore] = useState(null)

  useEffect(() => {
    let ignora = false
    const loadDashboard = async () => {
      setDati(null)
      setErrore(null)
      const dal = new Date(Date.now() - giorni * 24 * 60 * 60 * 1000).toISOString()
      try {
        const risposta = await authFetch(`/gestione/dashboard?dal=${encodeURIComponent(dal)}`)
        if (!ignora) setDati(risposta)
      } catch (e) {
        if (!ignora) setErrore(e.message)
      }
    }
    loadDashboard()
    return () => {
      ignora = true
    }
  }, [authFetch, giorni])

  return (
    <>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 3 }}>
        <Typography variant="h1">Dashboard</Typography>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={giorni}
          onChange={(e, valore) => valore && setGiorni(valore)}
          aria-label="Periodo"
        >
          {PERIODI.map((p) => (
            <ToggleButton key={p.giorni} value={p.giorni}>
              {p.etichetta}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      {errore && <Alert severity="error">{errore}</Alert>}

      {!errore && dati === null && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {dati && (
        <Stack spacing={3}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 2 }}>
            <Indicatore etichetta="Partecipanti" valore={dati.partecipanti}
              nota={`${dati.attivita_svolte} attività, ${dati.prenotazioni} prenotazioni`} />
            <Indicatore etichetta="Incasso" valore={formatPrezzo(dati.incasso)} />
            <Indicatore etichetta="Riempimento" valore={formatPercentuale(dati.tasso_riempimento)}
              nota="posti prenotati sulla capienza" />
            <Indicatore etichetta="Assenze" valore={formatPercentuale(dati.tasso_assenze)}
              nota="sulle presenze registrate" />
            <Indicatore etichetta="Voto medio" valore={dati.voto_medio === null ? 'n.d.' : dati.voto_medio.toFixed(1)}
              nota={`su ${dati.numero_feedback} feedback`} />
          </Box>

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h3" component="h2">
              Partecipanti per settimana
            </Typography>
            {dati.andamento.length > 0 ? (
              <BarChart
                height={260}
                xAxis={[{ scaleType: 'band', categoryGapRatio: 0.4, data: dati.andamento.map((s) => `Sett. ${formatSettimana(s.settimana)}`) }]}
                yAxis={[{ tickMinStep: 1 }]}
                series={[{ data: dati.andamento.map((s) => s.partecipanti), label: 'Partecipanti', color: COLORE_GRAFICO }]}
                borderRadius={4}
                hideLegend
                grid={{ horizontal: true }}
              />
            ) : (
              <Typography color="text.secondary" sx={{ py: 2 }}>
                Nessuna attività svolta nel periodo.
              </Typography>
            )}
          </Paper>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            <Riempimento titolo="Per tipo di attività" gruppi={dati.per_tipo} nomi={TIPI} />
            <Riempimento titolo="Per lingua" gruppi={dati.per_lingua} nomi={LINGUE} />
          </Box>

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h3" component="h2">
              Ultimi commenti
            </Typography>
            {dati.ultimi_commenti.length === 0 && (
              <Typography color="text.secondary">Nessun commento nel periodo.</Typography>
            )}
            <List disablePadding>
              {dati.ultimi_commenti.map((c, i) => (
                <ListItem key={i} disableGutters divider={i < dati.ultimi_commenti.length - 1}>
                  <ListItemText
                    primary={
                      <>
                        <Box component="span" sx={{ display: 'block', fontWeight: 600 }}>
                          {c.attivita}, {formatGiorno(c.data_attivita)}
                        </Box>
                        <Rating value={c.voto} readOnly size="small" />
                      </>
                    }
                    secondary={c.commento}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Stack>
      )}
    </>
  )
}

export default DashboardPage
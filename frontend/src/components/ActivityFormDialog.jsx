import { useEffect, useState } from 'react'
import {
  Alert, Autocomplete, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Stack,
  Switch, TextField, useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { useAuth } from '../context/auth.js'
import apiFetch from '../utils/api.js'
import { LINGUE, TIPI } from '../utils/format.js'

// Trasforma una data in "AAAA-MM-GG" e "HH:MM", il formato dei campi data e ora del browser (ora locale)
const due = (n) => String(n).padStart(2, '0')
const toCampoData = (d) => `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`
const toCampoOra = (d) => `${due(d.getHours())}:${due(d.getMinutes())}`

// I valori iniziali del modulo: vuoti per una nuova attività, quelli esistenti per una modifica
const getDatiIniziali = (attivita) => {
  if (!attivita) {
    return {
      titolo: '', tipo: 'visita_guidata', lingua: 'it', data: '', ora: '', durata_minuti: '60', capienza: '25',
      prezzo_intero: '2.00', prezzo_ridotto: '0.50', prezzo_gruppo: '', descrizione: '', destinatari: '',
      annullata: false,
    }
  }
  const inizio = new Date(attivita.inizio)
  return {
    ...attivita,
    data: toCampoData(inizio),
    ora: toCampoOra(inizio),
    durata_minuti: String(attivita.durata_minuti),
    capienza: String(attivita.capienza),
    prezzo_gruppo: attivita.prezzo_gruppo ?? '',
    descrizione: attivita.descrizione ?? '',
    destinatari: attivita.destinatari ?? '',
  }
}

const ActivityFormDialog = ({ attivita, onClose, onSaved }) => {
  const { authFetch } = useAuth()
  const theme = useTheme()
  const schermoPiccolo = useMediaQuery(theme.breakpoints.down('sm'))
  const modifica = attivita !== null

  const [dati, setDati] = useState(() => getDatiIniziali(attivita))
  const [opere, setOpere] = useState([]) // tutte le opere del catalogo, per la scelta
  const [opereScelte, setOpereScelte] = useState([])
  const [invio, setInvio] = useState(false)
  const [errore, setErrore] = useState(null)

  // Carica il catalogo e, in modifica, le opere già collegate all'attività
  useEffect(() => {
    const loadOpere = async () => {
      try {
        setOpere(await apiFetch('/opere'))
        if (modifica) {
          const dettaglio = await apiFetch(`/attivita/${attivita.id}`)
          setOpereScelte(dettaglio.opere.map((o) => o.id))
        }
      } catch (e) {
        setErrore(e.message)
      }
    }
    loadOpere()
  }, [modifica, attivita])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setDati({ ...dati, [name]: type === 'checkbox' ? checked : value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setInvio(true)
    setErrore(null)
    // I campi comuni a creazione e modifica
    const corpo = {
      titolo: dati.titolo,
      descrizione: dati.descrizione || null,
      destinatari: dati.destinatari || null,
      inizio: new Date(`${dati.data}T${dati.ora}`).toISOString(),
      durata_minuti: Number(dati.durata_minuti),
      capienza: Number(dati.capienza),
      opere_ids: opereScelte,
    }
    try {
      if (modifica) {
        await authFetch(`/gestione/attivita/${attivita.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ ...corpo, annullata: dati.annullata }),
        })
      } else {
        await authFetch('/gestione/attivita', {
          method: 'POST',
          body: JSON.stringify({
            ...corpo,
            tipo: dati.tipo,
            lingua: dati.lingua,
            prezzo_intero: dati.prezzo_intero,
            prezzo_ridotto: dati.prezzo_ridotto,
            prezzo_gruppo: dati.prezzo_gruppo || null,
          }),
        })
      }
      onSaved()
    } catch (e) {
      setErrore(e.message)
      setInvio(false)
    }
  }

  return (
    // Un clic fuori dalla finestra non la chiude: si perderebbero i dati inseriti
    <Dialog
      open
      onClose={(e, motivo) => motivo !== 'backdropClick' && onClose()}
      fullScreen={schermoPiccolo}
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle>{modifica ? 'Modifica attività' : 'Nuova attività'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Titolo" name="titolo" value={dati.titolo} onChange={handleChange} required />

            <Stack direction="row" spacing={2}>
              <TextField select label="Tipo" name="tipo" value={dati.tipo} onChange={handleChange} disabled={modifica}
                fullWidth>
                {Object.entries(TIPI).map(([valore, etichetta]) => (
                  <MenuItem key={valore} value={valore}>{etichetta}</MenuItem>
                ))}
              </TextField>
              <TextField select label="Lingua" name="lingua" value={dati.lingua} onChange={handleChange}
                disabled={modifica} fullWidth>
                {Object.entries(LINGUE).map(([valore, etichetta]) => (
                  <MenuItem key={valore} value={valore}>{etichetta}</MenuItem>
                ))}
              </TextField>
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField label="Data" name="data" type="date" value={dati.data} onChange={handleChange} required
                fullWidth slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="Ora" name="ora" type="time" value={dati.ora} onChange={handleChange} required
                fullWidth slotProps={{ inputLabel: { shrink: true } }} />
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField label="Durata (minuti)" name="durata_minuti" type="number" value={dati.durata_minuti}
                onChange={handleChange} required fullWidth slotProps={{ htmlInput: { min: 15, max: 480 } }} />
              <TextField label="Capienza" name="capienza" type="number" value={dati.capienza}
                onChange={handleChange} required fullWidth slotProps={{ htmlInput: { min: 1, max: 500 } }} />
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField label="Prezzo intero (€)" name="prezzo_intero" type="number" value={dati.prezzo_intero}
                onChange={handleChange} disabled={modifica} required fullWidth
                slotProps={{ htmlInput: { min: 0, step: 0.01 } }} />
              <TextField label="Ridotto (€)" name="prezzo_ridotto" type="number" value={dati.prezzo_ridotto}
                onChange={handleChange} disabled={modifica} required fullWidth
                slotProps={{ htmlInput: { min: 0, step: 0.01 } }} />
              <TextField label="Gruppo (€)" name="prezzo_gruppo" type="number" value={dati.prezzo_gruppo}
                onChange={handleChange} disabled={modifica} fullWidth
                slotProps={{ htmlInput: { min: 0, step: 0.01 } }} />
            </Stack>
            {modifica && (
              <Alert severity="info">
                Tipo, lingua e tariffe non si possono cambiare dopo la creazione: le prenotazioni già ricevute sono
                state calcolate con questi valori.
              </Alert>
            )}

            <TextField label="Descrizione" name="descrizione" value={dati.descrizione} onChange={handleChange}
              multiline minRows={3} />
            <TextField label="Destinatari" name="destinatari" value={dati.destinatari} onChange={handleChange}
              placeholder="Ad esempio: famiglie con bambini dai 6 agli 11 anni" />

            <Autocomplete
              multiple
              options={opere}
              getOptionLabel={(opera) => opera.titolo}
              value={opere.filter((opera) => opereScelte.includes(opera.id))}
              onChange={(e, nuove) => setOpereScelte(nuove.map((opera) => opera.id))}
              renderInput={(params) => <TextField {...params} label="Opere illustrate" />}
            />

            {modifica && (
              <FormControlLabel
                control={<Switch name="annullata" checked={dati.annullata} onChange={handleChange} color="error" />}
                label="Attività annullata (non sarà più prenotabile)"
              />
            )}

            {errore && <Alert severity="error">{errore}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Chiudi senza salvare</Button>
          <Button type="submit" variant="contained" disabled={invio}>
            {invio ? 'Salvataggio...' : modifica ? 'Salva le modifiche' : 'Crea attività'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default ActivityFormDialog
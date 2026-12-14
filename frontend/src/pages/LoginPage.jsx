import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material'
import { useAuth } from '../context/auth.js'

const LoginPage = () => {
  const { sessione, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [invio, setInvio] = useState(false)
  const [errore, setErrore] = useState(null)

  // La pagina riservata da cui si è stati mandati qui (o l'elenco delle attività)
  const destinazione = location.state?.da ?? '/gestione'

  if (sessione) {
    return <Navigate to={destinazione} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setInvio(true)
    setErrore(null)
    try {
      await login(email, password)
      navigate(destinazione, { replace: true })
    } catch (e) {
      setErrore(e.message)
      setInvio(false)
    }
  }

  return (
    <Box sx={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', width: '100%', maxWidth: 420, mx: 'auto' }}>
      <Typography variant="h1" gutterBottom>
        Area riservata
      </Typography>
      <Typography sx={{ mb: 3 }}>Accesso per il personale del museo.</Typography>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <TextField
              label="Email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {errore && <Alert severity="error">{errore}</Alert>}
            <Button type="submit" variant="contained" size="large" disabled={invio}>
              {invio ? 'Accesso in corso...' : 'Accedi'}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  )
}

export default LoginPage
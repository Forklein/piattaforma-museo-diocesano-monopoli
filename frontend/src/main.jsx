import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router' // Router per la gestione della navigazione tra le pagine dell'applicazione
import { CssBaseline, ThemeProvider } from '@mui/material'  // Importa CssBaseline e ThemeProvider da @mui/material
import AuthProvider from './context/AuthProvider.jsx' // Importa il componente AuthProvider dal contesto di autenticazione
import '@fontsource/lora/600.css'
import theme from './theme.js'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AuthProvider>
          <App />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)
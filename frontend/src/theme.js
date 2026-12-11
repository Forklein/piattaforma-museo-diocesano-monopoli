import { createTheme } from '@mui/material/styles'

// Colori e caratteri dell'interfaccia
const theme = createTheme({
  palette: {
    primary: { main: '#7a2232' },   // bordeaux
    secondary: { main: '#9a7b2f' }, // oro scuro
    background: { default: '#f7f6f3' },
  },
  typography: {
    fontFamily: 'system-ui, "Segoe UI", Roboto, Arial, sans-serif',
    h1: {
        fontFamily: 'Lora, Georgia, serif', 
        fontSize: '2.2rem', 
        fontWeight: 600
    },
    h2: { 
        fontFamily: 'Lora, Georgia, serif', 
        fontSize: '1.6rem', 
        fontWeight: 600 
    },
    h3: { 
        fontFamily: 'Lora, Georgia, serif', 
        fontSize: '1.25rem', 
        fontWeight: 600
    },
    button: { 
        textTransform: 'none', 
        fontSize: '1rem'
    },
  },
})

export default theme
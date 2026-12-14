import { createContext, useContext } from 'react'

// Il "contesto" rende la sessione del personale disponibile a tutti i componenti dell'app
export const AuthContext = createContext(null)

// Scorciatoia per usare il contesto: const { sessione, authFetch } = useAuth()
export const useAuth = () => useContext(AuthContext)
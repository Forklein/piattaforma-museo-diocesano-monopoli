import { useCallback, useState } from 'react'
import apiFetch from '../utils/api.js'
import { AuthContext } from './auth.js'

const CHIAVE = 'sessione'

// Legge la sessione salvata nel browser (sopravvive al ricaricamento della pagina ma non alla chiusura della scheda)
const readSessione = () => {
  const salvata = sessionStorage.getItem(CHIAVE)
  return salvata ? JSON.parse(salvata) : null
}

const AuthProvider = ({ children }) => {
  const [sessione, setSessione] = useState(readSessione) // { token, nome, ruolo } oppure null

  const login = async (email, password) => {
    const risposta = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    const nuova = { token: risposta.access_token, nome: risposta.nome, ruolo: risposta.ruolo }
    sessionStorage.setItem(CHIAVE, JSON.stringify(nuova))
    setSessione(nuova)
  }

  const logout = useCallback(() => {
    sessionStorage.removeItem(CHIAVE)
    setSessione(null)
  }, [])

  // Come apiFetch, ma aggiunge il token; se il backend risponde 401 (token scaduto) chiude la sessione
  const authFetch = useCallback(
    async (percorso, opzioni = {}) => {
      try {
        return await apiFetch(percorso, {
          ...opzioni,
          headers: { ...opzioni.headers, Authorization: `Bearer ${sessione?.token}` },
        })
      } catch (e) {
        if (e.status === 401) logout()
        throw e
      }
    },
    [sessione, logout],
  )

  return <AuthContext.Provider value={{ sessione, login, logout, authFetch }}>{children}</AuthContext.Provider>
}

export default AuthProvider
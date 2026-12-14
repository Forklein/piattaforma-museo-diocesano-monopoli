// Restituisce i dati JSON oppure lancia un errore con il messaggio inviato dal server (il campo "detail" di FastAPI)

const apiFetch = async (percorso, opzioni = {}) => {
  const response = await fetch(`/api${percorso}`, {
    ...opzioni,
    headers: { 'Content-Type': 'application/json', ...opzioni.headers },
  })
  if (response.status === 204) {
    return null
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    // detail testuale (es. "Posti esauriti"), lista di errori di validazione (422) o risposta non JSON
    let messaggio = 'Servizio non disponibile, riprova più tardi'
    if (typeof data?.detail === 'string') messaggio = data.detail
    else if (response.status === 422) messaggio = 'Dati non validi'
    const errore = new Error(messaggio)
    errore.status = response.status // 401 (sessione scaduta)
    throw errore
  }
  return data
}

export default apiFetch
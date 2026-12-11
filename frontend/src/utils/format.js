// Funzioni per mostrare date, prezzi ed etichette in italiano

const FUSO_ORARIO = 'Europe/Rome'

export const formatGiorno = (data) =>
  new Date(data).toLocaleDateString('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: FUSO_ORARIO,
  })

export const formatOra = (data) =>
  new Date(data).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: FUSO_ORARIO })

export const formatPrezzo = (prezzo) =>
  Number(prezzo).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })

export const TIPI = {
  visita_guidata: 'Visita guidata',
  laboratorio: 'Laboratorio',
  evento: 'Evento',
}

export const LINGUE = {
  it: 'Italiano',
  en: 'Inglese',
}
import { useEffect, useState } from 'react'

function App() {
  const [stato, setStato] = useState('in attesa...')

  // Check backend
  useEffect(() => {
    async function checkBackend() {
      try {
        const response = await fetch('/api/stato')
        const data = await response.json()
        setStato(data.stato)
      } catch {
        setStato('non raggiungibile')
      }
    }
    checkBackend()
  }, [])

  return (
    <main>
      <h1>Museo Diocesano di Monopoli</h1>
      <p>Stato del backend: {stato}</p>
    </main>
  )
}

export default App
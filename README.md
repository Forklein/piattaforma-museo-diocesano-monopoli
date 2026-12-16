# Piattaforma digitale per il Museo Diocesano di Monopoli

Web app per la prenotazione di visite guidate, laboratori, raccolta dei feedback dei visitatori, consultazione del catalogo delle opere e il monitoraggio delle attività del museo.

Project work per la laurea triennale in Informatica per le Aziende Digitali (L-31), Università Telematica Pegaso, traccia n. 22.

**Titolo dell'elaborato:** Progettazione di una piattaforma informatica per il Museo Diocesano di Monopoli: architettura a livelli, gestione concorrente delle prenotazioni e analisi dei dati sui visitatori.

**Informazioni**: Trattasi di un sistema non ufficiale del Museo Diocesano di Monopoli, ma bensì di un prototipo didattico. Il nome del museo, le sale e le opere citate sono reali mentre attività, prenotazioni, visitatori e feedback sono dati simulati.

**Prototipo online:** https://museo.giuseppepisani.dev

**Documentazione dell'API (Swagger):** https://museo.giuseppepisani.dev/docs

Per l'area riservata si possono usare le credenziali di prova indicate più avanti, valide sia online sia in locale.

## Struttura del progetto

| Cartella | Contenuto |
|---|---|
| `backend/` | API REST in Python (FastAPI, SQLAlchemy) e database relazionale (SQLite in locale, PostgreSQL in produzione), con i test automatici (`tests/`) e il popolamento dei dati di prova (`seed.py`) |
| `frontend/` | Interfaccia web in React con Vite e Material UI (MUI) |
| `docs/` | Requisiti, modello dei dati, diagrammi e documentazione |
| `vercel.json` | Configurazione della pubblicazione su Vercel |

## Avvio del backend

Requisito: Python 3.12 o successivo. Tutti i comandi vanno eseguiti dalla cartella `backend`.

**1. Creare e attivare l'ambiente virtuale**, in cui verranno installate le librerie del progetto:

```bash
# Windows (PowerShell)
python -m venv .venv
.venv\Scripts\activate

# macOS e Linux
python3 -m venv .venv
source .venv/bin/activate
```

**2. Installare le dipendenze:**

```bash
pip install -r requirements-dev.txt
```

**3. Creare il database con i dati simulati** (cancella e ricrea il database locale `museo.db`):

```bash
python seed.py
```

**4. Avviare il server:**

```bash
uvicorn app.main:app --reload
```

La documentazione delle API è disponibile su http://127.0.0.1:8000/docs.

**Credenziali di prova** per l'area riservata:

| Ruolo | Email | Password |
|---|---|---|
| Amministratore | admin@museo.it | Amministratore2026 |
| Operatore | operatore@museo.it | Operatore2026 |

### Test automatici

I test verificano le regole del museo (capienza, preavviso, tariffe, annullamento, feedback),
i permessi dei ruoli e le prenotazioni simultanee. Usano un database temporaneo, quindi non
modificano `museo.db`.

Dalla cartella `backend`, con l'ambiente virtuale attivo:

```
pytest
```

Per vedere l'esito di ogni singolo test: `pytest -v`.

## Esperimenti

La cartella `backend/esperimenti/` contiene due script che misurano il comportamento
del sistema in situazioni particolari. Usano sempre un database SQLite temporaneo,
quindi non modificano `museo.db` né il database online.

Si lanciano dalla cartella `backend`, con l'ambiente virtuale attivo:

| Comando | Spiegazione |
|---|---|
| `python -m esperimenti.concorrenza` | 50 prenotazioni simultanee su un'attività da 10 posti: confronto tra un metodo "ingenuo" (lettura, controllo, scrittura) e l'`UPDATE` atomico usato dal backend |
| `python -m esperimenti.numeri` | somma di importi in euro con i numeri `float` e con `Decimal`, e arrotondamento al centesimo |

### Configurazione

Il backend legge la configurazione dalle variabili d'ambiente. In locale non serve impostarne
nessuna: senza `DATABASE_URL` viene usato il database SQLite `backend/museo.db`.

| Variabile | Predefinito | Descrizione |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./museo.db` | indirizzo del database; online è quello di PostgreSQL (Neon) |
| `SECRET_KEY` | chiave di sviluppo | chiave per firmare i token di accesso (JWT); **obbligatoria** quando il database non è SQLite |
| `TOKEN_EXPIRE_MINUTES` | `120` | durata della sessione del personale, in minuti |
| `GIORNI_PREAVVISO` | `2` | giorni prima dell'attività in cui si chiudono le prenotazioni |

## Avvio del frontend

Il frontend è un'applicazione React creata con Vite, che usa Material UI (MUI) per l'interfaccia e
React Router per la navigazione tra le pagine. Richiede **Node.js 20.19 o successivo**.

Dalla cartella `frontend`, installare le dipendenze:

```
npm install
```

Poi, con il backend già avviato in un altro terminale:

```
npm run dev
```

La web app è disponibile su http://localhost:5173. Durante lo sviluppo Vite inoltra al backend
(http://localhost:8000) tutte le richieste che iniziano con `/api` (configurazione `proxy` in
`vite.config.js`), quindi i due server devono essere attivi contemporaneamente.

### Pagine

| Indirizzo | Pagina | Accesso |
|---|---|---|
| `/` | Calendario delle attività, con filtri | pubblico |
| `/attivita/:id` | Dettaglio dell'attività e modulo di prenotazione | pubblico |
| `/prenotazione` | Consultazione, annullamento e feedback con il codice di prenotazione | pubblico |
| `/catalogo` | Opere del museo, raggruppate per sala | pubblico |
| `/login` | Accesso del personale | pubblico |
| `/gestione/attivita` | Gestione delle attività e registrazione delle presenze | operatore, amministratore |
| `/gestione/dashboard` | Indicatori e grafici sui visitatori | amministratore |
| `/gestione/utenti` | Gestione degli utenti del personale | amministratore |

## Pubblicazione

Il prototipo è pubblicato su [Vercel](https://vercel.com) con **Vercel Services**: frontend e
backend sono due servizi dello stesso progetto, configurati in `vercel.json`.

| Componente | Dove | Note |
|---|---|---|
| Frontend | Vercel (rete CDN) | compilato con `npm run build` a ogni pubblicazione |
| Backend | Vercel Functions, regione Francoforte (`fra1`) | FastAPI eseguito come funzione serverless |
| Database | Neon (PostgreSQL), regione Francoforte | collegato tramite l'integrazione di Vercel |

Ogni push sul ramo `main` avvia automaticamente una nuova pubblicazione.

Le variabili d'ambiente di produzione (`SECRET_KEY`, `DATABASE_URL`) sono impostate solo nel
pannello di Vercel; `DATABASE_URL` è creata dall'integrazione di Neon.

### Dati di prova online

Le date delle attività di prova sono calcolate rispetto al giorno in cui si esegue `seed.py`.
Per aggiornarle, il seed si esegue dal proprio computer puntando al database online, in un
terminale dedicato da chiudere subito dopo:

```
$env:DATABASE_URL = "<indirizzo del database, dal pannello di Neon>"
$env:SECRET_KEY = "<una chiave qualsiasi>"
python seed.py
```

**Attenzione:** il seed cancella e ricrea tutte le tabelle, comprese le prenotazioni inserite
online.

## Candidato

- **Nome:** Giuseppe Pisani
- **Matricola:** 0312401069
- **Corso:** Informatica per le Aziende Digitali (L-31), Università Telematica Pegaso
- **Anno accademico:** 2026/2027
- **Docente di riferimento della traccia:** prof. Angelo Lorusso
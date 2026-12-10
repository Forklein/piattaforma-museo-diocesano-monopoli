# Piattaforma digitale per il Museo Diocesano di Monopoli

Web app per la prenotazione di visite guidate e laboratori, la raccolta dei feedback dei visitatori, la consultazione del catalogo delle opere e il monitoraggio delle attività del museo.

Project work per la laurea triennale in Informatica per le Aziende Digitali (L-31), Università Telematica Pegaso, traccia n. 22.

**Titolo dell'elaborato:** Progettazione di una piattaforma informatica per il Museo Diocesano di Monopoli: architettura a livelli, gestione concorrente delle prenotazioni e analisi dei dati sui visitatori.

**Informazioni**: Trattasi di un sistema non ufficiale del Museo Diocesano di Monopoli, ma bensì di un prototipo didattico. Il nome del museo, le sale e le opere citate sono reali mentre attività, prenotazioni, visitatori e feedback sono dati simulati.

## Struttura del progetto

| Cartella | Contenuto |
|---|---|
| `backend/` | API REST in Python (FastAPI) e database relazionale (SQLite in locale, PostgreSQL in produzione) |
| `frontend/` | Interfaccia web in React con MUI |
| `docs/` | Diagrammi UML, schema del database e documentazione |

## Stato del progetto

In sviluppo.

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

## Candidato

- **Nome:** Giuseppe Pisani
- **Matricola:** 0312401069
- **Corso:** Informatica per le Aziende Digitali (L-31), Università Telematica Pegaso
- **Anno accademico:** 2026/2027
- **Docente di riferimento della traccia:** prof. Angelo Lorusso
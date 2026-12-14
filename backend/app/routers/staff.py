"""API dell'area riservata: personale del museo e amministratori."""

from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..models import Utente, utc_now
from ..security import require_admin, require_staff
from ..services import AttivitaService, DashboardService, PrenotazioneService, UtenteService

# Tutti gli endpoint di questo file richiedono almeno il ruolo di operatore.
router = APIRouter(prefix="/api/gestione", tags=["Area riservata"], dependencies=[Depends(require_staff)]) # Il tags serve per raggruppare gli endpoint nella documentazione Swagger


# ---------- Personale (operatori e amministratori) ----------

@router.get("/attivita", response_model=list[schemas.AttivitaOut])
def get_all_attivita(db: Session = Depends(get_db)):
    """Tutte le attività, passate, future e annullate."""
    return AttivitaService(db).get_all(includi_annullate=True)


@router.post("/attivita", response_model=schemas.AttivitaDettaglio, status_code=201)
def create_attivita(dati: schemas.AttivitaIn, db: Session = Depends(get_db)):
    return AttivitaService(db).create(dati)


@router.patch("/attivita/{attivita_id}", response_model=schemas.AttivitaDettaglio)
def update_attivita(attivita_id: int, dati: schemas.AttivitaModifica, db: Session = Depends(get_db)):
    return AttivitaService(db).update(attivita_id, dati)


@router.get("/attivita/{attivita_id}/partecipanti", response_model=list[schemas.PartecipanteOut])
def get_partecipanti(attivita_id: int, db: Session = Depends(get_db)):
    return AttivitaService(db).get_partecipanti(attivita_id)


@router.put("/prenotazioni/{prenotazione_id}/presenza", response_model=schemas.PartecipanteOut)
def set_presenza(prenotazione_id: int, dati: schemas.PresenzaIn, db: Session = Depends(get_db)):
    return PrenotazioneService(db).set_presenza(prenotazione_id, dati.presente)


# ---------- Solo amministratori ----------

@router.get("/dashboard", response_model=schemas.DashboardOut, dependencies=[Depends(require_admin)])
def get_dashboard(dal: datetime | None = None, al: datetime | None = None, db: Session = Depends(get_db)):
    """Indicatori del periodo indicato; senza date, gli ultimi 90 giorni."""
    al = al or utc_now()
    dal = dal or al - timedelta(days=90)
    return DashboardService(db).calculate(dal, al)


@router.get("/utenti", response_model=list[schemas.UtenteOut], dependencies=[Depends(require_admin)])
def get_utenti(db: Session = Depends(get_db)):
    return UtenteService(db).get_all()


@router.post("/utenti", response_model=schemas.UtenteOut, status_code=201, dependencies=[Depends(require_admin)])
def create_utente(dati: schemas.UtenteIn, db: Session = Depends(get_db)):
    return UtenteService(db).create(dati)

@router.patch("/utenti/{utente_id}", response_model=schemas.UtenteOut)
def set_stato_utente(utente_id: int, dati: schemas.UtenteStato, amministratore: Utente = Depends(require_admin),
                     db: Session = Depends(get_db)):
    return UtenteService(db).set_attivo(utente_id, dati.attivo, amministratore)
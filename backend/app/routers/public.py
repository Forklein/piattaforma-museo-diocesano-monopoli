"""API pubbliche: usate dai visitatori, senza autenticazione."""

from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..models import Lingua, TipoAttivita, utc_now
from ..services import AttivitaService, CatalogoService, FeedbackService, PrenotazioneService

router = APIRouter(prefix="/api", tags=["Area pubblica"]) # Il tags serve per raggruppare gli endpoint nella documentazione Swagger

@router.get("/attivita", response_model=list[schemas.AttivitaOut])
def get_calendario(
    dal: datetime | None = None,
    al: datetime | None = None,
    tipo: TipoAttivita | None = None,
    lingua: Lingua | None = None,
    solo_disponibili: bool = False,
    db: Session = Depends(get_db),
):
    """Calendario delle attività: senza date, mostra quelle da adesso in poi."""
    return AttivitaService(db).get_all(dal or utc_now(), al, tipo, lingua, solo_disponibili)


@router.get("/attivita/{attivita_id}", response_model=schemas.AttivitaDettaglio)
def get_attivita(attivita_id: int, db: Session = Depends(get_db)):
    return AttivitaService(db).get(attivita_id)


@router.post("/prenotazioni", response_model=schemas.PrenotazioneOut, status_code=201)
def create_prenotazione(dati: schemas.PrenotazioneIn, db: Session = Depends(get_db)):
    return PrenotazioneService(db).create(dati)


@router.get("/prenotazioni/{codice}", response_model=schemas.PrenotazioneOut)
def get_prenotazione(codice: str, db: Session = Depends(get_db)):
    return PrenotazioneService(db).get_by_codice(codice)


@router.delete("/prenotazioni/{codice}", response_model=schemas.PrenotazioneOut)
def cancel_prenotazione(codice: str, db: Session = Depends(get_db)):
    return PrenotazioneService(db).cancel(codice)


@router.post("/feedback", response_model=schemas.FeedbackOut, status_code=201)
def submit_feedback(dati: schemas.FeedbackIn, db: Session = Depends(get_db)):
    return FeedbackService(db).submit(dati)


@router.get("/opere", response_model=list[schemas.OperaOut])
def get_opere(db: Session = Depends(get_db)):
    return CatalogoService(db).get_all()
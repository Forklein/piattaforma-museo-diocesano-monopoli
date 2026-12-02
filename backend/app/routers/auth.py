"""Login del personale del museo."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..security import create_access_token
from ..services import UtenteService

router = APIRouter(prefix="/api/auth", tags=["Autenticazione"]) #Il tags serve per raggruppare gli endpoint nella documentazione Swagger


@router.post("/login", response_model=schemas.TokenOut)
def login(dati: schemas.LoginIn, db: Session = Depends(get_db)):
    utente = UtenteService(db).authenticate(str(dati.email), dati.password)
    return schemas.TokenOut(access_token=create_access_token(utente), nome=utente.nome, ruolo=utente.ruolo)